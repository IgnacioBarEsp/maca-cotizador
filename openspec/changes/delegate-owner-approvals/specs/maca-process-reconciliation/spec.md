## MODIFIED Requirements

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
