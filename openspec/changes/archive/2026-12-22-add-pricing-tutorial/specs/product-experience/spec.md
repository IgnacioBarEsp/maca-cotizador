## ADDED Requirements

### Requirement: Precios y descuentos teaches where a price comes from with her own bouquet

Precios y descuentos SHALL name a bouquet of hers with a cost in its legend, and «Cambiar» SHALL offer up to five of her bouquets with a cost, most recently quoted first. The first time Precios is editable, touching a price SHALL write one line inside the chosen row, between the row and its ruler, in a polite live region that SHALL NOT move the focus, saying where the price comes from. The line SHALL NOT put the row's name inside the sentence, because the name is hers and can be anything; it SHALL say «aquí» for the chosen row and «tu primer precio» for the full price. Letting go of the ruler SHALL say where the price ended and, for a discount, its real percentage, with «Entendido», which SHALL mark the tutorial as seen once. While the tutorial is on, Calcular porcentaje SHALL say in its result how much less than the full price she charges, under the same mark. The line SHALL repeat what she keeps only when it is a loss. The tutorial SHALL never save for her, SHALL NOT appear or be marked without an account, and SHALL wait for the Cotizar tip and for pending price reviews. Ayuda SHALL offer it again without touching the mark.

#### Scenario: She touches the full price for the first time

- **WHEN** Precios is editable, the tutorial is not marked and she touches the full price of a bouquet that costs $300 at × 2.6
- **THEN** the row says «Te cuesta $300 y aquí lo vendes en 2.6 veces eso: $780. Desliza para cambiarlo.» and the focus stays where it was.

#### Scenario: She touches a discount named with a percentage

- **WHEN** the tutorial is on and she touches a row named «Al 69 %» at × 1.80 under a full price of $780
- **THEN** the row says «Aquí es 31 % menos que tu primer precio, que es $780: lo vendes en $540. Desliza para cambiarlo.» and «Al 69 %» is not in the line.

#### Scenario: She lets go of the ruler

- **WHEN** she moves the ruler of a discount to × 1.85 under a full price of × 2.60 and lets go
- **THEN** the line says «Ahora es 29 % menos que tu primer precio: lo vendes en $P.» with «Entendido», and nothing is saved until she saves.

#### Scenario: She calculates a percentage during the tutorial

- **WHEN** the tutorial is on and Calcular porcentaje is at 80 % of a full price of $780 for a cost of $300
- **THEN** its result says «Es 20 % menos que tu primer precio.», without repeating the amount written right above it, and the tutorial stays unmarked.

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

#### Scenario: She double-clicks «Descartar cambios»

- **WHEN** she clicks «Descartar cambios» and, within 600 ms, clicks «Calcular porcentaje» where it has risen
- **THEN** the changes are discarded and Calcular porcentaje does not open.
