## 1. Línea base y contrato

- [x] 1.1 Documentar la línea base de `#178` (`3a30373`), los casos `id_in_use` y pérdida de respuesta, y validar `openspec` estricto.

## 2. Implementación

- [x] 2.1 Ampliar `paymentReviews` y `reconcilePayment` en `product/app/src/order/payments.ts` para detectar `id_in_use`, resolver el `orderId` real del pago ya registrado y devolver `{ status: 'already_recorded', orderId }`.
- [x] 2.2 Actualizar `PaymentReview` en `product/app/src/ui/OrderPayments.tsx` y `OrdersScreen.tsx` con el estado aprobado «Pago ya anotado», resumen del pedido real, «Ver el pedido» y protección contra doble toque o cambio de pedido.

## 3. Evidencia, revisión y cierre

- [x] 3.1 Cubrir en `payments.test.ts` y `OrdersComponents.test.ts` fallos previos a escribir, recuperación `A` vs `B`, `id_in_use`, concurrencia e integridad de anulaciones/historial, más recorrido en Edge (`test-payment-recovery.mjs`).
- [x] 3.2 Ejecutar Gemma 4 (`--orden` y descarga inmediata), revisión adversarial de Codex CLI en ambas mitades (código y diseño), corregir hallazgos, redactar `E-028`, completar cierre SDD y hacer commit.
