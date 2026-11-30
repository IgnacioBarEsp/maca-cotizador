"""Projects the real bouquet photo onto the front of its TRELLIS model and bakes it into the color texture.

    python proyectar_foto.py <raw.glb> <photo.png with alpha> <output.glb>

TRELLIS rebuilds the bouquet from one photo but redraws its texture, so ribbon text and small petals come out
smudged. Seen from the front, the model should look like the photo itself. The script:
1. fits the photo's alpha box to the model's front silhouette (an orthographic view from -Y, the TRELLIS front);
2. marks each vertex that faces the front and that a ray toward the viewer does not hit the model again;
3. blends the photo over the original texture by that mark, with a soft edge so there is no seam;
4. bakes the blend into the model's own UV texture (Cycles, CPU), so sides and back keep TRELLIS's texture.
"""
import os
import subprocess
import sys
import tempfile

BLENDER = r'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe'

SCRIPT = r'''
import bpy, sys, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
argv = sys.argv[sys.argv.index("--") + 1:]
source, photo_path, target = argv[0], argv[1], argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
assert len(meshes) == 1, "se esperaba una malla"
obj = meshes[0]
mesh = obj.data
mw = obj.matrix_world

photo = bpy.data.images.load(photo_path)
pw, ph = photo.size
pixels = list(photo.pixels)
# Alpha box of the photo (rows counted from the top).
alpha_rows = [y for y in range(ph) if any(pixels[(y * pw + x) * 4 + 3] > 0.5 for x in range(0, pw, 4))]
alpha_cols = [x for x in range(pw) if any(pixels[(y * pw + x) * 4 + 3] > 0.5 for y in range(0, ph, 4))]
top_row_from_bottom, bottom_row_from_bottom = max(alpha_rows), min(alpha_rows)
left_col, right_col = min(alpha_cols), max(alpha_cols)

world = [mw @ v.co for v in mesh.vertices]
xmin, xmax = min(p.x for p in world), max(p.x for p in world)
zmin, zmax = min(p.z for p in world), max(p.z for p in world)
sx = (right_col - left_col) / max(xmax - xmin, 1e-6)
sz = (top_row_from_bottom - bottom_row_from_bottom) / max(zmax - zmin, 1e-6)
print("ESCALAS %.1f %.1f" % (sx, sz))

def photo_uv(p):
    u = (left_col + (p.x - xmin) * sx) / pw
    v = (bottom_row_from_bottom + (p.z - zmin) * sz) / ph
    return u, v

# Visibility from the front: facing the viewer (-Y) and not hidden behind another part of the bouquet.
bvh = BVHTree.FromPolygons(world, [list(p.vertices) for p in mesh.polygons])
view = Vector((0, -1, 0))
normal_world = mw.to_3x3().inverted().transposed()
weights = []
span = (xmax - xmin + zmax - zmin) / 2
for v, p in zip(mesh.vertices, world):
    n = (normal_world @ v.normal).normalized()
    facing = n.dot(view)
    w = min(max((facing - 0.15) / 0.45, 0.0), 1.0)
    if w > 0:
        hit = bvh.ray_cast(p + view * span * 0.004, view, span * 4)
        if hit[0] is not None:
            w = 0.0
    weights.append(w)
print("VISIBLES %d de %d" % (sum(1 for w in weights if w > 0.5), len(weights)))

color = mesh.color_attributes.new("frente", "FLOAT_COLOR", "POINT")
for i, w in enumerate(weights):
    color.data[i].color = (w, w, w, 1.0)
proj = mesh.uv_layers.new(name="foto")
for loop in mesh.loops:
    proj.data[loop.index].uv = photo_uv(world[loop.vertex_index])
base_uv = mesh.uv_layers[0].name

mat = obj.active_material
nodes, links = mat.node_tree.nodes, mat.node_tree.links
bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
base_tex = bsdf.inputs["Base Color"].links[0].from_node
size = max(base_tex.image.size)

uv_base = nodes.new("ShaderNodeUVMap"); uv_base.uv_map = base_uv
links.new(uv_base.outputs["UV"], base_tex.inputs["Vector"])
uv_photo = nodes.new("ShaderNodeUVMap"); uv_photo.uv_map = "foto"
photo_tex = nodes.new("ShaderNodeTexImage"); photo_tex.image = photo; photo_tex.extension = "CLIP"
links.new(uv_photo.outputs["UV"], photo_tex.inputs["Vector"])
weight = nodes.new("ShaderNodeVertexColor"); weight.layer_name = "frente"
factor = nodes.new("ShaderNodeMath"); factor.operation = "MULTIPLY"
links.new(weight.outputs["Color"], factor.inputs[0]); links.new(photo_tex.outputs["Alpha"], factor.inputs[1])
mix = nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
links.new(factor.outputs[0], mix.inputs["Factor"])
links.new(base_tex.outputs["Color"], mix.inputs[6]); links.new(photo_tex.outputs["Color"], mix.inputs[7])
emit = nodes.new("ShaderNodeEmission")
links.new(mix.outputs[2], emit.inputs["Color"])
out = next(n for n in nodes if n.type == "OUTPUT_MATERIAL")
original_surface = out.inputs["Surface"].links[0].from_socket
links.new(emit.outputs["Emission"], out.inputs["Surface"])

baked = bpy.data.images.new("color_con_foto", size, size, alpha=False)
bake_node = nodes.new("ShaderNodeTexImage"); bake_node.image = baked
nodes.active = bake_node
mesh.uv_layers.active = mesh.uv_layers[base_uv]
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 1
bpy.context.view_layer.objects.active = obj; obj.select_set(True)
bpy.ops.object.bake(type="EMIT", margin=8, use_clear=True)

# Restore the original material with the baked color.
links.new(original_surface, out.inputs["Surface"])
base_tex.image = baked
baked.pack()
for n in (uv_photo, photo_tex, weight, factor, mix, emit, bake_node):
    nodes.remove(n)
mesh.uv_layers.remove(mesh.uv_layers["foto"])
mesh.color_attributes.remove(mesh.color_attributes["frente"])
bpy.ops.export_scene.gltf(filepath=target, export_format="GLB", export_image_format="AUTO")
print("EXPORT_OK")
'''


def main():
    source, photo, target = sys.argv[1], sys.argv[2], sys.argv[3]
    with tempfile.NamedTemporaryFile('w', suffix='.py', delete=False, encoding='utf-8') as handle:
        handle.write(SCRIPT)
        script = handle.name
    try:
        result = subprocess.run([BLENDER, '-b', '--factory-startup', '-P', script, '--', source, photo, target],
                                capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=3600)
    finally:
        os.unlink(script)
    lines = [line for line in result.stdout.splitlines() if line.startswith(('ESCALAS', 'VISIBLES', 'EXPORT_OK'))]
    print('\n'.join(lines))
    if 'EXPORT_OK' not in result.stdout:
        print(result.stdout[-2500:], result.stderr[-1500:])
        sys.exit(1)


if __name__ == '__main__':
    main()
