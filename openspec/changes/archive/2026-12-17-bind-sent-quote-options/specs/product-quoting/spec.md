## ADDED Requirements

### Requirement: Sent quote option identity and reserved folios

The shared domain SHALL resolve an accepted option from its immutable workshop, proposal, version, option and variant keys and model a non-reusable folio reservation independently of viewing and payment.

#### Scenario: Select an option from a sent version
- **WHEN** the accepted option differs from the one viewed
- **THEN** only the matching sent option and price are returned
- **AND** stale, foreign or conflicting decisions are rejected

#### Scenario: Copy a proposal without carrying a decision
- **WHEN** an accepted proposal is copied
- **THEN** the copy uses a fresh proposal and version without an acceptance or a reservation
- **AND** invalid or duplicate option identities are rejected

#### Scenario: Replay and reverse a reservation
- **WHEN** a device retries the same reservation in a workshop and later links the accepted version to an order
- **THEN** exactly one folio is bound and competing reservations or links are rejected
- **AND** voiding the reservation retains its history and prevents reuse
