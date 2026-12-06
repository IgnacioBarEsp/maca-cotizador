"""Experiment of 5 Dec 2026, discarded: not part of the default 3D process (see landing/README.md). Its model
came out in shards and lost to the published version 2 from the front; kept only to reproduce the comparison.

TRELLIS 2 from several views of one bouquet (Pixal3D Multi-View Conditioning, native in ComfyUI).

    python multivista_trellis.py frida <front.png> <left.png|-> <back.png|-> <right.png|-> [--etiqueta klein]

Each view is an alpha PNG (background removed). They are normalized the way the node expects: the same scale in
every view (equal bouquet height), the bouquet's base on the same line, centered, on black, 1024 px. Then the
modelo-3d-trellis recipe runs with its single-image conditioning replaced by the four-view rig. The raw model lands
in assets/3d-crudo as maca-mv-<id>-<etiqueta>_*.glb; nothing is published from here.
"""
import copy
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
LANDING = os.path.dirname(HERE)
RAW = os.path.join(LANDING, 'assets', '3d-crudo')
RECIPES = r'C:\Users\RitualDesktop\Documents\Projects\generacion-de-contenido\scripts'
COMFY_IN = r'C:\Users\RitualDesktop\AppData\Local\Comfy-Desktop\ComfyUI-Shared\input'
SIZE = 1024
HEIGHT = round(SIZE / 1.1)  # the rig frames the object at about 1/1.1 of the frame
BASE_Y = round(SIZE - (SIZE - HEIGHT) / 2)


def normalize(source, target):
    image = Image.open(source).convert('RGBA')
    alpha = image.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    box = alpha.getbbox()
    crop = image.crop(box)
    scale = HEIGHT / crop.height
    if crop.width * scale > SIZE * 0.98:
        scale = SIZE * 0.98 / crop.width
    crop = crop.resize((max(1, round(crop.width * scale)), max(1, round(crop.height * scale))), Image.LANCZOS)
    canvas = Image.new('RGB', (SIZE, SIZE), (0, 0, 0))
    canvas.paste(crop, ((SIZE - crop.width) // 2, BASE_Y - crop.height), crop)
    canvas.save(target)


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    label = 'mv'
    if '--etiqueta' in sys.argv:
        label = sys.argv[sys.argv.index('--etiqueta') + 1]
        args.remove(label)
    rid, views = args[0], dict(zip(('front', 'left', 'back', 'right'), args[1:5]))
    names = {}
    for view, path in views.items():
        if path in ('-', '', None):
            continue
        name = f'mv-{rid}-{label}-{view}-norm.png'
        normalize(path, os.path.join(COMFY_IN, name))
        normalize(path, os.path.join(HERE, 'multivista', rid, name))
        names[view] = name
    if 'front' not in names:
        raise SystemExit('Hace falta la vista de frente')

    sys.path.insert(0, RECIPES)
    os.chdir(RECIPES)
    import receta  # noqa: E402

    base = receta.cargar('modelo-3d-trellis')
    recipe = copy.deepcopy(base)
    graph = recipe['graph']
    for node in ('298', '242', '56', '55'):
        graph.pop(node, None)
    inputs = {'clip_vision_model': ['15', 0], 'fov': 20.0}
    for k, (view, name) in enumerate(names.items()):
        nid = str(900 + k)
        graph[nid] = {'class_type': 'LoadImage', 'inputs': {'image': name, 'upload': 'image'}}
        inputs[view] = [nid, 0]
    graph['910'] = {'class_type': 'Pixal3DMultiViewConditioning', 'inputs': inputs}
    graph['314']['inputs']['on_false'] = ['910', 0]
    graph['315']['inputs']['on_false'] = ['910', 1]
    graph['316']['inputs']['value'] = False
    graph['122']['inputs']['image'] = names['front']
    receta.cargar = lambda _name: recipe

    overrides = {
        'DecimateMesh.target_face_count': '120000',
        'BakeNormalMapFromMesh.resolution': '1024',
        'BakeAmbientOcclusion.resolution': '1024',
        'prefijo': f'3d/maca-mv-{rid}-{label}',
    }
    params = recipe.get('params', {})
    overrides = {k: v for k, v in overrides.items() if k in params}
    if 'imagen' in params:
        overrides['imagen'] = names['front']
    run = receta.correr('modelo-3d-trellis', overrides, timeout=3600, copy_to=RAW)
    print('estado', run.get('estado'), run.get('archivos') or run.get('salidas') or '')


if __name__ == '__main__':
    main()
