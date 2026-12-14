## ADDED Requirements

### Requirement: Work done without an account can go to the account

When a phone without an account holds unsent work and the florist signs in, the app SHALL offer to take it to her account. Clients, quotes, orders, payments and queued photos SHALL travel as the newly linked device, each change once, with order folios of that device. Price and catalog changes SHALL stay out and the window SHALL name them. A cut at any write SHALL leave the phone as it was or finish from the copy, and a retry SHALL NOT send any change twice.

#### Scenario: She takes her work to her account

- **WHEN** a phone without an account holds 1 unsent client and she chooses «Llevarlo a mi cuenta»
- **THEN** the phone links once, the client is sent once as the new device, and the account's own clients stay next to it.

#### Scenario: Prices stay out

- **WHEN** the phone also holds a price change
- **THEN** the window says «No pasa a tu cuenta: 1 cambio de precios; tu cuenta conserva sus precios.» and that change is not sent.

#### Scenario: The network is cut in the middle

- **WHEN** the app stops at any write while taking the work to the account and opens again
- **THEN** either every carried change is in the outbox exactly once as the new device, or the phone still holds all its work without an account.

#### Scenario: She tries again

- **WHEN** she chooses «Llevarlo a mi cuenta» again after a lost answer
- **THEN** no change is added twice and each order keeps the folio it got the first time.
