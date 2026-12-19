## ADDED Requirements

### Requirement: Gate web writes by permission family

Every web write SHALL require the permission of its family: quoting and clients need no extra permission; orders and payments require `pedidos`; catalog and settings require `catalogo`. Reads SHALL NOT require write permission.

#### Scenario: Orders and payments without `pedidos`

- **WHEN** an account without `pedidos` opens Orders or the review
- **THEN** the buttons to charge, deliver, cancel and book an order are not shown, and no order or payment write is queued

#### Scenario: Catalog without `catalogo`

- **WHEN** an account without `catalogo` tries to save a bouquet, a favorite, a sheet or a material
- **THEN** nothing is written and the screen reports that it is not authorized

#### Scenario: Read without write permission

- **WHEN** an account without `pedidos` or `catalogo` loads Orders, Dates, Alerts, Purchases or Sales
- **THEN** the read completes without asking for a write permission

### Requirement: Keep web writes live across catalog refresh

Every web write SHALL stay authorized while the same store, engine, author and dataScope remain active and the florist keeps the permission of its family, even when a sync finishes and refresh replaces the catalog context.

#### Scenario: Sync finishes mid-save

- **WHEN** a sync finishes during a save and refresh creates a new catalog context
- **THEN** the save completes, the screen does not say it failed, and the next save does not duplicate the queued write

#### Scenario: Dates load crosses a refresh

- **WHEN** Dates loads while refresh replaces the catalog context
- **THEN** the load completes for the same session instead of failing because the view changed

#### Scenario: New catalog context keeps screen state

- **WHEN** a new catalog context replaces the previous one during the same session and workshop
- **THEN** Orders and Clients stay mounted and keep their state instead of remounting

#### Scenario: Favorite and recipe during a refresh

- **WHEN** a favorite or a recipe save starts and a new catalog context replaces the view
- **THEN** the stable guard keeps the action available instead of rejecting it as stale

### Requirement: Reject writes before queueing when authority changes

A web write SHALL be rejected before queueing when the session closes or changes, when the permission of its family is removed, or when the phase is `bloqueada` or `frase`.

#### Scenario: Closed or changed session

- **WHEN** the session ends, changes account, changes store, engine, author or dataScope before queueing
- **THEN** nothing is written and the save reports that it is not authorized

#### Scenario: Permission removed between opening and saving

- **WHEN** the permission of the write's family is removed after the action starts and before the write is queued
- **THEN** the workspace preserves the current data, shows «No tienes permiso para pedidos y pagos. Pide a una administradora que te lo active.» for orders and payments, and the write is not queued

#### Scenario: Locked or phrase phase

- **WHEN** the phase is `bloqueada` or `frase` and a web save is attempted
- **THEN** the write is rejected before queueing and the workspace preserves the current data

### Requirement: Never report failure after queueing a write

A store or save flow SHALL NOT report failure when its write is already queued, even if a later live check or reload fails. If the fresh read after an order write fails, the screen SHALL show an optimistic saved row marked as reloading and SHALL NOT offer the same action again until it has the current row.

#### Scenario: Store check changes after queueing

- **WHEN** the live check turns false just after an inventory or date write is queued
- **THEN** the save returns the saved result and the outbox keeps a single operation

#### Scenario: Reload fails after charging an order

- **WHEN** the payment is queued and the fresh agenda read fails
- **THEN** the order shows its optimistic paid row marked as reloading, the notice says «Cambio guardado, recargando…», and charging again is disabled until the current row arrives

### Requirement: Show the saved booking and release busy

Apartar SHALL show the order already saved even if current() changes while saving, and SHALL release its busy state whenever the component remains mounted.

#### Scenario: Booking saved across a sync

- **WHEN** a sync finishes while a booking save is in flight and the order is already saved
- **THEN** the screen shows the saved order without an error and the confirm button is no longer busy

#### Scenario: Reserve folio across a sync

- **WHEN** a sync replaces the catalog context while the folio is reserved
- **THEN** the reservation completes and the review keeps the folio instead of reporting failure
