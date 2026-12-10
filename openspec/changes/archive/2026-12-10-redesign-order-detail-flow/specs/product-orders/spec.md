## MODIFIED Requirements

### Requirement: In-place order detail and actions

The app SHALL identify an order by its saved bouquet title, client, folio, delivery information, state and derived balance. It SHALL show the catalog photo through the existing private channel when available. It SHALL position the scheduled time and pickup or delivery contact near the top, present three non-interactive progress steps for active and delivered orders, and keep the primary action in a stable footer. It SHALL show a positive balance explicitly and keep at most one editing panel open while preserving existing validation and storage.

#### Scenario: Identify an existing order
- **WHEN** an order opens and its catalog entry was renamed or is absent
- **THEN** the saved title, items, amounts and state remain readable and the existing photo fallback is used if needed.

#### Scenario: Choose how to deliver with an outstanding balance
- **WHEN** the florist opens the delivery sheet with a positive balance
- **THEN** it shows the amount due and offers collecting now, delivering with the outstanding balance, and returning to the order.
- **THEN** collecting opens the payment sheet without delivering the order.
- **THEN** only the explicit delivery action can record the delivery, subject to the existing receiver, relation, date and time requirements.

#### Scenario: Confirm a delivery
- **WHEN** the florist opens confirmation for a shipment
- **THEN** the delivery address remains visible with the applicable receiver, relation, date and time fields.
- **THEN** a pickup requires only the fields applicable to that pickup.
- **THEN** a known pickup contact prefills the editable receiver field, the current shop time appears in 12-hour format, and missing prerequisites are explained beside the delivery action.

#### Scenario: Orders are paused while confirming delivery
- **WHEN** the order capability is paused with the delivery sheet open
- **THEN** the sheet explains the pause and keeps Back available except during a write.

#### Scenario: The balance changes while collecting from delivery
- **WHEN** the balance changes while the payment sheet is open from delivery
- **THEN** the untouched proposal follows the positive balance, or becomes empty if the order is settled.
- **THEN** an edited amount remains intact and requires review against the updated balance before saving, including deliberate overpayments.

#### Scenario: Review payments on a settled order
- **WHEN** the balance is zero or negative
- **THEN** the detail opens payment history through «Ver pagos», with applicable reversals and a separate action to record an additional payment.

#### Scenario: Complete or leave a write
- **WHEN** a payment, state change, delivery or cancellation is saving
- **THEN** Back and other editing actions neither close the active panel nor create another write.
- **THEN** an unsuccessful write keeps the inputs for retry.

#### Scenario: Save a payment
- **WHEN** a new payment is saved successfully
- **THEN** the payment sheet closes and the displayed balance updates, returning to delivery confirmation if opened from there.

#### Scenario: Review a longer history
- **WHEN** an order contains more than four movements
- **THEN** the three most recent movements are shown and one action reveals the full list in place.

#### Scenario: Reach existing order tools
- **WHEN** the florist uses the order detail
- **THEN** the receipt, agenda, recipe and applicable payment and state actions are reachable, with cancellation at the end of the content.

### Requirement: Single-screen in-place order conversion and counter sale

The app SHALL render quote conversion and counter sale on a single screen without multi-step headers, eyebrows, step ribbons, segmented tabs, or boxed amount panels. Quote conversion SHALL show «Apartar el pedido» with the bouquet and assigned client name immediately below. The counter-sale title SHALL name the bouquet. Each applicable datum (delivery date and time, modality, shift, address and shipping, receiver, card message, deposit and payment method, or continue-without-deposit reason) SHALL expand in place with at most one editing section open at a time. Options for modality, shift, zone, and payment method SHALL use ink-check rows, and the primary confirmation action SHALL appear as text.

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
