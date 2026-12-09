## MODIFIED Requirements

### Requirement: Order states, transitions, delivery and cancellation

An order SHALL follow the seven states of the data model (`pendiente_anticipo`, `confirmado`, `en_produccion`, `listo`, `en_camino`, `entregado`, `cancelado`). In the UI the states SHALL use the florists' words chosen with Ignacio on 2026-11-28: «Falta anticipo», «Confirmado», «Armando» (renamed by Ignacio on 2026-12-09; its action reads «Empezar a armar»), «Listo para recoger» on pickup or «Listo, falta enviarlo» on delivery, «En camino», «Entregado» and «Cancelado»; `en_camino` SHALL apply only to `envio`. Moving backward to an earlier state SHALL require a non-empty reason appended to `stateHistory`. Marking an order `entregado` SHALL require the effective `deliveredAt` instant and `receiverName` (plus `receiverRelation` on `envio`, or `receiverName` when `pickupByOther` is true on `recoleccion`) without capturing photos or signatures (D-028). Marking an order `cancelado` SHALL require `cancelledAt` and `cancelOutcome` (`credito`, `reembolso` or `ninguno`) without processing refunds.

#### Scenario: Delivery evidence without photos or signatures
- **WHEN** the florist marks a delivery order as `entregado`
- **THEN** the product requires the effective delivery date/time, receiver name and receiver relationship
- **AND** it never asks for a photo or signature.

#### Scenario: States in the florists' words
- **WHEN** an order moves from `confirmado` to `en_produccion` and then to `listo` on a delivery
- **THEN** its tag reads «Armando» after the florist taps «Empezar a armar», and then «Listo, falta enviarlo»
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
- **THEN** the primary action is «Anotar anticipo» and saving returns to the order with «Confirmar pedido» available
- **AND** «Continuar sin anticipo» opens the reason field and records that exception if confirmed
- **AND** the visible action labels remain Ignacio's seven names, with «En camino» available only for shipping.
