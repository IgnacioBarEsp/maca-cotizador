"""Repairs the dark "holes" TRELLIS leaves on the sides and back of a thin bouquet, with headless Blender.

    python reparar_huecos.py <projected.glb> <output.glb> [--fuerza 1.0]

TRELLIS builds some bouquets (Gerbera corazón, Gerberas redondo) as a thin sheet: a front and a back with no side wall.
Turning them, the inside of the paper shows dark wine or gray and reads as a hole (Ignacio, 6 Dec 2026). Two things
make it dark: the color TRELLIS invents there, and its baked occlusion, which sees the two close faces of the sheet as a
deep cavity (median 0.41 outside the photo against 0.86 on the front, Gerberas redondo). This step runs between
proyectar_foto.py and optimizar_glb_v2.py:
1. marks what the front photo covers, with the same visibility test as proyectar_foto.py, and bakes the mark to the
   model's UV texture;
2. outside the photo, texels darker than the wrapping paper, in its hue or gray and not bright saturated petals, are
   lifted to the paper color, keeping part of their shading so folds still read;
3. outside the photo, the occlusion keeps only 30 % of its shadow;
4. the material stays visible from both sides.
The front photo, the flowers and the mesh do not change.
"""
import os
import subprocess
import sys
import tempfile

BLENDER = r'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe'

SCRIPT = r'''
import bpy, sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
argv = sys.argv[sys.argv.index("--") + 1:]
source, target, strength = argv[0], argv[1], float(argv[2])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
assert len(meshes) == 1, "se esperaba una malla"
obj = meshes[0]
mesh, mw = obj.data, obj.matrix_world

# 1. What the front photo covers (same test as proyectar_foto.py), as a vertex mark.
world = [mw @ v.co for v in mesh.vertices]
xs, zs = [p.x for p in world], [p.z for p in world]
span = (max(xs) - min(xs) + max(zs) - min(zs)) / 2
bvh = BVHTree.FromPolygons(world, [list(p.vertices) for p in mesh.polygons])
view = Vector((0, -1, 0))
normal_world = mw.to_3x3().inverted().transposed()
mark = mesh.color_attributes.new("frente", "FLOAT_COLOR", "POINT")
for i, (v, p) in enumerate(zip(mesh.vertices, world)):
    w = min(max(((normal_world @ v.normal).normalized().dot(view) - 0.15) / 0.45, 0.0), 1.0)
    if w > 0 and bvh.ray_cast(p + view * span * 0.004, view, span * 4)[0] is not None:
        w = 0.0
    mark.data[i].color = (w, w, w, 1.0)

mat = obj.active_material
nodes, links = mat.node_tree.nodes, mat.node_tree.links
bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
base_tex = bsdf.inputs["Base Color"].links[0].from_node
image = base_tex.image
W, H = image.size

# Bake the mark into texture space, so each texel knows whether the photo covers it.
mask_img = bpy.data.images.new("mascara_frente", W, H, alpha=False, float_buffer=True)
mask_img.colorspace_settings.name = "Non-Color"
vcol = nodes.new("ShaderNodeVertexColor"); vcol.layer_name = "frente"
emit = nodes.new("ShaderNodeEmission"); links.new(vcol.outputs["Color"], emit.inputs["Color"])
out = next(n for n in nodes if n.type == "OUTPUT_MATERIAL")
original_surface = out.inputs["Surface"].links[0].from_socket
links.new(emit.outputs["Emission"], out.inputs["Surface"])
bake_node = nodes.new("ShaderNodeTexImage"); bake_node.image = mask_img
nodes.active = bake_node
scene = bpy.context.scene
scene.render.engine = "CYCLES"; scene.cycles.device = "CPU"; scene.cycles.samples = 1
bpy.context.view_layer.objects.active = obj; obj.select_set(True)
bpy.ops.object.bake(type="EMIT", margin=8, use_clear=True)
links.new(original_surface, out.inputs["Surface"])
for n in (vcol, emit, bake_node):
    nodes.remove(n)
front = np.array(mask_img.pixels[:], dtype=np.float32).reshape(H, W, 4)[..., 0]

# 2. Lift the dark inside of the paper to the paper color.
px = np.array(image.pixels[:], dtype=np.float32).reshape(H, W, 4)
rgb = px[..., :3]
mx, mn = rgb.max(-1), rgb.min(-1)
V = mx
S = np.where(mx > 1e-6, (mx - mn) / np.maximum(mx, 1e-6), 0)
d = np.maximum(mx - mn, 1e-6)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
Hh = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
Hh = np.where(mx - mn < 1e-6, 0, Hh)
outside = front < 0.5
pale = outside & (V > 0.3) & (S > 0.05) & (S < 0.45)
ang = Hh[pale] * 2 * np.pi
Hp = (np.arctan2(np.sin(ang).mean(), np.cos(ang).mean()) / (2 * np.pi)) % 1
Sp, Vp = float(np.median(S[pale])), float(np.median(V[pale]))
dist = np.abs(Hh - Hp); dist = np.minimum(dist, 1 - dist)
in_hue = np.maximum(np.clip((0.12 - dist) / 0.05, 0, 1), np.clip((0.16 - S) / 0.08, 0, 1))
dark = np.clip((0.95 * Vp - V) / (0.45 * Vp), 0, 1)
petal = np.clip((S - 0.55) / 0.15, 0, 1) * np.clip((V - 0.35) / 0.15, 0, 1)
k = (1 - front) * in_hue * dark * (1 - petal) * strength
for _ in range(2):  # a small blur, so the lift has no hard edge
    k = (k + np.roll(k, 1, 0) + np.roll(k, -1, 0) + np.roll(k, 1, 1) + np.roll(k, -1, 1)) / 5
k = np.clip(k, 0, 1)[..., None]
Vn = Vp * (0.86 + 0.14 * np.clip(V / (0.95 * Vp), 0, 1))
Sn = 0.3 * S + 0.7 * Sp
i = np.floor(Hp * 6) % 6; f = Hp * 6 - np.floor(Hp * 6)
p_, q_, t_ = Vn * (1 - Sn), Vn * (1 - f * Sn), Vn * (1 - (1 - f) * Sn)
table = {0: (Vn, t_, p_), 1: (q_, Vn, p_), 2: (p_, Vn, t_), 3: (p_, q_, Vn), 4: (t_, p_, Vn), 5: (Vn, p_, q_)}
paper = np.stack(table[int(i)], -1)
px[..., :3] = rgb * (1 - k) + paper * k
image.pixels.foreach_set(px.ravel())
image.update(); image.pack()
changed = float(((k[..., 0] > 0.05) & (V > 0.02)).mean() * 100)

# 3. The occlusion (R of the occlusion-roughness-metal map) keeps 30 % of its shadow outside the photo.
orm_node = bsdf.inputs["Metallic"].links[0].from_node.inputs[0].links[0].from_node
orm = orm_node.image
OW, OH = orm.size
ys = np.minimum((np.arange(OH) + 0.5) * H / OH, H - 1).astype(int)
xs_ = np.minimum((np.arange(OW) + 0.5) * W / OW, W - 1).astype(int)
outside_o = 1 - front[np.ix_(ys, xs_)]
op = np.array(orm.pixels[:], dtype=np.float32).reshape(OH, OW, 4)
ao_before = float(np.median(op[..., 0][outside_o > 0.5]))
op[..., 0] = op[..., 0] + (1 - op[..., 0]) * 0.7 * outside_o * strength
orm.pixels.foreach_set(op.ravel())
orm.update(); orm.pack()
print("OCLUSION_FUERA %.2f -> %.2f" % (ao_before, float(np.median(op[..., 0][outside_o > 0.5]))))
print("PAPEL HSV %.3f %.3f %.3f" % (Hp, Sp, Vp))
print("TEXELES_AJUSTADOS %.1f%%" % changed)

# 4. Both sides, and export like proyectar_foto.py does.
mat.use_backface_culling = False
mesh.color_attributes.remove(mesh.color_attributes["frente"])
bpy.ops.export_scene.gltf(filepath=target, export_format="GLB", export_image_format="AUTO")
print("EXPORT_OK")
'''


def main():
    args = sys.argv[1:]
    if len(args) < 2:
        print(__doc__)
        sys.exit(1)
    source, target = args[0], args[1]
    strength = args[args.index('--fuerza') + 1] if '--fuerza' in args else '1.0'
    with tempfile.NamedTemporaryFile('w', suffix='.py', delete=False, encoding='utf-8') as handle:
        handle.write(SCRIPT)
        script = handle.name
    try:
        result = subprocess.run([BLENDER, '-b', '--factory-startup', '-P', script, '--', source, target, strength],
                                capture_output=True, text=True, encoding='utf-8', errors='replace')
    finally:
        os.unlink(script)
    lines = [l for l in result.stdout.splitlines() if l.startswith(('PAPEL', 'TEXELES', 'OCLUSION', 'EXPORT_OK', 'Error'))]
    print('\n'.join(lines))
    if 'EXPORT_OK' not in result.stdout:
        print(result.stdout[-2000:], result.stderr[-2000:])
        sys.exit(1)


if __name__ == '__main__':
    main()
