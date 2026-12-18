## ADDED Requirements

### Requirement: Plan purchases against confirmed workshop orders

The workshop SHALL calculate material shortages by unit, respect reservations and keep purchasing marks separate from on-hand quantities.

#### Scenario: Plan purchases

- **WHEN** a florist selects a date range
- **THEN** the shopping list groups the missing quantities of matching confirmed orders and shows their breakdown

#### Scenario: Record a count

- **WHEN** the florist checks off a purchase and enters a new total for a material
- **THEN** only the count changes available quantities and both changes survive a reload

#### Scenario: Account for preparation

- **WHEN** the order becomes ready, is delivered or returns to preparation
- **THEN** the selected rule reserves, consumes or restores the corresponding amount exactly once

#### Scenario: Prevent lost updates

- **WHEN** a user tries to save stale counts or lacks workshop permission
- **THEN** the write does not replace the current count
