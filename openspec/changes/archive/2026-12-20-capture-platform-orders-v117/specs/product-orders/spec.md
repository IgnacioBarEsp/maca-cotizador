## MODIFIED Requirements

### Requirement: External platform orders

The v1.17 workshop SHALL let a person with order permission capture a platform order manually, without a quote or deposit, and SHALL save the platform reference, confirmed recipe, agreed amounts, delivery and card message under its internal order folio.

#### Scenario: Capturing an approved platform order

- **WHEN** a permitted florist completes the platform amount, recipe, buyer, reference and delivery
- **THEN** the same order appears confirmed in Agenda and supplies, with no associated quote and no recorded payment

#### Scenario: Active platform reference has priority

- **WHEN** the normalized reference matches an active platform order in the same workshop, even if another order has a matching buyer, day and amount
- **THEN** the active platform order is shown and a second active order cannot be written with that reference

#### Scenario: Review a possible duplicate

- **WHEN** only buyer, day and amount match an active order
- **THEN** the workshop offers the existing order or asks for confirmation before saving a distinct reference

#### Scenario: Retry after a missing acknowledgement

- **WHEN** the same request is retried after its order was already committed
- **THEN** the service acknowledges the original order without producing another recipe, folio or payment

#### Scenario: Optional platform reference and possible duplicate

- **WHEN** the workshop opens platform orders registered under the prior rules for platform references
- **THEN** they remain readable and their recorded references are preserved, while new captures require a reference and enforce the active workshop rules above
