## ADDED Requirements

### Requirement: Rejected payments wait for review with their details

A payment the server rejects as invalid SHALL wait in «Pagos por revisar» with its amount, date and payment method, and its notice SHALL name them. A payment rejected for a future date SHALL be recorded again with the day it was received. Before a rejected payment or order is captured again, the app SHALL warn, without blocking, when the account already has one with the same amount, day and method, or the same description, delivery day and total.

#### Scenario: An invalid payment is rejected

- **WHEN** the server rejects a payment as invalid
- **THEN** «Pagos por revisar» shows it with amount, date and method, for example «Pago de $350.00, del 8 de diciembre, en efectivo.».

#### Scenario: A payment with a future date

- **WHEN** the florist corrects a payment rejected for its future date
- **THEN** the review asks for the day it was received and records the payment with that day.

#### Scenario: A similar payment already exists

- **WHEN** the account has a payment with the same amount, day and method
- **THEN** the review shows «Ya hay un pago igual en …» and still allows recording it.

#### Scenario: A rejected reversal

- **WHEN** the server rejects a payment reversal
- **THEN** the notice says the reversal was not applied and only claims that the original payment still counts when the account has it.
