## ADDED Requirements

### Requirement: Choose another bouquet for the v1.17 proposal

The editor SHALL present a second-option dialog for a single-option proposal, list only fully priced models in catalog order with the regular first-size price, and offer a second blank recipe.

#### Scenario: Open a second option from a model
- **WHEN** the editor selects an available model
- **THEN** the second option becomes active at its first size under the existing budget without altering the first option.

#### Scenario: Start blank or dismiss
- **WHEN** the editor chooses Otra desde cero or dismisses the dialog
- **THEN** the former adds one empty option and the latter leaves the proposal unchanged.

#### Scenario: Undo a local option removal
- **WHEN** the editor removes either option and immediately undoes the action
- **THEN** both recipes, their active selection, order and option-specific data are restored.

#### Scenario: Avoid stale or duplicate choices
- **WHEN** the catalog or session changes or a selection is repeated
- **THEN** no stale choice, unauthorized image or third option enters the proposal.
