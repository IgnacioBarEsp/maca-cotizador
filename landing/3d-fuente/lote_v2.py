"""Version 2 of every bouquet model: real photo projected on the front, more detail, Draco, same standing pose.

    python lote_v2.py

For each bouquet in ramos.json:
- source: the raw TRELLIS model rebuilt from the standing view (maca-pie-<id>) when it exists, else the original one;
- projection: the image TRELLIS used (the standing view, or MACA's photo) baked onto the visible front;
- optimizar_glb_v2.py: 70 % of the mesh, 2048 px color, Draco, 1 unit tall on the floor;
- a preview render for the contact sheet.
Results go to assets/3d-web-v2/. A new bouquet is registered in modelos3d.json with the median frame of the 22
calibrated ones; fine-tune its "encuadre" by eye so the scan starts on the card photo. Entries that already exist are
never rewritten. CPU only (Blender), so it can run while ComfyUI uses the GPU.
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
INDEX = os.path.join(LANDING, 'modelos3d.json')
# Median of the 22 calibrated frames (radius 8.03 to 8.36 m, target height 0.52 to 0.53 m).
DEFAULT_FRAME = {'orbit': '0deg 90deg 8.206m', 'target': '0m 0.527m 0m', 'fov': '8deg'}
STANDING = {'alexia', 'carla', 'roses-y-lilys', 'berenice', 'yudith', 'lyla', 'joyce', 'noche-estrellada', 'mary'}
# TRELLIS left these as a thin sheet whose sides and back read as a dark hole; reparar_huecos.py lifts them (6 Dec 2026).
REPAIR_HOLES = {'gerbera-corazn', 'gerberas-redondo', 'lyla'}


def newest(prefix):
    found = sorted(f for f in os.listdir(RAW) if f.startswith(prefix) and f.endswith('.glb'))
    return os.path.join(RAW, found[-1]) if found else None


def register(rid):
    """Adds a published entry for a bouquet that has none, or only a version 1 path; returns True if it wrote."""
    index = json.load(open(INDEX, encoding='utf-8')) if os.path.exists(INDEX) else {}
    if isinstance(index.get(rid), dict):
        return False
    index[rid] = {'glb': f'assets/3d-web-v2/{rid}.glb', 'encuadre': dict(DEFAULT_FRAME)}
    tmp = INDEX + '.tmp'
    with open(tmp, 'w', encoding='utf-8', newline='\n') as handle:
        json.dump(index, handle, ensure_ascii=False, indent=1)
        handle.write('\n')
    os.replace(tmp, INDEX)
    return True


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
            if register(rid):
                log(f'{rid}: registrado en modelos3d.json con el encuadre de base')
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
        if rid in REPAIR_HOLES:
            repaired = os.path.join(PROJECTED, f'{rid}-reparado.glb')
            step = subprocess.run([sys.executable, '-I', os.path.join(HERE, 'reparar_huecos.py'), projected, repaired],
                                  capture_output=True, text=True, encoding='utf-8', errors='replace')
            if step.returncode != 0:
                log(f'{rid}: FALLO reparar huecos {step.stdout[-300:]}')
                continue
            projected = repaired
        step = subprocess.run([sys.executable, '-I', os.path.join(HERE, 'optimizar_glb_v2.py'), projected, target],
                              capture_output=True, text=True, encoding='utf-8', errors='replace')
        if step.returncode != 0:
            log(f'{rid}: FALLO optimizar {step.stdout[-300:]}')
            continue
        size = step.stdout.strip().splitlines()[-1]
        subprocess.run([sys.executable, '-I', os.path.join(HERE, 'vista_previa.py'), target, os.path.join(PREVIEWS, f'{rid}.png')],
                       capture_output=True, text=True, encoding='utf-8', errors='replace')
        register(rid)
        log(f'{rid}: listo ({size}; {visible}); revisa previas-v2/{rid}_0.png y ajusta su encuadre en la página')
    # The phone copy (lighter textures, assets/3d-web-v2/movil/) must exist for every model the page lists.
    subprocess.run([sys.executable, '-I', os.path.join(HERE, 'versiones_movil.py'), '--solo', 'glb'],
                   capture_output=True, text=True, encoding='utf-8', errors='replace')
    log('Lote v2 terminado (con las copias del celular en assets/3d-web-v2/movil/)')


if __name__ == '__main__':
    main()
