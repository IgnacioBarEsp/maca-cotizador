## MODIFIED Requirements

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
