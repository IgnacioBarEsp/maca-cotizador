# Pagos por revisar · #550

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/550) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Ventas](E-543-ventas-web.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-115. Pagos por revisar en la web conectada. |
| Huecos | Los pagos marcados se leen en una lista propia y el detalle del pedido abre la revisión. |
| Alcance | Marcar, confirmar, anular con confirmación y corregir fecha. El pago no se edita. |
| Símbolo | El motivo y el resultado se leen junto al importe. |
| Familia | Conserva la familia de Pedidos y de la ficha del pedido. |

F-23. Los datos de las pruebas son sintéticos. No se usan valores reales.

## Resultado

- Marcar escribe solo paymentChecks117 en el pedido y deja intacto el pago.
- Confirmar escribe result verificado, resolvedAt y resolvedBy sin tocar el pago y lo saca de la lista.
- Anular pide confirmación en un diálogo modal, registra la reversa y result anulado en la misma transacción y conserva el original. El «Anular pago» directo exige un motivo sin preselección, deshabilita el botón con su causa y deja el mismo rastro. Anular y corregir fecha muestran «Pago anulado.» / «Fecha corregida.» con «Deshacer» durante 8 s antes de encolar; «Deshacer» no escribe y vencer, salir o desmontar encola una sola vez.
- Corregir fecha anota un solo pago nuevo con replaces, el mismo importe y método, conserva la hora y usa una fecha pasada distinta; saldo y anticipo cuentan solo el reemplazo.
- Una segunda corrección, corregir un pago reversado o cambiar importe, método o fecha se rechaza sin efectos.
- Una revisión vieja, un pago de otro pedido o taller, campos de dinero o más de 8 KiB se rechazan sin modificar el estado.
- Una app con protocolo 3 recibe 426 protocol_unsupported con minProtocolVersion 4 y muestra el aviso de actualizar la app.
- El rastro de auditoría es solo de agregar: conserva issue, by y at en entradas resueltas, no permite quitarlas con `{}` ni `null`, y solo una re-marca con by === uid puede reabrirlas sin dejar resolvedAt ni resolvedBy.
- En la agenda, una edición propia rechazada de estado, entrega o nota muestra «No se guardó tu cambio en estado. Otra persona cambió este pedido.», «No se guardó tu cambio en entrega. Otra persona cambió este pedido.» o «No se guardó tu cambio en nota. Otra persona cambió este pedido.»; un conflicto de quote también muestra aviso. «Entendido» descarta solo el conflicto mostrado y recarga.

e2e: `product/app/scripts/test-workshop-quote-117.mjs` con datos ficticios sobre el paquete de laboratorio 550-web-1, con main (#547) ya fusionado.

| Navegador | Resultado |
|---|---|
| Edge 1366 × 850 | PASS |
| WebKit 390 × 844 | PASS |
| WebKit con texto al 200 % | PASS en dos de tres corridas. La que falló no pudo guardar el borrador de la cotización: es la carrera de guardados de #574, que también aparece en main. |

## Control

Tipos correctos en shared, app y server con `npx tsc --noEmit`.

- Shared: 43 archivos y 575 pruebas en verde con `npx vitest run --root product/shared`.
- App: 189 archivos y 2419 pruebas en verde con `npx vitest run --root product/app`.
- Server: 5 archivos y 75 pruebas en verde con `npx vitest run test/payment-review.test.ts test/orders.test.ts test/delivery.test.ts test/pricing.test.ts test/sync.test.ts`.

Revisión adversarial: 0 Blocker y 0 Major pendientes. Se corrigieron los dos Minor de la séptima vuelta: el rastro de auditoría en `paymentChecks117` y el aviso de «Entendido» para ediciones propias rechazadas y conflictos de quote.

## Recuperación

Si un pago revisado debe revertirse, se anula el pago o se corrige la fecha con un movimiento nuevo; el original permanece en el historial. Publicación: el Worker y la web se publican juntos con «Publicar taller»; la web en caché recibe 426 y muestra el aviso de actualizar; al recargar toma el paquete nuevo. Reversión: es solo de la interfaz; volver al Worker v3 después de guardar un `replaces` haría que las apps v3 cuenten doble, así que el Worker v4 se queda. Ocultar «Pagos por revisar» conserva los pagos y `paymentChecks117`. Ver [límites](../descartadas.md).
