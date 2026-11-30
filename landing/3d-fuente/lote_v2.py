"""Version 2 of every bouquet model: real photo projected on the front, more detail, Draco, same standing pose.

    python lote_v2.py

For each bouquet in ramos.json:
- source: the raw TRELLIS model rebuilt from the standing view (maca-pie-<id>) when it exists, else the original one;
- projection: the image TRELLIS used (the standing view, or MACA's photo) baked onto the visible front;
- optimizar_glb_v2.py: 70 % of the mesh, 2048 px color, Draco, 1 unit tall on the floor;
- a preview render for the contact sheet.
Results go to assets/3d-web-v2/; the published assets/3d-web/ is replaced only after a human check.
CPU only (Blender), so it can run while ComfyUI uses the GPU.
"""
import json
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
LANDING = os.path.dirname(HERE)
RAW = os.path.join(LANDING, 'assets', '3d-crudo')
PROJECTED = os.path.join(LANDING, 'assets', '3d-proyectado')
OUT = os.path.join(LANDING, 'assets', '3d-web-v2')
PREVIEWS = os.path.join(HERE, 'previas-v2')
COMFY_IN = r'C:\Users\RitualDesktop\AppData\Local\Comfy-Desktop\ComfyUI-Shared\input'
STANDING = {'alexia', 'carla', 'roses-y-lilys', 'berenice', 'yudith', 'lyla', 'joyce', 'noche-estrellada', 'mary'}


def newest(prefix):
    found = sorted(f for f in os.listdir(RAW) if f.startswith(prefix) and f.endswith('.glb'))
    return os.path.join(RAW, found[-1]) if found else None


def log(message):
    line = f'{time.strftime("%H:%M:%S")} {message}'
    print(line, flush=True)
    with open(os.path.join(HERE, 'lote-v2.log'), 'a', encoding='utf-8') as handle:
        handle.write(line + '\n')


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    for folder in (PROJECTED, OUT, PREVIEWS):
        os.makedirs(folder, exist_ok=True)
    ramos = json.load(open(os.path.join(LANDING, 'ramos.json'), encoding='utf-8'))['ramos']
    for ramo in ramos:
        rid = ramo['id']
        target = os.path.join(OUT, f'{rid}.glb')
        if os.path.exists(target):
            continue
        if rid in STANDING:
            raw = newest(f'maca-pie-{rid}_')
            photo = os.path.join(COMFY_IN, f'maca-pie-{rid}.png')
            if not raw:
                log(f'{rid}: espera su modelo de pie')
                continue
        else:
            raw = newest(f'maca-{rid}_')
            photo = os.path.join(COMFY_IN, f'maca-{rid}.png')
        projected = os.path.join(PROJECTED, f'{rid}.glb')
        step = subprocess.run([sys.executable, '-I', os.path.join(HERE, 'proyectar_foto.py'), raw, photo, projected],
                              capture_output=True, text=True, encoding='utf-8', errors='replace')
        if step.returncode != 0:
            log(f'{rid}: FALLO proyección {step.stdout[-300:]}')
            continue
        visible = next((l for l in step.stdout.splitlines() if l.startswith('VISIBLES')), '')
        step = subprocess.run([sys.executable, '-I', os.path.join(HERE, 'optimizar_glb_v2.py'), projected, target],
                              capture_output=True, text=True, encoding='utf-8', errors='replace')
        if step.returncode != 0:
            log(f'{rid}: FALLO optimizar {step.stdout[-300:]}')
            continue
        size = step.stdout.strip().splitlines()[-1]
        subprocess.run([sys.executable, '-I', os.path.join(HERE, 'vista_previa.py'), target, os.path.join(PREVIEWS, f'{rid}.png')],
                       capture_output=True, text=True, encoding='utf-8', errors='replace')
        log(f'{rid}: listo ({size}; {visible})')
    log('Lote v2 terminado')


if __name__ == '__main__':
    main()
