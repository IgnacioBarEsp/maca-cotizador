"""Builds the six brand fonts of the web app as WOFF2 with only the Latin alphabet (#233).

Android and iPhone keep the full TTF files of @expo-google-fonts; only the web loads these. Run it again only when the
font packages change:

    python3 -m pip install fonttools brotli
    python3 scripts/build-web-fonts.py node_modules/@expo-google-fonts assets/fonts/web
"""
import sys
from pathlib import Path

from fontTools import subset

# Google Fonts' "latin" range, plus the arrows the app draws (→ in the screens and lists).
LATIN = (
    'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,'
    'U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+FEFF,U+FFFD'
)

FONTS = [
    ('libre-caslon-text/400Regular/LibreCaslonText_400Regular.ttf', 'LibreCaslonText_400Regular'),
    ('libre-caslon-text/400Regular_Italic/LibreCaslonText_400Regular_Italic.ttf', 'LibreCaslonText_400Regular_Italic'),
    ('plus-jakarta-sans/400Regular/PlusJakartaSans_400Regular.ttf', 'PlusJakartaSans_400Regular'),
    ('plus-jakarta-sans/500Medium/PlusJakartaSans_500Medium.ttf', 'PlusJakartaSans_500Medium'),
    ('plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf', 'PlusJakartaSans_600SemiBold'),
    ('plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf', 'PlusJakartaSans_700Bold'),
]


def main(source: Path, target: Path) -> None:
    target.mkdir(parents=True, exist_ok=True)
    for relative, name in FONTS:
        output = target / f'{name}.woff2'
        subset.main([
            str(source / relative),
            f'--unicodes={LATIN}',
            '--layout-features=*',
            '--flavor=woff2',
            '--name-IDs=*',
            '--name-legacy',
            '--name-languages=*',
            f'--output-file={output}',
        ])
        print(f'{output.name}: {output.stat().st_size} bytes')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('Uso: python3 scripts/build-web-fonts.py <node_modules/@expo-google-fonts> <assets/fonts/web>')
    main(Path(sys.argv[1]), Path(sys.argv[2]))
