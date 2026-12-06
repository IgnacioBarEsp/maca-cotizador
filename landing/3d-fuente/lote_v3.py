"""Experiment of 28 Nov 2026, discarded: not part of the default 3D process; lote_v2.py is the default.

Version 3 of the bouquet models: the real front, modeled paper behind and down to the base, one standard for all.

    python lote_v3.py [ids...]

For each bouquet (all of ramos.json, or the ids given):
- source: the standing rebuild (maca-pie-<id>) when it exists, else the original TRELLIS model;
- image: the standing view or MACA's photo, the same one TRELLIS used;
- proyectar_foto.py: the image baked onto the visible front (legible text, real colors);
- armar_envoltura.py: paper shell from the bouquet's own height profile, two tones from its own outer paper,
  folds, and the guessed back removed;
- optimizar_glb_v2.py: 70 % of the mesh, 2048 px color, Draco, 1 unit tall on the floor;
- a preview render (front, three quarters, back).
Results go to assets/3d-web-v3/. CPU only (Blender); ComfyUI is not used here.
"""
import json
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
LANDING = os.path.dirname(HERE)
RAW = os.path.join(LANDING, 'assets', '3d-crudo')
PROJECTED = os.path.join(LANDING, 'assets', '3d-proyectado-v3')
BUILT = os.path.join(LANDING, 'assets', '3d-armado')
OUT = os.path.join(LANDING, 'assets', '3d-web-v3')
PREVIEWS = os.path.join(HERE, 'previas-v3')
COMFY_IN = r'C:\Users\RitualDesktop\AppData\Local\Comfy-Desktop\ComfyUI-Shared\input'
PLEATS = 9


def newest(prefix):
    found = sorted(f for f in os.listdir(RAW) if f.startswith(prefix) and f.endswith('.glb'))
    return os.path.join(RAW, found[-1]) if found else None


def log(message):
    line = f'{time.strftime("%H:%M:%S")} {message}'
    print(line, flush=True)
    with open(os.path.join(HERE, 'lote-v3.log'), 'a', encoding='utf-8') as handle:
        handle.write(line + '\n')


def step(script, *args):
    result = subprocess.run([sys.executable, '-I', os.path.join(HERE, script), *args],
                            capture_output=True, text=True, encoding='utf-8', errors='replace')
    return result.returncode == 0, result.stdout


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    for folder in (PROJECTED, BUILT, OUT, PREVIEWS):
        os.makedirs(folder, exist_ok=True)
    ramos = [r['id'] for r in json.load(open(os.path.join(LANDING, 'ramos.json'), encoding='utf-8'))['ramos']]
    for rid in (sys.argv[1:] or ramos):
        standing = newest(f'maca-pie-{rid}_')
        raw = standing or newest(f'maca-{rid}_')
        image = os.path.join(COMFY_IN, f'maca-pie-{rid}.png' if standing else f'maca-{rid}.png')
        if not raw:
            log(f'{rid}: sin modelo')
            continue
        projected = os.path.join(PROJECTED, f'{rid}.glb')
        built = os.path.join(BUILT, f'{rid}-crudo.glb')
        target = os.path.join(OUT, f'{rid}.glb')
        ok, out = step('proyectar_foto.py', raw, image, projected)
        if not ok:
            log(f'{rid}: FALLO proyección {out[-200:]}')
            continue
        ok, out = step('armar_envoltura.py', projected, image, built, '--pliegues', str(PLEATS))
        if not ok:
            log(f'{rid}: FALLO envoltura {out[-200:]}')
            continue
        color = next((l for l in out.splitlines() if l.startswith('COLOR_PAPEL')), '')
        ok, out = step('optimizar_glb_v2.py', built, target)
        if not ok:
            log(f'{rid}: FALLO optimizar {out[-200:]}')
            continue
        step('vista_previa.py', target, os.path.join(PREVIEWS, f'{rid}.png'))
        log(f'{rid}: listo ({out.strip().splitlines()[-1]}; {"de pie" if standing else "foto original"}; {color})')
    log('Lote v3 terminado')


if __name__ == '__main__':
    main()
