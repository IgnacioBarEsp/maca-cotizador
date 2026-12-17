## ADDED Requirements

### Requirement: Select a bouquet size by flower in v1.17

The catalog reader SHALL support explicit recipes per size alongside the existing multiplied recipe, preserve stable size identity, and use the matching recipe for both the price and the quotation. Reading SHALL leave the source untouched.

#### Scenario: Count flower families
- **WHEN** multiple sizes of a bouquet contain flowers of one family or distinct families in different sizes
- **THEN** each available family counts the bouquet once and Mixed requires distinct families together in one size.

#### Scenario: Filter and choose
- **WHEN** an operator combines a search with a flower selection
- **THEN** matching ignores case and accents, the card uses the minimum price over matching sizes and the first matching size opens.

#### Scenario: Project a size into a quote
- **WHEN** a size has an explicit recipe or a legacy multiplier
- **THEN** the quote uses its own materials, notes, presentations, colors and quantities without applying any multiplier twice.

#### Scenario: Review unavailable materials
- **WHEN** a referenced material is missing, pending or unpriced in any size
- **THEN** the reader withholds an incomplete card price and recalculates filters and prices after the catalog is corrected.
