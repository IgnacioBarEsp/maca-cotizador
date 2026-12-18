## ADDED Requirements

### Requirement: Choose when workshop stock is discounted on the web

The workshop SHALL let a florist with catalog rights open Ajustes del taller from Más and choose when supplies are discounted, Al entregar, Al marcar listo or Manual, with the explanation of each mode, in the order and wording of v1.17.

#### Scenario: Open the screen

- **WHEN** a florist chooses Ajustes del taller in Más
- **THEN** the screen shows the current discount mode with its explanation and the order-follow-up fields confirmed by v1.17, with the saved values

#### Scenario: Change the mode

- **WHEN** the florist saves a different discount mode
- **THEN** the new mode applies from the time it was saved and discounts recorded before keep their mode

#### Scenario: Another device saved first

- **WHEN** another device saved the stock record after it was read
- **THEN** the screen reads the newer version and applies only the chosen mode without losing the other change

### Requirement: Manage workshop people on the web

The workshop SHALL show Personas del taller and its pending-request count only to an administrator, and SHALL let her approve, reject, change permissions and remove access through the existing account operations, never on her own account.

#### Scenario: Open as an administrator

- **WHEN** an administrator chooses Personas del taller in Más
- **THEN** people waiting for approval appear first with their request date and an unconfirmed-email warning when it applies, followed by each member with her permissions line

#### Scenario: Count pending requests

- **WHEN** requests are waiting
- **THEN** the Personas del taller row in Más shows how many to an administrator and no other account sees the row or the count

#### Scenario: Approve a request

- **WHEN** the administrator approves a waiting person
- **THEN** she joins as a collaborator with the permissions chosen in the sheet, which start with none

#### Scenario: Reject or remove

- **WHEN** the administrator chooses Rechazar or Quitar acceso
- **THEN** a confirmation states what happens and nothing changes unless she confirms

#### Scenario: Protect the last administrator

- **WHEN** a change would remove or demote the last administrator
- **THEN** the server refuses it, the screen shows its message and the role stays

#### Scenario: Another device decided first

- **WHEN** the person was already approved, rejected or removed from another device
- **THEN** the screen shows that she is no longer there and reloads the list without applying anything

#### Scenario: A collaborator calls the operations

- **WHEN** an account without the administrator role requests the people list or any account action
- **THEN** the server refuses it and no personal data of other accounts is returned

#### Scenario: The session is revoked

- **WHEN** the session is revoked during a save
- **THEN** nothing is written and the choices stay on screen
