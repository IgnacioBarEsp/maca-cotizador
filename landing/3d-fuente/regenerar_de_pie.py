"""Standing view of bouquets that were photographed from above, so TRELLIS rebuilds them upright like the rest.

    python regenerar_de_pie.py alexia carla roses-y-lilys

For each id: FLUX.2 klein edits the real photo (ComfyUI input maca-<id>.png) into the same bouquet standing on a table,
seen from the front and slightly above, with two seeds; then the background is removed. Results land in
3d-fuente/de-pie/ for a human check before TRELLIS; nothing is published from here.
"""
import os
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
RECIPES = r'C:\Users\RitualDesktop\Documents\Projects\generacion-de-contenido\scripts'
COMFY_IN = r'C:\Users\RitualDesktop\AppData\Local\Comfy-Desktop\ComfyUI-Shared\input'
OUT = os.path.join(HERE, 'de-pie')

PROMPT = (
    'The exact same bouquet with the exact same flowers, colors, wrapping paper and ribbon, now standing upright on a '
    'table, seen from the front and slightly above, the whole bouquet visible: flowers on top, the wrapping paper cone '
    'and the bow at the bottom. Plain white background, soft even studio light, sharp product photo.'
)


def run(*args):
    # Another hub job (the TRELLIS batch) may hold the GPU; wait for it instead of failing.
    for _ in range(240):
        result = subprocess.run([sys.executable, 'receta.py', 'correr', *args, '--timeout', '1800', '--copy-to', OUT],
                                cwd=RECIPES, capture_output=True, text=True, encoding='utf-8', errors='replace')
        if 'reservando la GPU' not in result.stderr + result.stdout:
            break
        time.sleep(30)
    print(result.stdout[-400:], result.stderr[-400:])
    return result.returncode == 0


def newest(prefix):
    found = sorted((f for f in os.listdir(OUT) if f.startswith(prefix) and f.endswith('.png')),
                   key=lambda f: os.path.getmtime(os.path.join(OUT, f)))
    return found[-1] if found else None


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    os.makedirs(OUT, exist_ok=True)
    for rid in sys.argv[1:]:
        for seed in (11, 29):
            prefix = f'pie-{rid}-s{seed}'
            if not run('imagen-edicion-klein', '--set', f'imagen=maca-{rid}.png', '--set', f'prompt={PROMPT}',
                       '--set', f'seed={seed}', '--set', f'prefijo={prefix}'):
                continue
            edited = newest(prefix)
            if not edited:
                continue
            # The background removal reads from ComfyUI's input folder.
            shutil.copy2(os.path.join(OUT, edited), os.path.join(COMFY_IN, f'{prefix}.png'))
            run('recorte-transparente', '--set', f'imagen={prefix}.png', '--set', f'prefijo={prefix}-alfa')
            print('listo', rid, seed)


if __name__ == '__main__':
    main()
