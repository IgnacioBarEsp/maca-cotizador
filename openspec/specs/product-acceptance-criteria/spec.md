# product-acceptance-criteria Specification

## Purpose
Exigir criterios de aceptación medibles y trazables por módulo del producto, y que cada change de producto los convierta en escenarios con evidencia automatizada o manual registrada antes de archivar.
## Requirements
### Requirement: Measurable acceptance criteria per module

The repository SHALL keep versioned acceptance criteria for every product module (catalog, quoting, client note, orders, follow-up and rules, quality and deployment, and delivery). Each criterion SHALL be observable, SHALL name the evidence that proves it and SHALL trace to a requirement, a user story or a decision and to the issue that builds it.

#### Scenario: A user story without a criterion

- **WHEN** a user story or a functional requirement has no acceptance criterion
- **THEN** the independent adversarial review of the change that adds or edits it classifies the gap as a Major
- **AND** the change does not archive until a criterion is added.

### Requirement: Product changes prove their criteria

Every product change SHALL copy the acceptance criteria of its module to its spec as WHEN/THEN scenarios and SHALL NOT archive until each criterion has evidence: an automated test, or a recorded manual test when the criterion depends on a device or a person. A criterion without evidence SHALL NOT count as met.

#### Scenario: A criterion that depends on a device

- **WHEN** a criterion can only be verified on a phone or with the users
- **THEN** the change records the manual test with date, device and result before archiving
- **AND** a missing record keeps the criterion unmet.

#### Scenario: Validation cases that use private material

- **WHEN** a criterion is verified with the private validation cases of MACA
- **THEN** the cases run from the private folder and only their result is versioned.

### Requirement: Acceptance scenarios have traceable coverage

The residence coverage map SHALL identify every scenario in the active OpenSpec specifications under its capability and requirement. Each scenario SHALL cite a Vitest test, a recorded Edge result or a recorded manual check, or state «sin cobertura» when the map has no linked evidence.

#### Scenario: An active scenario has linked evidence

- **WHEN** a scenario has a traceable test or recorded check
- **THEN** its row identifies the source file and the test title or a fragment of the recorded result.

#### Scenario: An active scenario lacks linked evidence

- **WHEN** an active scenario lacks a traceable test or recorded check
- **THEN** its row explicitly says «sin cobertura» and the coverage count excludes it.

#### Scenario: Scenarios or citations drift

- **WHEN** a scenario is missing, duplicated or obsolete in the map or a cited source or locator no longer exists
- **THEN** the dependency-free Node validation SHALL fail with a diagnostic identifying the affected capability or row.

