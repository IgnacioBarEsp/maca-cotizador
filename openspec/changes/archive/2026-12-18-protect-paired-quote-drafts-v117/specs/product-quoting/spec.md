## ADDED Requirements

### Requirement: Save and reopen both v1.17 quote options through one protected writer

The application SHALL use one protected quote record for a complete proposal and preserve the previous record on validation failure. The legacy editor SHALL NOT write a private paired draft as a single recipe.

#### Scenario: Persist a complete proposal
- **WHEN** an authorized editor saves one or two complete options and a later authorized session opens that proposal
- **THEN** both the active selection and each option's recipe, amount and optional private reason survive as a unit without reusing the prior session.

#### Scenario: Prevent partial edits
- **WHEN** the editor has a partial price, an unresolved attachment or a stale base, or another session tries to use the previous action
- **THEN** no successful local save is reported and the valid stored proposal remains intact.

#### Scenario: Keep the legacy writer separate
- **WHEN** a device encounters a paired draft alongside a legacy quote
- **THEN** the older quote remains readable while the legacy writer cannot replace or send the paired draft.
