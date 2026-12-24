"""
Export a Blender navigation mesh to a PaCC project.json file.

SETUP
-----

Create a mesh object to represent the game's navigation graph:

- Each vertex represents a player location (a PaCC node).
- Each edge connects two locations the player can travel between.
- Edges are bidirectional; for one-way connections, edit in PaCC later.
- The mesh must contain no faces.
- The first vertex becomes the starting node.

Vertex positions are exported in world coordinates: X and Y define the
horizontal position, and Z defines the floor height.

Add a Geometry Nodes modifier using a node group named
"point-and-click nodes". It must contain a Value node named "eye height",
whose value sets the player's eye height above the floor.

EXPORT
------

Select the navigation mesh and run this script from Blender's
Scripting workspace. The script exports its vertices, connections,
and eye-height setting to the PaCC project's project.json file.

The mesh geometry itself must be present in the underlying mesh; the
Geometry Nodes modifier is used only to retrieve the eye-height value.

This is for jump-starting your PaCC editing via Blender's more advanced
3D interface. Consider the output a draft to work from.

Written with help from ChatGPT.
"""

import bpy
import json
import math
import os
import secrets
import string


# ---------------------------------------------------------------------------
# Settings you may change
# ---------------------------------------------------------------------------

# Leave blank to use the active object. Otherwise, use the exact object name.
NODE_OBJECT_NAME = "point-and-click nodes"

# These names must match the modifier's node group and the Value node inside it.
NODE_GROUP_NAME = "point-and-click nodes"
EYE_VALUE_NODE_NAME = "eye height"

# Where to write project.json:
#   ""       = auto-detect (see below)
#   "//../"   = relative to the .blend file, for example its parent folder
#   "/path/to/game-folder" = an absolute path
#
# Auto-detection writes to the .blend's containing folder, except when the
# .blend is directly inside a folder named "env_scene_src"; then it writes to
# that folder's parent (the usual PaCC game-folder layout).
PROJECT_DIR = ""
PROJECT_FILENAME = "project.json"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


class ExportError(Exception):
    """An actionable problem with the source mesh or destination."""


def get_navigation_object():
    if NODE_OBJECT_NAME:
        obj = bpy.data.objects.get(NODE_OBJECT_NAME)
        if obj is None:
            raise ExportError('There is no object named "%s".' % NODE_OBJECT_NAME)
    else:
        obj = bpy.context.view_layer.objects.active
        if obj is None:
            raise ExportError("Select the navigation mesh and make it the active object.")

    if obj.type != "MESH":
        raise ExportError('The active object "%s" is not a mesh.' % obj.name)
    return obj


def get_eye_height(obj):
    modifiers = [
        modifier for modifier in obj.modifiers
        if modifier.type == "NODES"
        and modifier.node_group is not None
        and modifier.node_group.name == NODE_GROUP_NAME
    ]
    if len(modifiers) != 1:
        raise ExportError(
            'Expected exactly one Geometry Nodes modifier using the node group '
            '"%s" on "%s"; found %d.'
            % (NODE_GROUP_NAME, obj.name, len(modifiers))
        )

    node_tree = modifiers[0].node_group
    wanted = EYE_VALUE_NODE_NAME.casefold()
    matches = [
        node for node in node_tree.nodes
        if wanted in (node.name.strip().casefold(), node.label.strip().casefold())
    ]
    if len(matches) != 1:
        raise ExportError(
            'Expected exactly one Value node named or labeled "%s" in "%s"; found %d.'
            % (EYE_VALUE_NODE_NAME, NODE_GROUP_NAME, len(matches))
        )

    value_node = matches[0]
    value_socket = value_node.outputs.get("Value")
    if value_socket is None and len(value_node.outputs):
        value_socket = value_node.outputs[0]
    if value_socket is None or not hasattr(value_socket, "default_value"):
        raise ExportError('The Value node "%s" has no readable value output.' % value_node.name)

    eye_height = float(value_socket.default_value)
    if not math.isfinite(eye_height) or eye_height <= 0:
        raise ExportError(
            'The eye height must be a finite positive number; got %r.' % eye_height
        )

    # PaCC uses the same raw Blender coordinate units as the render positions.
    # Do not multiply by scene.unit_settings.scale_length.
    return eye_height


def make_id(prefix, used):
    alphabet = string.ascii_lowercase + string.digits
    while True:
        candidate = prefix + "".join(secrets.choice(alphabet) for _ in range(7))
        if candidate not in used:
            used.add(candidate)
            return candidate


def output_locations():
    blend_path = bpy.data.filepath
    if not blend_path:
        raise ExportError("Save the .blend file before exporting the PaCC project.")

    blend_path = os.path.realpath(bpy.path.abspath(blend_path))
    if not os.path.isfile(blend_path):
        raise ExportError("The current .blend file could not be found on disk: " + blend_path)

    if PROJECT_DIR:
        project_dir = os.path.realpath(bpy.path.abspath(PROJECT_DIR))
    else:
        blend_dir = os.path.dirname(blend_path)
        if os.path.basename(blend_dir).casefold() == "env_scene_src":
            project_dir = os.path.dirname(blend_dir)
        else:
            project_dir = blend_dir

    rel_blend = os.path.relpath(blend_path, project_dir)
    if rel_blend == os.pardir or rel_blend.startswith(os.pardir + os.sep):
        raise ExportError(
            "The .blend file must be inside the PaCC game folder. Set PROJECT_DIR "
            "to the game folder, or move/copy the .blend into it."
        )

    rel_blend = rel_blend.replace(os.sep, "/")
    project_path = os.path.join(project_dir, PROJECT_FILENAME)
    return project_dir, project_path, rel_blend


def project_template(title, blend_rel_path):
    # These are the same core defaults PaCC uses when it creates a new game.
    return {
        "format": 3,
        "rev": 0,
        "title": title,
        "blend": blend_rel_path,
        "defaultEye": 1.6,
        "quality": {
            "draft": {"width": 2048, "samples": 8},
            "final": {"width": 4096, "samples": 32},
        },
        "start": None,
        "nodes": [],
        "variables": [],
        "rules": [],
        "ending": "The end",
    }


def load_or_create_project(project_path, blend_rel_path):
    scene_title = os.path.splitext(os.path.basename(bpy.data.filepath))[0]
    scene_title = scene_title.replace("_", " ").replace("-", " ").title()

    if os.path.exists(project_path):
        try:
            with open(project_path, "r", encoding="utf-8") as file:
                project = json.load(file)
        except (OSError, json.JSONDecodeError) as exc:
            raise ExportError("Could not read the existing project.json: %s" % exc)

        if not isinstance(project, dict) or project.get("format") != 3:
            raise ExportError(
                "The existing project.json is not a PaCC format-3 project. "
                "Move it aside or choose another output folder."
            )
        if project.get("nodes"):
            raise ExportError(
                "The destination project.json already contains nodes. To avoid "
                "silently discarding existing game work, this exporter will not "
                "replace it. Choose a new game folder or move that file aside."
            )
    else:
        project = project_template(scene_title, blend_rel_path)

    # Keep existing project settings/media when exporting into a fresh PaCC game
    # folder, but ensure the core format-3 fields exist.
    project.setdefault("format", 3)
    project.setdefault("rev", 0)
    project.setdefault("title", scene_title)
    project["blend"] = blend_rel_path
    project["defaultEye"] = 1.6  # replaced with the Geometry Nodes value below
    project.setdefault("quality", {
        "draft": {"width": 2048, "samples": 8},
        "final": {"width": 4096, "samples": 32},
    })
    project.setdefault("variables", [])
    project.setdefault("rules", [])
    project.setdefault("ending", "The end")
    return project


def write_json_atomic(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    temporary_path = path + ".partial"
    try:
        with open(temporary_path, "w", encoding="utf-8", newline="\n") as file:
            json.dump(data, file, indent=1, ensure_ascii=False, allow_nan=False)
            file.write("\n")
        os.replace(temporary_path, path)
    finally:
        if os.path.exists(temporary_path):
            os.remove(temporary_path)


# ---------------------------------------------------------------------------
# Export
# ---------------------------------------------------------------------------


def main():
    obj = get_navigation_object()
    mesh = obj.data  # deliberately use the base mesh, not evaluated GN geometry

    if len(mesh.polygons):
        raise ExportError(
            'The navigation mesh "%s" has %d face(s). It should contain only '
            "vertices and edges." % (obj.name, len(mesh.polygons))
        )
    if len(mesh.vertices) == 0:
        raise ExportError("The navigation mesh has no vertices.")

    eye_height = get_eye_height(obj)
    project_dir, project_path, blend_rel_path = output_locations()

    # The world matrix is identity in the described setup. Applying it here also
    # keeps coordinates correct should the object later be moved or transformed.
    world_positions = []
    for vertex in mesh.vertices:
        world = obj.matrix_world @ vertex.co
        xyz = (float(world.x), float(world.y), float(world.z))
        if not all(math.isfinite(value) for value in xyz):
            raise ExportError("Vertex %d has a non-finite world coordinate." % vertex.index)
        world_positions.append(xyz)

    # Each Blender edge is a bidirectional PaCC connection.
    adjacency = [set() for _ in mesh.vertices]
    for edge in mesh.edges:
        a, b = (int(i) for i in edge.vertices)
        if a == b:
            raise ExportError("The navigation mesh contains a self-connected edge at vertex %d." % a)
        adjacency[a].add(b)
        adjacency[b].add(a)

    used_ids = set()
    node_ids = [make_id("n", used_ids) for _ in mesh.vertices]

    nodes = []
    for index, (x, y, floor) in enumerate(world_positions):
        zones = []
        for destination in sorted(adjacency[index]):
            destination_id = node_ids[destination]
            zones.append({
                "id": make_id("z", used_ids),
                "shape": {"toward": destination_id},
                "actions": [{"when": [], "set": [], "go": destination_id}],
            })

        nodes.append({
            "id": node_ids[index],
            "name": "Node %d" % (index + 1),
            "x": x,
            "y": y,
            "floor": floor,
            "eye": eye_height,
            "zones": zones,
        })

    project = load_or_create_project(project_path, blend_rel_path)
    project["blend"] = blend_rel_path
    project["defaultEye"] = eye_height
    project["nodes"] = nodes
    project["start"] = {"node": node_ids[0], "yaw": 0, "pitch": 0}

    write_json_atomic(project_path, project)

    edge_count = len(mesh.edges)
    print("\nPaCC navigation export complete")
    print("  Mesh:       %s" % obj.name)
    print("  Nodes:      %d" % len(nodes))
    print("  Edges:      %d (exported as %d directed connections)" % (edge_count, edge_count * 2))
    print("  Eye height: %g Blender scene units" % eye_height)
    print("  Start:      %s (first mesh vertex)" % node_ids[0])
    print("  Scene:      %s" % blend_rel_path)
    print("  Project:    %s" % project_path)
    print("\nOpen the PaCC game folder containing this project.json in PaCC.")


try:
    main()
except ExportError as error:
    print("\nPaCC export failed: %s\n" % error)
    raise
