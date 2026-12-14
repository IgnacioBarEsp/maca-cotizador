## ADDED Requirements

### Requirement: Precios y descuentos teaches where a price comes from with her own bouquet

Precios y descuentos SHALL name a bouquet of hers with a cost in its legend, and «Cambiar» SHALL offer up to five of her bouquets with a cost, most recently quoted first. The first time Precios is editable, touching a price SHALL write one line inside the chosen row, between the row and its ruler, in a polite live region that SHALL NOT move the focus, saying where the price comes from and what she keeps. Letting go of the ruler SHALL say where the price ended, with «Entendido», which SHALL mark the tutorial as seen once. While the tutorial is on, Calcular porcentaje SHALL say in its result what she charges, how much less than the full price and what she keeps, under the same mark. The tutorial SHALL never save for her, SHALL NOT appear or be marked without an account, and SHALL wait for the Cotizar tip and for pending price reviews. Ayuda SHALL offer it again without touching the mark.

#### Scenario: She touches the full price for the first time

- **WHEN** Precios is editable, the tutorial is not marked and she touches the full price of a bouquet that costs $300 at × 2.6
- **THEN** the row says «Te cuesta $300 y Normal lo multiplica por 2.6: lo das en $780 y te quedan $480. Desliza para cambiarlo.» and the focus stays where it was.

#### Scenario: She lets go of the ruler

- **WHEN** she moves the ruler and lets go
- **THEN** the line says «Queda en $P y te quedan $G.» with «Entendido», and nothing is saved until she saves.

#### Scenario: She calculates a percentage during the tutorial

- **WHEN** the tutorial is on and Calcular porcentaje is at 80 % of a full price of $780 for a cost of $300
- **THEN** its result says «Lo das en $624: es Normal con 20 % menos y te quedan $324.» and the tutorial stays unmarked.

#### Scenario: Without an account

- **WHEN** she opens Precios without an account
- **THEN** no line appears on its own and the tutorial is not marked as seen.

### Requirement: A deliberate press after an edit is never dropped

The guard against a double tap in Precios SHALL ignore only the second half of a double tap on what the first press brought under the pointer. An edit, an added row, a chosen row or «Deshacer» in between SHALL cancel it, and «Deshacer» of discarded changes SHALL arm it so a double tap does not discard again.

#### Scenario: She saves right after editing a new row

- **WHEN** she adds a price, names it, moves its ruler and presses «Guardar precios» within 600 ms
- **THEN** the prices are saved.

#### Scenario: She undoes a discard right after adding a row

- **WHEN** she discards a change, adds an empty row and presses «Deshacer» within 600 ms of the discard
- **THEN** the discarded change comes back.
