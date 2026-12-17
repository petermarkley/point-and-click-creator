"""Make the simple scene a new game starts with, for the author to change or replace.

Run by Blender:  blender --factory-startup -b -P new_scene.py -- scene.blend
"""
import math
import sys

import bpy


def material(name, color):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    m.diffuse_color = (*color, 1)
    return m


def add(name, make, color, scale=(1, 1, 1), **where):
    make(**where)
    ob = bpy.context.object
    ob.name = ob.data.name = name
    ob.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(material(name, color))


def main(path):
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    mesh = bpy.ops.mesh
    add("Ground", mesh.primitive_plane_add, (0.16, 0.3, 0.1), size=30)
    add("Block", mesh.primitive_cube_add, (0.5, 0.2, 0.12), (1.5, 1.5, 2.2), size=1, location=(-3, 4, 1.1))
    add("Pillar", mesh.primitive_cylinder_add, (0.6, 0.56, 0.45), radius=0.45, depth=3, location=(3, 4, 1.5))
    add("Ball", mesh.primitive_uv_sphere_add, (0.1, 0.25, 0.6), radius=0.7, location=(0.5, 7, 0.7))

    bpy.ops.object.light_add(type="SUN", location=(0, 0, 8), rotation=(math.radians(50), 0, math.radians(35)))
    bpy.context.object.name = "Sun"
    bpy.context.object.data.energy = 3

    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("Sky")
    scene.world.use_nodes = True
    sky = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
    sky.inputs["Color"].default_value = (0.35, 0.52, 0.8, 1)
    scene.render.engine = "CYCLES"  # so Blender's Rendered view looks like the game will
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.wm.save_as_mainfile(filepath=path)


main(sys.argv[sys.argv.index("--") + 1])
