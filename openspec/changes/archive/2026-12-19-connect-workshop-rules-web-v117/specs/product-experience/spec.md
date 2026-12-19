## ADDED Requirements

### Requirement: Edit workshop rules and prices on the web

The workshop SHALL let a florist open Reglas y precios from Más and edit the deposit, lead days, shifts, zones, shift-change cutoff, settle-before-delivery, reference prices and delivery-data retention days of the active workshop, in the order of v1.17.

#### Scenario: Open the screen

- **WHEN** a florist chooses Reglas y precios in Más
- **THEN** the screen shows the price explanation, an example with a workshop bouquet, the purchase steps, the rule fields, the reference prices and the retention days with the saved values

#### Scenario: Reject an invalid value

- **WHEN** a field holds a deposit outside 0 to 100, an hour outside 0 to 23, a non-whole number of days, an empty or repeated shift or zone name, or a factor not greater than zero
- **THEN** the field names the problem and Guardar reglas does not write

#### Scenario: Discard changes

- **WHEN** the florist chooses Descartar cambios
- **THEN** every field returns to the last read revision and nothing is written

### Requirement: Explain reference prices

Each reference price row SHALL show its percentage over cost, its cost multiplier and the price of a $100 cost before extras, and the test action SHALL fill the rows without saving.

#### Scenario: Read a row

- **WHEN** a row has multiplier 2.6
- **THEN** it shows +160 %, «Multiplica el costo por» 2.6 and «Con $100 de costo, cobras $260 antes de extras.»

#### Scenario: Try the sample factors

- **WHEN** the florist chooses Probar con 2.6, 1.8 y 1.75
- **THEN** the three rows show those multipliers and the workshop record is unchanged until Guardar reglas

### Requirement: Save rules without losing concurrent changes

Guardar reglas SHALL write the scalar setting fields on the read revision and, when shifts or zones changed, a second setting write with row operations through `saveDeliveryOps` on the same read revision, leave quotes already sent with their price, and keep an accepted scalar write when the row write conflicts so only the conflicting row asks.

#### Scenario: Another phone saved first

- **WHEN** the server answers that the revision is stale
- **THEN** the screen reads the newer revision, reapplies its shift and zone operations, and asks only when the same value was changed to a different one

#### Scenario: Conservar la otra in prices after another rebase

- **WHEN** a reference-price question survives another rebase that adds a conflict in a different price row and the florist chooses Conservar la otra
- **THEN** the result keeps the other phone's value in every conflicting price row, including the earlier one, and does not keep a local value in any of them

#### Scenario: The scalar write lands and the row write conflicts

- **WHEN** the scalar setting write is accepted and the delivery row write with `saveDeliveryOps` then conflicts for a stale revision
- **THEN** the scalar write stays saved as a valid intermediate state, the row operations rebase onto the newer list, and a question appears only for the conflicting row or value

#### Scenario: A shift with orders is removed from the text

- **WHEN** a shift name used by orders is removed from the shifts field
- **THEN** that shift is turned off with its hours and days kept, and its orders still point to it

#### Scenario: Prices change after a quote was sent

- **WHEN** new reference prices are saved
- **THEN** a quote sent before keeps its effective factor and final price

#### Scenario: The session is revoked

- **WHEN** the session is revoked or lacks membership of the workshop
- **THEN** nothing is written and the edited values stay on screen

### Requirement: Confirm a shorter retention period

Lowering the delivery-data retention days SHALL require a confirmation that warns that data past the period is deleted and cannot be recovered.

#### Scenario: Lower the period

- **WHEN** the florist saves fewer retention days than the read revision
- **THEN** a confirmation states the irreversible deletion and nothing is written unless the florist confirms

#### Scenario: Raise the period

- **WHEN** the florist saves more retention days
- **THEN** the value is written without a confirmation
