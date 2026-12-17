## ADDED Requirements

### Requirement: Independent fractional quote calculation and order projection example

The shared quotation suite SHALL characterize the existing fractional recipe calculation with independently fixed expected cents for two sizes and a fixed adjustment outside the factor. It SHALL check the projection of an explicitly supplied accepted snapshot separately from browsing.

#### Scenario: Keep fractional costs until the final rounding
- **WHEN** the synthetic recipe in the design is priced at its base size and at 1.5 times the quantities with a fixed 215 cent adjustment
- **THEN** total costs are 830 and 1137 cents and reference prices are 1690 and 2428 cents
- **AND** manual prices of 1555 and 2222 cents yield effective factors of 2.1799 and 2.1766

#### Scenario: Distinguish an absent price from zero
- **WHEN** the required package price of an otherwise valid synthetic material is omitted
- **THEN** validation identifies the missing price and accepts an explicit zero for the same field

#### Scenario: Detect an altered reference
- **WHEN** one cent is added to a consistent reference without changing its recipe
- **THEN** the consistency check identifies the references as inconsistent

#### Scenario: Project the supplied accepted alternative
- **WHEN** alternative B is supplied to the order projection after A has been consulted
- **THEN** the projection contains the variant and lines of B and 2222 cents
- **AND** projecting A instead yields a distinguishable result
