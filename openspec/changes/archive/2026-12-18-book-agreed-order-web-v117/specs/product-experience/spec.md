## ADDED Requirements

### Requirement: Book an agreed bouquet from the workshop web application

The workshop SHALL book the agreed option with delivery information and any initial payment exactly once.

#### Scenario: Recover the chosen bouquet

- **WHEN** a florist begins booking after accepting one of two options
- **THEN** the agreed option and quoted cents are used even if the other option was last viewed

#### Scenario: Arrange collection or delivery

- **WHEN** the florist chooses collection or shipping and confirms the order
- **THEN** the workshop checks the appropriate date, time, recipient, delivery details, fee and exceptions before showing the recorded order

#### Scenario: Record an advance

- **WHEN** an initial payment is entered
- **THEN** it is saved together with the order, reflected in the balance and reversible with an auditable movement

#### Scenario: Protect the agreement and folio

- **WHEN** a booking is repeated, the selected option or amount is stale, or a foreign reservation is presented
- **THEN** the server prevents a duplicate or mismatched order and preserves the existing folio and payments
