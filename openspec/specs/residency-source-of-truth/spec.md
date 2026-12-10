# residency-source-of-truth Specification

## Purpose
Mantener una fuente de verdad sanitizada de la residencia que se encuentre desde el README en dos saltos, con una sola contabilidad de horas oficiales, evidencia antes de cerrar cada trabajo y un Project que refleje solo el trabajo activo útil.
## Requirements
### Requirement: Findable sanitised residence context

The repository SHALL provide a Markdown residence context linked from the root README that a contributor can navigate, within two documentation links, to the current scope, promises, requirements, decisions, history, backlog, evidence system and UX deliverables.

#### Scenario: A contributor needs to understand the current scope

- **WHEN** the contributor opens the root README and follows the residence context links
- **THEN** they can identify the current promises, the conditional public possibilities, the product boundaries and the unresolved discovery decisions
- **AND** no private recipe, cost, contact, photo, audio or personal client content is required to understand that scope.

#### Scenario: A historical statement conflicts with a current decision

- **WHEN** a prior document marks an internal feature as future but the current promise registry includes it
- **THEN** the residence context identifies the prior document as history and the current registry as the active scope
- **AND** the historical source remains preserved rather than silently rewritten.

#### Scenario: A contributor needs the user perspective

- **WHEN** the contributor follows the residence context links to understand who uses and who is affected by the system
- **THEN** the proto-personas, empathy maps, journey maps and user stories are reachable within two documentation links
- **AND** they distinguish the primary users, the florist's client archetypes and the store staff role.

### Requirement: Single official-hours accounting

The residence backlog SHALL represent 500 official estimated hours exactly once in leaf work items, while grouping epics and governance-only preparation items carry zero official estimated hours.

#### Scenario: A reviewer totals the official plan

- **WHEN** the reviewer totals the documented leaf-work phases
- **THEN** the total is 500 hours
- **AND** the reviewer can see that epic estimates are not added a second time.

#### Scenario: Actual work differs from the official estimate

- **WHEN** an implementation activity takes more or fewer hours than planned
- **THEN** its actual hours are recorded as evidence
- **AND** the approved 500-hour estimate is not falsified or silently recalculated.

### Requirement: Evidence before closure

Each non-trivial residence change SHALL leave a Markdown evidence record before its OpenSpec change is archived, connecting the issue, scope, verifiable outcome, tests/review, actual hours and privacy classification.

#### Scenario: A completed change is prepared for archive

- **WHEN** the owner runs the archive readiness gate
- **THEN** the change has a findable evidence record or a documented, approved N/A reason
- **AND** its claims can be traced to issues, specs, tests, PRs or authorized external evidence.

#### Scenario: A proposed evidence item contains private operating data

- **WHEN** a record would require recipes, costs, contacts, photos or audio from MACA
- **THEN** the record contains only a sanitised description and the external source classification
- **AND** it does not add the private source to Git.

### Requirement: Project reflects useful active work without hour duplication

The existing MACA GitHub Project SHALL retain useful work, move completed work to its completed status, archive or close obsolete/noisy work with a traceable reason, and avoid using an inactive parking state for active scope.

#### Scenario: A reviewer opens the Project after reconciliation

- **WHEN** the reviewer groups items by status and estimated hours
- **THEN** active items use the defined workflow states
- **AND** the Project does not show the same official estimate on both an epic and its leaf tasks.

#### Scenario: An obsolete or duplicate issue is found

- **WHEN** its work is superseded by an active issue or historical evidence is complete
- **THEN** it is archived or closed with its reason preserved
- **AND** no useful evidence is deleted.

### Requirement: Every entry of the project folder has an owner

The repository root and the main checkout SHALL keep every entry either versioned with a documented owner or ignored by a named rule in `.gitignore` or `.git/info/exclude`. Local configuration that an agent harness writes for one machine and local copies that a harness generates from versioned sources SHALL be ignored by exact paths or exact path prefixes. Work that exists only on disk SHALL be committed to a branch and pushed, or moved to a dated quarantine folder outside the repository, before any worktree, branch or folder that holds it is removed.

#### Scenario: A contributor checks the main checkout after a cleanup
- **WHEN** the contributor runs `git status` on `main`
- **THEN** it reports no modified files and no untracked entries that are not ignored
- **AND** the root README names the owner of every top-level folder that is not product code, documentation or OpenSpec.

#### Scenario: A worktree holds work that is not on origin
- **WHEN** a worktree has uncommitted changes, unpushed commits or private files that exist nowhere else
- **THEN** the changes go to a rescue branch that is pushed, and the private files are copied to the main checkout without overwriting any file
- **AND** a private file that exists on both sides with different content is kept next to the original as `<file>.desde-<worktree>`
- **AND** only then is the worktree removed.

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

### Requirement: Delegated decisions stay reviewable

The repository rules SHALL NOT stop work waiting for Ignacio, except for money, legal terms, OAuth consent, branch protection, accounts in MACA's name and what is submitted or signed in his name. Every other decision SHALL be taken by the agent and recorded where Ignacio can review or reverse it at any time: the design gallery, the decision log or the pull request (#227). Merging still requires green CI and an adversarial review without open Blockers or Majors.

#### Scenario: A decision needs Ignacio while he is away
- **WHEN** a step needs money, legal terms, OAuth consent, branch protection or a submission in Ignacio's name
- **THEN** the agent prepares it, lists it for Ignacio with a default option and continues with other work
- **AND** no other work waits for that answer.

#### Scenario: Ignacio reverses a delegated choice
- **WHEN** Ignacio asks to swap a variant or revert a merged change
- **THEN** the change enters the work queue first and the gallery or the history records the swap.

