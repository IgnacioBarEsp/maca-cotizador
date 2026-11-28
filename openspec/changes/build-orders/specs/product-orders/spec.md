## ADDED Requirements

### Requirement: Convert accepted quote to order and counter sale

The product SHALL let the florist convert an accepted quote into an order in a guided three-step flow without re-capturing its recipe lines, final price or client, copying any customer reference images internally. A quote SHALL produce at most one order; if two offline devices convert the same quote and later sync, the server SHALL reject the second conversion with the existing order as a conflict, and the product SHALL surface that existing order cleanly. For a counter sale, a single action SHALL create and accept a `mostrador` quote (even without a client) and open the order flow prefilled for in-store pickup.

#### Scenario: Converting an accepted quote
- **WHEN** the florist taps «Convertir en pedido» on an accepted quote, picks delivery date, shift, address and initial deposit, and saves
- **THEN** an order is created with `origin` `propio`, the quote's frozen lines and total plus shipping, and an assigned folio
- **AND** the florist does not re-enter the recipe or the price.

#### Scenario: Counter sale in one action
- **WHEN** the florist chooses «Venta en tienda» in the quoter with a final price
- **THEN** a `mostrador` quote is created and moved directly to `aceptada` in one step
- **AND** the order flow opens ready to record pickup and payment.

#### Scenario: Offline duplicate conversion of the same quote
- **WHEN** two devices convert the same accepted quote while offline and later sync
- **THEN** the server creates only one order in `order_quote`
- **AND** the second device receives the existing order as a conflict notice without losing data in silence.

### Requirement: Unique offline folio and suffix review

Every order SHALL receive a folio composed of the linked device code and a strictly increasing sequence number (`D<code>-NNNN`) so orders created without an internet connection never collide locally. If a restored device repeats an already-used folio on sync, the server SHALL accept the order with a letter suffix (`-B`, `-C`) and set `folioReview` to `true`, which the product SHALL display as a non-blocking notice on the order detail. Search in «Pedidos» SHALL match folios with or without suffixes.

#### Scenario: Offline folio generation
- **WHEN** a linked device creates two orders while offline
- **THEN** they receive consecutive folios using the device's code and persisted sequence counter.

#### Scenario: Repeated folio after device restore
- **WHEN** a restored device sends an order with folio `D3-0142` that already exists on the server
- **THEN** the server stores `D3-0142-B` with `folioReview: true`
- **AND** the order detail warns the florist to confirm the final folio with the client
- **AND** typing `D3-0142-B` in the «Pedidos» search finds the order.

### Requirement: External platform orders

The product SHALL let the florist capture an external platform order (`origin` `plataforma`) manually without an associated quote (`quoteId` omitted or `null`) and without a deposit. The order SHALL store its platform reference, own recipe lines, delivery schedule, card message and item price, start in state `confirmado`, and appear in the agenda and confirmed supplies summary.

#### Scenario: Capturing a platform order
- **WHEN** the florist creates a platform order from «Pedido de plataforma» without selecting any quote or entering a deposit
- **THEN** the order saves in state `confirmado` with `origin: 'plataforma'` and `quoteId: null`
- **AND** the server accepts it without writing to `order_quote`.

### Requirement: Order states, transitions, delivery and cancellation

An order SHALL follow the seven states of the data model (`pendiente_anticipo`, `confirmado`, `en_produccion`, `listo`, `en_camino`, `entregado`, `cancelado`). In the UI the states SHALL use the florists' words chosen with Ignacio on 2026-11-28: «Falta anticipo», «Confirmado», «En preparación» (with the hint «Se está armando»), «Listo para recoger» on pickup or «Listo, falta enviarlo» on delivery, «En camino», «Entregado» and «Cancelado»; `en_camino` SHALL apply only to `envio`. Moving backward to an earlier state SHALL require a non-empty reason appended to `stateHistory`. Marking an order `entregado` SHALL require the effective `deliveredAt` instant and `receiverName` (plus `receiverRelation` on `envio`, or `receiverName` when `pickupByOther` is true on `recoleccion`) without capturing photos or signatures (D-028). Marking an order `cancelado` SHALL require `cancelledAt` and `cancelOutcome` (`credito`, `reembolso` or `ninguno`) without processing refunds.

#### Scenario: Delivery evidence without photos or signatures
- **WHEN** the florist marks a delivery order as `entregado`
- **THEN** the product requires the effective delivery date/time, receiver name and receiver relationship
- **AND** it never asks for a photo or signature.

#### Scenario: States in the florists' words
- **WHEN** an order moves from `confirmado` to `en_produccion` and then to `listo` on a delivery
- **THEN** its tag reads «En preparación» with «Se está armando» and then «Listo, falta enviarlo»
- **AND** no screen shows the internal state names.

#### Scenario: Backward state correction
- **WHEN** a delivery fails and the florist moves an order from `en_camino` back to `listo` with a reason
- **THEN** the state returns to `listo`
- **AND** `stateHistory` records the correction with timestamp, author and reason.

#### Scenario: Cancelling an order
- **WHEN** the florist cancels an active order
- **THEN** the product requires choosing `credito`, `reembolso` or `ninguno` and stores `cancelledAt` without issuing money.

### Requirement: Append-only informative payments and derived balance

Payments SHALL be append-only records (`amountCents`, `method`, `effectiveDate`, `note`, `createdAt`, `createdBy`) that never process real charges or bank reconciliation. Order balance SHALL be derived as `totalCents` minus the sum of all linked payments and never stored. Editing or deleting a payment SHALL NOT be permitted; corrections SHALL append a reversal payment with exact negative `-amountCents` and `reverses` set to the original payment ID, which the server SHALL allow at most once per payment. Two deposits recorded offline on separate devices for the same order SHALL both be kept after sync, and any payment or edit sent for a deleted order SHALL be rejected and surfaced visibly.

#### Scenario: Cash payment received by store staff
- **WHEN** the florist records a cash payment received at the shop the previous day
- **THEN** the payment keeps yesterday's `effectiveDate`, today's `createdAt` and her `uid` in `createdBy`
- **AND** the order's derived balance decreases immediately.

#### Scenario: Two concurrent offline payments and single reversal
- **WHEN** two offline devices each append a deposit for the same order and later sync
- **THEN** both payments remain applied and the balance equals total minus both deposits
- **AND WHEN** a reversal is submitted twice for the same payment
- **THEN** the server rejects the second reversal as a conflict (`already_reversed`).

#### Scenario: Payment against a deleted order
- **WHEN** one device deletes an order and an offline device appends a payment to it before syncing
- **THEN** the server rejects the payment as `gone` and surfaces the notice to the florist.

### Requirement: Safe shareable order receipt

The product SHALL provide «Comprobante del pedido» showing the brand header, folio, current status, bouquet title, delivery date/shift/modality, total, amount paid and remaining balance (or «Liquidado ✓»). It SHALL NOT include internal costs, reference prices, recipes, rule override notes or internal notes, and SHALL keep customer reference images (`imageKeys`) excluded by default unless toggled explicitly by the florist. Sharing SHALL use the device share sheet or web share/clipboard without sending automated messages to clients, and SHALL let the florist re-share the receipt after every status update. An automated test with sentinel values SHALL verify the shared receipt text excludes internal data.

#### Scenario: Re-sharing after a state change without leaking internal fields
- **WHEN** an order with internal recipe lines, costs and rule override reasons transitions from `confirmado` to `listo` and the florist opens «Comprobante del pedido»
- **THEN** the card and generated text reflect the new status and current balance
- **AND** no cost, recipe line, rule override or unselected reference image leaves the phone.

### Requirement: Agenda and confirmed supplies summary

The «Pedidos» tab SHALL open on the `Hoy` agenda view with tabs for `Hoy`, `Mañana`, `Semana` and `Todos`, excluding cancelled orders from active day summaries, showing per order its folio, status, shift, modality, short address or pickup label and remaining balance, alongside a search bar matching folio (with suffixes), client or bouquet and a last-update timestamp. «Flores e insumos por comprar» SHALL group and sum `type: 'material'` quantities across orders in `confirmado`, `en_produccion` and `listo` for the selected period (`Hoy`, `Mañana` or `Semana`), including platform orders and excluding free-amount `ajuste` lines, using florist terminology and stating explicitly that it does not deduct store stock.

#### Scenario: Supplies summary includes platform orders and excludes adjustments
- **WHEN** today has one converted order and one platform order in `confirmado`, plus one `cancelado` order and one free-amount `ajuste` line
- **THEN** «Flores e insumos por comprar» sums only the `material` lines of the converted and platform orders
- **AND** uses florist headings without displaying the banned word «materiales».

### Requirement: Configurable operational rules with non-blocking warnings

The product SHALL let linked users edit `setting/global` operational rules under «Mis reglas de entrega y pagos» (`depositPercent`, `leadTimeHours`, `shifts`, `noDeliveryWeekdays`, `noDeliveryDates`, `specialDates`, `shiftChangeCutoff`, `cancelWindowHours`, `settleBeforeShipping`, `zones`). Violating any rule (low deposit, short notice, non-delivery day, shift change after cutoff, shipping with pending balance, late cancellation) SHALL warn the florist in plain words and allow continuing by recording a reason in `order.ruleOverrides`, without blocking her.

#### Scenario: Shipping an order with remaining balance
- **WHEN** `settleBeforeShipping` is enabled and the florist moves a delivery order with remaining balance > 0 to `en_camino`
- **THEN** the product shows a non-blocking warning and lets her proceed once she selects or writes a reason recorded in `order.ruleOverrides`.

### Requirement: Local reminders, daily summary and web alerts

On Android and iPhone, the product SHALL schedule local generic reminders and a daily summary notification after each successful sync and foreground resume, capped safely within mobile OS limits, without including any client name, phone number or address in notification text. On the web, the product SHALL show equivalent pending-order alerts inside the «Pedidos» view alongside the last-update timestamp. If notification permissions are denied, the product SHALL warn calmly without crashing or blocking the agenda.

#### Scenario: Recalculating generic reminders after sync
- **WHEN** a mobile device finishes syncing new confirmed orders for today and tomorrow
- **THEN** local reminders and the daily summary are rescheduled using counts and shifts only
- **AND** no client name, address or phone appears in any notification payload.

### Requirement: Server and shared dictionary validation of orders and payments

The shared dictionary (`dictionary.ts`) SHALL validate `order` and `payment` on the device and on the Worker after merging, enforcing field types, 1–60 lines, `totalCents === itemsCents + shippingCents`, delivery address and shift rules (unless `anonymizedAt` is set), immutable `quoteId`, `folio` and `origin`, and server-only `folioReview` and `anonymizedAt`. The Worker (`sync.ts`) SHALL enforce `createdBy === device.uid` on new orders and payments, require an accepted quote for `propio`/`mostrador`, allow absent `quoteId` only for `origin: 'plataforma'`, validate backward state transitions against appended `stateHistory` reasons, stay within the 12-statement D1 budget per operation, and pass the 12-seed convergence simulator.

#### Scenario: Invalid total or missing backward-correction reason on server
- **WHEN** an operation submits an `order` whose `totalCents` does not equal `itemsCents + shippingCents`, or moves backward to a prior state without a reason in `stateHistory`
- **THEN** the Worker rejects the operation as invalid without mutating D1 records.
