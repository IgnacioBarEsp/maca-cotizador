## ADDED Requirements

### Requirement: Isolated installation and workshop recovery

Workshop preparation SHALL isolate installation identity, require matching backup resources and produce a read-only catalog plan per workshop and version.

#### Scenario: Distinct installation identities
- **WHEN** a workshop or its service origin changes in an isolated build
- **THEN** the application uses a different installation identity and incomplete settings fail closed
- **AND** existing production and QA identities remain unchanged

#### Scenario: Recover only into the original scope
- **WHEN** the operator rehearses an encrypted daily backup and restore
- **THEN** only matching resources and a fresh marked destination are accepted
- **AND** a damaged or misdirected recovery cannot overwrite an existing workshop

#### Scenario: Resume a private catalog plan
- **WHEN** an operator repeats preparation after an interruption or a lost acknowledgement
- **THEN** verified items are skipped by stable identity and unresolved or conflicting items block unsafe work
- **AND** planning writes no business data
