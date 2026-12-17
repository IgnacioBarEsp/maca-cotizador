# residency-document-maintenance Specification

## Purpose
Mantener seis guías vigentes y trazables para orientar la residencia, y exigir que cada cambio SDD revise su impacto documental antes de superar el gate de archivo.
## Requirements
### Requirement: Versioned residency guides

The repository SHALL maintain six Markdown guides for entry point, project plan, MACA validation questions, current action plan, update history, and scope/titling audit, and each guide SHALL identify the current canonical sources it summarizes.

#### Scenario: Owner needs the current project direction
- **WHEN** the owner follows the residence documentation link from the root README
- **THEN** all six guide roles are reachable within two documentation links
- **AND** each guide distinguishes current state from historical context.

#### Scenario: A historical guide contradicts current scope
- **WHEN** a prior Desktop guide conflicts with the versioned promise registry, decisions, hours, or verified runtime evidence
- **THEN** the repository guide uses the versioned source as current truth
- **AND** preserves the prior document only as historical context rather than silently copying its claim.

### Requirement: Per-change document review artifact

Every non-trivial active SDD change SHALL include a confined `residency-state-review.json` that identifies the change, issue, review date and evidence, and records exactly one justified review result for each required guide.

#### Scenario: A guide changed because of the implementation
- **WHEN** the change alters scope, state, next actions, questions, history, evidence, hours, or titling guidance
- **THEN** the corresponding guide entry is `updated`
- **AND** its rationale identifies the material adjustment.

#### Scenario: A guide was reviewed and remains correct
- **WHEN** the reviewer checks a required guide and the change does not alter its current statements
- **THEN** the entry is `reviewed-no-change`
- **AND** includes a concrete reason rather than an empty assertion.

#### Scenario: A guide is not applicable to a bounded change
- **WHEN** a required guide has no semantic relationship to the change
- **THEN** the artifact may record `not-applicable`
- **AND** MUST still include a reason explaining the boundary.

### Requirement: Document review blocks archive readiness

The repository SHALL run a deterministic document-review validator before the existing Project Engineering OS archive readiness gate and SHALL stop before that gate when the review contract is invalid.

#### Scenario: Review artifact is missing
- **WHEN** archive readiness is requested for an active change without `residency-state-review.json`
- **THEN** the command fails with an actionable message
- **AND** the Project Engineering OS archive gate is not reported as passed.

#### Scenario: Review entry is incomplete or invalid
- **WHEN** a guide is missing, duplicated, uses an unknown state, has no rationale, references a missing canonical source, or points to missing evidence
- **THEN** validation fails and identifies the invalid element.

#### Scenario: Review contract is complete
- **WHEN** the active change has a valid review for every guide and its evidence and sources exist
- **THEN** document validation passes
- **AND** the existing archive readiness gate runs with the caller's archive arguments unchanged.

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

### Requirement: A single explicit archive selector for both checks

The repository archive command SHALL apply the same explicit change name to the residency review and the pinned local constructor archive check, preserve archive flags, and leave unrelated active changes untouched.

#### Scenario: Several changes coexist
- **WHEN** the caller supplies one valid change name and requests local verification
- **THEN** the document and private source checks run before the constructor
- **AND** only the selected change is assessed for archive with the requested flags

#### Scenario: Missing, invalid or ambiguous name
- **WHEN** the selector is missing, invalid or repeated
- **THEN** the command fails without starting the constructor or selecting another change

#### Scenario: A prerequisite or the constructor fails
- **WHEN** document or private source verification fails
- **THEN** the command fails without starting the constructor
- **AND** after a successful prerequisite the constructor exit status determines the result
