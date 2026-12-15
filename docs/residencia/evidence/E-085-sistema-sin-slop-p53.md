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
| Huecos y acciones lejos | No. El botón conserva 52 y la fila de agenda 72; solo crece a unos 92 cuando el nombre completo de la clienta no cabe en el segundo renglón (§2.2). |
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
  [Comparación con la ronda 9](../ux/propuestas/p53/pr2/comparacion-pr2.png). Tras la revisión R1 de QA del #411
  (`REVISION-P53-2-R1.md`, fuera del repositorio; 1 Major, 5 Minor y 3 Nit): la agenda mide el nombre completo y, si no
  cabe, baja la persona al tercer renglón con su modalidad (ESPECIFICACION §2.2, Fable por delegación; fila de unos
  92 px), sin «…»; la etiqueta del lleno llega a 32/38 a × 2 (dos renglones y 92 px en lugar de tres y 148); el glifo
  del guardado crece hasta 24; «+ Pedido» tiene radio 4; nuevas pruebas matan las alteraciones que sobrevivían; el
  importe de `ListRow` va en Caslon y en `figure` (m1 de R2 del #410).
  Tareas 3.6 y 3.7: lo editable del kit se lee por el lápiz, sin subrayado (regla 7), con las regresiones de
  `designContract.test.ts` sustituidas; tres pruebas de forma nuevas (`shapeRules.test.ts`); el precio de la tarifa del
  chip en Caslon y `figure`. El contorno de los botones del kit viejo (29 usos) se reparte por papel, como decidió Fable:
  lleno B3 o secundario con raya, dibujados por `SystemButton`, con una prueba de los papeles y sus casos negativos
  ([capturas](../ux/propuestas/p53/pr2/botones-por-papel/README.md)).
  Tras la revisión R2 de QA del #411 (`REVISION-P53-2-R2.md`, fuera del repositorio; 1 Major): M1 corregido (tarea 3.9).
  Las cifras chicas dentro de un texto siguen §2.10: en la pista del campo («Quedará saldo $0.00») y en la meta de
  `ListRow` («4 tallos · $100.00») solo el importe va en Caslon y `figure`, y «Quedará saldo» en salvia
  (`AmountText`). La prueba 2 de `shapeRules.test.ts` suma esos dos casos y la 3 cambia su ejemplo.
- **Revisión R2 de QA del PR 1** (`REVISION-P53-1-R2.md`, fuera del repositorio): 1 Major. M1 corregido (tarea 2.8): `t.money`
  ya no va en una frase; cada importe en su `<Text>` (`AmountText`), en Caslon y `figure`, con su prueba. n1 (cantidad del
  `Stepper`) lo decidió Fable para el PR 3: Franklin 600 con ancho fijo.
- **PR 3 (superficies y profundidad).** Papel con luz (`Paper`: degradado y grano fijo) en el editor, la tarjeta y la
  vitrina; sombras de dos capas teñidas de tinta solo en lo que flota, en Día; Noche con superficie y filete; `Surface`
  entre filetes (4B); apagado de `Stepper` e `IconButton` en `offLabel`. Vitest 1748/1748, `tsc` sin errores. Edge:
  vitrina 0 FAIL, editor y tarjeta sin hallazgos. Android exportado con Hermes.
  [Comparación con la ronda 9](../ux/propuestas/p53/pr3/comparacion-pr3.png). Pendiente: ver la sombra en un teléfono.
  Integrado con el lote 4 completo: «Apartar pedido» (#408) también va sobre el papel; su script, sin hallazgos.
  Tras la revisión R1 de QA del #412 (`REVISION-P53-3-R1.md`, fuera del repositorio; 1 Major, 5 Minor y 4 Nit) y el visto
  bueno de Fable (tarea 4.9): la ficha del ramo entre filetes y su foto con la sombra baja; el aviso flotante con la sombra
  media teñida (ninguna en Noche); `meta` de Día en `#525C66`; los importes chicos en Caslon y `figure`; la cantidad en
  Franklin 600 con hueco fijo; «modalidad · nombre» en la agenda. **El grano queda solo en la web:** en Android, React
  Native arma un mapa de bits del tamaño de la vista para el mosaico y lo repite en píxeles físicos; mientras no se mida
  en un teléfono, Android lleva solo el degradado, la salida que prevé ESPECIFICACION §2.10. Pendiente: medir la sombra
  y el grano en un teléfono real.
- **Remate de §2.7** (tarea 4.10, Fable por delegación): causa escrita bajo los cinco botones apagados que no la tenían,
  con la condición real del código; «Marcar entregado» en el lleno B3; el flotante en Noche sin filete ni sombra;
  «Empezar uno aquí» como secundario con raya; la muestra «Ganas» de la vitrina con la regla del pie real.
  [Capturas](../ux/propuestas/p53/remate/README.md).
