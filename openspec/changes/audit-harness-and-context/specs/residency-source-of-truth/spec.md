## ADDED Requirements

### Requirement: Truthful agent context

The repository SHALL keep a versioned context map, within two documentation links of the root README, that lists every source an agent loads or is blocked by, with its owner, size, purpose and verdict, and a contradiction register in which every row is resolved in a change or tracked by an issue. The operating instructions SHALL NOT state a stage, profile or skill state that the repository contradicts, and `docs/residencia/README.md` SHALL open with a «Empieza aquí» section that names the current state and the sources a new session reads first.

#### Scenario: A new session starts work
- **WHEN** an agent opens `docs/residencia/README.md` at the start of a session
- **THEN** the first section is «Empieza aquí» with the current state, the 3 to 5 sources to read and the next issue
- **AND** the session does not need the text of #144 or #127 to begin.

#### Scenario: Two sources contradict each other
- **WHEN** a contributor finds that two sources an agent loads disagree
- **THEN** the contradiction register names both sources, which one wins under `SOURCES_OF_TRUTH.md` and the action
- **AND** the row is resolved in the current change or links an open issue.

#### Scenario: The instructions describe a skill or profile
- **WHEN** the generated instructions state that a skill or profile is active or inactive
- **THEN** `.project-os/skills.json` or `.project-os/profiles.json` holds the same state
- **AND** a process step that the SDD flow requires is never described as inactive.
