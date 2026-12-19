## ADDED Requirements

### Requirement: Review flagged payments in the connected web app

The connected web app SHALL let the florist flag payments from an order, void them with confirmation, correct their date atomically, or confirm them while preserving the balance, history, append-only payments, and workshop state.

#### Scenario: Flag a payment

- **WHEN** the florist flags a payment from the order with reason Rechazado, Duplicado or Fecha incorrecta
- **THEN** the app writes only `paymentChecks117` on the order with `{ issue, by, at }` and leaves the payment record untouched
- **AND** the payment amount remains in the received total

#### Scenario: Confirm a payment

- **WHEN** the florist confirms that the flagged payment is correct
- **THEN** the app writes `result: 'verificado'` and `resolvedAt` in `paymentChecks117` without touching the payment
- **AND** the payment leaves «Pagos por revisar»

#### Scenario: Void a payment with confirmation

- **WHEN** the florist chooses «Anular pago» on a flagged payment
- **THEN** a native modal `<dialog>` asks «¿Anular pago?» with «Quedarán por cobrar <saldo>. El pago original seguirá en el historial.», «Confirmar anulación» and «Volver»
- **AND** only after confirming does the app append the existing reversal with `reverses` and a negative amount
- **AND** in the same transaction it writes `result: 'anulado'` and `resolvedAt` in `paymentChecks117`
- **AND** a notice with «Deshacer» is shown for 8 s before queueing; «Deshacer» cancels without writing and, when the timer ends, the screen or Pedidos is left, the component unmounts, the page fires `pagehide` or becomes hidden, the reversal is queued once with the write guard of that moment
- **AND** the reversal also carries `reviewIssue117` and `reviewResult117: 'anulado'`
- **AND** the original payment remains in the history

#### Scenario: Keep the void when the order trace loses a conflict

- **WHEN** the reversal is applied but the order update with `paymentChecks117` of the same batch comes back as a conflict
- **THEN** the payment reads as voided with the reason carried by the reversal
- **AND** it does not come back to «Pagos por revisar»

#### Scenario: Correct the date atomically

- **WHEN** the florist enters a past date different from the original payment date and confirms «¿Corregir fecha?» with «Se anula el original y se anota el pago con la fecha correcta.»
- **THEN** the app performs one append of a new positive payment with `replaces: <original id>`, the same amount and method, the corrected day in `effectiveDate` and the real capture instant in `createdAt`
- **AND** the server rejects a replacement whose `createdAt` is earlier than the original's beyond `FUTURE_DATE_MARGIN_MS`
- **AND** the server in the same D1 transaction validates the original exists in the same order and workshop, is neither reversed nor replaced, has the same amount and method, and that the new date is past (with `FUTURE_DATE_MARGIN_MS`) and different
- **AND** the server marks the original in `payment_reversal` so the balance and the advance check count only the replacement, with no double charge
- **AND** when the date is in the future or equal to the original, or any validation fails, it rejects the change without effects and shows «Elige una fecha distinta que ya haya pasado.» for the date

#### Scenario: Reject double correction or correcting a reversed payment

- **WHEN** a second payment tries to replace a payment already replaced, or tries to replace a payment already reversed
- **THEN** the server rejects it without inserting the payment or the `payment_reversal` marker

#### Scenario: Keep stale or foreign checks untouched

- **WHEN** a `paymentChecks117` change comes from another revision or names a payment from another order or workshop
- **THEN** the server rejects it without modifying the order or any payment

#### Scenario: Older app receives the update notice

- **WHEN** an older app with protocol version 3 pushes a payment with `replaces` or an order with `paymentChecks117`, or pulls
- **THEN** the server answers 426 `protocol_unsupported` with `minProtocolVersion: 4` so the app shows «actualiza» instead of discarding data
