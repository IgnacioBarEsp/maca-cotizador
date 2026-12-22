"""Genera las variantes del catálogo y la portada a partir de las fotos normalizadas."""

import argparse
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image


def guardar_variantes(fotos, nombres, ancho):
    destino = fotos / str(ancho)
    destino.mkdir(exist_ok=True)

    def guardar(nombre):
        with Image.open(fotos / nombre) as foto:
            variante = foto.resize((ancho, ancho), Image.Resampling.LANCZOS)
            variante.save(destino / nombre, "WEBP", quality=85, method=6)

    with ThreadPoolExecutor(4) as tandas:
        list(tandas.map(guardar, sorted(nombres)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "landing", type=Path, nargs="?", default=Path(__file__).resolve().parents[1]
    )
    args = parser.parse_args()
    fotos = args.landing / "assets" / "ramos-norm"
    catalogo = json.loads((args.landing / "ramos.json").read_text(encoding="utf-8"))
    portada = {"evy.webp", "frida-v2.webp", "scarlett-v2.webp"}
    ramos = {
        Path(foto).name
        for ramo in catalogo["ramos"]
        if ramo.get("habilitado", True)
        for foto in [ramo.get("fotoNormalizada") or ramo.get("foto", "")]
        if Path(foto).parent.as_posix() == "assets/ramos-norm"
    }
    guardar_variantes(fotos, ramos | portada, 240)
    guardar_variantes(fotos, portada, 480)
    guardar_variantes(fotos, ramos | portada, 600)


if __name__ == "__main__":
    main()
