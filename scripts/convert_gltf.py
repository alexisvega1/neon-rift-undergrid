#!/usr/bin/env python3
"""Headless Blender helper: import GLTF/GLB and export single GLB."""
import bpy
import os
import sys

argv = sys.argv
argv = argv[argv.index("--") + 1:] if "--" in argv else []
if len(argv) < 2:
    print("usage: blender --background --python convert_gltf.py -- in.gltf out.glb")
    sys.exit(1)

src, dst = argv[0], argv[1]
bpy.ops.wm.read_homefile(app_template="")
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=src)
os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=dst,
    export_format="GLB",
    export_apply=True,
    export_image_format="AUTO",
)
print("EXPORTED", dst, os.path.getsize(dst))
