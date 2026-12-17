## ADDED Requirements

### Requirement: Optional purchase presentations

A material SHALL keep its base purchase and MAY persist purchase presentations, each with a unique, stable id, a label, an active flag, a package of 1 to 100 000 whole units and a price in whole non-negative cents or an explicit null for a pending price. The data dictionary SHALL validate the shape of a recipe line's optional presentation reference. Pricing SHALL resolve that reference against the material. Without a reference, a recipe line SHALL use the base purchase. An inactive presentation SHALL NOT be offered for new choices and SHALL still price the recipe lines that reference it.

#### Scenario: Syncing a reference
- **WHEN** a synced recipe line carries a presentation reference that is a valid identifier of 1 to 64 ASCII letters, digits, underscores or hyphens
- **THEN** the data dictionary accepts the reference shape and pricing checks whether the presentation exists.

#### Scenario: Duplicate presentations
- **WHEN** a synced material lists two presentations with the same id
- **THEN** the data dictionary rejects the record.

#### Scenario: Material without presentations
- **WHEN** a material has no presentations or its recipe line references none
- **THEN** the recipe cost is the same as with the base purchase alone.

#### Scenario: Presentation without valid units
- **WHEN** a presentation has zero, negative or fractional units
- **THEN** it is not offered and pricing a line with it fails with an error.

#### Scenario: Missing presentation
- **WHEN** a recipe line references a presentation the material does not have
- **THEN** the line is priced with the material's base purchase and marked `presentationMissing`, so the recipe sheet and the quote still show the same cost and nothing crashes.

#### Scenario: Deactivated or renamed presentation
- **WHEN** a referenced presentation is deactivated or renamed
- **THEN** the recipe keeps the same cost.

### Requirement: Cost per consumed unit

The recipe SHALL consume units, and the cost of a line priced with a presentation SHALL be the consumed units times the package price divided by its units, rounded half up to whole cents once at the end. A price of zero SHALL give a valid cost of zero.

#### Scenario: Quoting a recipe line
- **WHEN** the bouquet sheet and a quote price the same recipe line at the same size and season setting
- **THEN** they use the same purchase price and units
- **AND** the quote snapshots the selected presentation id when the line has one.

#### Scenario: Two of a package of ten
- **WHEN** a recipe consumes 2 units of a presentation of 10 units at $100
- **THEN** the line costs $20.

#### Scenario: Rounding to cents
- **WHEN** a recipe consumes 2 units of a package of 3 at $10
- **THEN** the cost is $6.67.

### Requirement: Recoverable presentation references and exact totals

The shared domain SHALL keep the requested presentation identity on a provisional line and SHALL reject negative quantities before rounding and rounded costs outside the safe nonnegative integer range.

#### Scenario: Presentation arrives after the recipe
- **WHEN** a missing presentation becomes available with the same or a different price
- **THEN** the provisional line requires review and explicit refresh resolves the requested presentation without changing the original snapshot.

#### Scenario: Unsafe consumption cost
- **WHEN** the rounded cost exceeds the safe integer range
- **THEN** conversion fails instead of returning an imprecise number.

#### Scenario: Old provisional line without an identifier
- **WHEN** an older provisional line has a missing-presentation marker but no requested identity
- **THEN** an explicit refresh preserves the snapshot and keeps it marked for review.

#### Scenario: Negative fraction of a unit
- **WHEN** a negative quantity would round to zero cents
- **THEN** the consumption helper rejects the quantity before rounding.

### Requirement: Preserve purchase and color references

The app and Worker SHALL preserve optional sizes, colors and presentation references, distinguish missing prices from explicit zero, and leave existing snapshots intact.

#### Scenario: Preserve saved selections
- **WHEN** a purchase is edited or deactivated
- **THEN** its identity and existing recipe references survive while inactive or unpriced purchases cannot be newly selected.

#### Scenario: Apply the selected purchase price
- **WHEN** a recipe references a specific purchase and color
- **THEN** its quote records the size, purchase and color and applies only the selected purchase’s seasonal price when requested.

#### Scenario: Resume synchronization of a saved recipe
- **WHEN** an acknowledgement is lost and another client reads the recipe after retry
- **THEN** both clients agree on purchase identity and amount without creating duplicate rows or rewriting sent quotes.
