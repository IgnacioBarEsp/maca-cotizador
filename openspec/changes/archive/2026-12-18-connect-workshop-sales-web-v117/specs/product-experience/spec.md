## ADDED Requirements

### Requirement: Show workshop sales by delivery period

The workshop SHALL summarize visible orders and their current payments by inclusive delivery dates and rank bouquets separately from extra charges.

#### Scenario: Select a period

- **WHEN** a florist selects a period or custom dates
- **THEN** the summary includes matching orders, excludes cancellations and shows agreed, collected and outstanding amounts

#### Scenario: Rank bouquets

- **WHEN** orders include bouquets and other charges
- **THEN** the ranking orders bouquets by quantity and then amount without delivery or extras

#### Scenario: Handle dates without results

- **WHEN** the date range is invalid or no orders match
- **THEN** the summary is replaced by the appropriate message

#### Scenario: End the session

- **WHEN** the current workshop session ends
- **THEN** the previous workshop summary is no longer visible
