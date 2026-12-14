## ADDED Requirements

### Requirement: The agenda says what comes next and what is left to charge

When «Hoy» or «Mañana» has no deliveries and no search is written, the agenda SHALL show, under the empty line, a row «La próxima entrega: {día} · {N} pedido(s)» for the next day with orders that are neither cancelled nor delivered; tapping it SHALL show «Mañana» or «Próximos días». A row of an order that is not cancelled and has a balance SHALL say «Falta cobrar» in its detail line. «Venta en tienda» SHALL sit right under the search, next to the list.

#### Scenario: An empty today with orders on Tuesday

- **WHEN** today has no deliveries and two orders are due on Tuesday
- **THEN** the agenda says «Hoy no hay entregas.» and «La próxima entrega: … · 2 pedidos», and tapping it shows «Próximos días».

#### Scenario: An order with a balance

- **WHEN** an order of $680.00 has a $340.00 payment
- **THEN** its row says «Falta cobrar» and shows $340.00.
