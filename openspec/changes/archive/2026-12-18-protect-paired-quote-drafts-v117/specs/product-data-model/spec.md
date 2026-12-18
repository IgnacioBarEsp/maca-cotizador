## ADDED Requirements

### Requirement: Protect the private v1.17 options on one quote record

The dictionary SHALL permit a bounded private draft field for a complete proposal. The isolated workshop service SHALL check the owner, record identifier, state and agreement between both the private value and its active projection before committing. The service SHALL retain existing revision and authorization checks.

#### Scenario: Check the draft envelope
- **WHEN** a device attempts a write with another workshop or proposal, unsupported data, divergent projected amounts or an excessive byte length
- **THEN** the write fails without replacing a valid record.

#### Scenario: Preserve protected edits
- **WHEN** an offline operation is replayed or a second device submits a conflicting edit
- **THEN** a replay does not duplicate the proposal and the conflict cannot replace the complete newer proposal.

#### Scenario: Respect retention and recovery
- **WHEN** a private copy is restored in the authorized workshop or retention anonymizes the quote
- **THEN** authorized recovery preserves complete options, anonymization removes the private field, and a later update cannot reintroduce it.
