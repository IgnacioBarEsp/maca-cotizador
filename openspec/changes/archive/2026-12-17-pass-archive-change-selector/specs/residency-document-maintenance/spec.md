## ADDED Requirements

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
