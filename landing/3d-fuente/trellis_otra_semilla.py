"""Rebuild a bouquet with TRELLIS using other seeds, for models whose back copied the flowers of the front.

    python trellis_otra_semilla.py gerberas-redondo gerbera-corazn

Same image and settings as the batch, with every sampler seed changed. One job at a time. Raw models land in
assets/3d-crudo as maca-alt-<id>_*.glb; nothing is published from here.
"""
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
LANDING = os.path.dirname(HERE)
RECIPES = r'C:\Users\RitualDesktop\Documents\Projects\generacion-de-contenido\scripts'
RAW = os.path.join(LANDING, 'assets', '3d-crudo')
SEEDS = {'KSampler#12.seed': 1203, 'KSampler#18.seed': 1801, 'KSampler#23.seed': 2307, 'KSampler#3.seed': 305}


def log(message):
    line = f'{time.strftime("%H:%M:%S")} {message}'
    print(line, flush=True)
    with open(os.path.join(HERE, 'trellis-otra-semilla.log'), 'a', encoding='utf-8') as handle:
        handle.write(line + '\n')


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    for rid in sys.argv[1:]:
        started = time.time()
        log(f'{rid}: TRELLIS con otras semillas')
        args = [sys.executable, 'receta.py', 'correr', 'modelo-3d-trellis', '--set', f'imagen=maca-{rid}.png',
                '--set', 'DecimateMesh.target_face_count=120000', '--set', 'BakeNormalMapFromMesh.resolution=1024',
                '--set', 'BakeAmbientOcclusion.resolution=1024', '--set', f'prefijo=3d/maca-alt-{rid}',
                '--timeout', '2400', '--copy-to', RAW]
        for key, value in SEEDS.items():
            args += ['--set', f'{key}={value}']
        for _ in range(240):
            result = subprocess.run(args, cwd=RECIPES, capture_output=True, text=True, encoding='utf-8', errors='replace')
            if 'reservando la GPU' not in result.stdout + result.stderr:
                break
            time.sleep(30)
        ok = result.returncode == 0 and any(f.startswith(f'maca-alt-{rid}_') for f in os.listdir(RAW))
        log(f'{rid}: {"listo" if ok else "FALLO " + (result.stdout + result.stderr)[-300:]} en {round(time.time() - started)} s')


if __name__ == '__main__':
    main()
