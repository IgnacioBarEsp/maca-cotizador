## ADDED Requirements

### Requirement: Saved order delivery changes

The workshop SHALL allow a person with order permission to edit delivery on an active order, applying current delivery rules, recording the change, and preserving the original quote, recipe, agreed charges, recorded payments, and balance.

#### Scenario: Save a new delivery date

- **WHEN** a permitted editor changes the delivery date on the active order revision
- **THEN** the same folio has the new date in Agenda and Purchases, keeps its agreed amounts and payment history, and has a delivery change in its history

#### Scenario: Conflict or missing permission

- **WHEN** an editor tries to save after the order revision changed, after switching workshops, or without order permission
- **THEN** the service rejects the edit without changing the order, and the original scope may review and retry after a revision conflict

#### Scenario: Pickup replacing an active trip

- **WHEN** a permitted editor changes an order that is en route to pickup
- **THEN** the order is ready for pickup, the in-progress delivery details are cleared, and the history records the correction
