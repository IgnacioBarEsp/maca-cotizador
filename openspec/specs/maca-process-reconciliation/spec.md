# maca-process-reconciliation Specification

## Purpose
Registrar el proceso real de cotización y pedidos de MACA como evidencia sanitizada, y exigir que las decisiones de alcance, los valores que dependen de MACA, los entregables de UX y la reestructuración del backlog se deriven de esa evidencia de forma trazable.
## Requirements
### Requirement: Sanitised evidence of the observed MACA process

The residency evidence SHALL include a record of the observed MACA quoting and order process, the pricing semantics, the published operating policies and the spreadsheet findings derived from private MACA material. That record SHALL NOT contain client or recipient names, phone numbers, addresses, card messages, health information, bank details or per-material prices.

#### Scenario: A reviewer audits the evidence for private data

- **WHEN** the reviewer searches the process evidence for personal-data patterns, currency amounts tied to materials and the names that appear in the private sources
- **THEN** none of them is present
- **AND** each finding cites its private source only by a sanitised description and date.

#### Scenario: A finding cannot be explained without a private value

- **WHEN** a finding would need a private value, such as a material price or a client's words, to be understood
- **THEN** the evidence states the sanitised conclusion and marks the value as held privately
- **AND** the value is not copied into the versioned repository.

#### Scenario: Private sources contradict each other

- **WHEN** two private sources disagree, for example two published start times for the same delivery shift
- **THEN** the evidence records the contradiction and how it is resolved: as an editable setting preloaded from one of the sources, or as a pending item when only MACA can decide
- **AND** no single value is presented as a rule confirmed by MACA.

### Requirement: Traceable reconciliation of scope decisions

Every scope or behaviour decision derived from the new material SHALL be recorded as a numbered residency decision. A decision that replaces an earlier one SHALL mark the earlier decision as superseded with a link and SHALL preserve its original text. The promise registry SHALL classify every item as an internal promise, a conditional possibility or out of scope.

#### Scenario: The minimal client record supersedes D-004

- **WHEN** the new decision introducing the minimal client record is recorded
- **THEN** D-004 is marked as superseded with a link to that decision
- **AND** D-004's original wording remains readable as history.

#### Scenario: A requested need is conditional rather than promised

- **WHEN** the public order-tracking link is registered
- **THEN** the promise registry lists it as a conditional possibility with no reserved official hours
- **AND** it does not appear among the internal promises.

#### Scenario: Scope appears without a recorded decision

- **WHEN** a requirement, UX story or backlog item introduces scope that is absent from the promise registry and the decisions
- **THEN** the reconciliation is treated as incomplete
- **AND** the change cannot pass its adversarial review until the scope is recorded or removed.

### Requirement: MACA-dependent values have an explicit resolution

Every business rule whose value depends on MACA SHALL have exactly one recorded resolution, with its basis and the affected issues:
- resolved from sanitised evidence, recorded as a reversible assumption;
- resolved by design, as an editable setting preloaded from MACA's published material or as a per-item option;
- kept pending with its dependent issue and the planned session where MACA decides, when only MACA can make that decision.

The repository SHALL NOT present an assumption or a preloaded setting as a rule confirmed by MACA, and SHALL NOT send MACA questions whose answer would not change the design.

#### Scenario: A question is resolved without asking MACA

- **WHEN** the sanitised sources answer a question, or an editable setting makes the answer unnecessary
- **THEN** the evidence records the resolution, its basis and the affected issues
- **AND** the value is marked as a reversible assumption that MACA reviews in a planned session, such as the prototype usability test.

#### Scenario: Only MACA can decide

- **WHEN** a value depends on a decision that belongs to MACA, such as data retention periods
- **THEN** the repository records a proposal and keeps the item pending, with its dependent issue and the planned session where MACA confirms it
- **AND** the gate that depends on it, such as loading no real data before retention is confirmed, stays in force.

#### Scenario: A resolved or pending value is confirmed later

- **WHEN** MACA confirms or corrects an assumption or a pending value
- **THEN** the confirmation is recorded through a later decision or change that references the sanitised answer
- **AND** the assumption or pending marker is removed only in that later record.

### Requirement: Evidence-based UX deliverables including the florist's clients

The residency context SHALL provide proto-personas, empathy maps, journey maps and user stories derived from recorded evidence. They SHALL cover the primary users, archetypes of the florist's clients and the store staff role. Each statement SHALL cite its evidence or be labelled as an assumption to validate, and each user story SHALL reference the requirement or decision it supports.

#### Scenario: A reviewer traces a persona statement

- **WHEN** the reviewer selects any statement in a proto-persona, empathy map or journey
- **THEN** the statement cites a sanitised evidence reference or is explicitly labelled as an assumption to validate.

#### Scenario: A deliverable represents real people

- **WHEN** a proto-persona represents Mayra and Stephanie
- **THEN** it describes only their role, observed work behaviour, goals and frustrations
- **AND** it contains no age, family, health or other personal attributes.

#### Scenario: An archetype is derived from an identifiable client

- **WHEN** evidence comes from a specific client, for example one who repeatedly asks for payment confirmations
- **THEN** the archetype generalises the behaviour
- **AND** it contains no name, contact, health condition or other identifying detail.

#### Scenario: A UX statement has no supporting evidence

- **WHEN** a statement cannot be traced to the recorded evidence
- **THEN** it is removed or marked as an assumption to validate through usability tests
- **AND** it is not used to justify a promise.

### Requirement: Backlog restructuring preserves traceability

The backlog restructuring SHALL reuse issues whose objective remains valid by preserving their original story and appending an enriched section. It SHALL close obsolete issues as not planned with a link to their replacement or reason, SHALL NOT delete issues, and SHALL keep 500 official estimated hours in leaf items with epics at zero. Since D-051 (#227) the agent executes the restructuring without waiting for Ignacio and records the exact list of changes where he can review or revert it.

#### Scenario: A live issue is rewritten

- **WHEN** an issue's scope is updated by this change
- **THEN** its original story section remains unchanged
- **AND** an enriched section records the new scope and the decision that motivated it.

#### Scenario: An obsolete issue is closed

- **WHEN** an issue no longer applies
- **THEN** it is closed as not planned with a comment linking its replacement or stating its reason
- **AND** it is archived in the Project instead of deleted.

#### Scenario: Official hours are redistributed

- **WHEN** new leaf items receive official estimated hours
- **THEN** the same amount is removed from other leaf items, each with a stated reason
- **AND** the leaf total remains 500 while epics remain at zero.

#### Scenario: A restructuring action lacks approval

- **WHEN** Ignacio has not approved the exact list of issue and Project changes
- **THEN** the agent executes them under D-051 and records their exact list in the change or the absence log issue
- **AND** Ignacio can revert any of them later.

