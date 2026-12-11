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

#### Scenario: Season from the fixed floral calendar
- **WHEN** today falls within 7 days before a date of the fixed floral calendar shared by the app and the server, or on that date
- **THEN** the season is in force for the public list, whatever special dates a florist edited on her phone for reminders

#### Scenario: Touching season windows
- **WHEN** two calendar dates are close enough that their season windows touch or overlap
- **THEN** every day from the start of the first window to the last date is in season, with no normal-price day between them

#### Scenario: Unsafe calculation
- **WHEN** a published bouquet misses a supply, overflows, has no base factor, gives zero, or a flower lacks a season price while the season is in force
- **THEN** the public list leaves that bouquet out and keeps the others

#### Scenario: Nothing internal leaves
- **WHEN** the public list is built from bouquets, supplies and prices that carry sentinel values in costs, factors, recipes, supplies, sizes, internal ids and notes
- **THEN** none of the sentinel values appears, and any key outside `version`, `entorno`, `generado`, `comprobado`, `ramos` and each bouquet's `desde` fails the test

### Requirement: Landing price mode and refresh
The shop SHALL choose between live prices, the default, and saved prices that stay frozen until a person presses «Actualizar precios», which SHALL appear only in saved mode and SHALL publish through an authenticated request separate from sync. Switching to saved mode SHALL freeze exactly the figures the page shows at that moment. In both modes, switching a bouquet off, deleting or deactivating it SHALL remove it without a refresh, and the public list SHALL NOT reveal the mode. The settings group SHALL appear only while at least one bouquet is switched on.

#### Scenario: Saved mode keeps figures
- **WHEN** the mode is «Fijos hasta que actualice» and a supply price changes or the season starts
- **THEN** the public list keeps the frozen figures until someone presses «Actualizar precios», and the app says the season started

#### Scenario: Switching to saved mode
- **WHEN** a florist switches from «Al día» to «Fijos» while a catalog change is not yet on the page
- **THEN** the frozen figures are the ones the page shows at that moment, the app says so before confirming, and the pending change waits for a refresh

#### Scenario: New bouquet in saved mode
- **WHEN** the mode is «Fijos» and a florist switches on a bouquet that has no frozen figure
- **THEN** it enters the public list with its price at that moment, stays frozen from then on, and the app says so when she switches it on

#### Scenario: Refresh publishes
- **WHEN** a florist with a valid device presses «Actualizar precios» in saved mode after her changes reach the server
- **THEN** the server recomputes in that request and the landing shows the new figures within about 2 minutes

#### Scenario: Refresh without permission
- **WHEN** the refresh request has no device credential, a revoked one, comes in live mode, or comes more than once in a minute
- **THEN** the server refuses it, publishes nothing and returns no figures

#### Scenario: Switching off in saved mode
- **WHEN** the mode is «Fijos hasta que actualice» and a florist switches a bouquet off
- **THEN** the bouquet leaves the public list within about 7 minutes without a refresh

#### Scenario: Three days in saved mode
- **WHEN** the mode is «Fijos» and the server cannot complete a check for more than 3 days
- **THEN** the landing stops showing prices, the frozen figures are kept, and they return without a refresh once a check succeeds

### Requirement: Fixed landing price and hiding prices in season
In a second delivery, a bouquet MAY carry a fixed landing price written by the florists, which SHALL win over the calculated price in both modes, and the shop MAY hide prices during the season. The public list SHALL NOT reveal whether a price is fixed.

#### Scenario: Fixed price wins
- **WHEN** a published bouquet has a fixed landing price of 900 pesos and its calculated price is 850
- **THEN** the public list shows 90000 centavos for it, and the bouquet screen warns only when the fixed price is lower than the calculated one

#### Scenario: Hiding prices in season
- **WHEN** the season is in force and the shop chose to hide prices in season
- **THEN** the public list has no bouquets until the season ends
