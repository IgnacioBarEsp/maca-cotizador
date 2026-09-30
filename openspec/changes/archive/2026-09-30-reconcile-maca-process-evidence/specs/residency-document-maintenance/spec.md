## MODIFIED Requirements

### Requirement: Private source boundary

The guide maintenance process SHALL keep recipes, costs, contacts, audio, photographs and original MACA files outside the versioned repository unless a separately authorized sanitization rule permits a specific derivative. Any folder inside the working tree that holds private MACA sources or private working documents SHALL be ignored by version control and verified by the residency validator.

#### Scenario: Historical source contains private operating data

- **WHEN** a current guide needs to explain a decision derived from a private MACA source
- **THEN** it records only a sanitized finding and the private source class
- **AND** does not copy the original value or media into Git.

#### Scenario: Private material is stored inside the working tree

- **WHEN** private MACA sources or private working documents are stored in a designated private folder inside the repository
- **THEN** version control ignores that folder
- **AND** the residency validator passes without needing the private files to be present.

#### Scenario: The private folder becomes trackable

- **WHEN** the ignore rule for a designated private folder is removed or bypassed, or any file under it is tracked
- **THEN** the residency validator fails and names the affected path
- **AND** archive readiness is not reported as passed.
