"""Genera las variantes de 480 px del héroe a partir de las fotos normalizadas."""

import argparse
from pathlib import Path

from PIL import Image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "landing", type=Path, nargs="?", default=Path(__file__).resolve().parents[1]
    )
    args = parser.parse_args()
    fotos = args.landing / "assets" / "ramos-norm"
    destino = fotos / "480"
    destino.mkdir(exist_ok=True)

    for ramo in ("evy", "frida", "scarlett"):
        nombre = f"{ramo}.webp"
        with Image.open(fotos / nombre) as foto:
            variante = foto.resize((480, 480), Image.Resampling.LANCZOS)
            variante.save(destino / nombre, "WEBP", quality=85, method=6)


if __name__ == "__main__":
    main()
