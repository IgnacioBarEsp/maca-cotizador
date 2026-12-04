## ADDED Requirements

### Requirement: In-place order detail and actions

The app SHALL use the saved bouquet title, client and folio, delivery information, state, and derived balance to identify an order. It SHALL show the catalog bouquet photo when available through the existing private channel. The app SHALL keep at most one editing panel open within the detail for payment, advance, delivery, cancellation, and state correction, and SHALL preserve existing validation and storage for these actions.

#### Scenario: Identify an existing order
- **WHEN** an order opens and its catalog entry was renamed or is absent
- **THEN** the saved order title, items, amounts, and state remain readable and any unavailable catalog photo is replaced by the existing visual fallback.

#### Scenario: Confirm a delivery
- **WHEN** a florist opens the delivery confirmation for a shipment
- **THEN** the delivery address remains visible with the existing receiver, relation, date and time fields.
- **THEN** a pickup continues to require only the fields already applicable to that pickup.

#### Scenario: Complete or leave a write
- **WHEN** a payment, state change, delivery, or cancellation is saving
- **THEN** Back and other editing actions do not close the active panel or create another write.
- **THEN** an unsuccessful write keeps the inputs available for retry.

#### Scenario: Review a longer history
- **WHEN** an order contains more than four movements
- **THEN** the three most recent movements are shown and a single action reveals the full list in place.

#### Scenario: Reach existing order tools
- **WHEN** the florist uses the order detail
- **THEN** the receipt, agenda, recipe, and applicable payment and state actions are reachable.
