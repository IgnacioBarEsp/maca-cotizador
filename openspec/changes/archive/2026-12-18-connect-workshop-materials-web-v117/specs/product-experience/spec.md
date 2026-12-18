## ADDED Requirements

### Requirement: Maintain workshop material prices in the web catalogue

The web workshop SHALL allow a florist to maintain supplies, verify the cost per unit and use the applicable price when quoting.

#### Scenario: Maintain a supply

- **WHEN** a florist opens supplies from More and confirms a new material
- **THEN** the material is searchable in the same workshop after reopening

#### Scenario: Convert a package price

- **WHEN** the florist uses a valid package quantity and price
- **THEN** the form presents the unit cost before committing and the catalogue keeps the purchase basis

#### Scenario: Apply the effective price

- **WHEN** a new bouquet is quoted with a dated seasonal price
- **THEN** the price applies through its last shop day and the regular cost applies thereafter

#### Scenario: Preserve existing prices

- **WHEN** an edit is cancelled or based on a stale material
- **THEN** the workshop keeps the current material and prior quotations unchanged
