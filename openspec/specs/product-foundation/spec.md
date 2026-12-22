# product-foundation Specification

## Purpose
Gobernar la base común del producto: la misma validación del diccionario en la app y en el Worker, los ajustes sembrados por el servidor, las páginas de pull acotadas, la app cifrada, bloqueada y vinculada solo a cuentas autorizadas, y el CI de producto como condición para fusionar.
## Requirements
### Requirement: Shared dictionary validation

The app and the Worker SHALL validate records with the same dictionary code. The Worker SHALL reject as invalid an operation whose resulting record breaks the dictionary, changes an immutable field, exceeds a size limit or targets an entity that a device cannot create or delete.

#### Scenario: An immutable field changes

- **WHEN** a device sends an update that changes the `createdBy` of a material
- **THEN** the Worker rejects it as invalid and the record keeps its author.

#### Scenario: A device tries to delete the settings

- **WHEN** a device sends a delete of `setting/global`
- **THEN** the Worker rejects it and the settings remain.

### Requirement: Seeded settings

A server database migration SHALL create `setting/global` with the factors and rules preloaded from the published policies of MACA, authored by `sistema`.

#### Scenario: A fresh database

- **WHEN** a device links to a fresh database and pulls
- **THEN** it receives the global settings with the base factor 2.6.

### Requirement: Bounded pull pages

A pull page SHALL contain at most 500 records and at most 256 KB of record fields counted in UTF-8 bytes, whichever comes first, and SHALL pass the stored field text without parsing it again.

#### Scenario: Large records

- **WHEN** the server holds records of about 14 KB in UTF-8, with accented text, that add up to more than 256 KB
- **THEN** each pull page stays under 256 KB in UTF-8 bytes and the device receives every record across pages.

### Requirement: Encrypted, locked and linked app

The app SHALL store its data encrypted (SQLCipher on Android, IndexedDB encrypted with AES-GCM on the web), SHALL offer «Máxima seguridad» in «Avisos», off by default, on the app without the workshop web flags (the connected web app has its own PIN lock, in `product-experience`), and SHALL link a device only for an allowlisted account, receiving the user's `uid` for authorship. With «Máxima seguridad» on, the app SHALL open only after PIN, biometrics or passphrase and SHALL lock again after five minutes away from the app (and on the web also after five minutes without input) without discarding the open screen. With it off, the app SHALL open without asking and SHALL NOT lock for inactivity. Turning the option on or off SHALL NOT delete or lose local data, and a device that already had a passphrase or a phone lock before this option SHALL keep it on until it is turned off with the current passphrase or the phone lock.

#### Scenario: A non-allowlisted account

- **WHEN** an account outside the allowlist tries to link a device
- **THEN** the link is refused and no device is created.

#### Scenario: A new browser opens straight away

- **WHEN** MACA opens for the first time in a browser
- **THEN** it opens without a passphrase, the data is encrypted with a key kept in that browser, and it does not lock after five minutes without input.

#### Scenario: Turning «Máxima seguridad» on

- **WHEN** the florist turns the option on and writes a valid new passphrase twice
- **THEN** the same data key is wrapped by the passphrase, the browser no longer keeps it bare, the next opening asks for the passphrase and five minutes without input lock the app, and every record is still readable.

#### Scenario: Turning «Máxima seguridad» off

- **WHEN** the florist turns the option off and writes the current passphrase
- **THEN** the data key returns to the browser, the app opens without a passphrase from then on and no record is lost; a wrong passphrase changes nothing.

#### Scenario: A device that already had a passphrase

- **WHEN** a browser that had a passphrase before this option, or a phone that already had MACA, opens the new version
- **THEN** «Máxima seguridad» is on and the passphrase or the phone lock is asked as before.

### Requirement: Product CI

Every pull request that touches `product/` SHALL run the type check and the tests of the shared code, the server and the app, and the web export. The owner SHALL merge such a pull request only after its three product jobs pass in that pull request; a failing, skipped or missing job SHALL keep it open (D-043).

#### Scenario: A failing test

- **WHEN** a product test fails in a pull request
- **THEN** the product workflow fails and the pull request stays open until a new run passes.

### Requirement: Local writes respect the session data scope

The local synchronization engine SHALL reject writes on the revoked engine instance, including writes already queued when it receives `device_revoked`, and SHALL clear local records and pending operations. The quote editor SHALL tie its writer to the data scope in which it opened and SHALL discard obsolete saves without publishing a save error to the replacement session.

#### Scenario: Revocation while a local write is queued

- **WHEN** a linked engine receives `device_revoked` while a local write is queued
- **THEN** it rejects that write and the local records and pending operations are empty after revocation.

#### Scenario: The editor remains in its data scope

- **WHEN** the editor is re-rendered or the same session locks and unlocks while a save is pending
- **THEN** the valid write persists in its original data scope.

#### Scenario: A persisted revocation is already known

- **WHEN** a linked engine opens local data marked as revoked
- **THEN** the engine rejects local mutations before it makes a network request.

#### Scenario: An expired credential is renewed

- **WHEN** the credential of the same device is renewed while a valid write is pending
- **THEN** the engine keeps the write in the same queue and future syncs use the renewed credential.

### Requirement: Compatible promotional quote references

The shared dictionary SHALL accept optional boolean `isPromo` and `selected` properties on quote reference entries while keeping backward compatibility with clients and records that omit them. The Worker SHALL reject reference mutations on sent quotes (`frozen_quote:references`).

#### Scenario: Promotional reference round-trip across devices
- **WHEN** a new client creates a draft with a promotional reference marker (`isPromo: true`) and syncs through the Worker to another device
- **THEN** the Worker persists and delivers the marker cleanly
- **AND** changing only the title of the draft preserves the selected reference. Once the quote is sent (`enviada`), any mutation of `references` is rejected as `frozen_quote:references`.

### Requirement: Encrypted daily backup

The Worker SHALL back up every D1 table once a day from a Workflow started by a cron trigger, reading each table in pages of at most 500 rows through its binding. Each page SHALL be stored in KV encrypted with AES-256-GCM under a random key of its own, wrapped with MACA's RSA-OAEP-256 public key, with the KV key as associated data. A manifest without personal data SHALL be written last, with the format, the backup id, the epoch, the cut sequence taken when the backup starts, the public key thumbprint and, per table, each chunk with its rows and SHA-256. The Worker SHALL keep only the 30 most recent complete daily backups. The first run of each month SHALL also write a monthly backup `mensual-AAAA-MM` with the same format and key, where every record has its personal fields removed and `anonymizedAt` set, and the Worker SHALL keep the 12 most recent complete monthly backups. The daily retention SHALL run before the backup in the same Workflow. Without a valid public key, the Worker SHALL NOT write any chunk and SHALL record the status `sin_llave`.

#### Scenario: A daily backup
- **WHEN** the daily backup runs with a public key configured
- **THEN** KV holds one encrypted chunk per page and a manifest, the status says `ok`
- **AND** no KV value holds a name, phone or text of the backed up rows.

#### Scenario: No public key
- **WHEN** the backup runs without `BACKUP_PUBLIC_JWK`
- **THEN** no chunk is written and the status says `sin_llave`.

#### Scenario: Retention
- **WHEN** a new backup completes and 31 complete backups exist
- **THEN** the oldest backup and every older incomplete backup are deleted.

#### Scenario: Monthly backup without personal data
- **WHEN** the first backup of a month completes with a public key configured
- **THEN** KV also holds the monthly backup of that month, whose decrypted records hold no personal field and carry `anonymizedAt`
- **AND** a second run in the same month does not write it again, and only the 12 most recent monthly backups are kept.

### Requirement: Restore into a new database with an epoch change

A restore script SHALL run on a computer with MACA's private key. It SHALL verify the SHA-256 and the authentication tag of every chunk, and SHALL refuse a backup without a manifest, a missing or altered chunk, or another key. The restore SQL SHALL stop before writing when the target database already has devices or business records. It SHALL load every row, re-apply each erasure log entry as a system deletion, rotate the epoch and set `restored_at_seq` to the backup cut. After a restore, no erased client SHALL come back, and every record confirmed after the cut SHALL stay on the devices as recovered instead of being lost silently.

#### Scenario: Restore drill with two devices
- **WHEN** two devices sync, the backup runs, one device erases a client and confirms a new record, the other keeps pending edits, and the database is restored from the backup
- **THEN** both devices receive `epoch_changed`
- **AND** the erased client stays deleted, the record confirmed after the cut is kept as recovered, and the pending edits are pushed again.

#### Scenario: Wrong key or altered chunk
- **WHEN** the script runs with another private key or with a chunk changed by one byte
- **THEN** it fails and writes no SQL.

#### Scenario: Live target database
- **WHEN** the restore SQL runs on a database that already has devices or business records
- **THEN** the guard aborts it before any row is deleted or loaded.

### Requirement: Bounded and rate-limited API requests
The Worker SHALL refuse a JSON body above the limit of its route (64 KB for `link` and `revoke`, 4 MB for `push`) with 413 `payload_too_large`, checking the declared length and the bytes read, before parsing it. When the rate limiting binding is configured, every `/api/v1/` request SHALL count against its client IP (an IPv6 address by its /64) before any D1 read and against its account after authentication, and SHALL answer 429 `rate_limited` when either is spent. A missing or failing limiter SHALL let the request continue. The limit bounds D1 reads and CPU; it does not protect the daily request quota.

#### Scenario: Oversized body without a credential
- **WHEN** a caller sends more than 64 KB to `POST /api/v1/link`, with or without a declared length
- **THEN** the Worker answers 413 `payload_too_large` and does not parse the body

#### Scenario: Spent IP
- **WHEN** an IP without a credential passes its requests per minute
- **THEN** the Worker answers 429 `rate_limited` without reading D1

#### Scenario: Client keeps its outbox
- **WHEN** the app receives 413 or 429 on a push
- **THEN** the pending operations stay in the outbox, the saving state shows them as pending, and a later sync sends each one once

#### Scenario: Photo queue meets the limit
- **WHEN** the server answers 429 to a photo upload
- **THEN** the app stops that pass and keeps that photo and the remaining ones queued

### Requirement: Diagnostics headers off by default
The Worker SHALL add the per-request D1 statement and retry headers only when `DIAGNOSTICS` is `1`.

#### Scenario: Production answer
- **WHEN** a linked device pulls from a Worker without `DIAGNOSTICS=1`
- **THEN** the response carries neither `x-d1-statements` nor `x-batch-retries`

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

### Requirement: Interrupted disconnection

When the app opens a store with no linked device, it SHALL delete the stored device credential and the cached shared images before starting the session. Photos kept in memory SHALL belong to one session and SHALL NOT be reused after the account is disconnected or changed.

#### Scenario: The app closes while it is being disconnected
- **WHEN** the account disconnects the phone and the app closes after deleting the local data and before deleting the credential
- **THEN** the next opening deletes the credential and the shared images
- **AND** the phone starts without an account.

#### Scenario: Forgetting the key on the web
- **WHEN** the florist chooses «Olvidé mi clave»
- **THEN** the app warns that unsent changes are deleted and «Cancelar» deletes nothing
- **AND** only after confirming are the encrypted database and its key deleted.

### Requirement: A restore-lost record can be hidden without erasing it

On a restore-lost row whose copy only exists on this phone, the app SHALL offer «Ya lo capturé» together with «Borrar …». Hiding SHALL keep the copy on the phone, SHALL offer «Deshacer» until the florist leaves the screen, and SHALL leave a line with how many rows are hidden and «Volver a mostrarlos». A later restore that loses the same record again SHALL show it again.

#### Scenario: The florist already captured a lost order

- **WHEN** she taps «Ya lo capturé» on «Pedido D1-0007» and leaves «Tu cuenta»
- **THEN** the row leaves the list, the copy stays on the phone, and the section says «Marcaste 1 registro como ya capturado; su copia sigue guardada en este teléfono.» with «Volver a mostrarlo».

#### Scenario: Every row is hidden

- **WHEN** every restore-lost row is hidden
- **THEN** the section stays with the hidden line and «Volver a mostrarlos», so nothing hidden is out of reach.

#### Scenario: The record is lost again

- **WHEN** another restore loses a record she had hidden
- **THEN** its row shows again.

### Requirement: Accounts are requested in the app and approved by an administrator

The app SHALL let a person create an account with name, email and password and ask for access. The server SHALL keep the request pending and SHALL NOT link any device of a pending account. An administrator SHALL see how many requests wait and SHALL approve or reject each one. Approving SHALL let the account link a device; rejecting SHALL forget the request. The server SHALL keep at most 20 pending requests and SHALL forget a request after 30 days.

#### Scenario: Someone with the link creates an account

- **WHEN** a new account asks for access and then tries to link a device before an administrator approves it
- **THEN** the server answers `not_allowed` with `account: 'pending'` and the app says the account still waits for approval.

#### Scenario: An administrator approves a request

- **WHEN** an administrator approves a pending account with a role and permissions
- **THEN** the account can link a device and writes only what its permissions allow.

### Requirement: Roles and permissions limit what an account changes

Each account SHALL be `admin` or `colaboradora`. An administrator SHALL change everything and manage people. A collaborator SHALL always quote and register clients, and SHALL change the catalog, prices and rules only with `catalogo`, and orders and payments only with `pedidos`. A change without permission SHALL be rejected with `sin_permiso` and the app SHALL say to ask an administrator in «Cuenta». Only the legacy entry point SHALL treat an allowlisted account without a role row as an administrator. The isolated workshop entry point SHALL require an allowlisted active account with an explicit valid role for access, including device linking and revocation.

#### Scenario: A collaborator without catalog permission edits a price

- **WHEN** a collaborator without `catalogo` pushes a change to a setting
- **THEN** the server rejects it with `sin_permiso` and nothing is saved.

### Requirement: The last administrator stays

The server SHALL NOT demote, remove or delete the last active administrator, even when two phones act at once.

#### Scenario: The only administrator tries to delete her account

- **WHEN** the only administrator asks to delete her account
- **THEN** the server answers with `account: 'last_admin'` and the app says to make someone else administrator first.

### Requirement: Signing out and deleting the account

«Cuenta» SHALL offer «Cerrar sesión», which keeps unsent work aside as an account switch does, and «Borrar mi cuenta», which asks for the password and a confirmation, makes the server forget the account and revoke its devices, clears that account's data on the phone and then deletes the sign-in. Removing a person's access SHALL revoke that person's devices.

#### Scenario: An administrator removes a helper

- **WHEN** an administrator removes a collaborator's access
- **THEN** the collaborator's phones receive `device_revoked` with `revoked: 'account'` on their next request.

### Requirement: Dedicated workshop access boundary

The isolated HTTP entry point SHALL bind one server-selected workshop to separate database and media resources. It SHALL reject unverified identities and shall never route by a client-selected workshop.

#### Scenario: Explicit membership and legacy compatibility
- **WHEN** an account is pending, has no active role or is not a member of the configured workshop
- **THEN** the isolated entry point cannot grant it a device or administrative access
- **AND** the legacy entry point retains its existing founder policy on separate resources

#### Scenario: Reject mismatched resources and recover
- **WHEN** either resource does not match the configured workshop or its binding cannot be verified
- **THEN** the isolated request fails without returning business data or issuing credentials
- **AND** matching bindings restore authorized access

#### Scenario: Separate two workshops and recheck revocations
- **WHEN** two workshops reuse business keys or a revoked device retries
- **THEN** each workshop sees only its own records and media and rejects the other credentials
- **AND** revocation prevents subsequent access and an implicit role cannot replace the last active administrator

### Requirement: Isolated installation and workshop recovery

Workshop preparation SHALL isolate installation identity, require matching backup resources and produce a read-only catalog plan per workshop and version.

#### Scenario: Distinct installation identities
- **WHEN** a workshop or its service origin changes in an isolated build
- **THEN** the application uses a different installation identity and incomplete settings fail closed
- **AND** existing production and QA identities remain unchanged

#### Scenario: Recover only into the original scope
- **WHEN** the operator rehearses an encrypted daily backup and restore
- **THEN** only matching resources and a fresh marked destination are accepted
- **AND** a damaged or misdirected recovery cannot overwrite an existing workshop

#### Scenario: Resume a private catalog plan
- **WHEN** an operator repeats preparation after an interruption or a lost acknowledgement
- **THEN** verified items are skipped by stable identity and unresolved or conflicting items block unsafe work
- **AND** planning writes no business data

### Requirement: Account and retention walkthrough coverage

The Edge walkthroughs SHALL exercise the current navigation to account and saving controls with synthetic data and verify isolation, undo and retention.

#### Scenario: Switch accounts without losing pending work

- **WHEN** the operator runs the account walkthrough on narrow screens and enlarged text
- **THEN** it verifies pending work, undo, privacy and account switching through the current routes

#### Scenario: Enforce retention on a linked browser

- **WHEN** the operator runs the device retention walkthrough in Edge
- **THEN** it verifies retention, disconnection and local erasure with encrypted browser storage

### Requirement: Worker valida y recupera catálogo, existencias y fotos v1.18 con idempotencia

El Worker SHALL seguir validando cada registro resultante con el diccionario compartido y los permisos por rol, y SHALL añadir la guarda de compatibilidad del contrato `sizes118` para modelos: si una actualización entrante de `model` omite `sizes118` en `variants` cuando el registro vigente tenía tamaños ocultos, SHALL recuperar el contrato previo antes de validar el resultado, mapeando referencias por base e `id`, podando referencias a variantes eliminadas, reanclando el portador a la primera variante y garantizando al menos un tamaño visible sin inventar receta ni tocar `sizeName`, `multiplier` o `recipe117`. La guarda SHALL respetar el valor entrante cuando trae `sizes118` explícito (incluida la lista vacía), SHALL rechazar el registro si el resultado sigue siendo inválido y SHALL aplicar el mismo criterio a un `create` coherente. Las escrituras de `setting/global.shelf117` y del modo de descuento SHALL seguir protegidas por revisión, permiso de catálogo, autor y muestras de alias; un mismo `opId` o un reintento no SHALL duplicar el ajuste ni el movimiento, y una revisión obsoleta SHALL devolver conflicto sin modificar el registro vigente.

#### Scenario: Recuperación de bandera tras escritor legado
- **WHEN** un modelo con base y variante ocultos recibe una actualización de `variants` reconstruida por el escritor v1.17 sin `sizes118`
- **THEN** el Worker devuelve el modelo aplicado conservando las referencias ocultas válidas, la misma receta, `sizeName` y multiplicadores, sin referencias duplicadas y con al menos un tamaño visible

#### Scenario: Desocultar explícito no se revierte
- **WHEN** un escritor v1.18 envía `variants` con `sizes118` y la lista de ocultos vacía
- **THEN** el Worker acepta la lista vacía como desocultar explícito y no reaplica el contrato anterior

#### Scenario: Conteo con revisión obsoleta o sin permiso
- **WHEN** una operación de `setting.shelf117` o de modo de descuento llega con revisión anterior o por una cuenta sin permiso de catálogo
- **THEN** el Worker la rechaza con el motivo correspondiente, conserva el registro vigente y no registra movimiento de existencias

#### Scenario: Reintento, desconexión o duplicado
- **WHEN** el cliente reintenta la misma operación de catálogo, conteo o foto después de una desconexión o respuesta perdida, o envía dos veces el mismo `opId`
- **THEN** el Worker responde de forma idempotente, aplica una sola vez el efecto y conserva una sola marca, ajuste o foto sin duplicar historial

#### Scenario: Foto privada y límites
- **WHEN** una cuenta vinculada sube una foto de ramo dentro del límite o una persona sin credencial del taller intenta leerla
- **THEN** la foto se guarda una sola vez por clave en el almacén privado con el límite de 400 KB y solo las cuentas del taller pueden leerla; un reintento idéntico se acepta y un archivo vacío, de otro tipo o demasiado grande se rechaza sin tocar la foto previa

#### Scenario: Pausa de presentaciones intacta
- **WHEN** una escritura intenta cambiar la lista de presentaciones o una fila de existencia con presentación durante la pausa #615
- **THEN** el Worker la rechaza con el motivo de pausa vigente y deja intactos los registros legados, el catálogo y las existencias

### Requirement: Compatibilidad de contrato con otros frentes sin tocar Cotizar ni Apartar

El cambio SHALL exponer el contrato `sizes118` y su proyección desde el módulo compartido de dominio para que Cotizar (#647) filtre tallas ocultas en la selección nueva y Apartar/pedidos (#648) sigan leyendo las tallas y recetas históricas, sin modificar en este change las vistas ni las rutas de Cotizar o Apartar de otros worktrees. Las pruebas de contrato SHALL cubrir lectura y escritura entre ambos lados y SHALL fallar si se introduce un segundo contrato de ocultación, un campo raíz nuevo en `model`, una referencia por etiqueta o una colisión de alias base/variante.

#### Scenario: Integración con Cotizar #647
- **WHEN** el lector de Cotizar consume la proyección compartida de un ramo con base o variante oculta
- **THEN** la selección nueva excluye las tallas ocultas, la lectura de una cotización previa sigue encontrando su talla por identidad y el mismo contrato sirve a Administrar ramos sin flags duplicados

#### Scenario: Guarda de compatibilidad de contrato
- **WHEN** una prueba o revisión detecta un campo raíz nuevo en `model`, una lista paralela de ocultos o una clave de identidad por etiqueta
- **THEN** la prueba de contrato falla antes de integrar y no se cambia el esquema ni las vistas de otros worktrees

### Requirement: La autoridad de cuentas y permisos permanece en el servidor

Las operaciones de Personas del taller SHALL seguir pasando por los endpoints existentes de cuentas y el servidor SHALL validar rol, permisos, cuenta propia, última administradora y estado de la solicitud. La interfaz SHALL ocultar o deshabilitar acciones no permitidas y mostrar la causa, pero SHALL NOT considerarse autoridad suficiente. Los errores de autorización SHALL explicarse sin exponer datos de otras cuentas y sin cambiar el estado.

#### Scenario: Operación sin privilegios
- **WHEN** una colaboradora o una sesión no autenticada solicita la lista o una acción de administración
- **THEN** el servidor rechaza la solicitud, no devuelve datos de otras cuentas y no se modifica nada.

#### Scenario: Última administradora
- **WHEN** una administradora intenta quitarse acceso, borrar su cuenta o dejar el taller sin otra administradora activa
- **THEN** el servidor rechaza la operación y la administradora conserva su acceso.

#### Scenario: Conflicto de decisión simultánea
- **WHEN** dos administradoras deciden la misma solicitud y la segunda llega tarde
- **THEN** el servidor responde que la solicitud ya no existe y la interfaz recarga la lista sin reaplicar permisos viejos.

### Requirement: La sesión y el trabajo guardado conservan sus fronteras

El port SHALL preservar la separación entre sesión vinculada, espacio invitada, trabajo apartado, avisos de conflicto y lo perdido al restaurar. Cambiar de cuenta SHALL apartar el trabajo de la cuenta anterior y no mostrarlo a la siguiente; volver a la cuenta anterior o restaurar el estado tras recargar SHALL recuperar su trabajo y sus avisos sin pérdida silenciosa. La revocación SHALL limpiar el ámbito correcto y conservar el espacio invitada apartado. No se cambia el esquema ni el formato de almacenamiento.

#### Scenario: Dos cuentas ficticias en el mismo navegador
- **WHEN** la cuenta A tiene cambios sin enviar y entra la cuenta B
- **THEN** B solo ve lo suyo, lo de A queda apartado y al volver a A su trabajo y sus avisos siguen disponibles.

#### Scenario: Invitada vinculada y restaurada
- **WHEN** una invitada con trabajo local entra con una cuenta y después cierra sesión
- **THEN** el trabajo elegido se lleva o se aparta según su decisión y el espacio invitada se restaura al volver a estar disponible.

#### Scenario: Restauración y recarga
- **WHEN** la cuenta se restaura o la página se recarga con cambios pendientes o conflictos
- **THEN** los avisos y el estado se reconstruyen desde el almacén actual, sin borrar datos y con reintento disponible.

#### Scenario: Revocación de dispositivo o cuenta
- **WHEN** el servidor revoca el dispositivo o la cuenta
- **THEN** se limpia el ámbito de esa cuenta, cesa el acceso y el trabajo invitada apartado no se ve afectado.

#### Scenario: Cierre de sesión con trabajo pendiente
- **WHEN** una cuenta con cambios sin enviar elige cerrar sesión, cambiar de cuenta o borrar la cuenta
- **THEN** la interfaz explica y confirma el efecto, y cancelar conserva el trabajo intacto.

### Requirement: Work done without an account can go to the account

On the app without the workshop web flags, when a phone without an account holds unsent work and the florist signs in, MACA SHALL offer to take it to her account. Clients, quotes, orders, payments and queued photos SHALL travel as the newly linked device, each change once, with order folios of that device. Price and catalog changes SHALL stay out and the sheet SHALL name them. A cut at any write SHALL leave the phone as it was or finish from the copy, and a retry SHALL NOT send any change twice.

#### Scenario: She takes her work to her account

- **WHEN** a phone without an account holds 1 unsent client and she chooses «Llevarlo a mi cuenta»
- **THEN** the phone links once, the client is sent once as the new device, and the account's own clients stay next to it.

#### Scenario: Prices stay out

- **WHEN** the phone also holds a price change
- **THEN** the sheet says «No pasa y se borra aquí: 1 cambio de precios.» and that change is not sent.

#### Scenario: The network is cut in the middle

- **WHEN** the app stops at any write while taking the work to the account and opens again
- **THEN** either every carried change is in the outbox exactly once as the new device, or the phone still holds all its work without an account.

#### Scenario: She tries again

- **WHEN** she chooses «Llevarlo a mi cuenta» again after a lost answer
- **THEN** no change is added twice and each order keeps the folio it got the first time.

### Requirement: Signing in never erases work done without an account unasked

On the app without the workshop web flags, when a phone without an account holds unsent work and the florist signs in, the app SHALL NOT link, retire the engine or clear the local database until she confirms it, and SHALL name what would be erased in her words. Without unsent work, signing in SHALL proceed as before.

#### Scenario: She signs in with work done without an account

- **WHEN** a phone without an account holds 1 unsent client and the florist taps «Entrar con mi cuenta»
- **THEN** a sheet names that client, offers «Seguir sin cuenta» and «Borrar de este teléfono y entrar», and no link request is sent.

#### Scenario: She keeps working without an account

- **WHEN** she chooses «Seguir sin cuenta»
- **THEN** the sheet closes and every record and pending change stays on the phone.

#### Scenario: She confirms the erase

- **WHEN** she chooses «Borrar de este teléfono y entrar»
- **THEN** the phone links, clears what was done without an account and shows the account's data.

#### Scenario: Nothing waits on the phone

- **WHEN** a phone without an account has no unsent work and she signs in
- **THEN** it links without asking.

### Requirement: The workshop production publishes only on demand

The workshop production environment SHALL be published only by a manual run from the main branch, never by a push, and its daily backup status SHALL be watched with that environment's own read-only credentials.

#### Scenario: Merge to main

- **WHEN** a change to the product is merged to main
- **THEN** nothing is published to the workshop production environment until someone runs the publish workflow by hand

#### Scenario: Manual publish

- **WHEN** someone runs the publish workflow from main
- **THEN** it publishes with the same probes, mark seeding and rollback as before, and the preview APK is not changed

#### Scenario: Backup watcher

- **WHEN** the backup watcher is enabled and the workshop backup status is missing, without a key, failed or older than 48 hours
- **THEN** the watcher run fails and opens or updates a single issue, reading the status with a token that can only read KV

### Requirement: Changing the password from «Cuenta»

On the app without the workshop web flags, with a linked account, «Cuenta» SHALL offer «Cambiar contraseña» beside «Cambiar de cuenta» and «Cerrar sesión». It SHALL open a full view with the current password, the new one and its repetition, each with «Ver» and «Ocultar». The app SHALL check the fields before sending, SHALL show each error under its field, SHALL show «Guardando…» while it works and, when done, SHALL return to «Cuenta» with the notice «Cambiaste tu contraseña.». Before changing anything it SHALL verify that the current password belongs to the account of this phone. The device credential SHALL stay as it is, so unsent changes keep going. The passwords SHALL never appear in notices, logs or evidence.

#### Scenario: Wrong current password
- **WHEN** the florist types a current password that is not correct
- **THEN** «Tu contraseña actual no es correcta.» shows under that field and nothing changes.

#### Scenario: The saved e-mail opens another account
- **WHEN** the e-mail saved on this phone now signs in to another account
- **THEN** the change stops before updating any password and asks to sign out and in again.

#### Scenario: Password changed
- **WHEN** the current password is right and the new one is valid
- **THEN** «Cuenta» opens with «Cambiaste tu contraseña.», and this phone keeps saving as before.

### Requirement: The privacy notice is reachable from «Cuenta»

«Cuenta» SHALL end with «Aviso de privacidad ↗», with or without a session, which opens the approved notice in the browser. The address SHALL come from the build as an https URL. Without one the entry SHALL NOT be drawn.

#### Scenario: Build without an approved address
- **WHEN** the build has no https privacy address
- **THEN** «Cuenta» shows no privacy entry.

### Requirement: Deployed workers use the isolated workshop entry

QA and production workers SHALL be deployed from the isolated workshop entry with a configured workshop identifier, and the daily backup SHALL run through that same entry.

#### Scenario: Requests carry the workshop marker

- **WHEN** a deployed worker receives an API request
- **THEN** the request is handled with the configured workshop identifier as its isolated workshop marker

#### Scenario: Backup runs through the isolated entry

- **WHEN** the daily cron fires on a worker with a valid workshop identifier
- **THEN** the backup workflow is started and runs with the same isolated workshop marker

#### Scenario: Missing workshop identifier

- **WHEN** the workshop identifier is missing or invalid
- **THEN** the cron and the backup workflow fail without copying data, and the deployment configuration step fails before publishing

### Requirement: Ejecución de limpieza por taller con autorización, idempotencia y trazabilidad

El servidor SHALL ser la única autoridad para ejecutar archivo automático y purga: decidirá elegibilidad y plazos con su reloj, aislará los datos por taller y rechazará cambios de política o confirmaciones de purga que no provengan de una cuenta de administración del taller con conexión y revisión vigente. Para la purga SHALL usar el instante de entrada a la Papelera registrado por el servidor en su recibo o `change_log`, nunca un ISO de marca cliente aunque sea válido; sin instante de servidor fiable SHALL fallar cerrado y omitir la baja. Cada corrida y cada baja SHALL ser idempotentes mediante `runId`/`opId`, revisión protegida, `policyEpoch`/`purgeEligibleFrom` y lotes acotados: reintentos, respuestas perdidas, dos ejecuciones simultáneas o trabajos repetidos NO SHALL duplicar borrados, marcas, sellos ni entradas de auditoría. Cada baja SHALL revalidar dentro de la misma transacción el opt-in vigente, la época/`purgeEligibleFrom`, la revisión del registro y de la marca/Política y que el registro siga en la Papelera sin restauración o cambio posterior; las guardas de restauración SHALL impedir resucitar un registro ya purgado o purgar uno restaurado. Ningún código destructivo del servidor SHALL desplegarse o activarse antes de que el contrato coherente de #648 esté congelado e integrado y existan QA reales; en el tramo independiente la ejecución permanece apagada y el contrato de las acciones manuales «Vaciar»/«Borrar definitivo» solo se registra en SDD antes de implementar, sin tocar datos reales. Las acciones manuales SHALL ejecutarse en el mismo Worker/contrato de limpieza y ledger, sin segunda Papelera: solo administración en línea con confirmación explícita; el servidor SHALL calcular la selección efectiva (ids, revisión, Papelera vigente, dependencias) y crear una operación pendiente con `opId` y ventana de «Deshacer»; mientras esté pendiente no habrá tombstone irreversible y «Deshacer» la cancelará con CAS. Al vencer la ventana o cerrarse la operación, la misma transacción SHALL revalidar `opId` pendiente, revisión, pertenencia, dependencias, dinero/folios y ausencia de restauración antes de aplicar tombstones estándar; tras lo irreversible no habrá «Deshacer» falso. Las acciones manuales estarán separadas de la purga automática opt-in de 30 días (sin exigir `purgeEnabled`/`purgeEligibleFrom`/antigüedad), pero compartirán autorización, ledger sin datos personales, dependencias y tombstones. La ejecución SHALL registrar trazabilidad en un ledger de servidor por taller con actor, fecha/hora, versión/época de política, `purgeEligibleFrom`, `runId`/`opId`, tipo e identificador o conteo y resultado, sin nombres, teléfonos, notas ni importes. La UI SHALL mostrar estado, última corrida y fallos con reintento; un fallo o una política ilegible SHALL dejar la purga apagada y la pantalla operativa.

#### Scenario: Reintento y ejecución simultánea

- **WHEN** un trabajo de limpieza se reintenta tras perder la respuesta o dos instancias intentan procesar el mismo taller y ventana
- **THEN** cada elemento elegible recibe una sola baja y una sola marca, y la auditoría no duplica entradas
- **AND** un elemento que cambió de revisión, salió de la Papelera o dejó de ser elegible se omite sin borrarse

#### Scenario: Autorización insuficiente o taller equivocado

- **WHEN** una colaboradora sin administración, un cliente de otro taller o una operación offline intentan activar la purga, cambiar la política, «Vaciar» o «Borrar definitivo»
- **THEN** el servidor rechaza la operación sin modificar la política ni borrar datos
- **AND** la UI muestra la causa sin encolar una activación destructiva ni filtrar datos de otro taller

#### Scenario: Operación manual pendiente, deshacer y vencimiento

- **WHEN** administración solicita «Vaciar» o «Borrar definitivo» y después pulsa «Deshacer» dentro de la ventana, o la ventana vence sin cancelar
- **THEN** en el primer caso la operación pendiente se cancela con CAS y los elementos vuelven intactos; en el segundo el servidor revalida `opId`, revisiones, dependencias y Papelera vigente en la misma transacción antes de aplicar las bajas estándar
- **AND** la acción manual queda separada de la purga automática de 30 días en estado y ledger, y respeta dinero, folios, dependencias, privacidad y tombstones

#### Scenario: Falla de corrida y auditoría consultable

- **WHEN** una corrida falla a mitad de un lote
- **THEN** lo ya aplicado queda idempotente, lo pendiente se reintenta, la purga no se desactiva sola ni se desborda el lote, y administración ve el último estado y el error sin datos personales

### Requirement: La limpieza no cambia precios, reglas, permisos ni datos ajenos

La limpieza SHALL limitarse a las marcas de archivo y a las bajas elegibles descritas; NO SHALL modificar precios, reglas, configuración de seguimiento, permisos, cuentas, pagos vigentes, folios, recetas ni fotos fuera del registro purgado. Las operaciones de política y limpieza SHALL usar los mecanismos de permisos, ámbito de taller, revisión, respaldo y auditoría existentes, sin rutas de autenticación nuevas ni privilegios implícitos.

#### Scenario: Archivo y purga no tocan dinero ni configuración

- **WHEN** se ejecuta el archivo automático o una purga elegible con datos ficticios que incluyen pedidos con pagos, cotizaciones, reglas y precios
- **THEN** los pagos y folios de pedidos no purgados, las reglas y los precios permanecen intactos
- **AND** solo cambian las marcas de archivo o los registros elegibles purgados, con sus tombstones y auditoría
