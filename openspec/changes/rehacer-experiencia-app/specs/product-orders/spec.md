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
