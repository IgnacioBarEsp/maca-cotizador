## ADDED Requirements

### Requirement: Open the v1.17 supply picker from the quote recipe

The editor SHALL offer a focused supply dialog that follows the approved layout, searches the current workshop catalog and commits a single choice to the active recipe.

#### Scenario: Search the active catalog
- **WHEN** the editor opens Flores e insumos and filters by name
- **THEN** only matching available supplies appear and no results still offers an explicit request to create a supply.

#### Scenario: Select and return to the recipe
- **WHEN** a current supply is selected from the dialog
- **THEN** the dialog closes, the active recipe reflects exactly one added unit and the correct price, and the editor remains available.

#### Scenario: Close or leave the current session
- **WHEN** the user dismisses the dialog or changes workshop sessions
- **THEN** dismissal does not insert a line and no selection can be applied to the next session.

#### Scenario: Reach every action at narrow widths
- **WHEN** a keyboard user opens the dialog on a narrow or enlarged display
- **THEN** search, creation, results and dismissal remain reachable within the dialog in either theme.
