"""Lighter copies of the heavy assets for phones (production pass, 10 Dec 2026).

    python versiones_movil.py [--color 1024] [--other 512] [--solo glb|audio]

- 3D: assets/3d-web-v2/movil/<id>.glb keeps the same Draco mesh and only shrinks the textures
  (base color 2048 -> --color, normal and occlusion 1024 -> --other). A phone shows the bouquet about
  330 px wide, so the 2048 px color map is mostly wasted there.
- Music: assets/sonidos/movil/<id>.m4a, AAC-LC 64 kbps stereo (the originals are ~98 kbps). The sung Madrugada
  version is computer-only (Ignacio, 10 Dec), so it has no phone copy.
The page picks these files only on narrow touch screens (app.js, luz-de-tarde.js); the originals stay for
tablets and computers. Needs Pillow and ffmpeg.
"""
import io
import json
import os
import struct
import subprocess
import sys

from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
LANDING = os.path.dirname(AQUI)
GLB_DIR = os.path.join(LANDING, 'assets', '3d-web-v2')
SON_DIR = os.path.join(LANDING, 'assets', 'sonidos')
CANCIONES = ['the-quiet-bloom', 'afternoon-bloom', 'petals-on-glass', 'sunlight-on-petals',
             'the-florists-quiet-hour']


def leer_glb(ruta):
    datos = open(ruta, 'rb').read()
    largo_json = struct.unpack('<I', datos[12:16])[0]
    gltf = json.loads(datos[20:20 + largo_json])
    inicio_bin = 20 + largo_json + 8
    largo_bin = struct.unpack('<I', datos[20 + largo_json:24 + largo_json])[0]
    return gltf, datos[inicio_bin:inicio_bin + largo_bin]


def escribir_glb(ruta, gltf, binario):
    texto = json.dumps(gltf, separators=(',', ':')).encode()
    texto += b' ' * (-len(texto) % 4)
    binario += b'\0' * (-len(binario) % 4)
    total = 12 + 8 + len(texto) + 8 + len(binario)
    with open(ruta, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(texto), 0x4E4F534A) + texto)
        f.write(struct.pack('<II', len(binario), 0x004E4942) + binario)


def glb_movil(origen, destino, color_px, otro_px):
    gltf, binario = leer_glb(origen)
    color = {m['pbrMetallicRoughness']['baseColorTexture']['index']
             for m in gltf.get('materials', []) if 'baseColorTexture' in m.get('pbrMetallicRoughness', {})}
    fuente_de = {t.get('extensions', {}).get('EXT_texture_webp', {}).get('source', t.get('source')): i
                 for i, t in enumerate(gltf.get('textures', []))}
    nuevas = {}
    for i, imagen in enumerate(gltf.get('images', [])):
        vista = gltf['bufferViews'][imagen['bufferView']]
        inicio = vista.get('byteOffset', 0)
        im = Image.open(io.BytesIO(binario[inicio:inicio + vista['byteLength']]))
        tope = color_px if fuente_de.get(i) in color else otro_px
        if max(im.size) > tope:
            im = im.resize((tope, round(im.size[1] * tope / im.size[0])), Image.LANCZOS)
        salida = io.BytesIO()
        im.save(salida, 'WEBP', quality=85, method=6)
        nuevas[imagen['bufferView']] = salida.getvalue()
    # Rebuild the binary chunk: same buffer views in the same order, image views replaced.
    partes, desplazamiento = [], 0
    for j, vista in enumerate(gltf['bufferViews']):
        inicio = vista.get('byteOffset', 0)
        trozo = nuevas.get(j, binario[inicio:inicio + vista['byteLength']])
        relleno = -desplazamiento % 4
        partes.append(b'\0' * relleno)
        desplazamiento += relleno
        vista['byteOffset'] = desplazamiento
        vista['byteLength'] = len(trozo)
        partes.append(trozo)
        desplazamiento += len(trozo)
    nuevo = b''.join(partes)
    gltf['buffers'][0]['byteLength'] = len(nuevo)
    escribir_glb(destino, gltf, nuevo)


def audio_movil(nombre):
    origen = os.path.join(SON_DIR, nombre + '.m4a')
    destino = os.path.join(SON_DIR, 'movil', nombre + '.m4a')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', origen, '-map_metadata', '-1', '-vn', '-c:a', 'aac',
                    '-b:a', '64k', '-ac', '2', '-movflags', '+faststart', destino], check=True)


def main():
    args = sys.argv[1:]
    opciones = {'--color': '1024', '--other': '512', '--solo': ''}
    for k in opciones:
        if k in args:
            opciones[k] = args[args.index(k) + 1]
    if opciones['--solo'] in ('', 'glb'):
        os.makedirs(os.path.join(GLB_DIR, 'movil'), exist_ok=True)
        antes = despues = 0
        for nombre in sorted(os.listdir(GLB_DIR)):
            if not nombre.endswith('.glb'):
                continue
            origen, destino = os.path.join(GLB_DIR, nombre), os.path.join(GLB_DIR, 'movil', nombre)
            glb_movil(origen, destino, int(opciones['--color']), int(opciones['--other']))
            antes += os.path.getsize(origen)
            despues += os.path.getsize(destino)
        print(f'3D: {antes / 1048576:.1f} MB -> {despues / 1048576:.1f} MB')
    if opciones['--solo'] in ('', 'audio'):
        os.makedirs(os.path.join(SON_DIR, 'movil'), exist_ok=True)
        for nombre in CANCIONES:
            audio_movil(nombre)
        antes = sum(os.path.getsize(os.path.join(SON_DIR, n + '.m4a')) for n in CANCIONES)
        despues = sum(os.path.getsize(os.path.join(SON_DIR, 'movil', n + '.m4a')) for n in CANCIONES)
        print(f'Audio: {antes / 1048576:.1f} MB -> {despues / 1048576:.1f} MB')


if __name__ == '__main__':
    main()
