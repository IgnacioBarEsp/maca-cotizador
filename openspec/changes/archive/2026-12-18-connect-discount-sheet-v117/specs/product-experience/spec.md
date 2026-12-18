## ADDED Requirements

### Requirement: Adjust the current v1.17 option using the approved discount sheet

The workshop editor SHALL offer the approved explicit discount action and current promotions in the adjustment section. The sheet SHALL use the displayed option and revision and SHALL leave the private adjustment reason outside the customer projection.

#### Scenario: Open or cancel
- **WHEN** a florist opens the discount sheet and closes it without confirming
- **THEN** the sheet shows the current price and existing reason and returns focus without changing either option.

#### Scenario: Invalid input
- **WHEN** the amount is nonpositive, incomplete, greater than or equal to the displayed price or the reason is blank
- **THEN** the sheet remains open with the approved error and both prices remain unchanged.

#### Scenario: Apply and resume
- **WHEN** a valid discount is applied and the draft saved and resumed
- **THEN** the active option keeps its fixed discounted price and private reason, and the other option is unchanged.

#### Scenario: Current promotion
- **WHEN** a workshop promotion is chosen within its local date interval
- **THEN** the displayed price reflects the first regular reference after that promotion and the automatic private reason is recorded.

#### Scenario: Stale or locked view
- **WHEN** the screen locks or the session, catalog, promotion or option becomes stale during the gesture
- **THEN** the sheet cannot expose the editor over the lock or apply a change to a different or stale option.
