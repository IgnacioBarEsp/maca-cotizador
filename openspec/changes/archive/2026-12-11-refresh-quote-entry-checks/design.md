## Context

Los recorridos de Edge corren solo en local (#224), por eso nadie vio que dejaron de coincidir con la app.

## Goals / Non-Goals

Se corrige la espera, nunca se afloja. En la app solo se corrige la fecha cruda. Quedan fuera el alto de los campos de la ficha de la clienta ([#250](https://github.com/IgnacioBarEsp/maca-cotizador/issues/250), P-05) y llevar los recorridos a CI (#224).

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

`test-quote-entry` comprueba además el orden de «Pendientes», y `test-payment-recovery`, que ninguna fecha ISO quede a la vista. `test-list-filters` y `test-settings-routes` solo cambian la ruta de la foto.

## Defectos de la app

1. **Fecha cruda, corregida.** En «Pagos por revisar», un pago pendiente mostraba «2026-11-30». Ahora usa `formatShopDate`, como el pago recuperado de la misma lista. Se arregla con un dato (08, paso 0): no cambia estructura, texto, color ni tamaño, y no hay variantes que dibujar. Queda como nota [Local] de P-01 en la [galería](../../../../docs/residencia/ux/11-galeria.md). `OrdersComponents.test.ts`, `designContract.test.ts` y `test-payment-recovery` fallan si vuelve.
2. **Campos de la ficha de la clienta, fallo conocido.** Al escribir, «Nombre» mide 41 px de alto, «Nota» 26 y «Teléfono» 23. Deben medir al menos 48. Se corrige en [#250](https://github.com/IgnacioBarEsp/maca-cotizador/issues/250) (P-05). `test-client-relationships` mide cada campo, escribe `KNOWN-FAIL` con su alto y el issue, y falla en cuanto el campo llegue a 48, para que #250 vuelva a poner la comprobación normal. La fila no se mueve al editar, y eso se comprueba aparte (A-07 de #208).

## Prueba que se agotaba

`designContract.test.ts`, «fuera de Catálogo no vuelven las cajas blancas» (#201), pasaba de 5 s con la PC ocupada porque analizaba todas las pantallas en cada mutación. Ahora analiza una sola vez la que no cambió: baja de 1.3 a 0.25 s y conserva las mismas mutaciones y el mismo límite.

## Risks / Trade-offs

Un fallo conocido no pone en rojo el recorrido. Por eso imprime el defecto en cada corrida y caduca solo cuando se corrige.

## Evidencia local

10 de diciembre de 2026, rama `sdd/issue-249-stale-walkthroughs` con `main` en `0b16203`, datos ficticios, Edge sin ventana.

| Validación | Resultado |
|---|---|
| Recorridos tocados | PASS, 7 de 7: `test-quote-entry`, `test-client-relationships`, `test-list-filters`, `test-payment-recovery`, `test-quote-preview`, `test-settings-routes` y `test-quote-editor`. |
| Alto de los campos de la ficha de la clienta | FAIL conocido, ajeno a este cambio: «Nombre» 41 px, «Nota» 26 y «Teléfono» 23 ([#250](https://github.com/IgnacioBarEsp/maca-cotizador/issues/250)). |
| Aviso de `test-quote-entry` | WARN previsto por el recorrido: al 130 % en 320 px «presupuesto» se parte en dos líneas (#190). |
| Otros recorridos, sin cambios | PASS: `test-catalog-flow`, `test-catalog-tabs`, `test-excel-import-recovery`, `test-bouquet-sheet` y `test-order-detail`. |
| Vitest y TypeScript | PASS, 3 corridas seguidas con 639 de 639. Sin errores de tipos. |
| Rollback | PASS. Una copia aislada de `main` en `0b16203` pasó 636 de 636. No hay campos guardados nuevos. |

## Revisión adversarial

Contexto limpio sobre `e357d5d`: 0 Blocker, 1 Major, 5 Minor, 1 Question. Quien corrigió lo comprobó con las pruebas de arriba; no hubo segunda revisión independiente.

- **M1** corregido: se mide otra vez el campo, no la fila, y el defecto queda como fallo conocido de #250.
- **Minor 1** corregido: «Nota» y «Teléfono» también se miden.
- **Minor 2** corregido: la fecha cruda se arregló y `designContract.test.ts` detecta una fecha guardada impresa tal cual.
- **Minor 3** corregido: `test-quote-entry` comprueba el orden de «Pendientes».
- **Minor 4** corregido: `test-quote-editor` usa la foto versionada y ya no cae en silencio a una imagen sintética.
- **Minor 5** corregido: la línea base y este diseño cuentan con el PR #248 en `main`, y la prueba que se agotaba quedó identificada y acelerada.
- **Question** resuelta: la fecha se corrige aquí y los campos van en #250.
