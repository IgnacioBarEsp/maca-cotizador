# E-027. Consistencia de precios al cambiar de tamaño en el cotizador

Cambio asociado a [#180](https://github.com/IgnacioBarEsp/maca-cotizador/issues/180) (`keep-quote-size-price-consistent`). Línea base anterior: `3a30373` (`origin/main`), tras cerrar `#164` (`E-022`); DoR 13/13 PASS.

## Problema reproducido y comportamiento posterior

| Caso con datos ficticios | Antes (`3a30373`) | Después (`keep-quote-size-price-consistent`) |
| --- | --- | --- |
| `0.5 × 1.3333` (`$480.00`, factor `× 2`) | Catálogo `0.66665` (`83198` c) vs `resizeDraft` `0.667` (`83232` c): **34 centavos** de diferencia | Ambas rutas devuelven `0.66665`, costo `31999` c y venta `83198` c (**0 centavos** de diferencia) |
| Cantidad pequeña `0.001 × 0.2` | Catálogo `0.0002`, `resizeDraft` rechazaba como cero | Ambas rutas devuelven `0.0002` exacto |
| Divisiones pequeñas (`0.001 / 3` tras `×3 → Normal`) | Rechazado por redondeo a 3 decimales | Mantiene 3 decimales (`0.333` en `1 / 3`) y usa 7 decimales (`0.0003333` o `0.0000667`) cuando 3 darían cero |
| Edición de otra línea / cambios sucesivos | Recalculaba desde el valor redondeado previo | `WeakMap` por objeto de línea conserva la base racional exacta de las líneas intactas |
| Botones `−` y `+` en `Stepper` (`kit.tsx`) | `0.66665 → + → −` corrompía a `0.667`; `0.0002 → +` devolvía `0.5` | `stepQuantity` suma/resta exactamente en `Rational` hasta 7 decimales (`0.66665` y `0.0002`) |
| Desborde (`500000000 × 2`) | Solo lo rechazaba `resizeDraft` tras calcular | Validación compartida (`assertRepresentableLines`) lo rechaza tanto al abrir desde Catálogo como al cambiar tamaño |

## Verificación automática y en Edge

| Validación | Resultado |
| --- | --- |
| App | PASS · 46 archivos, 478 pruebas de Vitest (`repository.test.ts` 48/48, `format.test.ts` 4/4, `QuoteFlow.test.ts` 2/2, `designContract.test.ts` 88/88, `vocabulary.test.ts` 86/86) y 9 de Node, `typecheck` PASS y `export:web:local` PASS |
| Shared | PASS · 11 archivos, 107 pruebas y `typecheck` PASS |
| OpenSpec local estricto | PASS · 18 de 18 |
| Regresión Edge en cotizador (`test-quote-editor.mjs`) | PASS · flujo completo de `QuoteFlow` en Edge a 360 × 800 y 320 × 560 sin errores de consola |
| Android 15 en emulador de 16 KB | PASS · catálogo y cotización coinciden y el teclado acepta siete decimales. Se resolvió `debt-d135974019e4`. |

## Revisión adversarial independiente (Codex CLI)

La revisión independiente de Codex (`gpt-6.2-sol`, sandbox `read-only`, excluyendo `docs/residencia/private/`) reportó **0 Blockers**, **4 Majors** y **2 Minors** (más 1 pregunta sobre copia al catálogo):

1. *Major 1 (base por arreglo completo perdida al agregar o editar otra línea):* se sustituyó `WeakMap` del arreglo completo por `unscaledByLine` indexado por cada objeto de línea individual, manteniendo intacta la base de las líneas no editadas y copiándola en `repriceDraft` / `toggleSeasonPrices`.
2. *Major 2 (`0.001 / 3` colapsaba a cero):* `formatScaledQuantity` conserva 3 decimales cuando el resultado a 3 lugares es positivo (`0.333`, manteniendo `saveQuoteAsModel` estable) y usa la precisión de 7 decimales cuando a 3 daría cero (`0.0003333`, `0.0000667`).
3. *Major 3 (`Stepper` en `kit.tsx` truncaba a 3 decimales):* se implementó `stepQuantity` exacto con `Rational` en `format.ts` conectado a `Stepper` (`kit.tsx`) para preservar hasta 7 decimales al usar `−` y `+`.
4. *Major 4 (`openBouquetQuote` permitía cantidades > 9 dígitos):* `assertRepresentableLines` valida ahora tanto la apertura directa desde Catálogo como `resizeDraft`.
5. *Minor 5 (texto pendiente al cambiar tamaño con cantidad inválida):* `QuoteFlow.tsx` detecta `invalidQty` al pulsar tamaño, enfoca la línea con error y conserva el texto escrito indicando el límite de hasta 7 decimales.
6. *Minor 6 y Pregunta 7 («Original» vs «Normal» y precisión de 3 decimales en `saveQuoteAsModel`):* documentados como decisiones vigentes de #164 y regla del diccionario de catálogo (`product-catalog`), fuera del alcance de #180.

## Alcance visual y continuidad del protocolo 08

`#180` no introduce componentes, pantallas ni cambios de diseño respecto al editor de cotización aprobado en [#164 / E-022](E-022-quote-editor-in-place.md). Se conserva vigente la auditoría visual de `E-022` (11 elementos ≤ 12, 0 líneas de ayuda, `primer vistazo` **PASA** y `prueba en frío` con FALLA en el texto «Ver tarjeta» registrada como aceptado por Ignacio el 1 de diciembre de 2026), sin regresiones tras verificar `designContract.test.ts` (`88/88` PASS) y `test-quote-editor.mjs` en Edge.

## Repetición del recorrido en Edge

Las 478 pruebas de Vitest, las nueve de Node y los tipos pasaron. La repetición de Edge pasó las diez comprobaciones de interacción, incluido el cambio de tamaño, y falló en la comprobación global de consola por tres avisos de foco dentro de un contenedor con `aria-hidden`. Los tres avisos se reprodujeron con el editor original de `3a30373`. En esa ejecución también apareció una diferencia intermitente en la medición del ancho del subrayado del precio.

La rama corrige ambos hallazgos. En web los paneles ocultos usan `display: none` y el editor visible bajo la confirmación usa `inert`. La prueba del subrayado mide ambos anchos en la misma evaluación y espera la aplicación de `onLayout` sin ampliar la tolerancia de tres píxeles. Pasaron dos recorridos consecutivos completos en Edge, 11 de 11 en cada uno, con cero avisos y el retorno de foco previsto. OpenCode revisó el diagnóstico con un caso ficticio.

## Cotizar el tamaño mostrado en Catálogo

El emulador reprodujo el fallo desde la ficha. El tamaño ficticio «Fracción» mostraba $519.99 y «Cotizar este ramo» abría el tamaño Original a $390.00. La ficha pasa ahora al editor la variante que usa para mostrar el precio. El APK corregido abrió «Fracción» con 0.66665 paquetes a $519.99 y el teclado aceptó 0.6666501. PASS en Android 15, 16 KB y 360 × 800. SHA-256 del APK de prueba `958C5C5455B567EE4AEC491BCDF73A340AEE8CC7D49A91D2642BAAC59C1705C3`.

La regresión en Edge fallaba antes con 48823 centavos en el editor frente a 97647 en Catálogo. Después pasó con el tamaño «Grande» y «Normal», con 12 verificaciones de 12 y cero avisos en el recorrido completo. Tipos y 478 pruebas de App más 9 de Node pasaron.

## Integración con `main` después de #168 (4 de diciembre)

La ficha del ramo de #168 (alternativa A, elegida por Ignacio el 1 de diciembre) ya no tiene un selector «Ver el precio del tamaño». Ahora muestra todos los tamaños a la vez, cada uno con su precio, y el precio base junto al nombre. Con ella desaparece la causa del fallo: no hay un tamaño «que se está viendo» con un precio distinto al que se cotiza. Prevalece el diseño aprobado. «Cotizar este ramo» abre el tamaño Original con el precio base que muestra la ficha. El paso de la variante de la ficha (`onQuote(model, variantId)`) no se integra.

La garantía de #180 se conserva y se prueba sobre la ficha nueva. En Edge, la ficha lista «Grande» a $976.47; al cotizar y elegir «Grande» en el editor, el precio es 97647 centavos y la cantidad de rosas es 24. El escenario de `product-quoting` se actualizó a «Size prices on the bouquet sheet match the quoter». Validación: tipos, 512 pruebas de App, `test-quote-editor.mjs` 12 de 12 y `test-bouquet-sheet.mjs` PASS.
