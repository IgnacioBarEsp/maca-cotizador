## ADDED Requirements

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
