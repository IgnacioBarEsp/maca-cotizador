## Why

Cuando dos dispositivos intentan anotar un pago con el mismo identificador o una revisión recupera un abono cuya confirmación ya había quedado guardada en otro pedido (A), hoy el flujo actual devuelve éxito silencioso sin identificar el pedido real y omite en «Pagos por revisar» los rechazos `id_in_use`. Si la florista intenta conciliarlo en un pedido distinto (B), no sabe dónde quedó registrado realmente el abono. El 3 de diciembre de 2026 Ignacio aprobó mostrar «Pago ya anotado» junto con el pedido real y la acción «Ver el pedido».

Issue de origen [#178](https://github.com/IgnacioBarEsp/maca-cotizador/issues/178).

## What Changes

- Ampliar el Worker (`product/server/src/sync.ts`) para devolver el registro canónico en `related` cuando `initialPayment` colisiona con `payment_id_in_use`, y actualizar `SyncEngine` (`product/shared/src/protocol/engine.ts`) para conservar dicho registro canónico y serializar `reconcilePaymentWrite` dentro de la misma cola de mutaciones que `sync()`.
- Ampliar `paymentReviews` y `reconcilePayment` (`product/app/src/order/payments.ts`) para reconocer `id_in_use` / `payment_id_in_use`, extraer los datos canónicos (`orderId`, `paymentId`, `amountCents`, `effectiveDate`) del pago real en lugar del intento rechazado, impedir escrituras cuando una colisión aún no tiene descarga del pago canónico y aislar operaciones en curso por instancia de `SyncEngine`.
- Actualizar `PaymentReview` (`product/app/src/ui/OrderPayments.tsx`), `OrdersScreen.tsx` y `deviceNotices.ts` para mostrar «Pago ya anotado» con el importe y fecha reales en primer plano, habilitar «Ver el pedido» únicamente cuando el pedido real ya llegó en local (o «Actualizar» mientras descarga), distinguir por fila los pagos recuperados vs pendientes con selector `PaperRow` y reiniciar caché local al cambiar de cuenta (`dataScope`), abrir el pedido o anular el pago.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-orders` incorpora la entrega del pago canónico en `payment_id_in_use`, la verificación serializada de conciliación en el motor y el estado «Pago ya anotado» con acceso directo «Ver el pedido» sobre datos reales en la interfaz.

## Impact

Superficies declaradas de documentación, interfaz y sincronización/datos locales (`product/server/src/sync.ts`, `product/shared/src/protocol/engine.ts`, `product/app/src/order/payments.ts`, `product/app/src/ui/OrderPayments.tsx`, `product/app/src/ui/OrdersScreen.tsx`, `product/app/src/ui/deviceNotices.ts` y sus pruebas más `test-payment-recovery.mjs`). Mantiene compatibilidad total sin migraciones D1.

La evidencia se registra en [E-028](../../../../docs/residencia/evidence/E-028-show-original-order-on-payment-recovery.md). Se puede volver al cliente o al Worker anterior conservando el esquema, los pagos y la cola de revisión. El ensayo local compara los saldos y la bitácora restaurada.
