## ADDED Requirements

### Requirement: Reserve an order on the base system

Reserving an order from an accepted quote SHALL happen in one screen built from the base design system with the external design lead's chosen variant (P-52): a back bar «‹ Cotización» with the title «Apartar pedido», the bouquet, the client and the total, the delivery date in quick chips counted from the shop's day with «Otra fecha…» in a sheet, an optional written hour that is never preselected, the delivery mode in segments, and the deposit in chips with its figure. Chosen options SHALL be marked as selected radios, not filled with ink. The action footer SHALL show «Faltará $X» or «Quedará pagado $total» and a single filled action named «Apartar con $X» or «Apartar sin anticipo»; while it is off it SHALL say why. Reserving without a deposit SHALL require a reason. A deposit above the total SHALL ask «Sí, anotar de más» before it can be saved. Leaving with written data SHALL ask for confirmation. Until lote 7 the screen SHALL render in Day; it SHALL NOT write colors, radii or fonts by hand.

#### Scenario: With the suggested deposit
- **WHEN** the florist picks «Mañana» on an accepted quote of $1,040.00 with a 50 % deposit
- **THEN** the footer shows «Faltará $520.00» and the action «Apartar con $520.00».

#### Scenario: Without a date
- **WHEN** the screen opens
- **THEN** no date and no hour are chosen, the date says «Falta elegir» and the action is off with «Elige la fecha de entrega para apartar el pedido.».

#### Scenario: Without a deposit
- **WHEN** the florist picks «Sin anticipo» and writes no reason
- **THEN** the action reads «Apartar sin anticipo» and is off with «Escribe el motivo para apartar sin anticipo.».

#### Scenario: Large text
- **WHEN** the screen is captured at 360 × 800 with text at 200 %
- **THEN** no word is split, no box leaves the screen, every choice wraps into rows and every control measures at least 48.
