## ADDED Requirements

### Requirement: The saving indicator never claims what is not true

The saving indicator SHALL say «Guardado» only when the account holds every change, SHALL say «Sin conexión», with how many changes are only on the phone, whenever there is no network, and SHALL say «N por resolver» counting the same rows that «Guardado y avisos» shows.

#### Scenario: No network and nothing waiting

- **WHEN** the phone is linked, has no pending change and loses the network
- **THEN** the indicator says «Sin conexión» and never «Guardado».

#### Scenario: Copies to capture again

- **WHEN** one rejected change and two copies left by a restore are shown in «Guardado y avisos»
- **THEN** the indicator says «3 por resolver».

### Requirement: A cancelled order owes nothing and takes no new payment

A cancelled order SHALL show what was paid and the agreement chosen when cancelling, SHALL NOT offer to collect or deliver, and the app SHALL refuse a new payment for it while still allowing an earlier payment to be reversed.

#### Scenario: Paying a cancelled order

- **WHEN** a payment is saved for an order whose state is cancelled
- **THEN** the app refuses it with «El pedido está cancelado» and stores nothing.

#### Scenario: Reversing after cancelling

- **WHEN** the florist reverses a payment of a cancelled order
- **THEN** the reversal is stored and the original stays in the history.

### Requirement: A saved payment says how much and what is left

After a payment is saved, the order SHALL show «Pago de $X anotado · Saldo $Y» from the balance recomputed on the same screen, and every amount, also in an editable field once it loses focus, SHALL read in one format such as `$1,040.00`.

#### Scenario: Settling the balance

- **WHEN** the florist saves «Liquidar restante» for $480.00 on an order with $40.00 paid of $520.00
- **THEN** the order says «Pago de $480.00 anotado · Saldo $0.00» and offers no further charge.
