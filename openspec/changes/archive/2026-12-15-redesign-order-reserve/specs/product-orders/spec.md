## MODIFIED Requirements

### Requirement: Single-screen in-place order conversion and counter sale

The app SHALL render quote conversion and counter sale on one screen each. Quote conversion SHALL follow P-52: «Apartar pedido» with the bouquet, the client and the total at the top, the delivery date in quick chips counted from the shop's day with «Otra fecha…» written in a sheet and no date chosen in advance, the deposit in chips with its figure, and a standard footer whose single action reads «Apartar con $X» or «Apartar sin anticipo» and says why while it is off. Options for date, shift, zone, deposit and payment method SHALL be chips marked as selected radios. The app SHALL preserve the applicable delivery, card and payment data on that screen. The counter-sale screen SHALL show the bouquet, total, full payment, payment method and «Ya entregado» before «Registrar venta pagada y entregada».

#### Scenario: Reserve an accepted quote with an explicit date
- **WHEN** the florist opens «Apartar pedido» on an accepted quote
- **THEN** «Apartar con $X» or «Apartar sin anticipo» stays off with «Elige la fecha de entrega para apartar el pedido.» until a valid date is chosen
- **AND** a successful save opens the order detail with a success notice.

#### Scenario: Convert an accepted quote or record a counter sale on one screen
- **WHEN** the florist opens «Apartar pedido» on an accepted quote or «Venta en tienda»
- **THEN** all applicable fields and the confirmation action («Apartar con $X», «Apartar sin anticipo» or «Registrar venta pagada y entregada») appear on one screen without step navigation or «Continuar»
- **AND** when the florist chooses «En tienda», the address, shift, zone, shipping cost and recipient phone are hidden for pickup.

#### Scenario: Keep the date and the deposit in view
- **WHEN** the florist chooses the date and the deposit at 360 × 800 with text at 100 %
- **THEN** the date, delivery and deposit choices wrap into rows so none is hidden, and the footer shows «Faltará $X» or «Quedará pagado $total».

#### Scenario: Collapse delivery summary while editing deposit
- **WHEN** the florist enters a deposit amount or chooses a payment method
- **THEN** the chosen date and delivery stay in the in-place «Resumen del pedido» and the footer figure, without losing the deposit or the delivery inputs.

#### Scenario: Clear hidden fields and enforce validations on save
- **WHEN** the florist switches from «A domicilio» after entering an address or recipient phone, or leaves the card message empty, and reserves the order
- **THEN** the saved order clears inapplicable delivery fields, shipping cost, recipient phone, and an empty card message while preserving validation of date, shift, address, deposit and the reason to reserve without a deposit.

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
