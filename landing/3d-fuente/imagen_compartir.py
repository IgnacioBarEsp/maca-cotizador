"""Crea en el paquete la imagen que se ve al compartir el enlace, assets/compartir/maca-ramos.jpg (1200 x 630, opaca).

Usa las fotos normalizadas y el logotipo del propio paquete. No se versiona (D-048): lleva fotos de MACA.
WhatsApp recorta la miniatura a un cuadrado, así que el logotipo y el ramo central viven en los 630 px del centro.

  python landing/3d-fuente/imagen_compartir.py <carpeta-de-despliegue> [A|B|C]

C es la elegida (galería L-02); A y B quedan para cambiarla sin volver a dibujar.
"""

import argparse
from pathlib import Path

from PIL import Image, ImageFilter

ANCHO, ALTO = 1200, 630
TINTA, CREMA, AZUL = (46, 74, 99), (245, 241, 234), (121, 152, 181)


def fondo(centro, orilla, foco=(0.5, 0.62)):
    """Degradado radial suave: aclara detrás de los ramos."""
    chico = Image.new("RGB", (120, 63))
    for y in range(63):
        for x in range(120):
            d = min(1, (((x / 119 - foco[0]) * 1.5) ** 2 + (y / 62 - foco[1]) ** 2) ** 0.5 / 0.85)
            d = d * d * (3 - 2 * d)
            chico.putpixel((x, y), tuple(round(c + (o - c) * d) for c, o in zip(centro, orilla)))
    return chico.resize((ANCHO, ALTO), Image.BICUBIC)


def poner(lienzo, figura, x, y, sombra=None):
    """Pega una figura con transparencia; `sombra` es (opacidad, desenfoque, caída)."""
    if sombra:
        opacidad, desenfoque, caida = sombra
        mancha = Image.new("L", (ANCHO, ALTO))
        mancha.paste(figura.getchannel("A").point(lambda a: int(a * opacidad)), (x, y + caida))
        lienzo.paste((18, 32, 46), (0, 0), mancha.filter(ImageFilter.GaussianBlur(desenfoque)))
    lienzo.paste(figura, (x, y), figura)


def componer(paquete: Path, variante: str) -> Image.Image:
    def ramo(nombre, alto):
        img = Image.open(paquete / "assets" / "ramos-norm" / f"{nombre}.webp").convert("RGBA")
        img = img.crop(img.getchannel("A").getbbox())
        return img.resize((round(img.width * alto / img.height), alto), Image.LANCZOS)

    def logo(ancho, color=None):
        img = Image.open(paquete / "assets" / "maca-wordmark.png").convert("RGBA")
        img = img.crop(img.getchannel("A").getbbox())
        if color:
            plano = Image.new("RGBA", img.size, color + (0,))
            plano.putalpha(img.getchannel("A"))
            img = plano
        return img.resize((ancho, round(img.height * ancho / img.width)), Image.LANCZOS)

    def trio(lienzo, izquierda, centro, derecha, base, separacion, sombra):
        for figura, x in ((izquierda, 600 - separacion), (derecha, 600 + separacion), (centro, 600)):
            poner(lienzo, figura, x - figura.width // 2, base - figura.height, sombra)

    if variante == "A":  # logotipo a la izquierda y un ramo a la derecha
        lienzo = fondo((72, 106, 138), TINTA, (0.76, 0.5))
        marca, frida = logo(540), ramo("frida-v2", 570)
        poner(lienzo, marca, 70, (ALTO - marca.height) // 2)
        poner(lienzo, frida, 900 - frida.width // 2, 34, (0.45, 22, 14))
    elif variante == "B":  # la portada del sitio: crema, logotipo en tinta y los tres ramos
        lienzo = fondo((255, 253, 249), (233, 226, 214))
        marca = logo(440, TINTA)
        poner(lienzo, marca, 600 - marca.width // 2, 34)
        trio(lienzo, ramo("evy", 350), ramo("frida-v2", 385), ramo("scarlett-v2", 350), 618, 300, (0.28, 18, 10))
    else:  # C: dorado sobre tinta; «favorito» y no «scarlett», cuya tarjeta trae letras ilegibles
        lienzo = fondo((80, 115, 147), (38, 62, 84))
        marca = logo(500)
        trio(lienzo, ramo("evy", 400), ramo("frida-v2", 432), ramo("favorito-v2", 400), 690, 305, (0.45, 22, 12))
        poner(lienzo, marca, 600 - marca.width // 2, 30)
    return lienzo


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("paquete", type=Path)
    parser.add_argument("variante", nargs="?", default="C", choices=["A", "B", "C"])
    args = parser.parse_args()
    destino = args.paquete / "assets" / "compartir" / "maca-ramos.jpg"
    destino.parent.mkdir(parents=True, exist_ok=True)
    componer(args.paquete, args.variante).save(destino, "JPEG", quality=86, optimize=True, progressive=True)
    print(f"{destino}: {destino.stat().st_size / 1024:.1f} kB")
