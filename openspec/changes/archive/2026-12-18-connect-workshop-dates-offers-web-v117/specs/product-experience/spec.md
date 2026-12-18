## ADDED Requirements

### Requirement: Manage workshop dates and optional promotions

The workshop SHALL provide a shared calendar with annual reminders, peak periods, delivery exclusions and voluntary promotions in the connected web app.

#### Scenario: Configure annual reminders

- **WHEN** a florist enables a special date and chooses its notice period
- **THEN** the next occurrence and reminder use the local calendar and the chosen lead time

#### Scenario: Recover a removal

- **WHEN** a saved entry is removed and the florist invokes undo on the same version
- **THEN** the entry is restored and retained on reload

#### Scenario: Warn on delivery

- **WHEN** a booking falls on a day without shipping
- **THEN** the delivery form notifies the florist and collection is still available

#### Scenario: Choose an active offer

- **WHEN** a valid promotion is current
- **THEN** the quote editor offers the discount without applying it automatically or changing budget search

#### Scenario: Reject unsafe changes

- **WHEN** an invalid period, stale write or unauthorized update is submitted
- **THEN** the workshop preserves the current settings
