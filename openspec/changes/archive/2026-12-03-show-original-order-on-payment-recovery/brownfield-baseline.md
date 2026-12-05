# Línea base de Recuperación de pago ya anotado

El corte parte de `3a30373` (`origin/main`), DoR 13/13 en `#178`, con aprobación explícita de Ignacio del 3 de diciembre de 2026 sobre «Pago ya anotado» y «Ver el pedido».

- `product/app/src/order/payments.ts`: `paymentReviews` solo lista fallos `gone`/`unknown_order` o conflictos con `initialPayment`, excluyendo `reason === 'id_in_use'` en operaciones `payment`; `reconcilePayment` verifica `store.getRecord('payment', id)` pero devuelve `true` sin distinguir ni informar el `orderId` original.
- `product/app/src/ui/OrderPayments.tsx`: `PaymentReview` no recibe los pagos existentes ni un callback para abrir el pedido recuperado, ni impide doble toque concurrente mediante ref de escritura.
- Las pruebas del corte pasan 477 Vitest + 9 Node en App y 107 en Shared. [Evidencia E-028](../../../../docs/residencia/evidence/E-028-show-original-order-on-payment-recovery.md).
