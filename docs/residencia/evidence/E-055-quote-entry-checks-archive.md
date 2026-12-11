# E-055 — Recorridos y spec de entrada a cotizar

El 10 de diciembre de 2026 se cerró el [cambio #249](../../../openspec/changes/archive/2026-12-11-refresh-quote-entry-checks/design.md#evidencia-local). Siete recorridos de Edge y la spec de Cotizar vuelven a describir la app actual. Lo único que cambia a la vista es la fecha de un pago pendiente en «Pagos por revisar»: «30 de noviembre» en lugar de «2026-11-30».

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Revisión visual | PASS · Edge | Se miraron capturas nuevas de «Pagos por revisar» a 360 × 800, con el pago recuperado y el pendiente juntos. |
| Elegido por delegación | Se arregla con un dato, sin variantes | Paso 0 de [08](../ux/08-protocolo-de-diseno.md). La forma de la fecha ya era de la casa (#208, A-04). Queda como nota [Local] de [P-01](../ux/11-galeria.md#pantallas), el flujo de cobro; no es una variante nueva. No se pidió crítica externa, porque no hay alternativas que comparar. |
| Huecos y distancia | PASS | La fecha sigue junto al importe, en el mismo lugar. |
| Alcance de los patrones | PASS | Ningún patrón nuevo. La línea usa el mismo texto que el pago recuperado. |
| Símbolos | PASS | Ningún símbolo nuevo ni cambiado. |
| Familia | PASS | Los dos pagos de la lista escriben la fecha igual, como el resto de la app. |
| Nombres, teclado y objetivos | PASS en lo que cambia · Edge | La fecha es texto, sin foco ni acción. `test-payment-recovery.mjs` comprueba los objetivos de 48 px de la sección. |
| Ancho de 320 px | PASS · Edge | «Pagos por revisar» a 320 × 560, sin desplazamiento lateral. |
| Estados | PASS | Pago recuperado, pago pendiente y pago sin registro, en `OrdersComponents.test.ts`. La lista no consulta la red para mostrarse. |
| Campos de la ficha de la clienta | FAIL conocido · ajeno a este cambio | Al escribir, «Nombre» mide 41 px de alto, «Nota» 26 y «Teléfono» 23; deben medir al menos 48. `test-client-relationships.mjs` lo imprime como `KNOWN-FAIL` y apunta a [#250](https://github.com/IgnacioBarEsp/maca-cotizador/issues/250). |
| Lector de pantalla y Galaxy S21 | SKIP | Quedan para el lote de APK, según [E-037](E-037-house-notices-cards-and-pills.md) y [E-039](E-039-app-soul-foundations.md). |
| Pruebas de regresión | PASS | App: 639 pruebas, en 3 corridas seguidas. TypeScript sin errores. Los 7 recorridos tocados y 5 de Catálogo y Pedidos, en Edge. |
| Rollback | PASS | Una copia aislada de `main` en `0b16203` pasó 636 pruebas. No hay campos guardados nuevos. |

## Revisión adversarial

| Revisión | Hallazgos | Cierre |
|---|---|---|
| Código, spec y recorridos, contexto limpio, sobre `e357d5d` | 0 Blocker, 1 Major, 5 Minor, 1 Question | El Major, una comprobación de 48 px que medía la fila y no el campo, se corrigió: se mide el campo y el defecto queda a la vista. Los 5 Minor también se corrigieron. El detalle está en el [diseño](../../../openspec/changes/archive/2026-12-11-refresh-quote-entry-checks/design.md#revisión-adversarial). |

La corrección de la fecha nació de esa revisión y es posterior a ella. La respaldan las pruebas y las cuatro preguntas de arriba, no una segunda revisión independiente. Las capturas y el informe se conservan fuera del repositorio.
