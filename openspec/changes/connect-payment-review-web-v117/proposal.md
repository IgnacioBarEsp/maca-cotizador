## Why

La app nativa ya permite marcar y resolver pagos. La web conectada v1.17 aún no ofrece «Pagos por revisar». La florista necesita revisar un pago marcado sin perder el saldo ni el historial.

## What Changes

- Conectar «Pagos por revisar» en la web v1.17 con P-115 y F-23.
- Permitir marcar un pago desde el pedido con motivo Rechazado, Duplicado o Fecha incorrecta.
- Anular, corregir fecha o confirmar un pago. Conservar el original en el historial.
- Validar el cambio en servidor y rechazar revisiones viejas o de otro taller.

## Capabilities

### Modified Capabilities

- `product-experience` · Pagos por revisar en la web conectada.

## Impact

[#550](https://github.com/IgnacioBarEsp/maca-cotizador/issues/550). La florista marca y resuelve pagos desde la web conectada. El importe sigue en lo recibido, el saldo por cobrar se recalcula y el historial conserva el original. Queda fuera cambiar la app nativa, cobrar con tarjeta o borrar pagos.

Archivos fuera de pagos que se tocan, todos porque un conflicto puede llegar sin registro actual (`Conflict.current` es `null`): `store.ts` lo declara; `contract.ts` y `indexeddb-store` lo prueban y lo guardan; `retention.ts` no sigue un rastro sin registro; `Navigator.tsx` y `SavedScreen.tsx` lo leen sin romperse.
