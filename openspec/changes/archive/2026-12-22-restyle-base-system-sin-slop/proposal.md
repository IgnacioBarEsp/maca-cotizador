## Why

Ignacio encontró genérica la UI del sistema base (#401): píldoras, cápsulas con fondo tenue, botón de contorno, gris al 38 % y una sans sin carácter. Fable dirigió las rondas 7 a 9 sobre los prototipos HTML y Ignacio eligió el 15 de diciembre E1 + D1 + B3 + F2 (R8); la ronda 9 (1A + 2A + 3A + 4B + 5A con 5B) la eligió Fable por delegación y la aprobó Ignacio. Fila P-53 de la galería 11.

Issue: [#409](https://github.com/IgnacioBarEsp/maca-cotizador/issues/409). Fuentes fuera del repositorio: `08-DELTA-SIN-SLOP.md`, `ELECCION-SIN-SLOP.md`, `ELECCION-RONDA-9.md`, `DIRECCION-RONDA-9.md`, `ESPECIFICACION.md` (§2.1, §2.7, §2.9) y los prototipos `tokens.css` (bloque R8) y `ronda-9.css` (§7, «Elegido»).

## What Changes

- **PR 1 · tokens, fuente y 08.** `@expo-google-fonts/libre-franklin` 0.4.2 exacto en lugar de `@expo-google-fonts/plus-jakarta-sans`; WOFF2 latinos regenerados con `scripts/build-web-fonts.py` y su licencia OFL. `theme.ts` apunta `fontAssets.sans*` a Libre Franklin (el 700 deja de cargarse: `sansBold` pasa a 600), así que toda la app hereda la letra. `tokens.ts`: roles `tonal`, `offLabel`, `figure` y `rule`; tipos `button` (serif 17/22), `action`, `state` y `rowFigure`; etiquetas en 500; radios de control 4. Delta de 08 y fila P-53 de la galería 11.
- **PR 2 · componentes.** `SystemButton` (lleno en serif, secundario con raya, apagado tonal sin opacidad), `StatusPill` y `StatusRow` (círculo que se llena por cuartos y palabra), `MoneyLabel` y `ActionFooter` (cifra en `figure`, color en la palabra), `SaveIndicator` (glifo y texto sin fondo), «Sin anticipo» en ocre sin caja, horas de la agenda en Caslon tabular.
- **PR 3 · superficies y profundidad.** `PaperBackground` (degradado y grano fijo), sombras teñidas de tinta solo en hoja, barra inferior, pie de acción, botón lleno, botón flotante y foto; en Noche, filete y sin sombra; con movimiento reducido la sombra no anima.

## Librerías

| Librería | Decisión | Por qué |
|---|---|---|
| `@expo-google-fonts/libre-franklin` 0.4.2 | Instalada, exacta | F2, elegida por Ignacio. Fuente SIL OFL 1.1 sin nombre reservado; paquete MIT. Se importa por peso (`/400Regular`, `/500Medium`, `/600SemiBold`) para que Metro no empaquete los 18 TTF. |
| `@expo-google-fonts/plus-jakarta-sans` 0.4.2 | Retirada | F2 la sustituye en la app; la landing conserva la suya en su propia carpeta. |

## Non-goals

- Migrar pantallas al sistema base: lo hacen los lotes 3 a 7 (el lote 4, #404, #406 y #408, está en curso).
- Cambiar textos, orden, estados o tiempos.
- Encender Noche en la app (lote 7) o tocar la landing.
- Las franjas de aviso con fondo tenue (`franja-aviso`), que Fable no decidió.
- El kit viejo (`kit.tsx`): solo hereda la letra por `fontAssets`.

## Capabilities

### Modified Capabilities

- `product-experience`: el sistema base cambia de forma (P-53) y suma papel con luz y profundidad solo en lo que flota.

## Impact

`src/ui/system/`, `src/ui/theme.ts`, `src/ui/fontSources*.ts`, `assets/fonts/web/`, los fixtures de `scripts/` que cargaban Plus Jakarta Sans y la documentación de 08 y 11. Las pantallas existentes solo cambian de letra (por `fontAssets`). Rollback: revertir los PR.
