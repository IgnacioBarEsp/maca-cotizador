## ADDED Requirements

### Requirement: Encode and restore private v1.17 draft options as a unit

The domain SHALL encode a complete private proposal in a single bounded, versioned value. It SHALL refuse unsupported or incomplete states without altering the source. It SHALL NOT write records or transport a session identity.

#### Scenario: Restore both draft options
- **WHEN** one or two supported options are saved to memory and restored for the same workshop and proposal
- **THEN** the order, active option, row identities, sizes, amounts, pricing decisions, descriptions and private attachment references survive.

#### Scenario: Rebind the session
- **WHEN** a caller supplies a fresh session for the correct workshop and proposal
- **THEN** the restored draft uses that session, without any previous undo capability or session identifier, while a different workshop or proposal is refused.

#### Scenario: Reject a partial or inconsistent input
- **WHEN** either option is malformed or contains inconsistent amounts, duplicate identities, unrecognized fields or an unsupported version
- **THEN** no partial proposal is returned and prior data remains unchanged.

#### Scenario: Observe the byte limit
- **WHEN** serialized UTF-8 exceeds the existing JSON field limit
- **THEN** encoding and restoration fail without truncating either option or returning a successful save.
