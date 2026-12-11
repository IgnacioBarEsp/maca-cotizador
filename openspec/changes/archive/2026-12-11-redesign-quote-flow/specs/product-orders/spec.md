## MODIFIED Requirements

### Requirement: Convert accepted quote to order and counter sale

The product SHALL let the florist capture order details in a guided flow without re-capturing an accepted quote's recipe, frozen item price or client. It SHALL derive/copy the inherited lines, client, bouquet/model/size and internal image references from the accepted quote on the server, and reject any mismatching client-supplied snapshot. Delivery, schedule, recipient/card, shipping and payment are order-specific inputs. The final «Registrar venta pagada y entregada» SHALL create a durable idempotent local intent: quote acceptance for a counter sale, order, full initial payment, folio and outbox commit in one local transaction. The Worker SHALL apply conversion and its idempotency marker, quote/order records, `order_quote`, `folios` and folio high-water in one D1 `batch()` transaction; a failure SHALL roll back all writes and a retry with the same operation ID SHALL return the same canonical order. No partial prefix SHALL be presented as a completed sale. If remote sync is pending, the product SHALL show a durable pending/recovery state. A quote SHALL produce at most one order, including after soft deletion; the reservation SHALL remain. If two offline devices convert the same quote, the loser SHALL show «Ver pedido» with the winner's canonical folio, schedule, instructions and agenda link. Any losing-device payment SHALL remain in human review and SHALL NOT be automatically relinked. A counter sale SHALL create and accept a `mostrador` quote, even without a client, and complete the existing in-store pickup transitions before reporting the sale as registered.

#### Scenario: Converting an accepted quote
- **WHEN** the florist taps «Apartar el pedido» on an accepted quote, picks delivery date, shift, address and initial deposit, and saves
- **THEN** an order is created with `origin` `propio`, the quote's frozen lines and total plus shipping, and an assigned folio
- **AND** the florist does not re-enter the recipe or the price.
- **AND** the server derives or exactly matches the inherited snapshot against that quote.

#### Scenario: Counter sale in one action
- **WHEN** the florist enters all required details in «Venta en tienda» and taps «Registrar venta pagada y entregada»
- **THEN** a `mostrador` quote is created and moved directly to `aceptada` in one step
- **AND** the order records a single payment for the full total using the selected method and ends in `entregado`.
- **AND** the detail opens with zero balance, and the sale is excluded from pending agenda results while remaining searchable.
- **AND** quote acceptance, order, folio and outbox intent are one local transaction and one idempotent Worker conversion.

#### Scenario: The account does not take an offline order
- **WHEN** an offline order reaches the account after the partner rejected, cancelled or changed its quote, or the server refuses the order for another reason
- **THEN** the phone keeps the complete order with its payment under «Pedidos por revisar», across restarts, says why, and offers «Recuperar en una cotización» or discarding it after a question
- **AND** «Tu cuenta y este teléfono» names the bouquet and says whether a payment stays with it
- **AND** its advance appears under «Pagos por revisar», naming that order, and recording it in another order keeps the capture; discarding the capture while the advance is unrecorded names its amount in the question.

#### Scenario: Conversion batch fails and retries
- **WHEN** one statement in the Worker conversion batch fails, or its response is lost and the same operation is retried
- **THEN** the failed batch leaves no partial quote/order, `applied_ops`, `order_quote` or `folios` writes
- **AND** retry returns exactly one canonical order and folio without duplicating a payment.

#### Scenario: Quote snapshot is forged
- **WHEN** a client submits an accepted quote's ID with changed lines, item price, client, model, size or internal image references
- **THEN** the Worker rejects the mismatch without storing the order
- **AND** schedule, delivery, recipient/card and shipping inputs remain editable order fields.

#### Scenario: Offline duplicate conversion of the same quote
- **WHEN** two devices convert the same accepted quote while offline and later sync
- **THEN** the server creates only one order in `order_quote`
- **AND** the second device receives the existing order as a conflict notice without losing data in silence.
- **AND** its «Ver pedido» action opens the canonical order and preserves any payment capture for explicit review.

#### Scenario: Duplicate conversion after soft deletion
- **WHEN** the florist attempts to convert a quote whose order was soft-deleted
- **THEN** its `order_quote` reservation still prevents a second order from that quote
- **AND** a new accepted quote version is required to create another order.

### Requirement: Single-screen in-place order conversion and counter sale

The app SHALL render quote conversion and counter sale on one screen each, with their primary outline action next to the data. Quote conversion SHALL show «Apartar el pedido» with the bouquet and assigned client below, a blank required date in the house format, and the deposit next to the total. The app SHALL preserve in-place editing of the applicable delivery, card and payment data, with at most one optional section open at a time. Options for modality, shift, zone, and payment method SHALL use ink-check rows. The counter-sale screen SHALL show the bouquet, total, full payment, payment method and «Ya entregado» before «Registrar venta pagada y entregada».

#### Scenario: Reserve an accepted quote with an explicit date
- **WHEN** the florist opens «Apartar el pedido» on an accepted quote
- **THEN** «Confirmar pedido» stays disabled until a valid date is entered in «Fecha de entrega»
- **AND** a successful save opens the order detail with a success notice.

#### Scenario: Convert an accepted quote or record a counter sale on one screen
- **WHEN** the florist opens «Apartar el pedido» on an accepted quote or «Venta en tienda»
- **THEN** all applicable fields and the confirmation action («Confirmar pedido» or «Registrar venta pagada y entregada») appear on one screen without step navigation or «Continuar»
- **AND** when the florist chooses «Recoger en tienda» or turns off card inclusion, the address, shift, zone, shipping cost and recipient phone are hidden for pickup, and the card message input is hidden when disabled.

#### Scenario: Collapse delivery summary while editing deposit
- **WHEN** the florist opens the deposit section to enter an amount and choose a payment method
- **THEN** the date stays visible and the delivery data collapse into an in-place summary without losing the deposit or the delivery inputs.

#### Scenario: Clear hidden fields and enforce validations on save
- **WHEN** the florist switches from «A domicilio» after entering an address or recipient phone, or turns off the card toggle, and confirms the order
- **THEN** the saved order clears inapplicable delivery fields, shipping cost, recipient phone, and disabled card message while preserving validation of date, shift, address, deposit and override reason.

#### Scenario: Protect against double submission and Back during save
- **WHEN** an order conversion or counter sale write is in progress
- **THEN** Back navigation and repeated confirmation taps are ignored, and an unsuccessful write keeps entered inputs intact for retry.

#### Scenario: Resume only a counter sale interrupted today
- **WHEN** the florist opens «Venta en tienda» for a bouquet with a paid pickup order that this device's counter-sale flow did not start today
- **THEN** the screen does not offer «Continuar la venta anterior» for it and the order keeps its state and agenda place
- **AND** a counter sale this device started and interrupted on the same shop day is offered once, and is no longer offered after it is delivered or on a later day.

#### Scenario: Correct a completed counter sale
- **WHEN** the florist corrects a delivered counter sale from its detail
- **THEN** the detail requires a reason to return to an earlier state and offers payment reversal through payment history with confirmation.
