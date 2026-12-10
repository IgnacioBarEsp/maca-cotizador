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
