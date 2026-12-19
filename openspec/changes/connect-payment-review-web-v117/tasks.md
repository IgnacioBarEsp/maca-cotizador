# Tareas

- [ ] 1.1 Registrar el alcance de #550, la elección P-115 y el flujo F-23.
- [ ] 1.2 Preparar el change y la evidencia pendiente de sus superficies.
- [ ] 2.1 Mantener los pagos solo de agregar: quitar `review` y `void`/`issue` de `payment`; revertir lo que mutaba pagos.
- [ ] 2.2 Añadir `paymentChecks117` al pedido con `baseRevision`, forma, tamaño y validación de pagos del mismo pedido y taller.
- [ ] 2.3 Anular con confirmación en `<dialog>` modal y motivo obligatorio en el flujo directo: reversa existente y `result: 'anulado'` en la misma transacción, con aviso de «Deshacer» durante 8 s antes de encolar.
- [ ] 2.4 Corregir fecha con una sola operación `append` con `replaces` y transacción atómica en el servidor con marca en `payment_reversal`; saldo y anticipo cuentan solo el reemplazo.
- [ ] 2.5 Subir `PROTOCOL_VERSION` para que una app vieja reciba 426 y el aviso de actualizar.
- [ ] 2.6 Conectar el diálogo nativo de `PaymentIssue117` con foco inicial, Escape y devolución de foco; mostrar el resultado sin desmontar la hoja; dejar `PaymentReview117` exportado.
- [ ] 3.1 Probar marcar, confirmar, anular con confirmación, corregir fecha atómica, doble corrección, pago ya reversado, importe distinto, saldo y anticipo.
- [ ] 3.2 Rechazar cambios de otra revisión, taller o pago ajeno sin modificar el estado.
- [ ] 3.3 Verificar que la app vieja recibe 426 y que no hay cobro doble ni campos de dinero o `void`/`issue` en pagos.
- [ ] 4.1 Completar la evidencia de documentación, harness-tooling, ui, data-migration-sync y backend-api.
- [ ] 4.2 Resolver la revisión adversarial de código y diseño antes de archivar.
