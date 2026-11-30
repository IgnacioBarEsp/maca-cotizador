"""Version 2 of the bouquet model for the web, from the raw TRELLIS output, with headless Blender.

    python optimizar_glb_v2.py <raw.glb> <output.glb> [--rot rx,ry,rz] [--ratio 0.7] [--color 2048] [--other 1024]

Compared with version 1 (41k triangles and 1024 px textures):
- keeps more of the mesh (70 % of TRELLIS's 120k faces) so petals and paper folds are less blobby;
- the base color texture stays at 2048 px, where ribbon text and petal detail live; normal and occlusion maps at 1024;
- Draco compresses the mesh, so the file stays close to version 1;
- an optional rotation (degrees, XYZ) stands a tilted bouquet upright before normalizing;
- every bouquet ends 1 unit tall, centered on X and Y, with its base on the floor, so all of them share one pose.
"""
import os
import subprocess
import sys
import tempfile

BLENDER = r'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe'

SCRIPT = r'''
import bpy, sys, math
from mathutils import Vector, Euler
argv = sys.argv[sys.argv.index("--") + 1:]
source, target = argv[0], argv[1]
rx, ry, rz = (float(v) for v in argv[2].split(","))
ratio, color_max, other_max = float(argv[3]), int(argv[4]), int(argv[5])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
before = sum(len(o.data.polygons) for o in meshes)
for o in meshes:
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    if ratio < 0.999:
        mod = o.modifiers.new("dec", "DECIMATE")
        mod.ratio = ratio
        bpy.ops.object.modifier_apply(modifier=mod.name)
after = sum(len(o.data.polygons) for o in meshes)
# Base color images keep more resolution than normal and occlusion maps.
color_images = set()
for mat in bpy.data.materials:
    if not mat.use_nodes:
        continue
    for node in mat.node_tree.nodes:
        if node.type == "BSDF_PRINCIPLED":
            for link in node.inputs["Base Color"].links:
                if link.from_node.type == "TEX_IMAGE" and link.from_node.image:
                    color_images.add(link.from_node.image.name)
for img in bpy.data.images:
    w, h = img.size
    limit = color_max if img.name in color_images else other_max
    if max(w, h) > limit:
        scale = limit / max(w, h)
        img.scale(max(1, int(w * scale)), max(1, int(h * scale)))
# Stand the bouquet upright: rotate every mesh around the world origin.
rotation = Euler((math.radians(rx), math.radians(ry), math.radians(rz)), "XYZ").to_matrix().to_4x4()
for o in meshes:
    o.matrix_world = rotation @ o.matrix_world
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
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
bpy.ops.export_scene.gltf(filepath=target, export_format="GLB", export_image_format="WEBP", export_image_quality=85,
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)
print("POLIGONOS %d -> %d" % (before, after))
print("TEXTURAS_COLOR %s" % sorted(color_images))
print("EXPORT_OK")
'''


def main():
    args = sys.argv[1:]
    source, target = args[0], args[1]
    options = {'--rot': '0,0,0', '--ratio': '0.7', '--color': '2048', '--other': '1024'}
    for index in range(2, len(args) - 1, 2):
        options[args[index]] = args[index + 1]
    with tempfile.NamedTemporaryFile('w', suffix='.py', delete=False, encoding='utf-8') as handle:
        handle.write(SCRIPT)
        script = handle.name
    try:
        result = subprocess.run([BLENDER, '-b', '--factory-startup', '-P', script, '--', source, target,
                                 options['--rot'], options['--ratio'], options['--color'], options['--other']],
                                capture_output=True, text=True, encoding='utf-8', errors='replace')
    finally:
        os.unlink(script)
    lines = [line for line in result.stdout.splitlines() if line.startswith(('POLIGONOS', 'TEXTURAS', 'EXPORT_OK'))]
    print('\n'.join(lines))
    if 'EXPORT_OK' not in result.stdout:
        print(result.stdout[-1500:], result.stderr[-1500:])
        sys.exit(1)
    print(f'{os.path.getsize(target) / 1024 / 1024:.2f} MB')


if __name__ == '__main__':
    main()
