## ADDED Requirements

### Requirement: Compose two v1.17 quote options for review

The in-memory v1.17 draft SHALL scope operations to a workshop, session, proposal, active option and revision. It SHALL allow one or two distinct options without a persistent write or an external send.

#### Scenario: Edit the active option
- **WHEN** a recipe, size, price intent or description changes
- **THEN** only the active option changes, preserving its identity and pricing intent across a size change and keeping private attachments separate.

#### Scenario: Compare and restore
- **WHEN** the user adds a second option or removes either of two options
- **THEN** a new option inherits the budget, a removal leaves one option and an immediate undo restores the prior order, active option and values.

#### Scenario: Refuse invalid transitions
- **WHEN** a stale or foreign event arrives or any option has pending costs or a missing mandatory reason
- **THEN** the invalid event cannot change the draft and an incomplete draft cannot produce a review version.

#### Scenario: Review without private fields
- **WHEN** both options have valid prices and a review version is prepared
- **THEN** the version freezes their identifiers and prices without photo keys or contact details and permits selecting a different option than the last one viewed.
