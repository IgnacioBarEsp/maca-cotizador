## Context

Cuando dos cuentas sincronizan el mismo identificador de pago (`id_in_use`) o una respuesta ambigua hace reintentar un abono después de que ya se anotó en un pedido A, la pantalla de «Pagos por revisar» debe distinguir claramente un pago aún pendiente de otro ya existente y dirigir al pedido real A mediante «Ver el pedido».

## Goals / Non-Goals

- **Goals:**
  - Reconocer en `paymentReviews` operaciones `payment` rechazadas por `id_in_use` extrayendo el `orderId` real del registro devuelto o local.
  - Hacer que `reconcilePayment` informe explícitamente `{ status: 'already_recorded', orderId }` cuando el pago ya existe en la base local (incluso si la revisión eligió el pedido B), sin duplicar abonos.
  - Mostrar «Pago ya anotado», los datos del pedido real (`folio · descripción`) y el botón «Ver el pedido» en `PaymentReview`, manteniendo segura la confirmación cuando el pago sigue pendiente.
- **Non-Goals:**
  - Mover abonos ya guardados entre pedidos ni modificar importes.
  - Rediseñar `OrderDetail`, el protocolo Worker/D1 ni la lista general de Agenda.

## Decisions

1. **Identificación determinística del pago y pedido reales:** devolver el pago canónico en `related` ante `payment_id_in_use` (`product/server/src/sync.ts`), conservarlo en `applyPushResults` (`product/shared/src/protocol/engine.ts`) y resolver `recoveredPayment` (`orderId`, `paymentId`, `amountCents`, `effectiveDate`) desde el registro devuelto o los pagos sincronizados antes que usar los campos rechazados.
2. **Conciliación serializada e idempotente:** ejecutar lectura de IDs candidatos (`paymentId`, `opId`), detección de colisión pendiente y guardado dentro de `SyncEngine.reconcilePaymentWrite` bajo el candado `serializeMutation`, evitando que un `pull` concurrente provoque un segundo pago en otro pedido. Aislar `inFlightReconciles` con `WeakMap` por instancia de `SyncEngine`.
3. **Jerarquía clara por estado y seguridad visual:** retirar la frase general contradictoria, colocar «Pagos por revisar» sobre el botón de nueva venta, mostrar el importe real y la fecha en fila envolvente sin partir tokens, usar `PaperRow` como `radiogroup` accesible (>= 3:1) y mostrar «Ver el pedido» solo cuando el pedido original ya existe localmente (con «Actualizar» en caso contrario), acotando cualquier estado en memoria a `dataScope`.

## Risks / Trade-offs

- Si el pedido real aún no llega en el lote pull del dispositivo actual, «Pago ya anotado» permanece visible con «Actualizar» y «Entendido» sin consumir la revisión ni navegar hacia un aviso vacío hasta que `orders` incluya el pedido original.
- **No-change dependency:** sin cambios de esquema D1 ni migraciones; retroceso acotado y compatible en protocolo y UI.
