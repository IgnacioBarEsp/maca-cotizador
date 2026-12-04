## MODIFIED Requirements

### Requirement: Append-only informative payments and derived balance

Payments SHALL be append-only records (`amountCents`, `method`, `effectiveDate`, `note`, `createdAt`, `createdBy`) that never process real charges or bank reconciliation. A normal payment SHALL be a positive safe integer in cents. A negative amount SHALL be accepted only as the exact negative of the original positive payment on the same order with `reverses` set to the original ID; each original SHALL have at most one reversal. Order balance SHALL be derived as `totalCents` minus all linked payments and never stored. Editing/deleting SHALL NOT be permitted. Two offline deposits on separate devices SHALL both be kept even when their sum exceeds the total; the UI SHALL show «Pagado de más» and disable «Liquidar restante» unless balance is positive. A second reversal SHALL explain «Ya se anuló este pago». Payment insertion SHALL conditionally verify inside the same D1 batch that its order is active. If deletion wins, the entire payment batch SHALL roll back, and the rejected capture SHALL persist in a review queue across app restart, remain excluded from balance, and require human confirmation before reconciliation. If payment wins first, it SHALL remain recorded before deletion. A losing-device payment SHALL never be automatically relinked.

Failed or conflicted payment operations requiring review—including standalone `payment` writes rejected with `id_in_use` and `initialPayment` captures rejected with `payment_id_in_use`—SHALL appear in «Pagos por revisar», with the Worker returning the canonical payment record in `related` on `payment_id_in_use` and `SyncEngine` preserving it and serializing reconciliation inside the mutation queue against concurrent pulls. Reconciling a payment review against a target order when that payment failed before persisting SHALL save it at most once only after explicit confirmation, clearing confirmation if the selected order changes and keeping the review open if validation or local write fails before saving; unresolved ID collisions SHALL remain blocked from writing to another order. When reconciling or reviewing a payment whose ID was already persisted in original order A, the app SHALL NOT write a duplicate payment (even if the user selected order B), SHALL display «Pago ya anotado» with the canonical persisted payment amount and date identifying order A instead of offering «Anotar en el pedido elegido», SHALL keep the review if order A has not yet synced locally, and SHALL offer «Ver el pedido» to navigate directly to order A once present locally.

#### Scenario: Cash payment received by store staff
- **WHEN** the florist records a cash payment received at the shop the previous day
- **THEN** the payment keeps yesterday's `effectiveDate`, today's `createdAt` and her `uid` in `createdBy`
- **AND** the order's derived balance decreases immediately.

#### Scenario: Two concurrent offline payments and single reversal
- **WHEN** two offline devices each append a deposit for the same order and later sync
- **THEN** both payments remain applied and the balance equals total minus both deposits
- **AND WHEN** a reversal is submitted twice for the same payment
- **THEN** the server rejects the second reversal as a conflict (`already_reversed`).
- **AND** the product explains that the payment was already annulled.

#### Scenario: Concurrent payment and deletion
- **WHEN** a payment append and order deletion race on the server
- **THEN** if the payment's active-order conditional batch wins, the payment is committed before deletion
- **AND** if deletion wins, the complete payment batch rolls back and no payment, reversal index, log or applied-op prefix remains.

#### Scenario: Rejected payment survives restart
- **WHEN** deletion wins and an offline payment is rejected as `gone`
- **THEN** the device retains it in a durable review queue across app restart, excludes it from balance, and asks a person to confirm it was not already recorded before reconciliation.

#### Scenario: Overpayment and zero balance
- **WHEN** valid manual or concurrent payments make the derived balance zero or negative
- **THEN** the app shows a zero balance or «Pagado de más» with the exact amount
- **AND** «Liquidar restante» is disabled unless the balance is positive.

#### Scenario: The source quote is deleted while the florist is offline
- **WHEN** an offline conversion reaches a Worker where its source quote has been deleted
- **THEN** the device retains the complete rejected order and any recorded advance across restart, excludes the advance from the balance and counts the capture as a notice
- **AND** Pedidos allows starting a new draft from the recovered quote snapshot or explicitly discarding the capture.

#### Scenario: Payment against a deleted order
- **WHEN** one device deletes an order and an offline device appends a payment to it before syncing
- **THEN** the server rejects the payment as `gone` and surfaces the notice to the florist.

#### Scenario: Payment already recorded in order A when reviewing for order B
- **WHEN** a payment under review already exists for order A (via local record or server `id_in_use` record) and the florist chooses order B or opens the review
- **THEN** no second payment is written to order B
- **AND** the UI shows «Pago ya anotado» naming order A, removes the action to record it on another order, and provides «Ver el pedido» which opens order A.

#### Scenario: Concurrent retries and pre-write failures preserve a single payment
- **WHEN** confirming an unrecorded payment fails before persistence, or two concurrent confirmations target the same review entry
- **THEN** a pre-write failure leaves the review item available for retry while at most one payment record is written across concurrent attempts, and switching selected target order clears the confirmation toggle.
