"""TRELLIS for the bouquets rebuilt from a standing view, one job at a time (the GPU runs one thing at a time).

    python trellis_de_pie.py

Each chosen standing image (de-pie/pie-<id>-s<seed>-alfa_00001_.png, reviewed against the real photo) is copied to
ComfyUI's input as maca-pie-<id>.png and rebuilt with the same TRELLIS settings as the batch. Raw models land in
assets/3d-crudo as maca-pie-<id>_*.glb; nothing is published from here.
"""
import os
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
LANDING = os.path.dirname(HERE)
RECIPES = r'C:\Users\RitualDesktop\Documents\Projects\generacion-de-contenido\scripts'
COMFY_IN = r'C:\Users\RitualDesktop\AppData\Local\Comfy-Desktop\ComfyUI-Shared\input'
RAW = os.path.join(LANDING, 'assets', '3d-crudo')

CHOSEN = {'alexia': 11, 'carla': 29, 'roses-y-lilys': 11, 'berenice': 11, 'yudith': 29}


def log(message):
    line = f'{time.strftime("%H:%M:%S")} {message}'
    print(line, flush=True)
    with open(os.path.join(HERE, 'trellis-de-pie.log'), 'a', encoding='utf-8') as handle:
        handle.write(line + '\n')


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    # Optional arguments id:seed replace the default list, e.g. lyla:11 joyce:29.
    chosen = {a.split(':')[0]: int(a.split(':')[1]) for a in sys.argv[1:]} or CHOSEN
    for rid, seed in chosen.items():
        if any(f.startswith(f'maca-pie-{rid}_') and f.endswith('.glb') for f in os.listdir(RAW)):
            log(f'{rid}: ya existe, se omite')
            continue
        source = os.path.join(HERE, 'de-pie', f'pie-{rid}-s{seed}-alfa_00001_.png')
        shutil.copy2(source, os.path.join(COMFY_IN, f'maca-pie-{rid}.png'))
        log(f'{rid}: TRELLIS desde la vista de pie (semilla {seed})')
        started = time.time()
        for _ in range(240):
            result = subprocess.run([sys.executable, 'receta.py', 'correr', 'modelo-3d-trellis',
                                     '--set', f'imagen=maca-pie-{rid}.png',
                                     '--set', 'DecimateMesh.target_face_count=120000',
                                     '--set', 'BakeNormalMapFromMesh.resolution=1024',
                                     '--set', 'BakeAmbientOcclusion.resolution=1024',
                                     '--set', f'prefijo=3d/maca-pie-{rid}',
                                     '--timeout', '2400', '--copy-to', RAW],
                                    cwd=RECIPES, capture_output=True, text=True, encoding='utf-8', errors='replace')
            if 'reservando la GPU' not in result.stdout + result.stderr:
                break
            time.sleep(30)
        ok = result.returncode == 0 and any(f.startswith(f'maca-pie-{rid}_') for f in os.listdir(RAW))
        log(f'{rid}: {"listo" if ok else "FALLO " + result.stderr[-300:]} en {round(time.time() - started)} s')
    log('Terminado')


if __name__ == '__main__':
    main()
