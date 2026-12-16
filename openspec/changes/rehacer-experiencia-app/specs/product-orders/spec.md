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
