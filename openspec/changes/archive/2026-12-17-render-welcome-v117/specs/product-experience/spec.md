## ADDED Requirements

### Requirement: Render the approved v1.17 welcome screen

The application SHALL present the approved welcome layout, approved brand and entry actions with Android download after the account note. The isolated route SHALL rely on host callbacks and SHALL NOT grant account or workshop access on its own.

#### Scenario: Choose a permitted entry
- **WHEN** the operator activates sign-in, account creation or permitted guest use
- **THEN** the selected callback runs once and no other entry callback runs.

#### Scenario: Restrict guest use
- **WHEN** the host disallows guest access
- **THEN** the guest action is absent and the welcome states the workshop sign-in requirement.

#### Scenario: Open at different widths
- **WHEN** the welcome layout is displayed on mobile or desktop or text is enlarged
- **THEN** the entry actions remain reachable with the approved responsive placement and missing decorative media cannot block access.
