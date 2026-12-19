## ADDED Requirements

### Requirement: Show workshop settings on the web

The workshop SHALL open Ajustes del taller from Más with the v1.17 sections in order: Apariencia, Acceso, Datos del taller, Compras and the rows for Reglas y precios and Preferencias, showing Acceso and Datos del taller only to an administrator. The screen SHALL show the Reglas y precios row to every account: an administrator or a collaborator with catalog rights («Editar catálogo, precios y reglas») SHALL be able to edit it, and the rest SHALL see it in read-only mode.

#### Scenario: Open as an administrator

- **WHEN** an administrator chooses Ajustes del taller in Más
- **THEN** the screen shows Apariencia, Acceso, Datos del taller with the count of each list, Compras and the two rows, with the saved values

#### Scenario: Open as a collaborator

- **WHEN** a collaborator chooses Ajustes del taller
- **THEN** the screen shows Apariencia, Compras, Reglas y precios and Preferencias, and neither Acceso nor Datos del taller

#### Scenario: Open Reglas y precios with catalog rights

- **WHEN** an administrator or a collaborator with catalog rights opens Reglas y precios
- **THEN** she can edit the rules and prices (#549)

#### Scenario: Open Reglas y precios without catalog rights

- **WHEN** a collaborator without catalog rights opens Reglas y precios
- **THEN** she sees the rules and prices in read-only mode

#### Scenario: Allow entry without an account

- **WHEN** an administrator turns on Permitir entrar sin cuenta
- **THEN** only this browser offers entry without an account, in a separate local space, and only when the deployment already allows it

### Requirement: Choose when workshop stock is discounted on the web

Ajustes del taller SHALL let a florist with catalog rights choose Descontar flores e insumos as Al entregar, Al marcar listo or Manual with the help text of each mode, and a new mode SHALL apply only from the time it is saved.

#### Scenario: Change the mode

- **WHEN** the florist saves a different discount mode
- **THEN** the new mode applies from the time it was saved and discounts recorded before keep their mode

#### Scenario: Another device saved first

- **WHEN** another device saved the stock record after it was read
- **THEN** the screen reads the newer version and applies only the chosen mode without losing the other change

#### Scenario: No catalog rights

- **WHEN** a collaborator without catalog rights opens the section
- **THEN** she sees the current mode and cannot save it

### Requirement: Clear and restore workshop lists in batches

Datos del taller SHALL let an administrator move every active bouquet, supply or client to the Papelera as one batch after typing BORRAR, and restore the last batch of that list after typing RECUPERAR, keeping orders, payments and quotes.

#### Scenario: Clear a list

- **WHEN** the administrator confirms Borrar todos los ramos after typing BORRAR
- **THEN** every active bouquet gets the same bin time and batch id, the confirmation showed the count now and after and the effect on Mi página, and orders, payments and quotes keep their references

#### Scenario: Restore the previous list

- **WHEN** the administrator on the phone that cleared the batch confirms Recuperar lista anterior after typing RECUPERAR
- **THEN** the records of the last batch that are still in the Papelera return to the list and records restored or binned separately are left as they are

#### Scenario: Another phone does not offer to restore that batch

- **WHEN** another phone opens the list after the batch was cleared on a different phone
- **THEN** it does not offer Recuperar lista anterior for that batch, because the last batch lives only in the local metadata of the phone that did the action

#### Scenario: A collaborator tries a batch

- **WHEN** an account without the administrator role sends a batch restore
- **THEN** the server refuses every write and nothing returns to the list

#### Scenario: Part of the batch fails

- **WHEN** the server refuses some writes of a batch
- **THEN** the sheet states how many remain and repeating the action does not duplicate any record

### Requirement: Manage workshop people on the web

The workshop SHALL show Personas del taller only to an administrator, in the groups Por aprobar, Con acceso and Sin acceso, and SHALL let her approve, reject, change permissions, remove and give back access through account operations the server checks, never on her own account.

#### Scenario: Open as an administrator

- **WHEN** an administrator chooses Personas del taller in Más
- **THEN** the screen lists Por aprobar, Con acceso and Sin acceso, each row with the name, the email and Solicitud, the permissions or Sin acceso

#### Scenario: Open as a collaborator

- **WHEN** a collaborator reaches Personas del taller
- **THEN** the screen shows Mi cuenta and no other account's data

#### Scenario: Approve a request

- **WHEN** the administrator chooses Aprobar acceso
- **THEN** the person joins with the switches chosen in her detail, which start off, and a toast says Permisos guardados with her name

#### Scenario: Remove and give back access

- **WHEN** the administrator confirms Quitar acceso and later chooses Devolver acceso
- **THEN** the person moves to Sin acceso without losing quotes, clients or orders, and then returns to Con acceso with her previous permissions

#### Scenario: Forget a removed account after 90 days

- **WHEN** an account has been in Sin acceso for 90 days without getting access back
- **THEN** the daily retention deletes it with its name and email and it can no longer be given back access

#### Scenario: Reject a request

- **WHEN** the administrator confirms Rechazar solicitud
- **THEN** the request is forgotten, does not appear in Sin acceso, and the confirmation does not offer to give back access

#### Scenario: Protect the last administrator

- **WHEN** a change would remove or demote the last administrator
- **THEN** the server refuses it, the screen shows its message and the role stays

#### Scenario: Another device decided first

- **WHEN** the person was already approved, rejected, removed or given back access from another device
- **THEN** the screen shows that the state changed and reloads the list without applying anything

#### Scenario: A collaborator calls the operations

- **WHEN** an account without the administrator role requests the people list or any account action
- **THEN** the server refuses it and no personal data of other accounts is returned
