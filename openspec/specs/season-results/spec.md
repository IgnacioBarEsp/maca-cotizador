# season-results Specification

## Purpose

Dar a las floristas los resultados de una temporada, vendido, pedidos por estado y cotizaciones aceptadas, a partir de los pedidos y las cotizaciones, sin medir tiempos.

## Requirements
### Requirement: Season report from orders and quotes

The product SHALL compute a season report from orders and quotes for San Valentín, Día de las Madres or a custom date range. Orders SHALL count by local delivery date and current state, excluding practice orders. The report SHALL group the seven order states into five rows: por apartar, apartados, en preparación, entregados and cancelados. Sold SHALL add the totals of orders from apartados onward, excluding cancelados, and SHALL keep the por apartar total separate, using integer cents without precision loss. Quotes SHALL count as sent when they have a send date inside the range and are not drafts, and accepted when their status is accepted; the acceptance percentage SHALL be absent below 10 sent quotes. The report SHALL NOT include any quoting time (D-052).

#### Scenario: Grouping states and separating sold from to-reserve
- **WHEN** a season has orders in each of the seven states
- **THEN** each order falls in exactly one of the five rows
- **AND** sold excludes cancelados and the por apartar total is reported separately.

#### Scenario: Acceptance percentage with few quotes
- **WHEN** fewer than 10 quotes were sent in the range
- **THEN** the report gives the sent and accepted counts and no percentage.

#### Scenario: Empty season
- **WHEN** no order or quote falls in the range
- **THEN** every figure is zero and the percentage is absent.

### Requirement: Season results screen

On the app without the workshop web flags, «Ajustes» SHALL open «Resultados» in one tap. The screen SHALL offer «San Valentín», «Día de las Madres» and «Otras fechas» as a single choice, with the dates of the chosen season below. It SHALL group its figures under «Vendido» (the amount and its order count), «Pedidos» (one row per state with orders, with «Además, $X en N por apartar» for the orders still to reserve) and «Cotizaciones aceptadas» («N de M enviadas», with the percentage only when the report gives one). With no orders the screen SHALL say «Sin pedidos en estas fechas» and offer «Cotizar un ramo». State rows SHALL read in full for screen readers. The screen SHALL NOT show any quoting time.

#### Scenario: Opening the results from Ajustes
- **WHEN** the florist taps the results row in «Ajustes»
- **THEN** the screen shows sold, orders by state and quotes for the season it opens on.

#### Scenario: Choosing a custom range
- **WHEN** the florist picks «Otras fechas», sets «Entregas desde» and «Hasta» and taps «Ver resultados»
- **THEN** every figure recomputes for that range
- **AND** a date that cannot be read says why under its field and changes nothing.

#### Scenario: Drilling into a state row
- **WHEN** the florist taps a state row
- **THEN** «Resultados» lists the orders of that state and season, and tapping one opens it.

#### Scenario: A season without orders
- **WHEN** no order falls in the season
- **THEN** the screen says «Sin pedidos en estas fechas» instead of the figures.

