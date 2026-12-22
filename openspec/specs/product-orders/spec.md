# product-orders Specification

## Purpose
Convertir una cotización aceptada o una venta en tienda en un pedido con folio único, seguir su camino por los estados de Ignacio con correcciones motivadas y entregas que no se borran, anotar anticipos y pagos con saldo exacto, compartir un comprobante público sin datos privados, ver la agenda de Hoy y Mañana y recibir avisos genéricos, sin perder una venta aunque falle la conexión o el servidor regrese a una versión anterior. Los requisitos que nombran el taller web, v1.17 o v1.18 rigen la web publicada; los demás de pantalla describen la app sin las banderas del taller web, que es la que lleva el APK de Android. Donde los dos hablan de lo mismo, en la web manda el del taller.
## Requirements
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

### Requirement: Unique offline folio and suffix review

Every order SHALL receive a folio composed of the linked device code and a strictly increasing sequence number (`D<code>-NNNN`) so orders created without an internet connection never collide locally. If a restored device repeats an already-used folio on sync, the server SHALL accept the order with a letter suffix (`-B`, `-C`) and set `folioReview` to `true`, which the product SHALL display as a non-blocking notice on the order detail. Search in «Pedidos» SHALL match folios with or without suffixes.
The product SHALL reuse `SyncEngine.createOrder` and `formatFolio`; folio, local high-water and outbox SHALL persist in the same local transaction. The `L0-NNNN` folio SHALL be marked «Práctica», SHALL never sync to a linked account, and SHALL be cleared on first link as the session flow currently does.

#### Scenario: Offline folio generation
- **WHEN** a linked device creates two orders while offline
- **THEN** they receive consecutive folios using the device's code and persisted sequence counter.

#### Scenario: Repeated folio after device restore
- **WHEN** a restored device sends an order with folio `D3-0142` that already exists on the server
- **THEN** the server stores `D3-0142-B` with `folioReview: true`
- **AND** the order detail warns the florist to confirm the final folio with the client
- **AND** typing `D3-0142-B` in the «Pedidos» search finds the order.
- **AND** searching `D3-0142` also finds its suffixed canonical folio.

#### Scenario: Practice-only folio
- **WHEN** an unlinked practice store creates an order with `L0-NNNN` and later links an account
- **THEN** the folio is labeled as practice-only, is never uploaded, and the practice store is cleared on link.

### Requirement: External platform orders

The v1.17 workshop SHALL let a person with order permission capture a platform order manually, without a quote or deposit, and SHALL save the platform reference, confirmed recipe, agreed amounts, delivery and card message under its internal order folio.

#### Scenario: Capturing an approved platform order

- **WHEN** a permitted florist completes the platform amount, recipe, buyer, reference and delivery
- **THEN** the same order appears confirmed in Agenda and supplies, with no associated quote and no recorded payment

#### Scenario: Active platform reference has priority

- **WHEN** the normalized reference matches an active platform order in the same workshop, even if another order has a matching buyer, day and amount
- **THEN** the active platform order is shown and a second active order cannot be written with that reference

#### Scenario: Review a possible duplicate

- **WHEN** only buyer, day and amount match an active order
- **THEN** the workshop offers the existing order or asks for confirmation before saving a distinct reference

#### Scenario: Retry after a missing acknowledgement

- **WHEN** the same request is retried after its order was already committed
- **THEN** the service acknowledges the original order without producing another recipe, folio or payment

#### Scenario: Optional platform reference and possible duplicate

- **WHEN** the workshop opens platform orders registered under the prior rules for platform references
- **THEN** they remain readable and their recorded references are preserved, while new captures require a reference and enforce the active workshop rules above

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

### Requirement: Safe shareable order receipt

The product SHALL provide «Comprobante del pedido» with an allowlisted public projection shared by message text, on-screen preview/card and generated PNG. It SHALL follow approved design B: brand header, gift illustration as the sole gold accent, editorial folio without redundant eyebrow label, bouquet title, status, optional reference photo, delivery summary, a shipping breakdown when the delivery has a cost, ink-on-paper total without cream-gold background, paid and balance lines, and a fixed bottom footer (`>= 48 px` target) holding the share action outside the scroll container without covering the balance on 360×800, 320×560, or enlarged text. It SHALL exclude internal costs, reference prices, recipe, rule override notes, internal notes, phone, recipient, full address, delivery references and personal card by default. The preview SHALL show exactly which photo and fields will leave the device. The optional reference photo toggle SHALL use an accessible checkbox unchecked by default, mounted only when sharing consent (`shareImage === true`) and a valid reference exist. If fetching or decoding the reference image resolves empty, rejects or fails, the screen SHALL reset cleanly to a usable photo-free receipt with a one-line explanation; rapid checkbox toggles SHALL discard stale image preparations, double taps SHALL share at most once, and capture failure SHALL keep «Compartir texto» enabled with the same allowlisted public text. Sharing SHALL use the device share sheet or web share/clipboard, without automated client messages, and allow re-sharing after state changes. Sentinel tests SHALL inspect all outputs, including generated PNG and preview. When the order is a delivery whose shipping cost is greater than zero and the stored bouquet amount plus the shipping cost equals the order total, the card, the PNG and the text SHALL read as a sum: «Ramo» with the bouquet amount, then «Envío» with the shipping cost, then «Total» with the order total, before the paid and balance lines. The shared text SHALL write them as «Ramo · $…» and «Envío · $…»; the card and the PNG SHALL put each label on the left, no stronger than the «Total» label, and its amount on the right, aligned with the total. A pickup, a delivery without cost, or stored figures that do not add up SHALL show the total alone, as before. The breakdown SHALL NOT change the order total, the paid and balance figures, or the deposit calculation. Local notifications SHALL show only generic counts and shifts. Their hidden local data SHALL contain only counts, shifts and opaque order IDs, and SHALL be removed on sign-out or permission revocation.

#### Scenario: Re-sharing after a state change without leaking internal fields
- **WHEN** an order with internal recipe lines, costs and rule override reasons transitions from `confirmado` to `listo` and the florist opens «Comprobante del pedido»
- **THEN** the card and generated text reflect the new status and current balance
- **AND** no cost, recipe line, rule override or unselected reference image leaves the phone.
- **AND** the text, preview/card and PNG are generated from the same public projection.

#### Scenario: Receipt sentinels across all outputs
- **WHEN** an order contains unique sentinel values in phone, recipient, full address, delivery references, card, costs, recipe, overrides, notes and an unconsented image
- **THEN** none appears in shared text, preview/card or PNG.

#### Scenario: Sharing the order receipt with fixed footer, photo recovery, and text fallback
- **WHEN** the florist opens «Comprobante del pedido» on a 360×800 or 320×560 screen
- **THEN** the optional photo checkbox starts unchecked (or is omitted without consent/reference) and the fixed footer action (`>= 48 px`) stays reachable without obscuring the balance
- **AND WHEN** loading or decoding the photo resolves empty or fails, or PNG capture fails, or rapid checkbox toggles occur
- **THEN** failed photos reset cleanly to a working photo-free receipt, stale captures never overwrite the current selection, double taps trigger one share, and PNG failure keeps «Compartir texto» enabled.

#### Scenario: Generic reminders after sign-out
- **WHEN** a device schedules reminders and then signs out or revokes notification permission
- **THEN** scheduled and presented reminders are removed.

#### Scenario: Sharing the order receipt
- **WHEN** the florist chooses «Compartir»
- **THEN** one share action carries the PNG and the public text together where supported
- **AND** a browser with text-only sharing shares the text and downloads the PNG, with visible feedback
- **AND** the native app removes temporary images after a grace period for the receiving app.

#### Scenario: A delivery with a cost reads as a sum
- **WHEN** a delivery order has a bouquet of $800.00, a shipping cost of $150.00, a total of $950.00 and a $400.00 deposit, and the florist opens «Comprobante del pedido»
- **THEN** the shared text shows «Ramo · $800.00», then «Envío · $150.00», then «Total · $950.00», then «Pagado · $400.00» and «Saldo · $550.00»
- **AND** the card and the PNG show «Ramo» with $800.00 and «Envío» with $150.00 as rows whose amounts line up with the $950.00 total below them
- **AND** a pickup, even with a stored shipping cost, or a delivery without cost shows «Total» alone, with no «Ramo» or «Envío» amount line.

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

### Requirement: Configurable operational rules with non-blocking warnings

The post-pilot configurable-rules feature SHALL require explicit scope approval. When enabled, linked users SHALL edit `setting/global` under «Mis reglas de entrega y pagos» (`depositPercent`, `leadTimeHours`, `shifts`, `noDeliveryWeekdays`, `noDeliveryDates`, `specialDates`, `shiftChangeCutoff`, `cancelWindowHours`, `settleBeforeShipping`, `zones`); that setting SHALL be the sole authority for deposit percent. Precedence SHALL be special-date override, then date/weekday closure, then ordinary zone/shift availability. A shift change after cutoff SHALL apply to the next eligible shift. Rule violations SHALL warn and allow continuing with a reason in `order.ruleOverrides`. The pilot SHALL still let the florist explicitly record why she continues without an advance payment.

#### Scenario: Shipping an order with remaining balance
- **WHEN** `settleBeforeShipping` is enabled and the florist moves a delivery order with remaining balance > 0 to `en_camino`
- **THEN** the product shows a non-blocking warning and lets her proceed once she selects or writes a reason recorded in `order.ruleOverrides`.
- **AND** the configured `setting/global` deposit percent remains the only source of the suggested advance.

#### Scenario: Suggested shipping corrected by florist
- **WHEN** an enabled post-pilot rule suggests a delivery fee from a zone and the florist edits that fee manually
- **THEN** the order records the corrected amount and the preview shows it before saving
- **AND** the rule evaluation follows special-date > closure > ordinary zone/shift precedence.

### Requirement: Local reminders, daily summary and web alerts

Pilot mobile local reminders SHALL be generic and scheduled after successful sync and foreground resume, capped below OS limits. Because they cover today and tomorrow in the shop's time zone, a successful sync that brings nothing new SHALL still plan them again once the shop's day has changed since the last plan or the device clock reads earlier than the time of the last plan, and a failed plan SHALL be tried again on the next sync. Visible text SHALL use generic counts and shifts. Hidden local data SHALL contain only counts, shifts and opaque order IDs. Reprogramming SHALL dismiss obsolete presented reminders. The expanded daily summary and equivalent web alerts are post-pilot and require approved scope. If permission is denied, the app SHALL explain calmly and keep the agenda usable. Sign-out or permission revocation SHALL clear scheduled and presented reminders.

#### Scenario: Recalculating generic reminders after sync
- **WHEN** a mobile device finishes syncing new confirmed orders for today and tomorrow
- **THEN** it reconciles scheduled and presented reminders with the current order IDs.
- **AND** no client name, address or phone appears in any notification payload.

#### Scenario: The shop's day changes with nothing new to sync
- **WHEN** an order is due the day after tomorrow and, after the shop's midnight, a sync brings nothing new
- **THEN** the device plans the reminders again and the order now due tomorrow gets its reminder.

#### Scenario: The device clock goes back the same day
- **WHEN** a reminder was left out because its time had passed and the device clock is then set back before that time on the same shop day
- **THEN** the next sync that brings nothing new plans the reminders again and that reminder is scheduled.

#### Scenario: Opening the order named in a reminder
- **WHEN** the florist opens a reminder with exactly one order ID that still belongs to an active order
- **THEN** it opens that order in «Pedidos» regardless of how the shifts are ordered.

#### Scenario: Opening a reminder without a single active order
- **WHEN** the florist opens an old, grouped or obsolete reminder without exactly one still-active order ID
- **THEN** it opens the agenda without selecting a different order by date, shift or ordinal.

#### Scenario: Permission denied
- **WHEN** the operating system denies local-notification permission
- **THEN** the app keeps the agenda usable, explains the limitation calmly and schedules no personal data.

#### Scenario: Cross-device duplicate notification preference
- **WHEN** the same user has notifications enabled on two phones
- **THEN** each device applies its own preference and permissions. The pilot does not promise cross-device deduplication.

### Requirement: Server and shared dictionary validation of orders and payments

The shared dictionary (`dictionary.ts`) SHALL validate `order` and `payment` on device and Worker after merging, including field types, line limits, total equality, delivery requirements, immutable fields, server-only fields, positive safe-integer payments and exact reversal constraints. The Worker SHALL bind authors to `device.uid`, validate every state transition/history entry, verify the accepted quote snapshot, and enforce order/payment invariants inside atomic D1 batches. Conversion and payment/delete races SHALL fit within 12 D1 statements per attempt, and the 12-seed convergence simulator SHALL pass. Existing `batch()` transaction behavior and the `order_quote`, `folios` and `payment_reversal` tables SHALL be reused; no new schema migration is required for these guarantees.

#### Scenario: Invalid total or missing backward-correction reason on server
- **WHEN** an operation submits an `order` whose `totalCents` does not equal `itemsCents + shippingCents`, or moves backward to a prior state without a reason in `stateHistory`
- **THEN** the Worker rejects the operation as invalid without mutating D1 records.

#### Scenario: Every transition records its authenticated actor
- **WHEN** a state transition is saved, including a backward correction
- **THEN** `stateHistory` preserves earlier entries and appends matching from/to, capture instant and authenticated actor
- **AND** the server rejects a mismatched actor or a missing reason on a correction.

#### Scenario: Effective and captured delivery times
- **WHEN** a delivery is recorded offline after it happened
- **THEN** `deliveredAt` preserves its effective UTC instant and `deliveryCapturedAt`/`deliveryCapturedBy` preserve the later capture
- **AND** `deliveryDate` and payment `effectiveDate` are local calendar values in `America/Mexico_City`, while audit instants are UTC
- **AND** audit capture instants, effective delivery instants and payment dates allow at most six hours of device-clock skew (a payment date may be the shop's next day only while the server clock plus six hours is already on it).

#### Scenario: Atomic payment active-order guard
- **WHEN** the order is already deleted at the payment's conditional insert in the D1 batch
- **THEN** the batch aborts and leaves no `applied_ops`, payment, reversal index or change-log prefix.

#### Scenario: Pilot boundary
- **WHEN** the pilot acceptance gate is reviewed
- **THEN** it includes counter sale, own conversion, folio, named states, payments/balance, receipt, `Hoy`/`Mañana` agenda and generic local alerts
- **AND** platform capture, expanded supplies summary, full configurable rules, daily summary and web-alert parity require an explicit dated approval before they are represented as pilot scope.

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

### Requirement: Rejected payments wait for review with their details

A payment the server rejects as invalid SHALL wait in «Pagos por revisar» with its amount, date and payment method, and its notice SHALL name them. A payment rejected for a future date SHALL be recorded again with the day it was received. Before a rejected payment or order is captured again, the app SHALL warn, without blocking, when the account already has one with the same amount, day and method, or the same description, delivery day and total.

#### Scenario: An invalid payment is rejected

- **WHEN** the server rejects a payment as invalid
- **THEN** «Pagos por revisar» shows it with amount, date and method, for example «Pago de $350.00, del 8 de diciembre, en efectivo.».

#### Scenario: A payment with a future date

- **WHEN** the florist corrects a payment rejected for its future date
- **THEN** the review asks for the day it was received and records the payment with that day.

#### Scenario: A similar payment already exists

- **WHEN** the account has a payment with the same amount, day and method
- **THEN** the review shows «Ya hay un pago igual en …» and still allows recording it.

#### Scenario: A rejected reversal

- **WHEN** the server rejects a payment reversal
- **THEN** the notice says the reversal was not applied and only claims that the original payment still counts when the account has it.

### Requirement: Order wizard offers only shifts in force

The order wizard SHALL offer, for a delivery date, only shifts that are not off and that include that date's weekday, sorted by start time. On a date listed in `noDeliveryDates` it SHALL offer none and show «No hay turnos de envío para esta fecha.». The order detail, receipt and reminders of an order that already has a shift SHALL keep showing that shift even after it was turned off or replaced, because the row stays in `setting.shifts`.

#### Scenario: Date without delivery
- **WHEN** the florist picks a date listed in `noDeliveryDates`
- **THEN** the wizard offers no shift and says «No hay turnos de envío para esta fecha.».

#### Scenario: Shift turned off
- **WHEN** «Tarde» is turned off and replaced by a 17:00–21:00 shift
- **THEN** a new order offers only the new shift, and the detail of an order already in «Tarde» still shows «Tarde».

### Requirement: Saved order delivery changes

The workshop SHALL allow a person with order permission to edit delivery on an active order, applying current delivery rules, recording the change, and preserving the original quote, recipe, agreed charges, recorded payments, and balance.

#### Scenario: Save a new delivery date

- **WHEN** a permitted editor changes the delivery date on the active order revision
- **THEN** the same folio has the new date in Agenda and Purchases, keeps its agreed amounts and payment history, and has a delivery change in its history

#### Scenario: Conflict or missing permission

- **WHEN** an editor tries to save after the order revision changed, after switching workshops, or without order permission
- **THEN** the service rejects the edit without changing the order, and the original scope may review and retry after a revision conflict

#### Scenario: Pickup replacing an active trip

- **WHEN** a permitted editor changes an order that is en route to pickup
- **THEN** the order is ready for pickup, the in-progress delivery details are cleared, and the history records the correction

### Requirement: Venta en mostrador desde cotización web v1.17

El taller SHALL registrar una venta de mostrador desde una cotización propia vigente en borrador, incluir el cobro completo y conservar su historial y revisión.

#### Scenario: Cobra y entrega en mostrador

- **WHEN** una persona con permiso confirma «Sí, cobrar y entregar» desde un borrador elegible
- **THEN** se registra un pedido Recogido de saldo cero y un único pago por el total. Se guarda el folio, el comprobante y el consumo de existencias.

#### Scenario: Cobra y prepara para recoger

- **WHEN** confirma «No, cobrar y dejar listo»
- **THEN** el pedido aparece en Agenda como Listo, con saldo cero y las existencias según la política del taller.

#### Scenario: Repite una confirmación interrumpida

- **WHEN** repite el mismo intento por falta de confirmación
- **THEN** obtiene el mismo pedido y pago. Un borrador de plataforma, con apartado vigente o cambio incompatible se mantiene sin modificaciones.

#### Scenario: Deshace una venta recién registrada

- **WHEN** usa Deshacer con la revisión vigente desde su aviso accesible
- **THEN** la cotización vuelve a su borrador y folio previo, el pedido queda cancelado, el pago anulado y se recuperan las existencias. El foco vuelve al menú de origen.

### Requirement: Keep queued workshop orders across the compatible reader change

El taller SHALL requerir un lector actualizado antes de enviar o descargar registros del contrato p6. SHALL conservar datos y acuses existentes, ejecutar las operaciones legadas válidas y retener el trabajo no confirmado.

#### Scenario: An older device reaches the new reader

- **WHEN** una pestaña p5 intenta enviar o descargar cambios en un taller p6
- **THEN** recibe Actualizar antes de acceder a datos incompatibles y conserva el trabajo no enviado

#### Scenario: The updated device resumes its existing queue

- **WHEN** la app p6 enlaza la cola previa del taller con operaciones p5 válidas
- **THEN** envía su misma identidad y revisión, aplica lo pendiente y recupera los acuses sin duplicar pedidos ni cobros

#### Scenario: New writes are paused

- **WHEN** el lector p6 pausado recibe una nueva edición, activación de seguimiento, captura de plataforma o venta de mostrador
- **THEN** bloquea la escritura nueva y conserva el lector, los acuses previos y las operaciones legadas compatibles

#### Scenario: The workshop restores during an order write

- **WHEN** cambia la época durante una escritura de pedidos de este corte
- **THEN** rechaza la operación con el estado de restauración vigente y conserva el registro nuevo sin efectos de la petición anterior

### Requirement: A full Club Florece card is redeemed only once

The domain SHALL count one flower per delivered, fully paid order of 500 MXN or more without shipping, bought inside the club dates and not a club gift. A redemption SHALL belong to the group of merged client cards, carry the card number the florist saw and a fixed id per group and card, and its gift order SHALL carry an id derived from it, so that a repeated redemption of the same card never counts twice and every phone writes the same gift order id.

#### Scenario: Two taps on the same full card

- **WHEN** the florist taps redeem twice on card 1 of a client with 16 flowers
- **THEN** the first tap redeems card 1 and the second is rejected as already redeemed, and card 2 stays available only as its own redemption.

#### Scenario: Two phones redeem offline

- **WHEN** two phones redeem card 1 of the same client offline and sync later
- **THEN** both write the same redemption and gift order ids, the domain counts one redemption for the card whatever order the records arrive in, and the gift order id is the same on both phones.

#### Scenario: One person with two merged client cards

- **WHEN** card 1 is redeemed from one client card on one phone and from the other merged card on another phone
- **THEN** both use the group's redemption id, or, if a phone did not know the merge yet, the merge keeps one redemption for the group's card 1 and reports the other so its gift is cancelled.

#### Scenario: Two records of one card meet after a gift was delivered

- **WHEN** two records of card 1 of the same group meet and one of their gift orders was already delivered
- **THEN** the merge keeps the record with the delivered gift and reports the other so its gift is cancelled; if both gifts were delivered, the other is reported as an extra gift and its 8 flowers stay spent, so two records of one card never give 16 flowers 3 gifts.

#### Scenario: One phone undoes card 1 while another redeems card 2 offline

- **WHEN** both records meet after the sync, leaving card 2 active and card 1 undone
- **THEN** the card in hand is card 1, it can be redeemed again with a new gift order id, and card 2 can still be undone as the latest card.

#### Scenario: An order that already counted is cancelled

- **WHEN** an order that counted is cancelled after its card was redeemed
- **THEN** the redemption stays and the next card owes that flower.

#### Scenario: The redemption is undone

- **WHEN** the florist undoes the latest redemption before its gift is delivered
- **THEN** the 8 flowers return to the card, the gift order is cancelled, and redeeming the same card again uses a new gift order id.

#### Scenario: Undo with an unknown gift state

- **WHEN** the app does not know the state of the gift order
- **THEN** the undo is rejected instead of being treated as not delivered.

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

### Requirement: Contrato coherente de archivo y Papelera de pedidos para la retención

La retención de pedidos de este cambio SHALL consumir el contrato coherente de marcas reversibles de archivo y Papelera de #648 ya integrado en `main` `4b019472` (`orderMarks118` en `product/shared/src/domain/order-marks118.ts`), basado en el mismo patrón lateral compatible con lectores v1.17 acordado para #647 (`quoteMarks118`). La identidad de entrega efectiva SHALL ser la de `effectiveDeliveryKey118(fields)` (`deliveredAt` o el último `deliveredAt` válido de `deliveryHistory`) y la excepción de no-rearchivo SHALL consultarse con `orderAutoArchiveExcluded118(marks, orderFields)` sobre el campo `autoArchiveExcludedFor118`; sacar del archivo SHALL escribir `archivedAt118: null` y `autoArchiveExcludedFor118` en la misma operación atómica de la marca. #651 NO SHALL copiar esas funciones ni duplicar la excepción en la política u otro estado. El instante de entrada a la Papelera para la purga SHALL provenir del recibo/cambio del servidor y nunca de una marca de cliente aunque sea un ISO válido. #648 SHALL conservar la propiedad de la vista única de Papelera, «Mis pedidos», archivar/sacar del archivo, mover/recuperar y reactivar, y de sus permisos y guardas; #651 SHALL aportar al mismo contrato de limpieza las acciones manuales «Vaciar»/«Borrar definitivo» que #648 excluye, con operación pendiente reversible, confirmación de administración y tombstones estándar, sin crear una segunda Papelera ni editar la propiedad de la vista. Este cambio NO SHALL añadir campos a `order`, NO SHALL crear una segunda entidad de marcas de pedidos, una segunda Papelera ni otro almacén de política por pedido, y NO SHALL duplicar la lógica de recuperación o reactivación. Si el contrato de #648 no está congelado, integrado o no pasa la prueba de lectura estricta v1.17, los controles de limpieza de pedidos SHALL quedar en lectura con causa visible, sin código destructivo activo y NO SHALL ejecutar archivo ni purga de pedidos; la presentación y las pruebas de UI/preferencias pueden avanzar sin activar ejecución.

#### Scenario: Integración con el contrato de #648 integrado

- **WHEN** #651 integra la política de limpieza con el contrato coherente de marcas de pedidos de #648 ya integrado en `main` `4b019472`
- **THEN** el archivo automático y la purga de pedidos leen y escriben únicamente ese contrato y los tombstones estándar
- **AND** «Sacar del archivo» y «Recuperar» de #648 revierten sus acciones conservando folio, pagos, entrega e historial

#### Scenario: Sacar del archivo conserva la excepción en la marca de #648

- **WHEN** un pedido se saca del archivo y el job automático vuelve a evaluarlo con la misma entrega efectiva
- **THEN** la marca propiedad de #648 conserva `autoArchiveExcludedFor118` igual a `effectiveDeliveryKey118` y el job no lo rearchiva ni crea un estado paralelo
- **AND** una entrega nueva registrada por #648 cambia la clave efectiva y se evalúa con su propio instante

#### Scenario: Contrato de #648 ausente o incompatible

- **WHEN** el contrato coherente de #648 no existe, no está disponible o no supera la lectura/escritura con cliente v1.17
- **THEN** no se archiva ni purga ningún pedido desde esta política, no hay código destructivo activo, no se copia su lógica ni se crea un segundo almacén y la pantalla muestra la causa en lectura
- **AND** pedidos, pagos y Papelera siguen operativos con el comportamiento existente, mientras la presentación y las pruebas de UI/preferencias pueden seguir avanzando

#### Scenario: Purga de pedido solo desde la Papelera posterior a la activación

- **WHEN** un pedido está en Mis pedidos › Cancelados fuera de la Papelera, o estaba en la Papelera antes de activar la purga, o entró después y cumple 30 días desde su instante de servidor
- **THEN** los dos primeros nunca se purgan por esta política y el tercero solo se purga si el servidor revalida en la misma transacción opt-in, época/`eligibleFrom`, revisión, Papelera vigente, antigüedad desde el recibo/cambio de servidor y ausencia de restauración
- **AND** un ISO de marca de cliente más antiguo no adelanta la elegibilidad; el pedido purgado usa el tombstone estándar y conserva trazabilidad sin datos personales, y una restauración concurrente que gane impide la baja

### Requirement: Pagos por revisar v1.18 reuses append-only payments, permissions, reversals, and date corrections

«Pagos por revisar» v1.18 SHALL reuse the existing payment-review contract without adding endpoints, tables, columns, sync fields, or migrations. Payments SHALL remain append-only and the order balance SHALL remain derived. Flagging SHALL write only `order.paymentChecks117`; confirming SHALL write `verificado` with `resolvedAt` and `resolvedBy` without modifying the payment; voiding SHALL require confirmation and append the exact negative reversal carrying `reverses`, `reviewIssue117`, and `reviewResult117: 'anulado'`, with its review result in the same atomic write; correcting a date SHALL validate a different past date and append one replacement carrying `replaces`, the same amount and method, the corrected `effectiveDate`, the real `createdAt`, `reviewIssue117`, and `reviewResult117: 'corregido'`, with its review result in the same atomic write. Every review write SHALL require the existing `pedidos` permission and SHALL reject stale revisions, foreign orders or workshops, duplicate reversals or replacements, changed money fields, and writes without permission with no partial effect.

#### Scenario: Confirm, void, and correct a flagged payment

- **WHEN** a permitted florist confirms, voids with confirmation, or corrects the date of a flagged payment
- **THEN** the server applies only the existing payment-review operation: review mark for confirm, exact reversal for void, or one replacement for date correction
- **AND** the original payment remains in the history and the derived balance counts reversals and replacements under the existing rules

#### Scenario: Duplicate reversal, second correction, or stale write

- **WHEN** a second reversal or correction targets a payment already closed, a stale revision arrives, or the account lacks `pedidos`
- **THEN** the server rejects the write without inserting a payment, marker, review mark, or partial log entry

#### Scenario: Order trace loses a conflict

- **WHEN** the reversal or replacement was applied but the order `paymentChecks117` update conflicts in the same batch
- **THEN** the payment still reads as voided or corrected with the reason carried by the closing payment and does not return to «Pagos por revisar»

### Requirement: Pagos por revisar v1.18 preserves idempotency, two-session conflicts, and deferred undo

Retries and two-session writes in «Pagos por revisar» SHALL reuse operation ids, serialized mutation handling, `id_in_use` / `payment_id_in_use` with canonical `related`, `already_reversed` / `already_replaced`, and the existing deferred-payment undo. A retry with the same operation id SHALL return the same result and SHALL NOT duplicate a payment, reversal, replacement, or review resolution. Two sessions reviewing or closing the same payment SHALL keep only the accepted operation and explain the refusal to the loser without changing money. A deferred void or correction SHALL be queued at most once and its local intent SHALL contain only non-personal identifiers and dates, expire after seven days, and be removed on sign-out.

#### Scenario: Idempotent retry after an ambiguous response

- **WHEN** the same void, correction, confirmation, or mark is retried with the same operation id
- **THEN** the Worker returns the same stored result and no second payment or review closure is created

#### Scenario: Two sessions act on the same payment

- **WHEN** two sessions with the same account and workshop try to review or close the same payment from the same or different revision
- **THEN** one accepted closure stands, the other receives the existing conflict or permission response without modifying money, and neither session loses the original history

### Requirement: Consulta pública de folio reuses the existing read-only tracking contract

The public folio consultation SHALL use only the existing `POST /api/v1/public/track` and `POST /api/v1/public/track/photo` routes and SHALL NOT add endpoints or mutate orders, payments, photos, or settings. The access code SHALL travel only in the URL fragment and in the request body; the Worker SHALL generate and renew a server-only code when tracking is turned on and SHALL reject device writes to server-only tracking fields. The client SHALL keep the access code in the tab session under its own v1.18 key (`maca-track-access-v118`) as a map from normalized folio to code, SHALL NOT read or overwrite the raw v1.17 key (`maca-track-access-v117`) without a proven folio binding, SHALL NOT reuse it for another folio after a hash, history, or form change, and SHALL bind a legacy `#acceso` without folio once to the first valid submitted folio; reload or back with the sanitized `#folio` fragment SHALL recover only that folio's v1.18 binding, blocked session storage SHALL keep it in memory without reuse, and rolling back to the previous bundle SHALL leave the v1.17 raw key intact so original `#acceso=` links keep opening in the same tab. The access code SHALL NOT appear in query parameters, path, Referer, logs, console output, error messages, analytics, metrics, Worker diagnostics, or traces; neither client nor Worker SHALL log the request body or code. The public routes SHALL require the feature switch, SHALL read D1/KV without changing business records (the existing failed-attempt counter is the only operational write), SHALL compare codes in constant time, SHALL apply the existing address and folio limits, SHALL return the same not-found response for every closed case, and SHALL send the existing no-store, no-referrer, nosniff, and noindex headers. Turning tracking off, re-enabling with a new code, deleting, anonymizing, or reaching the retention limit SHALL close the order.

#### Scenario: Existing routes serve a valid access

- **WHEN** a request carries a valid current folio and code and public tracking is enabled
- **THEN** only the existing public route answers with the tracking projection or the allowed photo
- **AND** no order, payment, photo, or setting is modified

#### Scenario: Invalid, disabled, or expired access

- **WHEN** the code is missing or wrong, the tracking switch is off, the order is deleted or anonymized, or the retention period ended
- **THEN** the Worker answers the same 404 not-found response for every case without revealing which condition applied
- **AND** a correct code still opens the order after failed attempts for that folio reach the limit, while the address or folio limit stops wrong attempts

#### Scenario: Access code stays out of logs and traces

- **WHEN** a client opens the link, looks up the tracking, requests its photo, or encounters a network or Worker error, using a sentinel access code
- **THEN** the sentinel code appears only in the fragment read and the request body (and the tab session where the page stores it after removing it from the URL)
- **AND** it does not appear in captured URLs, query, path, Referer, console output, logs, diagnostics, metrics, analytics, error messages, or traces

#### Scenario: Two sessions toggle tracking

- **WHEN** two sessions turn tracking on at the same time or one turns it off while the other keeps the old link
- **THEN** the existing revision guard stores at most one current code, and the old code no longer opens after it is replaced or turned off

### Requirement: Public folio serves photos only for active opted-in orders with allowed sources

The public tracking response and photo route SHALL use the same shared photo guard as the local preview, and SHALL serve a photo only when the order is active (`confirmado`, `en_produccion`, `listo`, or `en_camino` for delivery), the tracking opt-in is active, a photo key is explicitly selected, and the key is still allowed by the existing photo-source rule (shared quote photo or bouquet photo, never a reference or private photo). The guard SHALL deny the photo for `pendiente_anticipo` (including «Aceptada · Falta apartar»), `cancelado`, `entregado`/closed, expired, anonymized or deleted orders, tracking off, missing key, or a withdrawn/private/reference source, even when the tracking page itself may still open to show an allowed stage. The Worker SHALL recheck the guard and allowed sources on every public read when an eligible candidate exists; without an eligible candidate it SHALL omit photo-source storage queries so an order without a photo can still be consulted if that storage fails, while preserving the same photo boolean and not-found photo response. Turning off sharing, deleting the model, changing the key, or changing order state SHALL remove the photo on the next read; both `/api/v1/public/track` (photo boolean) and `/api/v1/public/track/photo` SHALL apply the guard, and `/photo` SHALL return the same not-found response when denied. Expiration SHALL use the shared rule from `retentionRecipientDays` and the later of the phone date and server receipt; a missing period or unreadable end date SHALL keep the order closed. The public response and local preview SHALL contain only brand, folio, description, stage, steps, modality, delivery date, shift, and the photo boolean, and SHALL NEVER expose money, balance, address, contacts, names, card message, notes, internal ids, capture instants, or reference photos.

#### Scenario: Photo allowed only for an active opted-in order

- **WHEN** tracking is active on an active order and the selected key is an allowed non-reference source
- **THEN** the tracking response marks the photo and the photo route serves only that key
- **AND WHEN** tracking is off, sharing is turned off, the model is deleted, the key becomes a reference or private photo, or the order becomes pending, cancelled, delivered/closed, or expired
- **THEN** the next tracking response marks no photo, the photo route returns the same not-found response, and the local preview shows no photo

#### Scenario: Pending «Falta apartar», cancelled, or closed order is denied a photo

- **WHEN** a valid access opens a fictional order in `pendiente_anticipo` («Aceptada · Falta apartar»), `cancelado`, or `entregado`/closed with a chosen allowed key
- **THEN** the tracking response reports `photo: false`, the photo route returns the same 404 not-found response, and neither the public page nor the local preview shows a photo

#### Scenario: Minimum projection stays private

- **WHEN** a fictional order contains total, payments, balance, address, recipient, client, phone, card message, notes, internal ids, and reference photos
- **THEN** the public response and local preview contain none of those fields or values and only the allowed public fields

#### Scenario: Expiration by retention

- **WHEN** the order is delivered or cancelled and its later phone/server end date is at or beyond the configured retention days, or the period is missing or unreadable
- **THEN** the public response is the same not-found result and the local preview does not show the order as active

### Requirement: Wall Agenda actions reuse existing order writers and preserve money history

La Agenda de pared SHALL ejecutar sus acciones con los contratos y escritores existentes de pedidos de #648 (`applyOrder117`, `editDelivery`/`Editar entrega`, cancelación y `orderMarks118`/archivo reversible) y SHALL NOT escribir directamente sobre los registros `order`, `orderMarks118`, pagos, proyecciones locales ni un almacén paralelo. Abrir SHALL limitarse a navegar al detalle existente. Cambiar entrega SHALL validar que el pedido no esté cancelado, entregado, bloqueado o pendiente de relectura, que el día destino no sea pasado, que la sesión, el taller y el permiso `pedidos` sigan vigentes, que la revisión de la orden sea la leída y que se cumplan las reglas de entrega vigentes de #648 (turnos, días sin envío, zona/domicilio, anticipación y cierres); una excepción autorizada SHALL resolverse en el flujo existente `Editar entrega` con motivo, sin saltarse la guarda. El guardado SHALL usar la misma operación de edición de entrega con revisión exacta y ACK por `opId`, cambiar solo la fecha de entrega y conservar cotización, receta, cargos acordados, pagos, saldo e historial. El éxito SHALL ofrecer `Deshacer`, que restaura la fecha anterior mediante el mismo escritor y añade la entrada de historial correspondiente sin borrar ni reescribir el historial anterior. Revisión obsoleta, conflicto, permiso insuficiente, sesión/taller cambiado, pedido bloqueado, fallo o escritura pendiente SHALL conservar la fecha canónica y el estado confirmado sin anunciar un guardado falso.

El avance SHALL seguir el siguiente paso real de #648 con sus guardas y permisos: con saldo positivo SHALL abrir el flujo existente de cobro en vez de avanzar; cuando el siguiente paso requiera confirmación de entrega, receptor o ruta SHALL abrir el flujo u hoja existente; SHALL NOT marcar entregado ni registrar cobros automáticamente. El cesto sobre un pedido activo SHALL abrir el flujo existente de Cancelar con nota, resultado `credito`, `reembolso` o `ninguno` y confirmación, y SHALL NOT enviar el pedido a la Papelera ni cancelarlo por el gesto. Un reembolso SHALL usar la reversa atómica append-only existente y con crédito los pagos SHALL permanecer intactos. La caja sobre un pedido entregado SHALL usar el escritor de archivo reversible de #648 y ofrecer su restauración/Deshacer; archivar SHALL conservar folio, pagos, saldo e historial. Ninguna acción de pared SHALL borrar, editar, ocultar por borrado ni eliminar movimientos de dinero, pagos, reversas, folios o historial; los contratos y guardas del Worker existentes SHALL seguir siendo la autoridad y rechazar escrituras inválidas, obsoletas o sin permiso sin efectos parciales.

#### Scenario: Mover entrega y deshacer conserva historial y pagos

- **WHEN** una florista con permiso `pedidos` mueve una tarjeta activa a un día válido y luego elige `Deshacer`
- **THEN** el cambio se guarda mediante la misma operación de edición de entrega con revisión exacta, una sola escritura confirmada por `opId` y la nueva fecha visible en la pared
- **AND** `Deshacer` restaura la fecha anterior mediante el mismo escritor, conserva el historial anterior y añade el cambio de vuelta
- **AND** cotización, receta, total, pagos y saldo permanecen intactos

#### Scenario: Destino inválido, revisión obsoleta o permiso/sesión rechazados

- **WHEN** el destino es anterior a hoy, cae en día sin envío o fuera de reglas sin excepción, la revisión cambió, falta permiso `pedidos`, cambió la sesión o el taller, el pedido está bloqueado o la escritura falla
- **THEN** no se escribe nada y la tarjeta vuelve a su fecha canónica con el motivo visible y anunciado
- **AND** una excepción permitida se resuelve en `Editar entrega` con su motivo y las mismas guardas, sin una segunda ruta de escritura

#### Scenario: Avanzar con saldo o entrega usa el flujo existente sin cobrar ni entregar solo

- **WHEN** la florista elige `Avanzar` en un pedido con saldo positivo o cuyo siguiente paso requiere entrega, receptor o ruta
- **THEN** se abre el flujo existente de cobro, entrega o detalle correspondiente y no se registra ningún cobro, entrega ni cambio de estado automático
- **AND** si el siguiente paso se puede guardar directamente, se usa la acción existente de #648 con sus guardas, permiso `pedidos`, revisión y reconciliación, conservando el estado confirmado ante conflicto o fallo

#### Scenario: Cesto activo abre Cancelar y caja de entregado archiva reversible

- **WHEN** la florista usa el cesto sobre un pedido activo o la caja sobre un entregado
- **THEN** el cesto abre el flujo existente de Cancelar sin mover el pedido a la Papelera y la caja archiva el entregado mediante el contrato reversible de #648 con Deshacer o restauración
- **AND** el pedido cancelado conserva su historial y pagos; con reembolso se añade la reversa atómica sin borrar el pago original y con crédito no se modifica ningún pago
- **AND** el pedido archivado conserva folio, pagos, saldo e historial y puede volver a la Agenda al deshacer o sacarlo del archivo

#### Scenario: Ninguna acción de pared borra o edita un movimiento de dinero

- **WHEN** se ejecutan, cancelan o fallan mover entrega, deshacer, avanzar, abrir Cancelar y archivar/desarchivar con pagos centinela existentes
- **THEN** los movimientos de dinero originales, sus importes, fechas, autores y reversas permanecen idénticos y no se borra ni edita ninguno
- **AND** no existe una acción, ruta o atajo de pared para eliminar pagos, mover dinero a la Papelera o vaciar registros

### Requirement: Season sales keep settlement and refund accounting unchanged

The v1.18 sales screen SHALL remain a read-only projection of the existing order and payment records. It SHALL reuse `readSales117`, `salesRows117`, `sales117` and `paymentSummary` without changing their formulas, tables, sync events or write paths. The period SHALL filter by order delivery date inclusively. Total acordado SHALL include non-practice, non-cancelled orders in the period; Cobrado and Por cobrar SHALL be the existing per-order `paid` and `balance` totals net of all current reversals, independent of the payment effective date; settlement SHALL be expressed by the existing paid/balance/percentage figures and SHALL NOT create a new settlement event or metric. A cancelled order, including one cancelled with refund, credit or no outcome, SHALL be excluded as today; if reactivated and no longer cancelled, it SHALL count with its effective current payments. Practice orders SHALL be excluded. Bouquet ranking SHALL use the existing split of items, excluding shipping and additional details. Reading, changing period, retrying or leaving the screen SHALL NOT create or modify orders, payments, quotes or reports.

#### Scenario: Period shortcuts and inclusive delivery dates

- **WHEN** the florist selects 7, 30 or 90 days or writes custom dates
- **THEN** only non-practice, non-cancelled orders whose delivery date falls inclusively in the range contribute to the summary and charts
- **AND** an order delivered on the first or last day of the range is included, while one outside the range is excluded

#### Scenario: Payment reversal nets into collected and outstanding

- **WHEN** an order in the range has a payment and a later negative reversal in the current records
- **THEN** Cobrado and Por cobrar reflect the net existing `paymentSummary` amounts even if the reversal effective date is outside the selected period
- **AND** no new refund metric, payment record or mutation is created

#### Scenario: Cancelled or refunded order is excluded and reactivated order returns

- **WHEN** an order in the range is cancelled with a refund, credit or no outcome
- **THEN** it is excluded from Total acordado, order count, Cobrado, Por cobrar and ranking
- **AND WHEN** that order is reactivated so it is no longer cancelled, it counts again with its current effective payments and balance

#### Scenario: Practice, shipping, extras and split bouquets keep existing ranking rules

- **WHEN** the range includes practice orders, shipping, additional details or an order with two bouquets
- **THEN** practice orders are excluded
- **AND** Total acordado uses the order total, while Ramos más pedidos ranks each bouquet separately by its item amount and count, excluding shipping and details
- **AND** the average uses the existing half-up rounding from `sales117`

#### Scenario: Read-only and session-scoped behavior

- **WHEN** the session ends, changes workshop or is revoked during loading, or the range is invalid/empty/error
- **THEN** the previous workshop figures are discarded, no write is attempted and the screen shows its distinct message or retry path
- **AND** the read remains scoped to the current workshop and session

### Requirement: Gestos de Agenda y avance mediante escritores autorizados con Deshacer

Las acciones de gesto y menú de Agenda SHALL llamar a los escritores y guardas existentes de #648 (`applyOrder117`/`useOrders117`, `editDelivery`/`Editar entrega`, `prepare`, `ready`, `route`, `deliver`, `cancel`, `correct`/`moveOrder` con motivo, `orderMarks118` y archivo reversible) y SHALL NOT escribir directamente en registros `order`, marcas, pagos, proyecciones locales ni un almacén paralelo. `Cobrar`/`Anotar pago` y `Entrega`/`Cambiar la entrega` SHALL abrir las hojas existentes; `Avanzar` SHALL seguir el siguiente paso real y, si la comanda vigente o el canon exige saldo pendiente, cobro, receptor o ruta, SHALL abrir el flujo u hoja existente en vez de cobrar, entregar o avanzar automáticamente; con saldo cero no solicita cobro innecesario. Tras un avance guardado con ACK, SHALL ofrecer Deshacer, que aplica la operación inversa autorizada con el mismo escritor y añade historial sin borrar ni reescribir el anterior. `Archivar`/`Sacar del archivo` SHALL usar el escritor reversible de #648 y ofrecer Deshacer; `Cancelar pedido` SHALL abrir el flujo existente de cancelación con nota y resultado y nunca enviar el pedido a la Papelera; `Reactivar pedido` SHALL conservar la guarda de administración. Revisión obsoleta, permiso `pedidos` ausente, sesión/taller cambiado, pedido bloqueado, fallo o escritura pendiente SHALL conservar el estado canónico sin anunciar un guardado falso. Ninguna acción de gesto SHALL borrar, editar ni mover a Papelera pagos, reversas, folios o historial; con reembolso se usa la reversa atómica append-only existente y con crédito los pagos quedan intactos.

#### Scenario: Avanzar con gesto y deshacer autorizado

- **WHEN** la florista desliza a la derecha un pedido activo sin saldo pendiente ni requisito de hoja y el Worker confirma el siguiente paso
- **THEN** el estado y el historial nuevos quedan en D1 e IDB y se ofrece Deshacer
- **AND WHEN** elige Deshacer, se usa el mismo escritor autorizado con motivo de reversión, se añade una nueva entrada de historial y no se muta el estado en memoria ni se borra historial.

#### Scenario: Avanzar con saldo o domicilio abre la hoja existente

- **WHEN** el siguiente paso de un pedido tiene saldo pendiente o requiere cobro, receptor o ruta
- **THEN** el gesto o menú abre la hoja/flujo existente correspondiente y no registra cobro, entrega ni cambio de estado automático
- **AND** si la florista cierra la hoja sin confirmar, el pedido conserva su estado, pagos y saldo canónicos.

#### Scenario: Archivar y cancelar desde gesto son reversibles y no tocan dinero

- **WHEN** la florista archiva un entregado o abre Cancelar en un activo desde bandeja o menú
- **THEN** archivar usa el contrato reversible de #648 con Deshacer o restauración, y Cancelar abre su flujo existente sin mandar el pedido a la Papelera
- **AND** los pagos originales, reversas, folios e historial permanecen idénticos; cancelar con reembolso solo añade la reversa atómica y con crédito no modifica pagos.

#### Scenario: Conflicto, permiso o fallo no escriben de forma parcial

- **WHEN** la revisión cambió, falta permiso `pedidos`, cambió la sesión o el taller, el pedido está bloqueado o el Worker falla o pierde el ACK
- **THEN** no se anuncia guardado, se conserva el estado confirmado, no se duplica la operación al reintentar y el motivo queda visible y anunciado
- **AND** una fila que desaparece o cambia deja el foco en un control alternativo y ofrece Deshacer cuando la operación lo permite.
