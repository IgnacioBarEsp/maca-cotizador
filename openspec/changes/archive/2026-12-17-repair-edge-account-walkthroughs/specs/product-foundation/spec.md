## ADDED Requirements

### Requirement: Account and retention walkthrough coverage

The Edge walkthroughs SHALL exercise the current navigation to account and saving controls with synthetic data and verify isolation, undo and retention.

#### Scenario: Switch accounts without losing pending work

- **WHEN** the operator runs the account walkthrough on narrow screens and enlarged text
- **THEN** it verifies pending work, undo, privacy and account switching through the current routes

#### Scenario: Enforce retention on a linked browser

- **WHEN** the operator runs the device retention walkthrough in Edge
- **THEN** it verifies retention, disconnection and local erasure with encrypted browser storage
