"""Step 1 of the default 3D process: frames a bouquet photo without background the way TRELLIS and the card expect.

    python preparar_foto.py <id> [--desde <alpha image>] [--solo-tarjeta] [--forzar]

The source is the photo without background (assets/ramos/<id>.webp, or the image given with --desde, such as the
chosen standing view). The bouquet is cropped to its alpha box, scaled by its height and centered with its base on a
fixed line, the same framing every published bouquet has:
- ComfyUI input maca-<id>.png, what TRELLIS and regenerar_de_pie.py read: 1024 px square, bouquet 880 px tall, base
  at 980 px (skipped with --solo-tarjeta);
- assets/ramos-norm/<id>.webp, the card photo the 3D scan starts from: 720 px square, 620 px tall, base at 690 px.
Existing files are kept unless --forzar is given.
"""
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
LANDING = os.path.dirname(HERE)
COMFY_IN = r'C:\Users\RitualDesktop\AppData\Local\Comfy-Desktop\ComfyUI-Shared\input'
FRAMES = {'comfy': (1024, 880, 980), 'card': (720, 620, 690)}  # canvas, bouquet height, base line


def frame(bouquet, canvas, height, base):
    scale = min(height / bouquet.height, (canvas - 24) / bouquet.width)
    size = (max(1, round(bouquet.width * scale)), max(1, round(bouquet.height * scale)))
    resized = bouquet.resize(size, Image.LANCZOS)
    out = Image.new('RGBA', (canvas, canvas), (0, 0, 0, 0))
    out.alpha_composite(resized, ((canvas - size[0]) // 2, base - size[1]))
    return out


def main():
    args = sys.argv[1:]
    if not args or args[0].startswith('--'):
        sys.exit(__doc__)
    rid = args[0]
    source = args[args.index('--desde') + 1] if '--desde' in args else os.path.join(LANDING, 'assets', 'ramos', f'{rid}.webp')
    targets = {'comfy': os.path.join(COMFY_IN, f'maca-{rid}.png'),
               'card': os.path.join(LANDING, 'assets', 'ramos-norm', f'{rid}.webp')}
    if '--solo-tarjeta' in args:
        del targets['comfy']
    image = Image.open(source).convert('RGBA')
    box = image.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    if box is None or box == (0, 0, image.width, image.height):
        sys.exit(f'{source} no tiene fondo transparente: quítalo primero (receta recorte-transparente).')
    bouquet = image.crop(box)
    for key, target in targets.items():
        if os.path.exists(target) and '--forzar' not in args:
            print(f'se conserva {target}')
            continue
        framed = frame(bouquet, *FRAMES[key])
        os.makedirs(os.path.dirname(target), exist_ok=True)
        if target.endswith('.webp'):
            framed.save(target, 'WEBP', quality=90, method=6)
        else:
            framed.save(target)
        print(f'listo {target}')


if __name__ == '__main__':
    main()
