## ADDED Requirements

### Requirement: The order bar starts reserved and the agenda row says stage and balance

The order detail SHALL show a four-stretch bar «Apartado · Armar · Listo · Entregar»: «Confirmado» SHALL fill only «Apartado», «Armando» SHALL fill through «Armar», and «Falta anticipo» SHALL fill none. A row of the agenda for an order that is not cancelled SHALL show its stage in the detail line and, on the right, «Falta {saldo}» while a balance is left, or «Pagado» in gold when nothing is left. Pedidos SHALL place «Apartar un pedido» with its count beside «Venta en tienda», above the list, and SHALL count only accepted quotes with no order.

#### Scenario: A confirmed order

- **WHEN** an order is «Confirmado»
- **THEN** its bar fills «Apartado» as the current stretch and leaves «Armar», «Listo» and «Entregar» empty.

#### Scenario: An order with a balance in today's agenda

- **WHEN** a confirmed order of $10.00 has a $4.00 payment
- **THEN** its row says «Confirmado» in the detail and «Falta $6.00» on the right.

#### Scenario: A paid order in today's agenda

- **WHEN** an order being made is fully paid
- **THEN** its row says «Armando» in the detail and «Pagado» in gold.

#### Scenario: An accepted quote that already has its order

- **WHEN** three quotes are accepted and one of them already has an order
- **THEN** Pedidos says «2 cotizaciones aceptadas sin pedido».
