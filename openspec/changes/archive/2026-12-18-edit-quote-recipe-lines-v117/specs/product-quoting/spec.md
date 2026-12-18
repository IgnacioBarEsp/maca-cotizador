## ADDED Requirements

### Requirement: Edit the v1.17 draft recipe by line identity

The draft recipe editor SHALL apply changes to an isolated option using stable identities and exact decimal quantities. It SHALL leave the catalog, other options and unedited lines unchanged.

#### Scenario: Adjust an existing material
- **WHEN** an editor types a valid quantity or steps an existing material up or down
- **THEN** the amount changes by one unit or half a package per step and edited amounts round to hundredths, while invalid entries or amounts above 9999 leave the draft unchanged.

#### Scenario: Choose a supply
- **WHEN** the same supply and presentation is chosen again
- **THEN** a matching line increments by one, a different presentation keeps its own line, and inconsistent purchase prices cannot silently merge.

#### Scenario: Restore a removed line
- **WHEN** a quantity reaches zero and the user undoes the removal immediately
- **THEN** the exact line returns to its original position once and the revision advances.

#### Scenario: Reject an outdated operation
- **WHEN** a command or undo refers to a different workshop, session, proposal, option or revision
- **THEN** the current recipe remains unchanged.
