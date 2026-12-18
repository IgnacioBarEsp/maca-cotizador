## ADDED Requirements

### Requirement: Private references in the web quote editor

The enabled web quote editor SHALL keep each attachment private and bound to the active workshop session and to its own option.

#### Scenario: Persist two independent references

- **WHEN** an authorized florist attaches a different photo to each option and reopens the saved draft
- **THEN** the editor restores each reference with its original option and price without adding it to customer content

#### Scenario: Replace or undo removal

- **WHEN** a replacement is cancelled or a removal is undone
- **THEN** the previous attachment remains available on that option

#### Scenario: Ignore an obsolete selection

- **WHEN** a selection completes after the user switches option or session or the application locks
- **THEN** the editor SHALL NOT show or attach the stale result
