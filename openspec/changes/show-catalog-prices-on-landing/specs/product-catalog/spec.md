## ADDED Requirements

### Requirement: Bouquet price on the public page
A bouquet SHALL have a switch that publishes its base sale price on the public landing, off by default, linked to one landing bouquet only after a person confirms that link once; the system SHALL NOT link bouquets by name. The published figure SHALL come from the same shared function that the bouquet screen uses: the base factor reference, the lowest among the base size and its sizes, at season prices while the season is in force, rounded up to the next ten pesos. The server SHALL rebuild the public list in a scheduled job separate from sync, so that a failed or slow rebuild never fails or delays a sync, and the public list SHALL hold only its closed set of fields.

#### Scenario: Off by default
- **WHEN** a bouquet is created or an existing bouquet has never been switched on
- **THEN** the public list does not include it

#### Scenario: Confirming the link
- **WHEN** the florist turns on «En mi página» for the first time
- **THEN** the app asks which landing bouquet it is, and the switch stays off until she or Ignacio confirms one

#### Scenario: Same amount as the app
- **WHEN** the app and the server compute the price of every bouquet and size of a fictitious catalog
- **THEN** both amounts are identical to the cent before rounding

#### Scenario: A supply price changes
- **WHEN** a florist saves a new price for a supply used by a published bouquet
- **THEN** sync answers as before, and the scheduled job publishes the new figure within about 7 minutes of the change reaching the server

#### Scenario: The rebuild fails
- **WHEN** the scheduled rebuild throws or the database does not answer
- **THEN** every sync request succeeds as before, the list keeps its last checked time, and the job retries on its next run

#### Scenario: Season price
- **WHEN** the season is in force and every flower of a published bouquet has a season price
- **THEN** the public list shows the figure at season prices

#### Scenario: Unsafe calculation
- **WHEN** a published bouquet misses a supply, overflows, has no base factor, gives zero, or a flower lacks a season price while the season is in force
- **THEN** the public list leaves that bouquet out and keeps the others

#### Scenario: Nothing internal leaves
- **WHEN** the public list is built from bouquets, supplies and prices that carry sentinel values in costs, factors, recipes, supplies, sizes, internal ids and notes
- **THEN** none of the sentinel values appears, and any key outside `version`, `entorno`, `generado`, `comprobado`, `ramos` and each bouquet's `desde` fails the test
