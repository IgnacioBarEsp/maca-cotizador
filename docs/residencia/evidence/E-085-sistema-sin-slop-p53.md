# E-085 — Sistema base «sin slop», P-53

Issue: [#409](https://github.com/IgnacioBarEsp/maca-cotizador/issues/409). Change: `restyle-base-system-sin-slop` (tareas y
readiness en su carpeta de OpenSpec). Galería: P-53 en [11-galeria.md](../ux/11-galeria.md). Capturas por PR:
[PR 1](../ux/propuestas/p53/pr1/capturas.md) · [PR 2](../ux/propuestas/p53/pr2/capturas.md) · [PR 3](../ux/propuestas/p53/pr3/capturas.md).

## Qué se entrega

La forma «sin slop» que Ignacio aprobó el 15 de diciembre, solo en el sistema base (`product/app/src/ui/system/`),
`theme.ts` y las fuentes: R8 (E1 estado con glifo, D1 guardado en tinta y glifo, B3 botón editorial, F2 Libre Franklin)
y la ronda 9 (1A palabra en ocre, 2A secundario con raya, 3A un dato y una letra, 4B fila entre filetes, 5A papel con luz
con 5B sombra de lo que flota). Ningún texto, orden, estado ni tiempo cambia. Las pantallas heredan la letra por
`fontAssets` y la forma de los componentes al migrar al sistema base.

En tres PR: tokens, fuente y 08; componentes; superficies y profundidad.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por Ignacio | P-53: E1 + D1 + B3 + F2 (15 de diciembre), y la ronda 9, 1A + 2A + 3A + 4B + 5A con 5B, que Fable eligió por delegación y Ignacio aprobó. |
| Huecos y acciones lejos | No. Ningún ancho ni alto cambia: el botón conserva 52 y la fila de agenda 72. |
| Patrón fuera de su alcance | El círculo solo es del estado del pedido y la sombra solo de lo que flota. La raya fina será solo del secundario cuando el PR 2 quite el subrayado de lo editable del kit (regla 7, tarea 3.6); hasta entonces el kit subraya lo editable en 11 pantallas (QA #410, m2). |
| Un símbolo, dos significados | Riesgo anotado: el relleno tonal es del botón apagado y de la opción sin elegir; los separa la letra y la causa escrita. |
| Familia | Serif en títulos, botón lleno y cifra sola; Libre Franklin en el resto; el color va en la palabra. |

## Evidencia

- **PR 1 (tokens, fuente y 08).** Vitest de la app 1643/1643, `tsc` sin errores, pruebas de `scripts/` 25/25 y
  `src/flows` 9/9. Edge a 360 × 800, Día, Noche y 200 %: 0 palabras partidas, 0 cajas fuera, zonas táctiles de 48.
  [Comparación con P3 de la R8](../ux/propuestas/p53/pr1/comparacion-pr1.png).
- **Revisión R1 de QA del PR 1** (`REVISION-P53-1-R1.md`, fuera del repositorio): fusionable, 0 Blocker, 0 Major, 2 Minor
  y 6 Nit. m1 corregido (cifras tabulares solo en la Caslon, hora de la agenda en Caslon y una prueba que lo vigila); m2
  pasa a las tareas 3.6, 3.7 y 5.4; Nits n1, n2, n4, n5 y n6 corregidos, n3 (radio del flotante) en el PR 3.
- **PR 2 (componentes).** Estado E1 con glifo (`StateGlyph`), guardado D1, dinero 1A en filas, pie y detalle del pie,
  botón B3 con secundario de raya y apagado tonal sin opacidad. Integrado con main tras el lote 4 (#404 y #406). Vitest
  de la app 1739/1739 y `tsc` sin errores. Edge a 360 × 800, Día, Noche y 200 %: 0 FAIL.
  [Comparación con la ronda 9](../ux/propuestas/p53/pr2/comparacion-pr2.png). Nota: al 100 % la agenda corta el final
  de una clienta larga en lugar de crecer a tres renglones (regla de Fable R2, ajuste 1).
- **PR 3 (superficies y profundidad).** Papel con luz (`Paper`: degradado y grano fijo) en el editor, la tarjeta y la
  vitrina; sombras de dos capas teñidas de tinta solo en lo que flota, en Día; Noche con superficie y filete; `Surface`
  entre filetes (4B); apagado de `Stepper` e `IconButton` en `offLabel`. Vitest 1748/1748, `tsc` sin errores. Edge:
  vitrina 0 FAIL, editor y tarjeta sin hallazgos. Android exportado con Hermes.
  [Comparación con la ronda 9](../ux/propuestas/p53/pr3/comparacion-pr3.png). Pendiente: ver la sombra en un teléfono.
