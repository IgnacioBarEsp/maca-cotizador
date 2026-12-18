## ADDED Requirements

### Requirement: Run the v1.17 quoting workspace with one current proposal

The v1.17 workspace SHALL keep a single proposal, catalog identity and workshop session across the approved home, budget, recipe and selection views.

#### Scenario: Start from the catalog
- **WHEN** the florist filters the current catalog by flower and chooses a model and size
- **THEN** the editor opens that model and size with the corresponding recipe and calculated price.

#### Scenario: Carry a budget or start from zero
- **WHEN** the florist selects an offer under a budget or starts an empty arrangement
- **THEN** the editor preserves the chosen amount when provided and never imports a previous proposal's lines.

#### Scenario: Edit one option and compare another
- **WHEN** the florist adds supplies, changes the quantity, fixes a price and compares another arrangement
- **THEN** the first option keeps its own recipe and price and undo restores an explicitly removed option.

#### Scenario: Hand off the current proposal
- **WHEN** the florist requests a save, a preview or to leave an edited recipe
- **THEN** the host receives the current session and proposal once for that action and the editor does not discard data or report an unconfirmed save.

#### Scenario: Switch workshop
- **WHEN** the workshop session is replaced with a selection dialog open
- **THEN** the previous dialog, recipe and filter disappear and no late action reaches the next session.
