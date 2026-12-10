## ADDED Requirements

### Requirement: Context map and contradiction register

The repository SHALL keep a versioned context map within two documentation links of the root README. Its table SHALL list the sources an agent loads when it starts a session or an SDD artifact, or that block it: operating instructions and their mirrors, skills, path rules, the OpenSpec context, entry documents, the design system and hooks. Each source SHALL name its owner, size, purpose and verdict. The map SHALL keep a contradiction register whose rows are resolved in a change or link an open issue.

#### Scenario: Two sources contradict each other
- **WHEN** a contributor finds that two sources an agent loads disagree
- **THEN** the contradiction register names both sources, which one wins under `SOURCES_OF_TRUTH.md` and the action
- **AND** the row is resolved in the current change or links an open issue.

#### Scenario: A change adds a source that agents load
- **WHEN** a change adds a skill, a hook, an instruction file or an entry document
- **THEN** the same change adds its row to the map's table with owner and verdict.

### Requirement: Truthful instructions and one entry point

The operating instructions and the OpenSpec context SHALL NOT state a stage, rule or skill state that the repository contradicts. `docs/residencia/README.md` SHALL open with a «Empieza aquí» section that names the current state, the sources a new session reads first and the next issue.

#### Scenario: A new session starts work
- **WHEN** an agent opens `docs/residencia/README.md` at the start of a session
- **THEN** the first section is «Empieza aquí» with the current state, the sources to read and the next issue
- **AND** the session reads no issue body other than the plan that «Empieza aquí» links.

#### Scenario: The instructions describe a skill
- **WHEN** the generated instructions state that a skill is active or inactive
- **THEN** `.project-os/skills.json` holds the same state
- **AND** a skill that the SDD flow requires in every change is never described as inactive.
