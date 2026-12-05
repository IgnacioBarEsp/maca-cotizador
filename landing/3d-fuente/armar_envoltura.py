"""Experiment of 28 Nov 2026 (version 3), discarded: not part of the default 3D process. The modeled paper
looked fake next to the photographic front.

Models the wrapping paper of a bouquet in Blender: back and base, so every bouquet stands like Favorito.

    python armar_envoltura.py <projected.glb> <photo.png with alpha> <output.glb> [--cono 0.0] [--pliegues 10]

The front of the bouquet (flowers with the real photo projected) stays as TRELLIS rebuilt it. What a single photo
cannot show, the back and the base, is modeled instead of guessed:
1. the paper shell: the convex hull of the bouquet (plus an optional cone of paper down to a base, --cono = extra
   height as a fraction of the head), keeping only the faces that look backwards or sideways, so the front is never
   covered; subdivided and gently pleated like folded wrapping paper, and pushed 1 % outwards so it encloses the
   rebuilt back instead of cutting through it;
2. its color: the median color of the paper ring in the real photo (the outer band of the bouquet's silhouette);
3. its texture: a soft paper grain drawn here (no external images), mapped around the vertical axis.
"""
import os
import subprocess
import sys
import tempfile

BLENDER = r'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe'

SCRIPT = r'''
import bpy, bmesh, sys, math, random
from mathutils import Vector
argv = sys.argv[sys.argv.index("--") + 1:]
source, photo_path, target, cone_extra, pleats, paper_png = argv[0], argv[1], argv[2], float(argv[3]), int(argv[4]), argv[5]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
obj = meshes[0]
world = [obj.matrix_world @ v.co for v in obj.data.vertices]
xmin, xmax = min(p.x for p in world), max(p.x for p in world)
ymin, ymax = min(p.y for p in world), max(p.y for p in world)
zmin, zmax = min(p.z for p in world), max(p.z for p in world)
cx, cy = (xmin + xmax) / 2, (ymin + ymax) / 2
height = zmax - zmin

# Profile of the bouquet, height by height: half-width (x) and depth behind its center (y), smoothed.
LEVELS = 56
bands = [[] for _ in range(LEVELS)]
for p in world:
    i = min(LEVELS - 1, max(0, int((p.z - zmin) / height * LEVELS)))
    bands[i].append(p)
half = []
depth = []
for i in range(LEVELS):
    pts = bands[i] or (bands[i - 1] if i else [])
    half.append(max((abs(p.x - cx) for p in pts), default=0.02 * height))
    depth.append(max((p.y - cy for p in pts), default=0.02 * height))
def smooth(values, k=3):
    return [sum(values[max(0, i - k):i + k + 1]) / len(values[max(0, i - k):i + k + 1]) for i in range(len(values))]
def dilate(values, k=2):
    return [max(values[max(0, i - k):i + k + 1]) for i in range(len(values))]
half, depth = smooth(dilate(half, 3), 2), smooth(dilate(depth, 3), 2)
# The top rim curls in behind the flowers, so it never shows above them from the front.
for i in range(LEVELS):
    f = i / (LEVELS - 1)
    if f > 0.86:
        k = 1 - 0.22 * ((f - 0.86) / 0.14) ** 1.5
        half[i] *= k
        depth[i] *= k

# Paper is never thinner than a quarter of its width behind the flowers, so the back always has volume.
depth = [max(d, 0.55 * h, 0.04 * height) for d, h in zip(depth, half)]
levels = [zmin + (i + 0.5) / LEVELS * 0.97 * height for i in range(LEVELS)]
if cone_extra > 0:
    # A paper cone continues below the bouquet down to a narrow base.
    extra = int(LEVELS * cone_extra)
    base_half = 0.32 * half[0] + 0.02 * height
    for j in range(1, extra + 1):
        f = j / extra
        levels.insert(0, zmin - f * cone_extra * height)
        half.insert(0, half[0] * (1 - f) + base_half * f if j == 1 else half[0] - (half[0] - base_half) / (extra - j + 1))
        depth.insert(0, max(0.55 * half[0], 0.04 * height))
COLS = 64
verts, faces = [], []
for i, (z, a, b) in enumerate(zip(levels, half, depth)):
    rise = (z - levels[0]) / (levels[-1] - levels[0])
    for j in range(COLS + 1):
        t = -math.pi / 2 + math.pi * j / COLS
        # Folds are deepest at the back and vanish at the side edges, which stay just inside the silhouette.
        pleat = 1 + 0.06 * math.sin(pleats * (t + math.pi / 2)) * (0.3 + 0.7 * rise) * math.cos(t) ** 2
        x = cx + 0.97 * a * pleat * math.sin(t)
        y = cy + b * pleat * math.cos(t) + 0.01 * height
        verts.append((x, y, z))
for i in range(len(levels) - 1):
    for j in range(COLS):
        a0 = i * (COLS + 1) + j
        faces.append((a0, a0 + 1, a0 + COLS + 2, a0 + COLS + 1))
# Close the base.
base_center = len(verts)
verts.append((cx, cy + 0.3 * depth[0], levels[0]))
for j in range(COLS):
    faces.append((base_center, j + 1, j))
shell_mesh = bpy.data.meshes.new("envoltura")
shell_mesh.from_pydata(verts, [], faces)
shell_mesh.update()
shell = bpy.data.objects.new("envoltura", shell_mesh)
bpy.context.scene.collection.objects.link(shell)
bpy.context.view_layer.objects.active = shell
shell.select_set(True)
mesh = shell.data
# Cylindrical UVs for the paper grain.
uv = mesh.uv_layers.new(name="UVMap")
for loop in mesh.loops:
    p = mesh.vertices[loop.vertex_index].co
    uv.data[loop.index].uv = ((math.atan2(p.y - cy, p.x - cx) / (2 * math.pi)) + 0.5, (p.z - zmin) / height)
for poly in mesh.polygons:
    poly.use_smooth = True

# Remove the rebuilt back of the bouquet: faces behind its center that look backwards. The modeled paper covers that
# area, and without them no piece of the guessed back pokes through the paper.
bm = bmesh.new()
bm.from_mesh(obj.data)
bm.normal_update()
mw = obj.matrix_world
nw = mw.to_3x3().inverted().transposed()
def depth_at(z):
    i = min(LEVELS - 1, max(0, int((z - zmin) / height * LEVELS)))
    return depth[min(len(depth) - 1, i + (len(levels) - LEVELS))]
hidden = []
for f in bm.faces:
    c = mw @ f.calc_center_median()
    n = (nw @ f.normal).normalized()
    if c.y > cy + 0.15 * depth_at(c.z) and n.y > 0.2:
        hidden.append(f)
bmesh.ops.delete(bm, geom=hidden, context="FACES")
bm.to_mesh(obj.data)
bm.free()
print("ATRAS_QUITADO %d caras" % len(hidden))

mat = bpy.data.materials.new("papel")
mat.use_nodes = True
nodes, links = mat.node_tree.nodes, mat.node_tree.links
bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
tex = nodes.new("ShaderNodeTexImage"); tex.image = bpy.data.images.load(paper_png); tex.image.pack()
links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.78
mat.use_backface_culling = False
shell.data.materials.append(mat)
print("ENVOLTURA %d caras" % len(mesh.polygons))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=target, export_format="GLB", export_image_format="AUTO")
print("EXPORT_OK")
'''


def paper_color(photo_path):
    """Median colors of the outermost paper ring in the real photo: upper part (head) and lower part (cone)."""
    from PIL import Image, ImageFilter
    image = Image.open(photo_path).convert('RGBA')
    alpha = image.split()[3].point(lambda a: 255 if a > 128 else 0)
    inner = alpha.filter(ImageFilter.MinFilter(29))
    box = alpha.getbbox()
    split = box[1] + 0.62 * (box[3] - box[1])
    upper, lower = [], []
    for y in range(box[1], box[3], 2):
        for x in range(box[0], box[2], 2):
            if alpha.getpixel((x, y)) and not inner.getpixel((x, y)):
                (upper if y < split else lower).append(image.getpixel((x, y))[:3])
    def median(pixels):
        channels = list(zip(*pixels))
        return tuple(sorted(c)[len(c) // 2] for c in channels)
    top = median(upper)
    return top, median(lower) if lower else top


def paper_texture(colors, path, pleats, size=512):
    """Paper: the head color above and the cone color below (soft blend at the neck), fold shading that follows the
    pleats, low-frequency mottling and a fine grain."""
    from PIL import Image, ImageFilter
    import math
    top, bottom = colors
    noise = Image.effect_noise((size, size), 40).filter(ImageFilter.GaussianBlur(6))
    fine = Image.effect_noise((size, size), 18).filter(ImageFilter.GaussianBlur(1))
    out = Image.new('RGB', (size, size))
    px, nz, fn = out.load(), noise.load(), fine.load()
    for y in range(size):
        v = 1 - y / (size - 1)
        blend = min(1.0, max(0.0, (v - 0.28) / 0.16))
        base = tuple(b + (t - b) * blend for t, b in zip(top, bottom))
        for x in range(size):
            u = x / (size - 1)
            fold = 1 - 0.10 * (0.5 + 0.5 * math.cos(pleats * 2 * math.pi * u))
            shade = fold * (1 + (nz[x, y] - 128) / 900 + (fn[x, y] - 128) / 1600)
            px[x, y] = tuple(max(0, min(255, int(c * shade))) for c in base)
    out.save(path)


def main():
    args = sys.argv[1:]
    source, photo, target = args[0], args[1], args[2]
    options = {'--cono': '0.0', '--pliegues': '10'}
    for index in range(3, len(args) - 1, 2):
        options[args[index]] = args[index + 1]
    color = paper_color(photo)
    print('COLOR_PAPEL', color)
    with tempfile.TemporaryDirectory() as work:
        texture = os.path.join(work, 'papel.png')
        paper_texture(color, texture, int(options['--pliegues']))
        script = os.path.join(work, 'envoltura.py')
        open(script, 'w', encoding='utf-8').write(SCRIPT)
        result = subprocess.run([BLENDER, '-b', '--factory-startup', '-P', script, '--', source, photo, target,
                                 options['--cono'], options['--pliegues'], texture],
                                capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=1800)
    lines = [line for line in result.stdout.splitlines() if line.startswith(('ENVOLTURA', 'ATRAS_QUITADO', 'EXPORT_OK'))]
    print('\n'.join(lines))
    if 'EXPORT_OK' not in result.stdout:
        print(result.stdout[-2500:], result.stderr[-1500:])
        sys.exit(1)


if __name__ == '__main__':
    main()
