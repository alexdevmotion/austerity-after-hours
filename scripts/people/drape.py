"""Hang garments on a body. Called by drape.ts with a folder of raw meshes."""

import json
import sys
import time
from pathlib import Path

import bpy
import numpy as np

folder = Path(sys.argv[1])
job = json.loads((folder / "job.json").read_text())
cut = job["cut"]
FRAMES = 30
start = time.time()


def build(name, points, faces):
    # The game is Y up, Blender is Z up.
    points = points[:, [0, 2, 1]] * [1, -1, 1]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points.tolist(), [], faces.tolist())
    mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
    thing = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(thing)
    return thing


def read(stem):
    points = np.fromfile(folder / f"{stem}.p", np.float32).reshape(-1, 3)
    return points, np.fromfile(folder / f"{stem}.i", np.uint32).reshape(-1, 3)


def solid(thing, outer):
    thing.modifiers.new("Collision", "COLLISION")
    thing.collision.thickness_outer = outer
    thing.collision.thickness_inner = 0.02
    thing.collision.cloth_friction = 12
    thing.collision.damping = 0.6


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, FRAMES
BODY = read("body")
worn = []


def near(points, faces, low, high):
    """Only the part of a collider the sheet can touch."""
    y = points[faces, 1]
    faces = faces[(y.max(1) > low - 0.04) & (y.min(1) < high + 0.02)]
    used, faces = np.unique(faces, return_inverse=True)
    return points[used], faces.reshape(-1, 3)

for n, sheet in enumerate(job["sheets"]):
    points, faces = read(n)
    y = points[:, 1]
    layers = [(BODY, 0.004), *((w, 0.003) for w in worn)]
    under = [near(*w, y.min(), y.max()) for w, _ in layers]
    held = [build(f"under{k}", *u) for k, u in enumerate(under) if len(u[1])]
    for k, thing in enumerate(held):
        solid(thing, 0.003 if k else 0.004)
    thing = build(f"sheet{n}", points, faces)
    # Collars and waistbands are stiffened and stay where they were sewn.
    band = 0.03 if sheet["upper"] else 0.045
    hold = np.clip((y - (y.max() - band)) / (band * 0.5), 0, 1)
    if (folder / f"{n}.h").exists():
        hold = np.fromfile(folder / f"{n}.h", np.float32)
    pins = thing.vertex_groups.new(name="pin")
    for value in np.unique(np.round(hold, 2)):
        if value > 0:
            pins.add(np.flatnonzero(np.round(hold, 2) == value).tolist(), float(value), "REPLACE")
    cloth = thing.modifiers.new("Cloth", "CLOTH")
    s = cloth.settings
    s.quality = 5
    s.mass = 0.25
    s.tension_stiffness = s.compression_stiffness = 18
    s.shear_stiffness = 6
    s.bending_model = "ANGULAR"
    s.bending_stiffness = cut["stiff"] if sheet["upper"] else cut["stiff"] * 0.7
    s.tension_damping = s.compression_damping = 12
    s.air_damping = 2.5
    s.vertex_group_mass = "pin"
    s.pin_stiffness = 2
    # Negative shrinkage is extra cloth. Trousers get theirs at the ankle.
    s.shrink_min = -(cut["ease"] if sheet["upper"] else cut["slack"])
    s.shrink_max = s.shrink_min
    c = cloth.collision_settings
    c.collision_quality = 2
    c.distance_min = 0.004
    c.use_self_collision = False
    cloth.point_cache.frame_start, cloth.point_cache.frame_end = 1, FRAMES
    for frame in range(1, FRAMES + 1):
        scene.frame_set(frame)
    view = thing.evaluated_get(bpy.context.evaluated_depsgraph_get())
    out = np.empty(len(points) * 3, np.float32)
    view.data.vertices.foreach_get("co", out)
    out = out.reshape(-1, 3)
    # A stray corner that shot off keeps its pattern.
    lost = np.linalg.norm(out - points[:, [0, 2, 1]] * [1, -1, 1], axis=1) > 0.16
    settled = (out * [1, -1, 1])[:, [0, 2, 1]].astype(np.float32)
    settled[lost] = points[lost]
    settled.tofile(folder / f"{n}.o")
    print(f"sheet {n} {len(points)} points, moved {np.abs(settled - points).max():.3f} m, {lost.sum()} lost, {time.time() - start:.0f} s")
    worn.append((settled, faces))
    for old in [thing, *held]:
        bpy.data.objects.remove(old)
