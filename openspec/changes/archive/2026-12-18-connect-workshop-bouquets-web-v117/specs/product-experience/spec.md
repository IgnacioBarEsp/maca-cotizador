## ADDED Requirements

### Requirement: Keep and reuse workshop bouquet recipes in the web catalogue

The workshop SHALL let a florist save a quoted bouquet, manage its sizes and reuse a selected recipe in a new quotation.

#### Scenario: Save a new bouquet

- **WHEN** a florist saves a named recipe from the current quote
- **THEN** the recipe can be opened again from the workshop catalogue without replacing the original bouquet

#### Scenario: Select a size

- **WHEN** a florist selects a bouquet size and starts a quotation
- **THEN** the editor opens with the selected recipe and the corresponding material prices

#### Scenario: Maintain the catalogue

- **WHEN** an authorized florist saves an edited bouquet with distinct sizes
- **THEN** the catalogue shows the saved sizes and earlier quotations retain their original lines

#### Scenario: Reject an unsafe edit

- **WHEN** a change is cancelled, unauthorized or based on an outdated record
- **THEN** the stored bouquet remains unchanged
