# E-071 — Ramo, Envío y Total en el comprobante del pedido, P-15 A′

El 11 de diciembre de 2026 se programó P-15 A′ en la rama `nube/p15-comprobante-envio-codigo`, que llega a `main` por `sdd/issue-281-receipt-shipping` (issue [#281](https://github.com/IgnacioBarEsp/maca-cotizador/issues/281), [change](../../../openspec/changes/show-receipt-shipping-breakdown/design.md)). En un envío con costo, el comprobante se lee como una suma. El texto compartido dice «Ramo · $800.00», «Envío · $150.00» y «Total · $950.00». En la tarjeta, que es también el PNG, cada línea es una fila de dos columnas: «Ramo» o «Envío» a la izquierda, con la letra chica y gris de «Total», y el monto a la derecha, alineado con el del total. Datos ficticios. Esta evidencia sigue abierta: faltan la crítica externa y las capturas.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Una sola fuente | PASS por construcción | La tarjeta y `receiptText` usan `receiptBreakdownLines` de la proyección pública; el PNG es la captura de la tarjeta. |
| Lo que sale del teléfono | PASS | Solo el monto del ramo y el costo del envío, que paga la clienta. `receipt.test.ts` sigue buscando los centinelas de receta, costos y datos privados. |
| Anticipo, total, pagado y saldo | Sin cambio | El diff no toca `payments.ts`, `OrderWizard.tsx` ni `repository.ts`. |
| Estados | PASS | Envío con costo, recolección (también con un costo de envío guardado que cuadra), envío sin costo y cifras que no cuadran. |
| Pruebas de regresión | PASS | App: 821 pruebas en 3 corridas seguidas sobre `ea07e93`, más 15 de node. Shared: 125. TypeScript sin errores en app y shared. Ver «Pruebas» abajo. |
| Revisión adversarial | PASS: 0 Blocker, 0 Major, 5 Minor, 3 Question | Contexto limpio en la nube sobre `fa5f53c`, código y diseño. Ver «Revisión adversarial» abajo. |
| Capturas a 360 × 800, 320 × 560 y 200 % | SKIP | Sin navegador para la app en la nube: no hay Edge ni Chromium y la red no deja descargarlos. Queda para el orquestador. |
| Crítica externa | SKIP | Codex sobre esta versión, antes de fusionar (orquestador). |
| Rollback | Por construcción | Revertir el PR; no hay campos guardados nuevos. |

### Revisión visual

Respuestas de la mitad de diseño de la revisión adversarial, leídas en el código y la galería. No son capturas: esas siguen en SKIP.

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-15 A′, por el orquestador el 11 de diciembre de 2026 ([galería](../ux/11-galeria.md#pantallas)). |
| Huecos y distancia | Ninguno muerto: las dos filas van pegadas al total que explican, dentro de la misma tarjeta y con su `gap`. Sin envío con costo la tarjeta queda igual que antes. |
| Alcance de los patrones | Ninguno nuevo: `Body` y el `AmountPanel plain` existente, cuyo borde superior hace de línea de suma. Solo en un envío con costo que cuadra. |
| Símbolos | Ninguno nuevo. «Envío» nombra la línea de entrega y, abajo, el costo; la galería eligió esa palabra en A′. Queda como pregunta para el orquestador (Q1 de la revisión): «Costo de envío», como en el detalle (P-12), o una nota [Local]. |
| Familia | La misma: montos alineados a la derecha como el total, etiquetas con la letra chica y gris de «Total» y sin dorado nuevo. |

## Pruebas

Corridas del 11 de diciembre de 2026 sobre `ea07e93`, con `--maxWorkers=2`:

- `npx tsc --noEmit` en `product/app` y `product/shared`: sin errores.
- `npx vitest run` en `product/app`: 66 archivos y 821 pruebas, las 821 pasan, en 3 corridas seguidas. `node --test` con los 3 scripts de `npm test`: 15 de 15.
- `npx vitest run` en `product/shared`: 12 archivos y 125 pruebas, las 125 pasan. El diff no toca `shared`.
- Fallan sin el cambio: con `receipt.ts` y `OrderReceiptScreen.tsx` de `main` y las pruebas de P-15, fallan 5 (la lista de campos permitidos, la suma en el texto, recolección y envío sin costo, cifras que no cuadran y la tarjeta). La revisión adversarial lo repitió sobre `fa5f53c` con el mismo resultado.
- Las dos pruebas de la revisión fallan antes de su arreglo: quitar `order.modality !== 'envio'` de `shippingBreakdown` rompe «una recolección con costo de envío que cuadra no muestra «Ramo» ni «Envío · $…»» (1 de 47 en `receipt.test.ts` y `OrdersComponents.test.ts`), y la prueba de `designContract.test.ts` sobre la letra de las etiquetas falla con `<Body>{label}</Body>`.
- `npm run openspec:validate`: 21 de 21. `npm run project-os:check`: PASS.
- `npm run sdd:ready:propose -- --issue 281`: no corre en la nube; consulta el issue por GraphQL y la red responde 403. El issue se leyó por la API REST: abierto, con «Historia Original» y «Enriquecida».

## Revisión adversarial

Desde un contexto limpio en la nube, sobre `fa5f53c`: 0 Blocker, 0 Major, 5 Minor, 3 Question. Corrió TypeScript, Vitest completo de la app, OpenSpec y una mutación.

- Minor 1, docs que describían «Ramo · $8.00» con espacios que no se parten cuando la tarjeta ya era una fila de dos columnas, y esta evidencia con 806 pruebas de un commit viejo: corregido en el diseño, la propuesta, el TLDR, el delta del spec, la galería y aquí.
- Minor 2, la condición de modalidad sin prueba: corregido con una prueba en `receipt.test.ts` que falla con la mutación.
- Minor 3, «Ramo» y «Envío» más fuertes que «Total»: corregido, las etiquetas van con `Body muted` (la letra de «Total») y la misma línea base; lo fija `designContract.test.ts`.
- Minor 4, la propuesta decía que no había issue: corregido, #281 en la propuesta, la revisión de residencia y `readiness.json`.
- Minor 5, el script de navegador del comprobante no tiene un envío con costo: abierto. Sin navegador en la nube no se puede correr ni comprobar; va con las capturas.
- Q1 («Envío» en la línea de entrega y en la suma), Q2 («Ramo» para cualquier producto) y Q3 (mitad visual sin ver): quedan para el orquestador.

## Rollback

Revertir el PR. Los campos `items` y `shipping` solo existen en la proyección en memoria; no hay datos ni esquema que recuperar.
