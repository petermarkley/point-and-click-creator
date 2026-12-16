"""Write a compact preview mesh of a .blend scene.

Run by Blender:  blender -b scene.blend -P export_scene.py -- out.bin
Deliberately avoids Blender's glTF exporter, whose numpy dependency does not
load on every macOS version. The .blend is never saved.

File layout (little endian):
  "PNC1" | uint32 headerBytes | JSON header | float32 xyz[] | uint32 index[]
Positions are world space, Z up, exactly as in Blender.
"""
import json
import os
import struct
import sys
from array import array

import bpy


def progress(**kw):
    print("@@P " + json.dumps(kw), flush=True)


def evaluate(socket, depth=0):
    """Value of a socket as a camera ray sees it: a float, a list of 3, or None if it varies
    over the surface (textures and the like). Covers constants and simple mixes of them."""
    if not socket.is_linked:
        v = getattr(socket, "default_value", None)
        return list(v)[:3] if hasattr(v, "__len__") else v
    if depth > 16:
        return None
    link = socket.links[0]
    node, out = link.from_node, link.from_socket

    def arg(name):
        # some nodes have hidden same-named sockets for other data types
        return evaluate(next(i for i in node.inputs if i.name == name and i.enabled), depth + 1)

    if node.type in {"RGB", "VALUE"}:
        v = out.default_value
        return list(v)[:3] if hasattr(v, "__len__") else v
    if node.type == "REROUTE":
        return evaluate(node.inputs[0], depth + 1)
    if node.type == "LIGHT_PATH":
        return 1.0 if out.name == "Is Camera Ray" else 0.0
    if node.type == "MAP_RANGE" and node.data_type == "FLOAT" and node.interpolation_type == "LINEAR":
        v, a, b, c, d = (arg(n) for n in ("Value", "From Min", "From Max", "To Min", "To Max"))
        if None in (v, a, b, c, d) or a == b:
            return None
        t = (v - a) / (b - a)
        return c + (min(1.0, max(0.0, t)) if node.clamp else t) * (d - c)
    if node.type == "MIX" and node.data_type == "RGBA" and node.blend_type == "MIX":
        return blend(arg("Factor"), arg("A"), arg("B"))
    return None


def blend(t, a, b):
    if t is None or a is None or b is None:
        return None
    t = min(1.0, max(0.0, t))
    return [x + t * (y - x) for x, y in zip(a, b)]


def constant_color(socket):
    v = evaluate(socket)
    return v if isinstance(v, list) else None


def material_info(mat):
    if mat is None:
        return {"name": "", "color": [0.6, 0.6, 0.6], "alpha": 1.0}
    color, alpha = list(mat.diffuse_color)[:3], 1.0
    if mat.use_nodes and mat.node_tree:
        for n in mat.node_tree.nodes:
            if n.type == "BSDF_PRINCIPLED":
                color = constant_color(n.inputs["Base Color"]) or color
                a = n.inputs["Alpha"]
                t = n.inputs["Transmission Weight"]
                alpha = 1.0 if a.is_linked else a.default_value
                if not t.is_linked:
                    alpha *= 1 - 0.6 * t.default_value
                strength = n.inputs["Emission Strength"]
                glow = constant_color(n.inputs["Emission Color"])
                if glow and not strength.is_linked and strength.default_value > 0:
                    k = min(1.0, strength.default_value)
                    color = [min(1.0, c + k * g) for c, g in zip(color, glow)]
                break
            if n.type == "EMISSION":
                color = constant_color(n.inputs["Color"]) or color
    return {"name": mat.name, "color": color, "alpha": alpha}


def background(scene):
    def shade(socket, depth=0):
        if not socket.is_linked or depth > 8:
            return None
        n = socket.links[0].from_node
        if n.type == "BACKGROUND":
            c, k = constant_color(n.inputs["Color"]), evaluate(n.inputs["Strength"])
            return None if c is None or k is None else [k * v for v in c]
        if n.type == "MIX_SHADER":
            return blend(evaluate(n.inputs[0]), shade(n.inputs[1], depth + 1), shade(n.inputs[2], depth + 1))
        return None

    color = None
    if scene.world and scene.world.use_nodes:
        for n in scene.world.node_tree.nodes:
            if n.type == "OUTPUT_WORLD" and n.is_active_output:
                color = shade(n.inputs["Surface"])
    return color or [0.25, 0.35, 0.5]


def match_render_visibility(scene):
    """Preview what will be rendered, not what was visible in the viewport."""
    for c in bpy.data.collections:
        c.hide_viewport = c.hide_render
    for ob in scene.objects:
        ob.hide_viewport = ob.hide_render
        try:
            ob.hide_set(False)
        except RuntimeError:
            pass  # in a collection excluded from the view layer: not rendered either


def collections_of():
    """Object name -> every collection it is in, including collections that contain those."""
    parents = {}
    for c in bpy.data.collections:
        for child in c.children:
            parents.setdefault(child.name, set()).add(c.name)

    def up(name, seen):
        for p in parents.get(name, ()):
            if p not in seen:
                seen.add(p)
                up(p, seen)
        return seen

    cache = {}

    def of(ob):
        if ob.name not in cache:
            names = set()
            for c in ob.users_collection:
                if c.name in bpy.data.collections:  # not the scene's own top collection
                    names.add(c.name)
                    up(c.name, names)
            cache[ob.name] = sorted(names)
        return cache[ob.name]
    return of


def main(out):
    scene = bpy.context.scene
    match_render_visibility(scene)
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()

    verts, index = array("f"), array("I")
    objects, materials, mat_ids = [], [], {}
    collections = collections_of()

    def mat_id(mat):
        key = mat.name_full if mat else None
        if key not in mat_ids:
            mat_ids[key] = len(materials)
            materials.append(material_info(mat))
        return mat_ids[key]

    total = max(1, len(scene.objects))
    for n, inst in enumerate(deps.object_instances):
        if n % 100 == 0:
            progress(text="Reading objects", done=min(n, total), total=total)
        ob = inst.object
        if not inst.show_self or ob.type not in {"MESH", "CURVE", "FONT", "SURFACE", "META"}:
            continue
        me = ob.to_mesh()
        if me is None:
            continue
        me.transform(inst.matrix_world)
        me.calc_loop_triangles()
        nv, nt = len(me.vertices), len(me.loop_triangles)
        if nt:
            co = array("f", bytes(12 * nv))
            me.vertices.foreach_get("co", co)
            tri = array("i", bytes(12 * nt))
            me.loop_triangles.foreach_get("vertices", tri)
            mats = array("i", bytes(4 * nt))
            me.loop_triangles.foreach_get("material_index", mats)
            base, first = len(verts) // 3, len(index)
            slots = [s.material for s in ob.material_slots] or [None]
            groups = []
            used = sorted(set(mats))
            for m in used:
                start = len(index)
                if len(used) == 1:
                    index.extend(array("I", [i + base for i in tri]))
                else:
                    for t in range(nt):
                        if mats[t] == m:
                            index.extend((tri[3 * t] + base, tri[3 * t + 1] + base, tri[3 * t + 2] + base))
                groups.append([start, len(index) - start, mat_id(slots[min(m, len(slots) - 1)])])
            verts.extend(co)
            owner = inst.parent if inst.is_instance else ob
            objects.append({
                "name": owner.name, "in": collections(owner.original),
                "start": first, "count": len(index) - first,
                "min": [min(co[k::3]) for k in range(3)],
                "max": [max(co[k::3]) for k in range(3)],
                "groups": groups,
            })
        ob.to_mesh_clear()

    if not objects:
        raise SystemExit("The scene has no renderable geometry.")
    header = json.dumps({
        "vertexCount": len(verts) // 3, "indexCount": len(index),
        "background": background(scene), "materials": materials, "objects": objects,
        "collections": sorted({c for o in objects for c in o["in"]}),
    }).encode()
    header += b" " * (-len(header) % 4)
    tmp = out + ".partial"
    with open(tmp, "wb") as f:
        f.write(b"PNC1" + struct.pack("<I", len(header)) + header)
        verts.tofile(f)
        index.tofile(f)
    os.replace(tmp, out)
    progress(text="Scene exported", done=1, total=1)


main(sys.argv[sys.argv.index("--") + 1])
