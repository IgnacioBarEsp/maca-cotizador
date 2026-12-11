## ADDED Requirements

### Requirement: Bouquet price on the public page
A bouquet SHALL have an optional switch that publishes its base sale price on the public landing, linked to one bouquet of the landing by its `id`. The published figure SHALL be the base factor reference at normal prices, the lowest among the base size and its sizes, rounded up to the next ten pesos. The public list SHALL hold only the landing `id` and that figure, and the server SHALL rebuild it whenever a saved change touches bouquets, supplies or workshop prices.

#### Scenario: Turning the switch on
- **WHEN** the florist turns on «En mi página» in a bouquet whose name matches a landing bouquet
- **THEN** the app links them, shows «Desde» with the rounded figure beside the switch, and the public list includes that bouquet after the next sync

#### Scenario: A supply price changes
- **WHEN** a florist saves a new price for a supply used by a published bouquet
- **THEN** the server rebuilds the public list with the new figure without any other step

#### Scenario: A bouquet without a price
- **WHEN** a published bouquet is deleted, deactivated, misses a supply or its price is zero
- **THEN** the public list leaves it out

#### Scenario: Nothing internal leaves
- **WHEN** the public list is built from bouquets, supplies and prices that carry sentinel values in costs, factors, recipes, supplies, sizes and notes
- **THEN** none of the sentinel values appears in the public list
