## ADDED Requirements

### Requirement: Group additional bouquets and details in a single workshop order

The workshop SHALL preserve the accepted bouquet, record optional additional items at booking, and calculate the order and downstream views from one consistent snapshot.

#### Scenario: Add and undo

- **WHEN** the florist adds a second bouquet, enters a detail or removes a line
- **THEN** the amount reflects each line exactly once and a removal can be undone before booking

#### Scenario: Confirm one order

- **WHEN** a booking with additional items and delivery is confirmed
- **THEN** the order and receipt include the additional items and use one total and payment balance

#### Scenario: Reject invalid additions

- **WHEN** an invalid quantity or a total inconsistent with the accepted bouquet and additions is submitted
- **THEN** the workshop rejects the write without replacing the accepted bouquet

#### Scenario: Derive quantities and ranking

- **WHEN** purchases and sales are consulted
- **THEN** purchases reflect all ingredients and details and sales count a single order while ranking each bouquet separately

#### Scenario: Preserve prior orders

- **WHEN** a previous order has no additional items
- **THEN** its original total and material quantities are unchanged
