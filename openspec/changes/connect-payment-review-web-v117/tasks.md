# Tareas

- [x] 1.1 Registrar el alcance de #550, la elección P-115 y el flujo F-23.
- [x] 1.2 Preparar el change y la evidencia pendiente de sus superficies.
- [x] 2.1 Mantener los pagos solo de agregar: quitar `review` y `void`/`issue` de `payment`; revertir lo que mutaba pagos.
- [x] 2.2 Añadir `paymentChecks117` al pedido con `baseRevision`, forma, tamaño y validación de pagos del mismo pedido y taller.
- [x] 2.3 Anular con confirmación en `<dialog>` modal y motivo obligatorio en el flujo directo: reversa existente y `result: 'anulado'` en la misma transacción, con aviso de «Deshacer» durante 8 s antes de encolar.
- [x] 2.4 Corregir fecha con una sola operación `append` con `replaces` y transacción atómica en el servidor con marca en `payment_reversal`; saldo y anticipo cuentan solo el reemplazo.
- [x] 2.5 Subir `PROTOCOL_VERSION` para que una app vieja reciba 426 y el aviso de actualizar.
- [x] 2.6 Conectar el diálogo nativo de `PaymentIssue117` con foco inicial, Escape y devolución de foco; mostrar el resultado sin desmontar la hoja; dejar `PaymentReview117` exportado.
- [x] 2.7 La reversa y el reemplazo llevan `reviewIssue117` y `reviewResult117`: si el rastro del pedido pierde un conflicto, el pago sigue anulado o corregido con su motivo y no vuelve a «Pagos por revisar».
- [x] 2.8 La escritura diferida no depende de la pantalla montada: vence, sale de Pedidos, `pagehide` o `visibilitychange` oculto encolan una vez con el guard vigente; lo no guardado se avisa la próxima vez a la misma cuenta.
- [x] 2.9 El reemplazo conserva `createdAt` real y lleva el día corregido en `effectiveDate`; el Worker rechaza un `createdAt` anterior al original más allá de 6 h.
- [x] 3.1 Probar marcar, confirmar, anular con confirmación, corregir fecha atómica, doble corrección, pago ya reversado, importe distinto, saldo y anticipo.
- [x] 3.2 Rechazar cambios de otra revisión, taller o pago ajeno sin modificar el estado.
- [x] 3.3 Verificar que la app vieja recibe 426 y que no hay cobro doble ni campos de dinero o `void`/`issue` en pagos.
- [ ] 4.1 Completar la evidencia de documentación, harness-tooling, ui, data-migration-sync y backend-api.
- [ ] 4.2 Resolver la revisión adversarial de código y diseño antes de archivar.
