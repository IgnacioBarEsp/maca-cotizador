## ADDED Requirements

### Requirement: Present a controlled draft editor in v1.17

The v1.17 rehearsal SHALL show the chosen draft and expose the selected actions to its host. It SHALL remain absent from distributed application routes and SHALL NOT write customer data.

#### Scenario: Read a selected draft
- **WHEN** a person opens an example from the quote home or budget panel
- **THEN** the editor shows its name, size, cost, references, final amount and current price mode for the active option.

#### Scenario: Request a recipe or price change
- **WHEN** the person adjusts a quantity or chooses a price control
- **THEN** the host receives the change for the chosen option and updated values reflect the supplied draft.

#### Scenario: Distinguish the two options
- **WHEN** an option changes or the session is replaced
- **THEN** the editor shows the corresponding recipe, description and private attachment state without carrying over another option's values.

#### Scenario: Reach the draft actions
- **WHEN** the person navigates at narrow or wide widths, by keyboard or with larger text
- **THEN** the draft controls and distinct booking and review actions remain reachable in both themes and each activation issues one request.
