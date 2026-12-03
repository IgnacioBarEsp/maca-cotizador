## MODIFIED Requirements

### Requirement: Quote from a catalog bouquet

The product SHALL let the florist start a quote from a catalog bouquet, from «Cotizar → Desde un ramo» or from «Cotizar este ramo» on the bouquet screen. The quote SHALL show the bouquet's photo, recipe, its price at 100 % and the other reference prices without capturing the recipe again. Inside the quote, the florist SHALL be able to change quantities with − and +, choose a size, replace a line with one of its alternatives or with another flower or supply, remove a line and add one. Choosing a size inside the quote editor SHALL compute scaled representable material quantities up to seven decimal places (`decimalPattern(7)`) using exact rational arithmetic and SHALL preserve exact unrounded rational quantities across consecutive size changes unless material lines are manually edited, so that starting from the same recipe and catalog prices produces the same quantities and the exact same price to the cent whether the size was opened from the catalog or chosen inside the quoter. Any representable positive scaled quantity within the quote precision range SHALL remain selectable across both paths, while quantities that would underflow to zero or exceed nine integer digits SHALL be rejected explicitly. Changing size SHALL preserve florist-edited material lines, added materials, free adjustment lines, and any manually entered final price and reason without mutating catalog bouquets or sent quotes.

#### Scenario: Parity between opening a size from the catalog and resizing inside the quoter
- **WHEN** a bouquet has a line with `0.5` packages and a size with multiplier `1.3333`
- **THEN** opening that size directly and switching to that size from the base size inside the quoter both yield quantity `0.66665` and the exact same cost and reference prices to the cent.

#### Scenario: Small positive scaled quantities remain reachable in both paths
- **WHEN** a bouquet has quantity `0.001` and a size with multiplier `0.2`
- **THEN** choosing that size inside the quoter succeeds with quantity `0.0002`, matching opening that size from the catalog.

#### Scenario: Consecutive size switches and manual adjustments keep fidelity
- **WHEN** the florist switches through multiple sizes without intermediate line edits, adds a line or adjustment, or enters a manual final price before switching sizes again
- **THEN** consecutive switches incur no intermediate rounding drift, manual additions, line edits, adjustments, and the manual final price remain intact, and quantities exceeding representable bounds are refused cleanly.
