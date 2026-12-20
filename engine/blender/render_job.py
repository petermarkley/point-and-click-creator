"""Render the equirectangular panoramas listed in a job file.

Run by Blender:  blender -b scene.blend -P render_job.py -- job.json
job.json: {"out": dir, "width": px, "samples": n,
           "cameraProxy": name of an object to put where the camera is for each render, or "",
           "items": [{"key": str, "label": str, "position": [x, y, z],
                      "hidden": [object names], "hiddenCollections": [collection names],
                      "focus": null, or {"distance": scene units, "fstop": f-number} for focal blur,
                      "crop": null, or {"yaw", "pitch", "a", "b", "width", "height"} for a closeup}]}
A closeup renders only part of the panorama: the camera faces yaw and pitch (a compass heading and an
elevation, in radians, as in the game) and shows longitudes -a to a and latitudes -b to b round that
direction, in an image of width x height pixels, so it has the same pixels per degree across and down.
Its centre faces the middle of the crop, with up at the top, and +X is to its right unless it faces straight up or down.
Hiding a collection hides every object in it, including those in collections inside it.
Each finished panorama becomes  out/<key>/pano.jpg + meta.json. It is twice as wide as high,
its centre faces +Y, and +X is to the right of that.
A folder only gets its final name once complete, so cancelling is always safe.
"""
import json
import math
import os
import shutil
import sys
import time

import bpy
import mathutils


def progress(**kw):
    print("@@P " + json.dumps(kw), flush=True)


def setup(scene, job):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = job["samples"]
    scene.cycles.use_denoising = True
    r = scene.render
    r.resolution_x = job["width"]
    r.resolution_y = job["width"] // 2
    r.resolution_percentage = 100
    r.pixel_aspect_x = r.pixel_aspect_y = 1
    r.use_border = False
    r.film_transparent = False
    r.use_motion_blur = False
    r.use_stamp = False
    # Screen-space effects do not know that the left and right edges meet.
    r.use_compositing = False
    r.use_sequencer = False
    r.use_multiview = False
    r.use_file_extension = False
    r.use_persistent_data = True
    r.image_settings.file_format = "JPEG"
    r.image_settings.color_mode = "RGB"
    r.image_settings.quality = 93

    cam = bpy.data.cameras.new("pnc_camera")
    cam.type = "PANO"
    # depending on the Blender version this belongs to the camera or to its Cycles settings
    (cam if hasattr(cam, "panorama_type") else cam.cycles).panorama_type = "EQUIRECTANGULAR"
    cam.clip_start, cam.clip_end = 0.01, 100000
    ob = bpy.data.objects.new("pnc_camera", cam)
    scene.collection.objects.link(ob)
    ob.rotation_euler = (math.pi / 2, 0, 0)  # level, facing +Y
    scene.camera = ob
    return ob


def aim(cam, scene, job, crop):
    """Point the camera at a crop of the panorama, or at the whole of it."""
    props = cam.data if hasattr(cam.data, "latitude_min") else cam.data.cycles
    r = scene.render
    if crop:
        a, b = crop["a"], crop["b"]
        r.resolution_x, r.resolution_y = crop["width"], crop["height"]
        props.longitude_min, props.longitude_max, props.latitude_min, props.latitude_max = -a, a, -b, b
        yaw, pitch = crop["yaw"], crop["pitch"]
        # the same axes as PNC.basis in the player: f faces the view, r is to its right, u is up
        f = mathutils.Vector((math.sin(yaw) * math.cos(pitch), math.cos(yaw) * math.cos(pitch), math.sin(pitch)))
        right = mathutils.Vector((math.cos(yaw), -math.sin(yaw), 0))
        up = right.cross(f)
        # a camera looks down its -Z, with +X to its right and +Y up
        m = mathutils.Matrix(((right.x, up.x, -f.x), (right.y, up.y, -f.y), (right.z, up.z, -f.z)))
        cam.rotation_euler = m.to_euler()
    else:
        r.resolution_x, r.resolution_y = job["width"], job["width"] // 2
        props.longitude_min, props.longitude_max, props.latitude_min, props.latitude_max = -math.pi, math.pi, -math.pi / 2, math.pi / 2
        cam.rotation_euler = (math.pi / 2, 0, 0)  # level, facing +Y


def follow(proxy, location):
    """Put the proxy object where the camera is, so constraints and drivers that use it see the camera."""
    bpy.context.view_layer.update()
    here = mathutils.Vector(location)
    if proxy.parent:
        here = (proxy.parent.matrix_world @ proxy.matrix_parent_inverse).inverted() @ here
    proxy.location = here
    bpy.context.view_layer.update()


def main(path):
    with open(path) as f:
        job = json.load(f)
    scene = bpy.context.scene
    cam = setup(scene, job)
    proxy = None
    if job.get("cameraProxy"):
        proxy = bpy.data.objects.get(job["cameraProxy"])
        if proxy is None:
            raise RuntimeError('The scene has no object called "%s" to follow the camera. Check the project settings.' % job["cameraProxy"])
    originally_hidden = {o.name: o.hide_render for o in scene.objects}
    total = len(job["items"])
    for n, item in enumerate(job["items"]):
        hidden = set(item.get("hidden", []))
        for name in item.get("hiddenCollections", []):
            if name in bpy.data.collections:
                hidden.update(o.name for o in bpy.data.collections[name].all_objects)
        for o in scene.objects:
            o.hide_render = originally_hidden.get(o.name, False) or o.name in hidden
        final = os.path.join(job["out"], item["key"])
        tmp = final + ".partial"
        shutil.rmtree(tmp, ignore_errors=True)
        os.makedirs(tmp)
        began = time.time()
        progress(text="Rendering %s (%d of %d)" % (item["label"], n + 1, total), done=n, total=total, finished=n)
        cam.location = item["position"]
        crop = item.get("crop")
        aim(cam, scene, job, crop)
        focus = item.get("focus")
        cam.data.dof.use_dof = bool(focus)
        if focus:
            cam.data.dof.focus_object = None
            cam.data.dof.focus_distance = focus["distance"]
            cam.data.dof.aperture_fstop = focus["fstop"]
        if proxy:
            follow(proxy, item["position"])
        scene.render.filepath = os.path.join(tmp, "pano.jpg")
        bpy.ops.render.render(write_still=True)
        if not os.path.exists(scene.render.filepath):
            raise RuntimeError("Blender did not write " + scene.render.filepath)
        with open(os.path.join(tmp, "meta.json"), "w") as f:
            json.dump({"seconds": round(time.time() - began, 1), "width": crop["width"] if crop else job["width"],
                       "samples": job["samples"], "position": item["position"], **({"crop": crop} if crop else {})}, f)
        shutil.rmtree(final, ignore_errors=True)
        os.rename(tmp, final)
    progress(text="Rendering finished", done=total, total=total, finished=total)


main(sys.argv[sys.argv.index("--") + 1])
