## ADDED Requirements

### Requirement: Quote by budget

«Por presupuesto» SHALL open with the amount empty and focused, and SHALL list, below it, every active bouquet and each of its sizes whose lowest regular rule price, without promotions, is at most the amount. Bouquets whose 100 % price is below the amount SHALL be listed too. The list SHALL go from the closest 100 % price to the farthest, and each row SHALL show the bouquet and its size, its 100 % price, what the florist earns and the last price charged for that bouquet and size, taken from its newest accepted quote. A bouquet whose recipe cannot be priced SHALL NOT be listed.

Picking a bouquet that fits SHALL open the quote editor charging the amount or the 100 % price, whichever is lower, never less than the lowest regular rule price; the amount written SHALL stay when the recipe changes. When no bouquet fits, the screen SHALL say so and list the 3 bouquets with the lowest regular price, and picking one SHALL open the editor at 100 %, saying how much the price goes over the amount. The amount SHALL be saved in the quote as `budgetCents`, SHALL travel to «Hacer otra versión», and SHALL NOT be written in a quote that did not start from a budget. While the price is the amount and the 100 % price still reaches it, the editor SHALL NOT show «El precio al 100 % cambió a…». The price check before sending stays as it is.

#### Scenario: Bouquets that fit $900
- **WHEN** the florist writes $900 and the bouquets cost $780, $1,040 and $1,560 al 100 %, with regular lowest prices of $525, $700 and $1,050
- **THEN** the list shows the $780 and the $1,040 bouquets, closest first, and not the $1,560 one
- **AND** picking the $1,040 bouquet opens the editor at $900.00 with «Presupuesto $900.00».

#### Scenario: A promotion does not lower the floor
- **WHEN** a promotion would price a bouquet below the amount, but its lowest regular price is above it
- **THEN** that bouquet is not listed as fitting.

#### Scenario: No bouquet fits
- **WHEN** the florist writes $300 and every bouquet's lowest regular price is above it
- **THEN** the screen says «Ningún ramo entra en $300.00. Los más cercanos:» and lists 3 bouquets
- **AND** picking one opens the editor at 100 % with «te pasas» and the difference.

#### Scenario: Another version keeps the budget
- **WHEN** a sent quote that started from a $900 budget gets «Hacer otra versión»
- **THEN** the new draft keeps the $900 budget.
