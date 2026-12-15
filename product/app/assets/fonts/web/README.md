# Fuentes de la app web

Las cinco fuentes de la marca en WOFF2, solo con el alfabeto latino (#233). Solo las carga la web:
Android e iPhone siguen con los TTF completos de `@expo-google-fonts` (`src/ui/fontSources.native.ts`).

| Archivo | Origen |
| --- | --- |
| `LibreCaslonText_400Regular.woff2` | `@expo-google-fonts/libre-caslon-text` 0.4.0 |
| `LibreCaslonText_400Regular_Italic.woff2` | `@expo-google-fonts/libre-caslon-text` 0.4.0 |
| `LibreFranklin_400Regular.woff2` | `@expo-google-fonts/libre-franklin` 0.4.2 |
| `LibreFranklin_500Medium.woff2` | `@expo-google-fonts/libre-franklin` 0.4.2 |
| `LibreFranklin_600SemiBold.woff2` | `@expo-google-fonts/libre-franklin` 0.4.2 |

- Libre Franklin sustituye a Plus Jakarta Sans en la app desde P-53 (F2, elegida por Ignacio el 15 de diciembre). El
  peso 700 ya no se carga. La landing conserva su propia fuente.
- Rango: el «latin» de Google Fonts más las flechas U+2190–2193. Se conservan todas las funciones tipográficas y la
  tabla de nombres (autoría y licencia).
- Licencia: SIL Open Font License 1.1, en `OFL-LibreCaslonText.txt` y `OFL-LibreFranklin.txt`. Ninguna de las dos
  declara un nombre reservado, así que el recorte puede conservar el nombre de la familia. El paquete de Expo que las
  trae es MIT.
- Libre Franklin no trae cifras tabulares (`tnum`): la cifra que va sola o en columna va en Libre Caslon Text.
- Se regeneran con `python3 scripts/build-web-fonts.py node_modules/@expo-google-fonts assets/fonts/web` (pide
  `fonttools` y `brotli`).
- Sin `preload`: en la medición de #233 retrasó la carga.
