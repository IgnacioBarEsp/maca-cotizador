## ADDED Requirements

### Requirement: Manage web workshop orders from the agenda

The workshop SHALL present a date-based agenda of the signed-in workshop's orders, let a florist process an order and protect its balance through handover. In the approved v1.17 web workshop only, the week filter SHALL run from the workshop's current day through the following six days, and a new payment SHALL NOT exceed the reviewed amount due. These two variant rules supersede the calendar-week and confirmed overpayment options of the earlier screens. An excess received during synchronization SHALL remain visible as credit.

#### Scenario: Find a booking

- **WHEN** a florist selects a date or searches for a folio
- **THEN** the agenda opens the matching order with its agreed bouquet, delivery and balance

#### Scenario: Collect and reverse money

- **WHEN** the florist records a payment and confirms its reversal
- **THEN** the balance accounts for the original and inverse movements without double collection

#### Scenario: Prepare and hand over

- **WHEN** a florist prepares an order and completes pickup or delivery
- **THEN** the application validates the current state, required delivery details and settlement before recording completion

#### Scenario: Check the customer receipt

- **WHEN** a florist requests a receipt
- **THEN** the receipt shows the correct order and financial summary without internal costs or unrelated private information
