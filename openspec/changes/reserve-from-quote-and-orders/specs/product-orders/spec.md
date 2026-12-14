## ADDED Requirements

### Requirement: Pedidos names how an order is born

While orders are enabled, Pedidos SHALL show after the agenda a row «Apartar un pedido» with a chevron and, when accepted quotes without an order exist, the line «N cotizaciones aceptadas sin pedido» («1 cotización aceptada sin pedido» for one). Tapping the row SHALL open «Aceptadas» listing only the accepted quotes without an order, with «‹ Pedidos» to come back; with none, it SHALL open Cotizar.

#### Scenario: Two accepted quotes wait for their order

- **WHEN** three quotes are accepted and one already has its order
- **THEN** Pedidos says «2 cotizaciones aceptadas sin pedido», and tapping «Apartar un pedido» lists those two under «Aceptadas» with «‹ Pedidos».

#### Scenario: No accepted quote waits

- **WHEN** no accepted quote is without an order
- **THEN** the row shows no count, and tapping it opens Cotizar.
