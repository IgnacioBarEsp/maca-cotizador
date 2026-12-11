# E-067 — Teléfono de quien recibe y costo de envío en el pedido, P-12 A

El 11 de diciembre de 2026 se revisó y cerró el [cambio #260](../../../openspec/changes/archive/2026-12-11-show-order-recipient-contact/design.md#evidencia-local). En un envío, «Datos del envío» muestra el teléfono de quien recibe, con «Llamar» y «Escribir», y el costo del envío. Va en una columna: la etiqueta arriba y el número en su propia línea. Datos ficticios.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Revisión visual | PASS en Edge | El orquestador miró las capturas con datos ficticios a 360 × 800 y a 320 × 640 con el texto al 200 %. `scripts/test-order-detail.mjs` recorre el detalle completo y pasó. |
| Elegido por delegación | P-12 A (orquestador): datos en una columna | Con el texto grande, el número conserva todo el ancho y no se parte. Fila en la [galería](../ux/11-galeria.md#pantallas). |
| Huecos y distancia | PASS | «Llamar» y «Escribir» quedan justo bajo el número que marcan, dentro de «Datos del envío». Sin teléfono o sin costo no queda etiqueta vacía. |
| Alcance de los patrones | PASS | Acciones de texto de la casa. La fila de íconos Escribir, Llamar y Cotizar es solo de la ficha de la clienta y no se usó. |
| Símbolos | PASS | Ningún símbolo nuevo. |
| Familia | PASS | Igual que la ficha de la clienta: el dato y debajo sus acciones. [Local] «Llamar» va primero porque quien entrega casi siempre llama. |
| Nombres, teclado y objetivos | PASS en lo que cambia | `TextAction` mide al menos 48 × 48 px. Las acciones se anuncian «Llamar a quien recibe» y «Escribir a quien recibe»; lo comprueba `OrdersComponents.test.ts`. |
| Texto al 200 % y 320 px | PASS en Edge | El recorrido comprueba a 360 px, a 320 px y a 320 px con el texto duplicado que el número queda en una sola línea, que «Llamar» y «Escribir» miden al menos 48 px de alto bajo él y que nada se sale de la pantalla. También comprueba que «Escribir» abre el chat de ese número. |
| Estados | PASS | Sin teléfono, en blanco, incompleto, con letras, internacional, envío gratis, texto largo, recolección con teléfono residual y pedido anonimizado, en `OrdersComponents.test.ts`. Con la app bloqueada, `Root.tsx` oculta toda la app. |
| Lector de pantalla y Galaxy S21 | SKIP | Quedan para el lote de APK ([#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254)). |
| Pruebas de regresión | PASS | App: 713 pruebas en 3 corridas seguidas (711 antes) y `npm test` completo. TypeScript sin errores. Las 2 pruebas nuevas fallan sin el arreglo. |
| Rollback | PASS | Una copia aislada de `main` en `34edca9` pasó TypeScript y 701 pruebas. No hay campos guardados nuevos. |

## Revisión adversarial

| Revisión | Hallazgos | Cierre |
|---|---|---|
| Código y diseño, contexto limpio (Claude nube), sobre `8bf6752` | 0 Blocker, 1 Major, 3 Minor, 2 Question | El Major, el número en la línea de su etiqueta que se partía con letra grande, se corrigió con P-12 A. Se corrigieron 2 Minor (nombres accesibles y documentación de F-08) y se aceptó 1 (el error silencioso al abrir el marcador, igual que en la ficha de la clienta). El detalle está en el [diseño](../../../openspec/changes/archive/2026-12-11-show-order-recipient-contact/design.md#revisión-adversarial). |

La corrección nació de esa revisión y es posterior a ella. La comprobó después el orquestador, que no la programó: leyó la diferencia, corrió el recorrido de Edge y miró las capturas, sin Blockers ni Majors.
