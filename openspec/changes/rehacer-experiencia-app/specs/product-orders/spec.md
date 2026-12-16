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

## MODIFIED Requirements

### Requirement: Single-screen in-place order conversion and counter sale

The app SHALL render the counter sale on one screen. Quote conversion SHALL follow «Reserve an order on the base system» in `product-experience`: three screens, with the day, the delivery and the deposit. Options for date, shift, zone, deposit and payment method SHALL be marked as selected radios. The counter sale SHALL show the bouquet, total, full payment, payment method and «Ya entregado» before «Registrar venta pagada y entregada».

#### Scenario: Reserve an accepted quote with an explicit date
- **WHEN** the florist opens «Apartar pedido» on an accepted quote
- **THEN** «Continuar» stays off with «Elige el día» until a day is chosen
- **AND** a successful save opens the «Apartado» confirmation.

#### Scenario: Convert an accepted quote or record a counter sale on one screen
- **WHEN** the florist opens «Venta en tienda»
- **THEN** all its fields and «Registrar venta pagada y entregada» appear on one screen without step navigation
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
