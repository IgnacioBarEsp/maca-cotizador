## ADDED Requirements

### Requirement: Single-screen in-place order conversion and counter sale

The app SHALL render quote conversion and counter sale on a single screen titled with the bouquet and client name (when assigned) without multi-step headers, eyebrows, step ribbons, segmented tabs, or boxed amount panels. Each applicable datum (delivery date and time, modality, shift, address and shipping, receiver, card message, deposit and payment method, or continue-without-deposit reason) SHALL expand in place with at most one editing section open at a time. Options for modality, shift, zone, and payment method SHALL use ink-check rows, and the primary confirmation action SHALL appear as text.

#### Scenario: Convert an accepted quote or record a counter sale on one screen
- **WHEN** the florist opens «Convertir en pedido» on an accepted quote or «Venta en tienda»
- **THEN** all applicable order fields and the confirmation action («Confirmar pedido» or «Guardar venta») appear on a single screen without step navigation or «Continuar»
- **THEN** delivery shifts, address, zone, shipping cost, and recipient phone are hidden when «Recoger en tienda» is selected, and the card message input is hidden when card inclusion is off.

#### Scenario: Collapse delivery summary while editing deposit
- **WHEN** the florist opens the deposit section to enter an amount and choose a payment method
- **THEN** the delivery fields collapse into a single interactive summary row so the screen stays within 12 visible elements while preserving entered delivery values
- **THEN** tapping the summary row returns to editing delivery without losing the entered deposit.

#### Scenario: Clear hidden fields and enforce validations on save
- **WHEN** the florist switches from «A domicilio» (after entering address or recipient phone) to «Recoger en tienda», or turns off the card toggle, and confirms the order
- **THEN** the saved order clears inapplicable delivery fields, shipping cost, recipient phone, and disabled card message while preserving all existing date, shift, address, deposit, and override-reason validations.

#### Scenario: Protect against double submission and Back during save
- **WHEN** an order conversion or counter sale write is in progress
- **THEN** Back navigation and repeated confirmation taps are ignored, and an unsuccessful write keeps all entered inputs intact for retry.
