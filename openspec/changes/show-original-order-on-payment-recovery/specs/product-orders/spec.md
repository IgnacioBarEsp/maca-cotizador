## MODIFIED Requirements

### Requirement: Append-only payments and safe recovery

Payments SHALL remain append-only (`savePayment` and `reversePayment`), keeping overpayments, effective dates, reversals, and review dismissal/history intact. Failed or conflicted payment operations requiring review—including standalone `payment` writes rejected with `id_in_use` and `initialPayment` captures rejected with `payment_id_in_use`—SHALL appear in «Pagos por revisar», with the Worker returning the canonical payment record in `related` on `payment_id_in_use` and `SyncEngine` preserving it and serializing reconciliation inside the mutation queue against concurrent pulls. Reconciling a payment review against a target order when that payment failed before persisting SHALL save it at most once only after explicit confirmation, clearing confirmation if the selected order changes and keeping the review open if validation or local write fails before saving; unresolved ID collisions SHALL remain blocked from writing to another order. When reconciling or reviewing a payment whose ID was already persisted in original order A, the app SHALL NOT write a duplicate payment (even if the user selected order B), SHALL display «Pago ya anotado» with the canonical persisted payment amount and date identifying order A instead of offering «Anotar en el pedido elegido», SHALL keep the review if order A has not yet synced locally, and SHALL offer «Ver el pedido» to navigate directly to order A once present locally.

#### Scenario: Payment already recorded in order A when reviewing for order B
- **WHEN** a payment under review already exists for order A (via local record or server `id_in_use` record) and the florist chooses order B or opens the review
- **THEN** no second payment is written to order B
- **AND** the UI shows «Pago ya anotado» naming order A, removes the action to record it on another order, and provides «Ver el pedido» which opens order A.

#### Scenario: Concurrent retries and pre-write failures preserve a single payment
- **WHEN** confirming an unrecorded payment fails before persistence, or two concurrent confirmations target the same review entry
- **THEN** a pre-write failure leaves the review item available for retry while at most one payment record is written across concurrent attempts, and switching selected target order clears the confirmation toggle.
