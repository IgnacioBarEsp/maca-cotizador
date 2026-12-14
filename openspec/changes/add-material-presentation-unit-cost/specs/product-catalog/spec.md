## ADDED Requirements

### Requirement: Optional purchase presentations

A material SHALL keep its base purchase and MAY declare purchase presentations, each with a stable id, a package of 1 to 100 000 whole units and a price in whole non-negative cents. A recipe line MAY reference one presentation, and until presentations are persisted the data dictionary SHALL reject a synced non-null reference; without a reference it SHALL be priced with the base purchase exactly as before presentations existed. An inactive presentation SHALL NOT be offered for new choices and SHALL still price the recipe lines that reference it.

#### Scenario: Synced reference before presentations persist
- **WHEN** a synced recipe line carries a non-null presentation reference before presentations are persisted
- **THEN** the data dictionary rejects the record.

#### Scenario: Material without presentations
- **WHEN** a material has no presentations or its recipe line references none
- **THEN** the recipe cost is the same as with the base purchase alone.

#### Scenario: Presentation without valid units
- **WHEN** a presentation has zero, negative or fractional units
- **THEN** it is not offered and pricing a line with it fails with an error.

#### Scenario: Missing presentation
- **WHEN** a recipe line references a presentation the material does not have
- **THEN** pricing fails with an error instead of using the base purchase.

#### Scenario: Deactivated or renamed presentation
- **WHEN** a referenced presentation is deactivated or renamed
- **THEN** the recipe keeps the same cost.

### Requirement: Cost per consumed unit

The recipe SHALL consume units, and the cost of a line priced with a presentation SHALL be the consumed units times the package price divided by its units, rounded half up to whole cents once at the end. A price of zero SHALL give a valid cost of zero.

#### Scenario: Two of a package of ten
- **WHEN** a recipe consumes 2 units of a presentation of 10 units at $100
- **THEN** the line costs $20.

#### Scenario: Rounding to cents
- **WHEN** a recipe consumes 2 units of a package of 3 at $10
- **THEN** the cost is $6.67.
