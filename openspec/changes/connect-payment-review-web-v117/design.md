## Context

La app nativa ya marca y resuelve pagos. Referencias: P-55 A-R2, #429 y [OrderPayments.tsx](../../../product/app/src/ui/OrderPayments.tsx). La web v1.17 aún no ofrece «Pagos por revisar». La elección visual es P-114 y el flujo es F-16.

## Goals / Non-Goals

Marcar un pago desde el pedido con motivo Rechazado, Duplicado o Fecha incorrecta sin tocar el pago. El motivo y su resultado viven en el pedido (`paymentChecks117`); el importe sigue en lo recibido. Anular agrega una reversa y sube el saldo por cobrar, conservando el original en el historial y pidiendo confirmación. Corregir la fecha es una sola operación atómica que anota un pago nuevo con `replaces` y deja el original fuera del saldo y del anticipo. Confirmar un pago deja el resultado verificado y lo saca de la lista. Una revisión vieja o de otro taller conserva el estado y una app anterior recibe el aviso de actualizar.

Queda fuera cambiar la app nativa, cobrar con tarjeta, borrar pagos o reescribir el historial. Los pagos siguen siendo solo de agregar: no hay operación `review` ni campos `void` o `issue` en `payment`.

## Decisions

- Los pagos solo se agregan. Se retira la operación `review` y los campos `void`/`issue` de `payment`; lo que mutaba pagos en shared, servidor y app se revierte.
- El motivo de revisión es el campo opcional `paymentChecks117` del pedido: JSON de hasta 8 KiB con `{ [paymentId]: { issue, by, at, result?, resolvedAt? } }`, escrito con `baseRevision` y encadenado como los demás campos protegidos. Marcar y «El pago está bien» solo escriben ese campo. El servidor valida forma, tamaño, que cada pago exista en ese pedido y taller, y rechaza campos de dinero.
- Anular reutiliza la reversa existente de #429 (`append` con `reverses` e importe negativo) y, en la misma acción, escribe `result: 'anulado'` en `paymentChecks117`. Antes pide confirmación en un `<dialog>` modal con «¿Anular pago?», «Quedarán por cobrar <saldo>. El pago original seguirá en el historial.», «Anular pago» y «Volver». No hay «Deshacer».
- Corregir fecha es una sola operación `append` de un pago nuevo con `replaces: <id original>`. El servidor, en la misma transacción D1, valida que el original exista en el mismo pedido y taller, no esté reversado ni reemplazado, tenga el mismo importe y método, y que la fecha nueva sea pasada (con `FUTURE_DATE_MARGIN_MS`) y distinta; inserta la marca en `payment_reversal` para que el saldo y la verificación de anticipo cuenten solo el reemplazo. Si algo falla se rechaza sin efectos. Antes pide confirmación en un `<dialog>` modal con «¿Corregir fecha?» y «Se anula el original y se anota el pago con la fecha correcta.».
- Confirmar escribe `result: 'verificado'` en `paymentChecks117`; el pago sale de la lista sin tocar el registro de pago.
- La lista «Pagos por revisar» se arma con los motivos pendientes de `paymentChecks117` sin resultado; un pago reversado o reemplazado no aparece.
- `PROTOCOL_VERSION` sube para que las apps viejas reciban 426 `protocol_unsupported` y el aviso de actualizar en vez de descartar pagos con `replaces` o pedidos con `paymentChecks117`.
- El diálogo de revisión es un `<dialog>` modal nativo (`showModal`), con foco inicial, Escape y devolución del foco. Tras anular o corregir muestra el resultado y la hoja no se desmonta al recargar el pedido. `PaymentReview117` queda exportado y listo, sin tocar `ConnectedQuote117`, `moreMenu117` ni el registro ahora.
- La pantalla sigue P-114 y el flujo F-16. Ocultar la pantalla y su enlace no borra datos.

## Revisión visual

| Revisión visual | Decisión |
|---|---|
| Elegido por delegación | P-114. Pagos por revisar de v1.17. |
| Huecos | La web conectada aún no muestra la lista de pagos marcados. La revisión queda junto a Pedidos. |
| Alcance | Marcar, anular con confirmación, corregir fecha con confirmación y confirmar un pago desde la web. |
| Símbolo | El motivo y el resultado de la revisión se leen junto al importe. |
| Familia | Conserva la familia de Pedidos y P-55 A-R2. |

## Risks / Trade-offs

Riesgos: anular un pago válido, doble cobro al corregir, saldo incorrecto, doble corrección y mezcla de talleres. Se mitiga con confirmación explícita, operación atómica con marca única en `payment_reversal`, validación en servidor, versión mínima de protocolo y pruebas negativas con datos sintéticos. La diferencia con v1.17 (que anula sin confirmar) se registra en `docs/residencia/descartadas.md` bajo «#550 · Pagos por revisar» porque aquí no hay «Deshacer» en dinero (ux/08).

## Migration Plan

Sin migración destructiva: `paymentChecks117` es un campo opcional del pedido y `payment_reversal` reutiliza su tabla para marcar reversas y reemplazos. La web usa los pagos existentes y la versión de protocolo 4 avisa a las apps anteriores. Reversión: ocultar la pantalla y el enlace, conservar los pagos y `paymentChecks117`, y volver a la versión anterior del Worker junto con la app. Verificar saldos y anticipos al activar y al revertir.
