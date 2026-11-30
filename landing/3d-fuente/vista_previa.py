"""Renders a bouquet GLB from the front, three quarters and the back with headless Blender, for a quality check.

    python vista_previa.py <model.glb> <output.png>
"""
import os
import subprocess
import sys
import tempfile

BLENDER = r'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe'

SCRIPT = r'''
import bpy, sys, math
from mathutils import Vector
argv = sys.argv[sys.argv.index("--") + 1:]
source, target = argv[0], argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
corners = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
center = sum(corners, Vector()) / len(corners)
size = max(max(c[i] for c in corners) - min(c[i] for c in corners) for i in range(3))
scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
scene.render.resolution_x = int(__import__("os").environ.get("PREVIA_PX", "512"))
scene.render.resolution_y = int(__import__("os").environ.get("PREVIA_PX", "512"))
scene.render.film_transparent = False
world = bpy.data.worlds.new("w"); scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.96, 0.94, 0.91, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 1.2
light = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); scene.collection.objects.link(light)
light.rotation_euler = (math.radians(50), 0, math.radians(30)); light.data.energy = 3
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); scene.collection.objects.link(cam); scene.camera = cam
import os
base, ext = os.path.splitext(target)
for i, angle in enumerate((0, 45, 180)):
    a = math.radians(angle)
    dist = size * 1.9
    cam.location = center + Vector((math.sin(a) * dist, -math.cos(a) * dist, size * 0.15))
    direction = center - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = f"{base}_{i}{ext}"
    bpy.ops.render.render(write_still=True)
print("RENDER_OK")
'''


def main():
    with tempfile.NamedTemporaryFile('w', suffix='.py', delete=False, encoding='utf-8') as handle:
        handle.write(SCRIPT)
        script = handle.name
    try:
        result = subprocess.run([BLENDER, '-b', '--factory-startup', '-P', script, '--', sys.argv[1], sys.argv[2]],
                                capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=900)
    finally:
        os.unlink(script)
    print('RENDER_OK' if 'RENDER_OK' in result.stdout else result.stderr[-1500:])


if __name__ == '__main__':
    main()
