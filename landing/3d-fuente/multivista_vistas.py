"""Experiment of 5 Dec 2026, discarded: not part of the default 3D process (see landing/README.md). Its model
came out in shards and lost to the published version 2 from the front; kept only to reproduce the comparison.

Multi-view references of one bouquet for TRELLIS 2 multi-view (Pixal3D Multi-View Conditioning).

    python multivista_vistas.py frida

FLUX.2 klein edits MACA's photo (ComfyUI input maca-<id>.png) into the same bouquet seen from its left side, its
back and its right side, at eye level, with two seeds each; the background is removed. Results land in
3d-fuente/multivista/<id>/ for a human check; nothing is published from here.
"""
import os
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
RECIPES = r'C:\Users\RitualDesktop\Documents\Projects\generacion-de-contenido\scripts'
COMFY_IN = r'C:\Users\RitualDesktop\AppData\Local\Comfy-Desktop\ComfyUI-Shared\input'

SAME = ('The exact same bouquet with the exact same flowers, colors, wrapping paper, tag and ribbon bow, standing '
        'upright, the whole bouquet visible from the flowers on top to the base of the paper cone. ')
END = ' Eye level camera, plain white background, soft even studio light, sharp product photo, same scale.'
VIEWS = {
    'left': 'Turned 90 degrees: seen exactly from its left side, a side profile of the paper cone and the dome of flowers.',
    'back': 'Turned 180 degrees: seen exactly from behind, the back of the wrapping paper, the flowers peeking over '
            'the top edge, the back of the ribbon bow at the base.',
    'right': 'Turned 90 degrees the other way: seen exactly from its right side, a side profile of the paper cone and '
             'the dome of flowers.',
    'front': 'Seen exactly from the front.',
}


def run(out, *args):
    for _ in range(240):
        result = subprocess.run([sys.executable, 'receta.py', 'correr', *args, '--timeout', '1800', '--copy-to', out],
                                cwd=RECIPES, capture_output=True, text=True, encoding='utf-8', errors='replace')
        if 'ocupado' not in result.stderr + result.stdout and 'reservando la GPU' not in result.stderr + result.stdout:
            break
        time.sleep(20)
    if result.returncode:
        print(result.stdout[-400:], result.stderr[-600:])
    return result.returncode == 0


def newest(out, prefix):
    found = sorted((f for f in os.listdir(out) if f.startswith(prefix) and f.endswith('.png')),
                   key=lambda f: os.path.getmtime(os.path.join(out, f)))
    return found[-1] if found else None


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    rid = sys.argv[1]
    views = sys.argv[2:] or list(VIEWS)
    out = os.path.join(HERE, 'multivista', rid)
    os.makedirs(out, exist_ok=True)
    for view in views:
        for seed in (11, 29):
            prefix = f'mv-{rid}-{view}-s{seed}'
            if newest(out, prefix + '-alfa'):
                continue
            if not run(out, 'imagen-edicion-klein', '--set', f'imagen=maca-{rid}.png',
                       '--set', f'prompt={SAME}{VIEWS[view]}{END}', '--set', f'seed={seed}', '--set', f'prefijo={prefix}'):
                continue
            edited = newest(out, prefix)
            shutil.copy2(os.path.join(out, edited), os.path.join(COMFY_IN, f'{prefix}.png'))
            run(out, 'recorte-transparente', '--set', f'imagen={prefix}.png', '--set', f'prefijo={prefix}-alfa')
            print('listo', view, seed, flush=True)


if __name__ == '__main__':
    main()
