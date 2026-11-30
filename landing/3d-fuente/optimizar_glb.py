"""Shrinks a TRELLIS bouquet model for the web with headless Blender: fewer triangles, smaller textures, WebP images.

    python optimizar_glb.py <input.glb> <output.glb> [ratio=0.35] [texture=1024]

Based on the hub's preparar_malla.py, with WebP textures (EXT_texture_webp, supported by <model-viewer>) and a
uniform scale so every bouquet is the same height in the viewer.
"""
import os
import subprocess
import sys
import tempfile

BLENDER = r'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe'

SCRIPT = r'''
import bpy, sys
from mathutils import Vector
argv = sys.argv[sys.argv.index("--") + 1:]
source, target, ratio, tex_max = argv[0], argv[1], float(argv[2]), int(argv[3])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
before = sum(len(o.data.polygons) for o in meshes)
for o in meshes:
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    mod = o.modifiers.new("dec", "DECIMATE")
    mod.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=mod.name)
after = sum(len(o.data.polygons) for o in meshes)
for img in bpy.data.images:
    w, h = img.size
    if max(w, h) > tex_max:
        scale = tex_max / max(w, h)
        img.scale(max(1, int(w * scale)), max(1, int(h * scale)))
# Same height for every bouquet: 1 unit tall, standing on the floor, centered.
corners = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
low = Vector((min(c.x for c in corners), min(c.y for c in corners), min(c.z for c in corners)))
high = Vector((max(c.x for c in corners), max(c.y for c in corners), max(c.z for c in corners)))
height = max(high.z - low.z, 1e-6)
center = (low + high) / 2
for o in meshes:
    o.location -= Vector((center.x, center.y, low.z))
    o.scale *= 1.0 / height
    o.location *= 1.0 / height
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
bpy.ops.export_scene.gltf(filepath=target, export_format="GLB", export_image_format="WEBP", export_image_quality=80)
print("POLIGONOS %d -> %d" % (before, after))
print("EXPORT_OK")
'''


def main():
    source, target = sys.argv[1], sys.argv[2]
    ratio = sys.argv[3] if len(sys.argv) > 3 else '0.35'
    texture = sys.argv[4] if len(sys.argv) > 4 else '1024'
    with tempfile.NamedTemporaryFile('w', suffix='.py', delete=False, encoding='utf-8') as handle:
        handle.write(SCRIPT)
        script = handle.name
    try:
        result = subprocess.run([BLENDER, '-b', '--factory-startup', '-P', script, '--', source, target, ratio, texture],
                                capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=900)
    finally:
        os.unlink(script)
    lines = [line for line in (result.stdout + result.stderr).splitlines() if line.startswith(('POLIGONOS', 'EXPORT_OK', 'Error', 'Traceback'))]
    print('\n'.join(lines))
    if 'EXPORT_OK' not in result.stdout:
        print(result.stderr[-2000:])
        sys.exit(1)
    print(f'{os.path.getsize(target) / 1024 / 1024:.1f} MB -> {target}')


if __name__ == '__main__':
    main()
