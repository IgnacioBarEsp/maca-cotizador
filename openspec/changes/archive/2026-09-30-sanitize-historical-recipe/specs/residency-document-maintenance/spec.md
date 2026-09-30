## MODIFIED Requirements

### Requirement: Private source boundary

The guide maintenance process SHALL keep recipes, costs, contacts, audio, photographs and original MACA files outside the versioned repository unless a separately authorized sanitization rule permits a specific derivative. Any folder inside the working tree that holds private MACA sources or private working documents SHALL be ignored by version control and verified by the residency validator. The boundary SHALL apply to the current tree of the repository, including files preserved as history. While the repository stays private, earlier commits are not rewritten; before it becomes public or is shared with third parties, the owner SHALL decide whether to sanitize the Git history or to share a copy without it.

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

#### Scenario: A versioned historical file contains private operating data

- **WHEN** a file preserved as history in the repository is found to contain a private MACA value, such as the quantities of a recipe
- **THEN** the value is replaced by a sanitized description with a visible sanitization note, and the substitution is recorded in the residency history
- **AND** the Git history is not rewritten while the repository stays private, the replaced value is not copied into issues, commits, pull requests or evidence, and a rollback of the change never restores the value.

#### Scenario: The repository is about to become public or shared with third parties

- **WHEN** the owner plans to make the repository public or to give access to third parties while earlier commits still contain a sanitized private value
- **THEN** the owner decides, before access is granted, whether to sanitize the Git history or to share a copy without history
- **AND** that decision is recorded as a residency decision.
