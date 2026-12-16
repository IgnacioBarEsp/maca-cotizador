## MODIFIED Requirements

### Requirement: Exact money and quantity representation

The product SHALL store money as integer cents and quantities and factors as exact decimal text, and SHALL compute cost and reference prices with exact rational arithmetic, rounding half up to the cent only the total cost and each reference price. The device and server SHALL accept valid quotes with an empty final-price reason, including prices below the lowest reference or the cost of lines charged at their own price. A supplied reason SHALL keep its field and validation.

#### Scenario: A fractional package

- **WHEN** a material with a package price of 250.00 and 10 units per package is used as half a package
- **THEN** its line cost is exactly 125.00
- **AND** the same material used as 3 units costs exactly 75.00.

#### Scenario: A division that is not a finite decimal

- **WHEN** a material with a package price of 100.00 and 3 units per package is used as 3 units
- **THEN** its line cost is exactly 100.00.

#### Scenario: Reference prices from the configured factors

- **WHEN** a quote costs 100.00 and the factors are 2.6, 1.8 and 1.75
- **THEN** the reference prices are 260.00, 180.00 and 175.00
- **AND** a final price of 210.00 shows an effective factor of 2.10.

#### Scenario: A quote with no factor-bearing cost

- **WHEN** every line of a quote is sold at its own price without factor
- **THEN** the effective factor is empty and not shown
- **AND** the quote remains valid below that cost with the reason empty.
