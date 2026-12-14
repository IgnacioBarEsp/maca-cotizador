## ADDED Requirements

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

The product SHALL provide a «Resultados de la temporada» screen reached from Pedidos in two taps, following design P-27 C2: an editable season row with a short sheet, a large sold figure with its order count, an «Además, $X en N por apartar» row listed first among the state rows, three headings («¿Cuánto vendí?», «¿Cómo van los pedidos?», «¿Cuántas cotizaciones se aceptaron?»), four state rows plus that row, which lead to Pedidos filtered by state and season, and quotes as «N de M enviadas». Dividers between rows SHALL appear only with four or more rows, and dates outside the current year SHALL show their year. With no orders the screen SHALL say «Sin pedidos en estas fechas». No footnote SHALL repeat that orders count by delivery date. State rows SHALL read in full for screen readers, and decorative arrows SHALL be hidden from them. With text at 200 % the season and its dates SHALL stack without cutting words. The screen SHALL NOT show any quoting time.

#### Scenario: Opening the results from Pedidos
- **WHEN** the florist taps «Resultados de San Valentín» in Pedidos
- **THEN** the screen shows sold, orders by state and quotes for that season.

#### Scenario: Choosing a custom range
- **WHEN** the florist picks «Otra» and sets «Entregas desde» and «Hasta»
- **THEN** every figure recomputes for that range.

#### Scenario: Drilling into a state row
- **WHEN** the florist taps a state row with orders
- **THEN** Pedidos opens filtered by that state and season.

#### Scenario: Large text and few data
- **WHEN** the text is at 200 % or the season has few or no records
- **THEN** the layout stays readable without cut words, and the empty season shows zeros with no percentage.
