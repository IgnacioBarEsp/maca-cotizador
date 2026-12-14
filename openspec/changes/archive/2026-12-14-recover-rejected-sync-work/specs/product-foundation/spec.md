## ADDED Requirements

### Requirement: Rejected and restore-lost work stays visible and recoverable

The app SHALL show every change the server rejected with the details needed to find it, and SHALL list each record that a server restore removed from the account with the data that only exists in that local copy. A restore-lost row SHALL offer to delete the local copy only after a pull has reached its last page since the new epoch, and every removal SHALL offer «Deshacer» until the florist leaves the screen.

#### Scenario: A rejected order change names its order

- **WHEN** the server rejects a change to an order
- **THEN** the notice names the order by its folio, for example «Pedido D1-0007 …».

#### Scenario: A record lost in a server restore

- **WHEN** a pull with a new epoch leaves a pending record the account no longer has, and a later pull reaches its last page
- **THEN** «Se perdió al restaurar tu cuenta» lists it with its data, «Solo está en este teléfono.» and «Borrar …» with «Deshacer».

#### Scenario: The account was not read yet after the restore

- **WHEN** the restore-lost list is shown before a complete pull
- **THEN** the row says that the account still has to be checked and offers no delete action.

#### Scenario: The account has another version

- **WHEN** a restore-lost record also exists in the account
- **THEN** the row points to the screen that holds it and offers «Quitar la copia de …» instead of «Borrar …».

### Requirement: Switching account keeps unsent work

When another account signs in on a phone that holds unsent work, the app SHALL write and re-read a copy of the leaving account's pending changes, records, photos, conflicts and restore-lost list in a separate aside slot before it clears the local database, and SHALL resume an interrupted switch from its mark when the app opens. Before the new account is verified, the app SHALL show only counts and a masked email of the leaving account.

#### Scenario: The switch is interrupted at any write

- **WHEN** the switch is cut at any write and the app reopens
- **THEN** either nothing changed, or the phone belongs to the new account and the leaving account's work is complete in the aside slot.

#### Scenario: The copy is incomplete

- **WHEN** the re-read copy lacks a pending change
- **THEN** the app shows «No pude apartar lo que no se envió. No se borró nada: vuelve a intentarlo.» and clears nothing.

#### Scenario: The owner account comes back

- **WHEN** the account whose work is aside signs in again
- **THEN** its work returns once as its own device, changes already rejected return as rejected and are not resent, and the aside entry is removed only after the queue is restored.

### Requirement: Revocation clears the right scope

A phone that receives `device_revoked` without a scope SHALL clear all its local data, aside work of every account included. When the response carries `revoked: 'account'`, the phone SHALL clear only the signed-in account's records, pending changes and restore-lost list, and SHALL keep other accounts' aside work.

#### Scenario: The device is revoked

- **WHEN** the server answers `device_revoked` without `revoked`
- **THEN** local records, pending changes and every aside slot are empty.

#### Scenario: Only the account leaves the allowlist

- **WHEN** the server answers `device_revoked` with `revoked: 'account'`
- **THEN** the signed-in account's data is cleared, other accounts' aside work is kept, and the florist reads «Tu cuenta ya no tiene acceso a MACA y se borró lo suyo de este teléfono.».
