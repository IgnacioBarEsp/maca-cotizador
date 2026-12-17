## ADDED Requirements

### Requirement: Public catalog preview contract example

The local contract example SHALL bind confirmation to an exact public catalog preview and current revision and check permissions again for every promotion or rollback.

#### Scenario: Restrict the catalog to public content
- **WHEN** a nonempty ordered candidate is previewed
- **THEN** only permitted public fields are projected in order and empty, duplicate or private entries are rejected

#### Scenario: Verify current price and media authorization
- **WHEN** a candidate contains stale or unauthorized prices, withdrawn images or invalid GLB references
- **THEN** the complete candidate is rejected before promotion

#### Scenario: Confirm and roll back against the live revision
- **WHEN** the candidate or current revision differs from the one previewed
- **THEN** confirmation fails without changing the prior revision
- **AND** rollback creates a new revision only if all resources are still authorized
