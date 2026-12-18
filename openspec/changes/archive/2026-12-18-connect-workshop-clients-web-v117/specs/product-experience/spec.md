## ADDED Requirements

### Requirement: Use workshop clients from the web quotation

The web workshop SHALL present its client directory, preserve the selected person's identity through a quotation and keep contact information out of shared outputs.

#### Scenario: Look up a client

- **WHEN** the florist searches for a name or a phone number
- **THEN** the directory presents matching clients from the active workshop and the chosen profile shows only its own history

#### Scenario: Save a profile

- **WHEN** the florist creates or edits a client
- **THEN** the workshop protects against duplicate phone numbers and stale updates and shows the saved profile on reopening

#### Scenario: Keep the relationship

- **WHEN** a florist selects a client for a bouquet and reopens the saved quotation
- **THEN** the same client is selected and cancelling a later selection preserves the recipe

#### Scenario: Protect the client

- **WHEN** the florist prepares a shared quotation or the receipt of a linked order
- **THEN** the output excludes the person's private contact information and notes
