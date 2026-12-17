## ADDED Requirements

### Requirement: Review private seed inputs by source

The operator SHALL review a workshop-scoped batch before applying it. Each row SHALL have an opaque source identity. Costs SHALL retain their unit and provenance in the private input. Missing prices SHALL remain distinct from explicit zero.

#### Scenario: Review pending and zero prices
- **WHEN** one purchase has no price and another has a verified zero
- **THEN** the review identifies the pending source and preserves the verified zero.

#### Scenario: Resolve recipe sources conservatively
- **WHEN** an alias is ambiguous, a dependency is missing or a purchase belongs to a different material
- **THEN** the affected recipe is reported for review and cannot be created as complete.

#### Scenario: Refuse unapproved photos
- **WHEN** a photo lacks authorization or fails format or size validation
- **THEN** the operator cannot attach it to the record.

### Requirement: Resume an isolated catalog seed

The import SHALL verify the approved batch and the authorized target, create materials before dependent recipes, and reconcile retries by source without replacing edits.

#### Scenario: Reject an unapproved target
- **WHEN** the target workshop, epoch, approval or administrator authorization does not match
- **THEN** no catalog row is written for that attempt.

#### Scenario: Resume after interruption and rename
- **WHEN** a response is lost after a material is created and the workshop renames or reprices it
- **THEN** a retry preserves the edited material and links the recipe to its original ID.

#### Scenario: Race and repeat identical sources
- **WHEN** the same source is applied concurrently or repeated
- **THEN** there is one record and one key per authorized photo and the repeat is identifiable.

#### Scenario: Conflicting content
- **WHEN** different source content claims an existing identity
- **THEN** the conflict is reported without mutating the original record.

#### Scenario: Reconcile a restored seed
- **WHEN** the laboratory restores a backup and reviews the batch again
- **THEN** the restored identities, purchases and recipe references are preserved and missing work can resume without duplicating records.
