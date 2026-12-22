## ADDED Requirements

### Requirement: Unfinished deliveries and outstanding balances

The order engine SHALL include orders due before the current shop day in Hoy ahead of today's deliveries until delivered or cancelled. It SHALL derive Por cobrar independently from all non-cancelled orders with a strictly positive balance after payments and reversals.

#### Scenario: Shop midnight with open deliveries
- **WHEN** yesterday has an order on its way, a cancelled order and a delivered counter sale
- **THEN** only the order on its way is overdue and it precedes today's orders in Hoy.

#### Scenario: Delivery and collection are independent
- **WHEN** a delivered order still has a balance and another order's full payment is reversed
- **THEN** both appear in Por cobrar while cancelled, paid and overpaid orders stay out.

### Requirement: Preserve the quoted advance

The suggested advance SHALL use the quoted item price and the percentage saved when sharing, falling back to the current percentage only when absent. Shipping SHALL increase the total and the outstanding amount without increasing the promise.

#### Scenario: Shipping added after sending
- **WHEN** a quote for $1,080 promised 50 percent, the setting changes and shipping costs $80
- **THEN** the suggestion stays $540 and receiving that amount leaves $620 of the $1,160 total.

#### Scenario: Explicit settlement
- **WHEN** the florist chooses to collect the full amount including delivery
- **THEN** the payment covers the entire total and the balance is zero.

### Requirement: Explicit receipt of an advance

Reserving SHALL NOT assume receipt or select cash. A received payment SHALL require a method and retain the chosen valid effective shop date separately from capture time. A reservation awaiting receipt SHALL be possible without creating a payment.

#### Scenario: Still awaiting payment
- **WHEN** the florist reports that the advance has not arrived
- **THEN** the order can be saved with the entire balance outstanding and no initial payment.

#### Scenario: Earlier transfer
- **WHEN** the florist records today a transfer received yesterday or on another past day
- **THEN** the payment retains that day and method with today's capture instant.

#### Scenario: Missing method or invalid receipt date
- **WHEN** a positive advance lacks a method or its effective day is impossible or in the future
- **THEN** the app cannot record it as received.

### Requirement: Non-blocking lead time warning

The order engine SHALL warn when less than 48 hours remain until the delivery shift starts in the shop time zone, using the day's start before a shift is selected. The warning SHALL NOT block reservation.

#### Scenario: Threshold
- **WHEN** exactly 48 hours remain
- **THEN** there is no warning.

#### Scenario: Short notice
- **WHEN** fewer than 48 hours remain
- **THEN** the engine returns a warning and leaves the delivery choice available.

### Requirement: Advance through four visible order stages

Active orders SHALL show «Apartado», «Armando», «Listo» and «Entregado», with the next applicable action in the fixed footer. Cancelled orders SHALL show «Cancelado» instead. A ready shipment SHALL offer «Ya salió» as an optional action of the «Listo» stage. A stage advance made from the detail SHALL offer «Deshacer» in the footer until the florist takes the next step or leaves.

#### Scenario: Advance a shipment without recording departure first
- **WHEN** a shipment is «Listo»
- **THEN** it offers «Ya salió» and «Entregado», and the florist can proceed to delivery without a separate departure tap.

#### Scenario: Start making without an advance
- **WHEN** the florist taps «Empezar a armar» while the order is awaiting an advance
- **THEN** the order moves to «Armando», records that work started without an advance and does not create a payment.

#### Scenario: Undo a stage advance
- **WHEN** the florist advances the order from its detail and taps «Deshacer» in the footer before leaving or advancing again
- **THEN** the order returns to its previous stage and the reversal remains in the history.

### Requirement: Recover after collecting during handover

The app SHALL validate the handover data before recording a payment. If recording collection succeeds but saving delivery fails, the app SHALL say that the payment was recorded and the delivery is still pending. It SHALL allow the florist to retry delivery without recording the same payment again.

#### Scenario: Delivery fails after recording collection
- **WHEN** the app records the remaining payment and a subsequent delivery write fails
- **THEN** the florist sees which part was saved and can retry delivery without a second payment.

### Requirement: Show collection status after delivery

After handover the app SHALL show «Entregado» with «Ver pedido», and SHALL show the resulting balance status after refreshing. Hoy SHALL include a delivered order in «Por cobrar» while its balance is positive and SHALL remove it when it is settled, without excluding an outstanding balance reintroduced by an annulment. A reread failure SHALL hide the stale balance and offer to read again.

#### Scenario: Deliver without collecting
- **WHEN** the florist delivers the order without collecting and a positive balance remains
- **THEN** the confirmation says how much is left, and Hoy lists the order in «Por cobrar».

#### Scenario: Annul a payment on a delivered order
- **WHEN** annulment restores a positive balance on a delivered order
- **THEN** the delivered order becomes collectible in Hoy again.

### Requirement: Let the florist notify the client

For a ready pickup and on the delivery confirmation when the client has a name, the app SHALL offer an explicit action to share a message about the ready or delivered order. The message SHALL identify the order and omit financial information and private reference photos. The app SHALL NOT send the message without the florist choosing to share it.

#### Scenario: Share the delivery update
- **WHEN** the florist taps «Avisarle a Rosa» on the confirmation of a delivered order
- **THEN** the sharing surface receives a text greeting Rosa and saying the order was delivered, without payment amounts or reference photos.

## MODIFIED Requirements

### Requirement: Convert accepted quote to order and counter sale

The product SHALL let the florist capture order details in a guided flow without re-capturing an accepted quote's recipe, frozen item price or client. It SHALL derive/copy the inherited lines, client, bouquet/model/size and internal image references from the accepted quote on the server, and reject any mismatching client-supplied snapshot. Delivery, schedule, recipient/card, shipping and payment are order-specific inputs. The final «Registrar venta» SHALL create a durable idempotent local intent: quote acceptance for a counter sale, order, full initial payment, folio and outbox commit in one local transaction. The Worker SHALL apply conversion and its idempotency marker, quote/order records, `order_quote`, `folios` and folio high-water in one D1 `batch()` transaction; a failure SHALL roll back all writes and a retry with the same operation ID SHALL return the same canonical order. No partial prefix SHALL be presented as a completed sale. If remote sync is pending, the product SHALL show a durable pending/recovery state. A quote SHALL produce at most one order, including after soft deletion; the reservation SHALL remain. If two offline devices convert the same quote, the loser SHALL show «Ver pedido» with the winner's canonical folio, schedule, instructions and agenda link. Any losing-device payment SHALL remain in human review and SHALL NOT be automatically relinked. A counter sale SHALL create and accept a `mostrador` quote, even without a client, and complete the existing in-store pickup transitions before reporting the sale as registered.

#### Scenario: Converting an accepted quote
- **WHEN** the florist taps «Apartar el pedido» on an accepted quote, picks delivery date, shift, address and initial deposit, and saves
- **THEN** an order is created with `origin` `propio`, the quote's frozen lines and total plus shipping, and an assigned folio
- **AND** the florist does not re-enter the recipe or the price.
- **AND** the server derives or exactly matches the inherited snapshot against that quote.

#### Scenario: Counter sale in one action
- **WHEN** the florist enters all required details in «Venta en tienda» and taps «Registrar venta»
- **THEN** a `mostrador` quote is created and moved directly to `aceptada` in one step
- **AND** the order records a single payment for the full total using the selected method and ends in `entregado`.
- **AND** the detail opens with zero balance, and the sale is excluded from pending agenda results while remaining searchable.
- **AND** quote acceptance, order, folio and outbox intent are one local transaction and one idempotent Worker conversion.

#### Scenario: The account does not take an offline order
- **WHEN** an offline order reaches the account after the partner rejected, cancelled or changed its quote, or the server refuses the order for another reason
- **THEN** the phone keeps the complete order with its payment under «Pedidos por revisar», across restarts, says why, and offers «Recuperar en una cotización» or discarding it after a question
- **AND** «Guardado» names the bouquet, says whether a payment stays with it on this phone and points to Pedidos to review it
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

### Requirement: Order states, transitions, delivery and cancellation

An order SHALL follow the seven states of the data model (`pendiente_anticipo`, `confirmado`, `en_produccion`, `listo`, `en_camino`, `entregado`, `cancelado`); `en_camino` SHALL apply only to `envio`. The order detail SHALL group them under «Apartado», «Armando», «Listo» and «Entregado», and show «Cancelado» separately. Moving backward to an earlier state SHALL require a non-empty reason appended to `stateHistory`; the «Deshacer» action SHALL record its own audit reason. Marking an order `entregado` SHALL retain the effective `deliveredAt` instant. The app SHALL let the florist omit the receiver, representing an omission as «Sin anotar» where the order record requires receiver fields, without displaying that marker as if the florist had supplied a name. It SHALL capture neither a photo nor a signature for delivery. Marking an order `cancelado` SHALL require `cancelledAt` and `cancelOutcome` (`credito`, `reembolso` or `ninguno`) without processing refunds.

#### Scenario: Delivery evidence without photos or signatures
- **WHEN** the florist marks a delivery order as `entregado`
- **THEN** the product saves the effective delivery date/time and allows leaving the receiver and relationship empty in the screen
- **AND** it never asks for a photo or signature.

#### Scenario: States in the florists' words
- **WHEN** an order moves from `confirmado` to `en_produccion` and then to `listo` on a delivery
- **THEN** the detail shows «Armando» after the florist taps «Empezar a armar», and then «Listo»
- **AND** no screen shows the internal state names.

#### Scenario: Backward state correction
- **WHEN** a delivery fails and the florist moves an order from `en_camino` back to `listo` with a reason
- **THEN** the state returns to `listo`
- **AND** `stateHistory` records the correction with timestamp, author and reason.

#### Scenario: Recording a delivery again after a correction
- **WHEN** one florist records a delivery, another corrects the state with a reason and records a second delivery
- **THEN** the order retains the first effective instant, capture instant, authenticated author, receiver name and relationship in its append-only delivery history
- **AND** the Worker rejects modifications to any prior event and requires the new event to match the current author.

#### Scenario: Cancelling an order
- **WHEN** the florist cancels an active order
- **THEN** the product requires choosing `credito`, `reembolso` or `ninguno` and stores `cancelledAt` without issuing money.

#### Scenario: Continue without an advance
- **WHEN** a pending order has no advance payment
- **THEN** «Anotar pago» is available and «Empezar a armar» can advance the order without a payment, recording the reason in its history.

### Requirement: Single-screen in-place order conversion and counter sale

The app SHALL render the counter sale on one screen. Quote conversion SHALL follow «Reserve an order on the base system» in `product-experience`: three screens, with the day, the delivery and the deposit. Options for date, shift, zone, deposit and payment method SHALL be marked as selected radios. The counter sale SHALL show the bouquet, total, full payment, payment method and «Ya entregado» before «Registrar venta».

#### Scenario: Reserve an accepted quote with an explicit date
- **WHEN** the florist opens «Apartar pedido» on an accepted quote
- **THEN** «Continuar» stays off with «Elige el día» until a day is chosen
- **AND** a successful save opens the «Apartado» confirmation.

#### Scenario: Convert an accepted quote or record a counter sale on one screen
- **WHEN** the florist opens «Venta en tienda»
- **THEN** all its fields and «Registrar venta» appear on one screen without step navigation
- **AND** when she converts an accepted quote and chooses «Recoge en tienda», the address, shift, zone, shipping cost and recipient phone are not asked.

#### Scenario: Keep the date and the deposit in view
- **WHEN** the florist reaches the delivery and deposit screens at 360 × 800 with text at 100 %
- **THEN** the delivery screen names the chosen day, the choices wrap into rows so none is hidden, and the deposit footer shows «Falta $X» or «Pagado $total».

#### Scenario: Collapse delivery summary while editing deposit
- **WHEN** the florist enters a deposit amount or chooses a payment method
- **THEN** the sum of the bouquet and the delivery stays under the choices with the footer figure, and going back keeps the deposit and the delivery inputs.

#### Scenario: Clear hidden fields and enforce validations on save
- **WHEN** the florist switches from «A domicilio» after entering an address or recipient phone, or leaves the card message empty, and reserves the order
- **THEN** the saved order clears inapplicable delivery fields, shipping cost, recipient phone, and an empty card message while preserving validation of date, shift, address and deposit.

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

### Requirement: Agenda and confirmed supplies summary

«Pedidos» SHALL open on «Por entregar» and SHALL hold three tabs: «Por entregar», «Cotizaciones» and «Entregados». Its single filled action SHALL be «Nueva cotización», and «Venta en tienda» SHALL be one tap away.

- «Por entregar» SHALL list every order that is neither delivered nor cancelled: the overdue ones first, in red and with their date, and then one heading per day («Hoy», «Mañana», «Sábado 19 de diciembre»), each sorted by shift, time and folio in `America/Mexico_City`.
- «Cotizaciones» SHALL group the quotes by what they wait for: «Falta apartar», «Sin respuesta», «Vencidas» and «Borradores». The ones that wait for nothing SHALL stay behind «Anteriores».
- «Entregados» SHALL group delivered orders and store sales by month, the latest first, with the cancelled ones behind «Cancelados».
- «Por cobrar» SHALL show how many orders owe and the sum of their balances, and SHALL open their list with the delivered ones first. It SHALL NOT appear while the view was not read again.
- The calendar SHALL say how many orders each day has and SHALL show only the orders of the day that is tapped. «Ver todos» and system Back SHALL return to the tab.

One search field, «Clienta, ramo o folio», SHALL search every order and quote regardless of the tab, including cancelled orders. An order row SHALL show the photo, the bouquet, the time or the date, the client, pickup or the abbreviated delivery area (never the full address), the stage and what is owed. When the post-pilot supplies summary is approved, it SHALL group `type: 'material'` quantities for `confirmado`, `en_produccion` and `listo` by compatible recipe unit only, using exact rational conversion and each line's frozen `unitsPerPackage`; it SHALL flag incompatible units, exclude `ajuste` and cancelled orders, and state that it does not deduct store stock.

#### Scenario: Supplies summary includes platform orders and excludes adjustments
- **WHEN** today has one converted order and one platform order in `confirmado`, plus one `cancelado` order and one free-amount `ajuste` line
- **THEN** «Flores e insumos por comprar» sums only the `material` lines of the converted and platform orders
- **AND** uses florist headings without displaying the banned word «materiales».

#### Scenario: Mixed package and unit quantities
- **WHEN** the approved supplies summary contains package and unit lines for the same material with a saved `unitsPerPackage` snapshot
- **THEN** it converts them exactly into the recipe unit and sums them
- **AND** a later catalog package-size edit does not change the historical order quantity.

#### Scenario: Incompatible recipe units
- **WHEN** two lines cannot be converted to a common recipe unit
- **THEN** the summary keeps them separate and visibly flags the incompatibility instead of adding unlike quantities.

#### Scenario: Agenda timezone and cancelled history
- **WHEN** a delivery day changes at midnight in `America/Mexico_City`
- **THEN** the headings and the date, shift and time order use that local calendar
- **AND** cancelled orders are found by the search and under «Cancelados», and are never counted as pending or owed.

#### Scenario: Operational details on an agenda card
- **WHEN** the florist reads a row under a day or finds it by folio with or without a suffix
- **THEN** the row shows pickup or delivery, «Recoge en tienda» or the abbreviated delivery area, and the exact remaining or overpaid amount.

#### Scenario: Overdue orders come first
- **WHEN** an order due yesterday was not delivered and another is due today
- **THEN** «Por entregar» starts with «1 atrasado» and that order with its date, followed by «Hoy».

#### Scenario: Who owes
- **WHEN** a delivered order owes $6.00 and an open one owes $10.00
- **THEN** «Por cobrar» says 2 orders and $16.00, and its list starts with the delivered one.

#### Scenario: One day in the calendar
- **WHEN** the florist opens the calendar and taps a day
- **THEN** only the orders of that day are shown under its full date
- **AND** a day without orders says «No hay pedidos ese día.»

#### Scenario: Global search across tabs
- **WHEN** the florist types a client, a bouquet or a folio with or without its suffix
- **THEN** matching orders of any day, cancelled ones included, and matching quotes are shown, and a quote that already has its order is not repeated
- **AND** without a match it says «No encontré «…».»

### Requirement: In-place order detail and actions

The app SHALL identify an order by its saved bouquet title, client, folio, delivery information, state and derived balance. It SHALL use the catalog photo through the existing private channel when available, show the saved recipe and private client photos in the detail, and place the scheduled time and pickup or delivery contact near the top. It SHALL keep the primary progression action in a stable footer and at most one editing panel open. It SHALL open delivery confirmation on a dedicated screen that can record delivery with or without collecting the outstanding balance.

#### Scenario: Identify an existing order
- **WHEN** an order opens and its catalog entry was renamed or is absent
- **THEN** the saved title, items, amounts and state remain readable and the existing photo fallback is used if needed.

#### Scenario: Choose how to deliver with an outstanding balance
- **WHEN** the florist opens «Entregado» with a positive balance
- **THEN** the delivery screen shows what is owed and asks «Ya lo recibí» or «Todavía no».
- **AND** selecting receipt requires a payment method and only the explicit confirmation records the payment and delivery; choosing «Todavía no» records delivery without a payment.

#### Scenario: Confirm a delivery
- **WHEN** the florist opens confirmation for a shipment or pickup
- **THEN** the receiver is optional, an applicable known receiver is offered as a choice, and «Otra persona» allows a typed name.
- **AND** delivery defaults to the current shop time on save; an explicit date and time can replace it and a future instant prevents saving.

#### Scenario: Orders are paused while confirming delivery
- **WHEN** the order capability is paused with the delivery screen open
- **THEN** the screen explains the pause and keeps Back available except during a write.

#### Scenario: The balance changes while collecting from delivery
- **WHEN** the positive balance selected for collection no longer matches at the time of writing
- **THEN** the app rejects that payment and does not record the delivery in that attempt.

#### Scenario: Review payments on a settled order
- **WHEN** a settled order has recorded payments
- **THEN** «Ver pagos» offers reversal of applicable payments with confirmation and a separate action to record an additional payment when the order allows it.

#### Scenario: Complete or leave a write
- **WHEN** a payment, state change, delivery or cancellation is saving
- **THEN** Back and other write actions neither close the active screen or panel nor create another write.
- **AND** an unsuccessful write leaves its input surface available for retry.

#### Scenario: Save a payment
- **WHEN** a new standalone payment is saved successfully
- **THEN** the payment sheet closes and the detail shows the refreshed balance or asks the florist to read again.

#### Scenario: Review a longer history
- **WHEN** an order contains more than four movements
- **THEN** «Historial del pedido» shows the movement count and opens a separate sheet with every movement, newest first.

#### Scenario: Reach existing order tools
- **WHEN** the florist uses the order detail
- **THEN** she can see the recipe, open the receipt and movement history, and use the applicable payment or state actions; cancellation for an eligible order remains at the end of the content.

### Requirement: Shipment contact and cost in the order detail

For a shipment, the order detail SHALL show the saved address, references when present, and the recipient's saved phone in «A domicilio», and SHALL show the shipping charge in the payment summary when positive. «Abrir mapa» SHALL pass only the address and only on request. The phone SHALL have its own line and keep the available width at large text sizes. A complete phone, by the rules of the client file, SHALL offer «Llamar» and «Escribir» to open the dialer and WhatsApp with recipient-specific accessible names. An incomplete phone SHALL be shown as written without actions for that number. Without a value the detail SHALL omit the corresponding phone or charge label. A pickup or anonymized order SHALL NOT show a stored recipient phone.

#### Scenario: Call the recipient of a shipment
- **WHEN** a shipment has the recipient phone «(55) 5000 0001» and charges shipping
- **THEN** «A domicilio» shows «55 5000 0001» on its own line, «Llamar» and «Escribir»; the payment summary shows the shipping charge
- **AND** «Llamar» opens the dialer and «Escribir» opens WhatsApp with +525550000001.

#### Scenario: An incomplete phone
- **WHEN** the recipient phone has fewer digits than a complete phone
- **THEN** the detail shows the text as written and offers neither «Llamar» nor «Escribir» for that number.

#### Scenario: Missing data
- **WHEN** a shipment has no recipient phone, or charges no shipping
- **THEN** the detail shows no label for the missing value.

#### Scenario: Pickup or anonymized order
- **WHEN** the order is a pickup, or it was anonymized by retention
- **THEN** no stored recipient phone is shown, and an anonymized shipment still shows its shipping charge.
