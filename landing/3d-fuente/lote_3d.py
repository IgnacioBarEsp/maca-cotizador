"""Step 2 of the default 3D process: the raw TRELLIS model of every new bouquet in ramos.json, one after another.

For each bouquet without a model: TRELLIS (ComfyUI recipe modelo-3d-trellis) from maca-<id>.png (made by
preparar_foto.py), then a quick version 1 (optimizar_glb.py, 41k triangles) and a preview render as a first check.
lote_v2.py turns the raw model into the published one and registers it in modelos3d.json; this script never writes
that file. Bouquets that already have a model are skipped, a model ComfyUI already produced is reused, and a new job
waits for a free queue, so the batch can be stopped and started again without repeating GPU work.
"""
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
LANDING = os.path.dirname(HERE)
RECIPES = r'C:\Users\RitualDesktop\Documents\Projects\generacion-de-contenido\scripts'
COMFY_OUT = r'C:\Users\RitualDesktop\AppData\Local\Comfy-Desktop\ComfyUI-Shared\output\3d'
RAW = os.path.join(LANDING, 'assets', '3d-crudo')
WEB = os.path.join(LANDING, 'assets', '3d-web')
INDEX = os.path.join(LANDING, 'modelos3d.json')


def log(message):
    line = f'{time.strftime("%H:%M:%S")} {message}'
    print(line, flush=True)
    with open(os.path.join(HERE, 'lote.log'), 'a', encoding='utf-8') as handle:
        handle.write(line + '\n')


def comfy_busy():
    try:
        queue = json.load(urllib.request.urlopen('http://127.0.0.1:8188/queue', timeout=10))
        return len(queue.get('queue_running', [])) + len(queue.get('queue_pending', [])) > 0
    except Exception:
        return False


def wait_free():
    while comfy_busy():
        time.sleep(20)


def existing_raw(rid):
    for folder in (RAW, COMFY_OUT):
        if os.path.isdir(folder):
            found = sorted(f for f in os.listdir(folder) if f.startswith(f'maca-{rid}_') and f.endswith('.glb'))
            if found:
                return os.path.join(folder, found[-1])
    return None


def trellis(rid):
    previous = existing_raw(rid)
    if previous:
        if not previous.startswith(RAW):
            shutil.copy2(previous, os.path.join(RAW, os.path.basename(previous)))
        log(f'{rid}: se reutiliza el modelo que ComfyUI ya había generado')
        return existing_raw(rid)
    log(f'{rid}: TRELLIS')
    started = time.time()
    result = subprocess.run([sys.executable, 'receta.py', 'correr', 'modelo-3d-trellis',
                             '--set', f'imagen=maca-{rid}.png',
                             '--set', 'DecimateMesh.target_face_count=120000',
                             '--set', 'BakeNormalMapFromMesh.resolution=1024',
                             '--set', 'BakeAmbientOcclusion.resolution=1024',
                             '--set', f'prefijo=3d/maca-{rid}',
                             '--timeout', '2400', '--copy-to', RAW],
                            cwd=RECIPES, capture_output=True, text=True, encoding='utf-8', errors='replace')
    raw = existing_raw(rid)
    if result.returncode != 0 or not raw:
        log(f'{rid}: FALLO TRELLIS {result.stdout[-300:]} {result.stderr[-300:]}')
        return None
    log(f'{rid}: TRELLIS listo en {round(time.time() - started)} s')
    return raw


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    os.makedirs(RAW, exist_ok=True)
    os.makedirs(WEB, exist_ok=True)
    os.makedirs(os.path.join(HERE, 'previas'), exist_ok=True)
    ramos = json.load(open(os.path.join(LANDING, 'ramos.json'), encoding='utf-8'))['ramos']
    index = json.load(open(INDEX, encoding='utf-8')) if os.path.exists(INDEX) else {}
    for ramo in ramos:
        rid = ramo['id']
        web = os.path.join(WEB, f'{rid}.glb')
        # A bouquet that already has a model keeps it: rewriting its entry here would send a published version 2
        # model (and its calibrated frame) back to this version 1 intermediate.
        if rid in index or os.path.exists(web):
            continue
        wait_free()
        raw = trellis(rid)
        if not raw:
            continue
        opt = subprocess.run([sys.executable, os.path.join(HERE, 'optimizar_glb.py'), raw, web, '0.35', '1024'],
                             capture_output=True, text=True, encoding='utf-8', errors='replace')
        if opt.returncode != 0 or not os.path.exists(web):
            log(f'{rid}: FALLO optimizar {opt.stdout[-300:]}')
            continue
        subprocess.run([sys.executable, os.path.join(HERE, 'vista_previa.py'), web, os.path.join(HERE, 'previas', f'{rid}.png')],
                       capture_output=True, text=True, encoding='utf-8', errors='replace')
        log(f'{rid}: listo ({os.path.getsize(web) / 1024 / 1024:.1f} MB); sigue lote_v2.py')
    log('Lote terminado: lote_v2.py publica los modelos nuevos en modelos3d.json')


if __name__ == '__main__':
    main()
