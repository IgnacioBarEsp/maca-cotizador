## ADDED Requirements

### Requirement: Optional purchase presentations

A material SHALL keep its base purchase and MAY persist purchase presentations, each with a unique, stable id, a label, an active flag, a package of 1 to 100 000 whole units and a price in whole non-negative cents. The data dictionary SHALL validate the shape of a recipe line's optional presentation reference. Pricing SHALL resolve that reference against the material. Without a reference, a recipe line SHALL use the base purchase. An inactive presentation SHALL NOT be offered for new choices and SHALL still price the recipe lines that reference it.

#### Scenario: Syncing a reference
- **WHEN** a synced recipe line carries a presentation reference that is a non-empty string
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
