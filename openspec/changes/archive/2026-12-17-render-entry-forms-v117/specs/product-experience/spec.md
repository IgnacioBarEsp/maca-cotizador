## ADDED Requirements

### Requirement: Navigate v1.17 account entry forms

The application SHALL present the approved sign-in, access request and recovery forms within the welcome layout. A request SHALL NOT grant access. The form SHALL reject duplicate submissions and results from a previous view.

#### Scenario: Open and leave sign-in
- **WHEN** the operator opens sign-in, toggles password visibility and returns to the welcome screen
- **THEN** reopening sign-in starts with empty fields and a concealed password.

#### Scenario: Request access
- **WHEN** the two passwords differ during creation
- **THEN** the form reports the mismatch without submitting and a corrected request can reach a pending state without granting access.

#### Scenario: Open recovery
- **WHEN** the operator chooses recovery from sign-in
- **THEN** only the email is requested and the result is accessible without exposing credentials.

#### Scenario: Leave an outstanding request
- **WHEN** submission is repeated while busy and the operator then leaves the form before the host responds
- **THEN** the host receives one request and the late result cannot replace the new view.
