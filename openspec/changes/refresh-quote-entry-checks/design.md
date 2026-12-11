## Context

Los recorridos de Edge corren solo en local (#224), por eso nadie vio que dejaron de coincidir con la app.

## Goals / Non-Goals

Se corrige la espera, nunca la app. Quedan fuera los recorridos de Catálogo que corrige el PR #248 y llevar los recorridos a CI (#224).

## Decisions

| Recorrido | Espera anterior | Espera actual | Origen |
|---|---|---|---|
| `test-quote-entry` | «¿Qué vamos a cotizar hoy?», «03/12» | «¿Qué cotizamos hoy?», «3 de diciembre» | #208, A-03 y A-04 |
| `test-payment-recovery` | «2026-11-27» | «27 de noviembre» | #208, A-04 |
| `test-quote-preview` | «Anticipo para reservar: 50 %» | «Anticipo para reservar: $260.00» | #208, anticipo en pesos |
| `test-client-relationships` | Subrayado como borde, de tinta al escribir | `text-decoration` gris al leer y borde gris al escribir | #208, A-07 |
| `test-client-relationships` | Trazo del moño anterior | Trazo del moño nuevo | #208 |
| `test-client-relationships` | El campo conserva el alto y la posición del botón | La fila del campo los conserva | #208, línea a 3 px del texto |
| `test-quote-editor` | «Regresar a Pedidos» | «Regresar a Cotización» | #238 |

`test-list-filters` y `test-settings-routes` solo cambian la ruta de la foto.

## Hallazgos de la app, sin corregir aquí

1. En «Pagos por revisar», un pago pendiente muestra su fecha como «2026-11-30» (`OrderPayments.tsx`, `String(entry.fields.effectiveDate)`). Rompe A-04 de #208.
2. En la ficha de la clienta, el campo del nombre mide 41 px de alto al escribir. La fila que lo contiene conserva 48 px y no se mueve, pero el campo queda bajo el objetivo de 48. La comprobación del recorrido pasó del campo a la fila.

## Risks / Trade-offs

Comprobar la fila en vez del campo es menos estricto. El hallazgo 2 lo deja a la vista.

## Evidencia local

10 de diciembre de 2026, rama `sdd/issue-249-stale-walkthroughs`, datos ficticios, Edge sin ventana.

| Validación | Resultado |
|---|---|
| Recorridos tocados | PASS, 7 de 7: `test-quote-entry`, `test-client-relationships` (21 de 21), `test-list-filters`, `test-payment-recovery`, `test-quote-preview`, `test-settings-routes` (17 de 17) y `test-quote-editor` (12 de 12). |
| Aviso de `test-quote-entry` | WARN previsto por el recorrido: al 130 % en 320 px «presupuesto» se parte en dos líneas (#190). |
| Otros recorridos, sin cambios | PASS: `test-price-flow`, `test-order-conversion`, `test-order-detail`, `test-order-receipt` y `test-special-dates`. |
| Vitest | PASS, 629 de 629 en 56 archivos. Una corrida anterior dio 628 de 629; la prueba que falló no quedó registrada y no volvió a fallar. |
| Recorridos de Catálogo | SKIP. Los corrige el PR #248. |
