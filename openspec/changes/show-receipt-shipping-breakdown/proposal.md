## Why

El total del pedido ya incluye el envío, pero el comprobante solo muestra el total. Con datos ficticios, la clienta recibe en la cotización «Total: $800.00» y en el comprobante «Total · $950.00», «Pagado · $400.00» y «Saldo · $550.00», sin una línea que diga de dónde salen los $150.00. La misma palabra «Total» nombra dos cifras. Es P-15 de la galería; el orquestador eligió A′ el 11 de diciembre.

Issue: pendiente. P-15 nació en la galería y no tiene issue todavía; esta sesión no crea issues (lo abre el orquestador antes del PR).

## What Changes

- `projectReceipt` agrega `items` y `shipping` a la proyección pública: el monto del ramo y el del envío, ya con formato, solo en un envío con costo mayor que 0 cuyo ramo más envío sea igual al total guardado. En otro caso los dos valen `null`.
- `receiptBreakdownLines` da las dos líneas, «Ramo · $…» y «Envío · $…», y las usan la tarjeta (que es también el PNG) y `receiptText`, antes de «Total».
- En la tarjeta van como dos `Body` sobre el panel del total, con espacios que no se parten alrededor del «·».
- Una recolección, un envío sin costo o cifras que no cuadran dejan el comprobante igual que hoy.

## Non-goals

- No cambia el cálculo del anticipo ni el total, lo pagado o el saldo.
- No agrega «Envío · sin costo» al comprobante de un envío gratuito.
- No cambia la cotización compartida (`buildQuoteText`).

## Capabilities

### Modified Capabilities

- `product-orders` modifica «Safe shareable order receipt»: la suma con envío y su escenario.

## Impact

`product/app/src/order/receipt.ts`, `product/app/src/ui/OrderReceiptScreen.tsx` y sus pruebas (`receipt.test.ts`, `OrdersComponents.test.ts`). Sin cambios en datos guardados, esquema, sincronización, Worker ni dependencias. Revertir el commit basta como rollback.
