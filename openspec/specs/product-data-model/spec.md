# product-data-model Specification

## Purpose
Gobernar el diccionario versionado de datos del producto: tipos exactos de dinero y cantidad, clases de sincronización del protocolo v1 con sus diferencias declaradas sobre el spike, snapshot y congelamiento de cotizaciones, folio único y líneas propias del pedido, auditoría de captura, pagos solo por anexión y retención de datos personales.
## Requirements
### Requirement: Versioned product data dictionary

The repository SHALL keep one versioned data dictionary for the product that lists, for every entity, each field with its type, whether it is required, whether it is personal data and its validation rule, together with the synchronization class of the entity, its immutable fields and the size limits of text and JSON fields. Product code SHALL validate records against that dictionary on the device and SHALL validate the resulting record of each operation on the server. A product change that needs a new field SHALL add it to the dictionary in the same change and SHALL deploy the server before the app that sends it.

#### Scenario: A product change needs a field that is not in the dictionary

- **WHEN** a product change introduces a field that the dictionary does not list
- **THEN** the same change updates the dictionary with the field's type, obligation, personal-data flag and rule
- **AND** the adversarial review treats an undocumented field as a Blocker.

#### Scenario: An operation carries a field outside the dictionary

- **WHEN** a device or the server receives an operation with a field the dictionary does not allow for that entity, or that changes an immutable field
- **THEN** the operation is rejected as invalid and never applied.

### Requirement: Declared deltas over the spike protocol

The data model SHALL keep the synchronization rules of D-035 and SHALL list every difference it introduces over the protocol v1 spike. The product change that implements a listed difference SHALL prove it with the protocol contract suite and the convergence simulator.

#### Scenario: A platform order without a quote

- **WHEN** a device creates an order with origin `plataforma` and no quote
- **THEN** the server accepts it with its own lines and without a quote link
- **AND** an order with any other origin and no quote is rejected as invalid.

### Requirement: Exact money and quantity representation

The product SHALL store money as integer cents and quantities and factors as exact decimal text, and SHALL compute cost and reference prices with exact rational arithmetic, rounding half up to the cent only the total cost and each reference price. The device and server SHALL accept valid quotes with an empty final-price reason, including prices below the lowest reference or the cost of lines charged at their own price. A supplied reason SHALL keep its field and validation.

#### Scenario: A fractional package

- **WHEN** a material with a package price of 250.00 and 10 units per package is used as half a package
- **THEN** its line cost is exactly 125.00
- **AND** the same material used as 3 units costs exactly 75.00.

#### Scenario: A division that is not a finite decimal

- **WHEN** a material with a package price of 100.00 and 3 units per package is used as 3 units
- **THEN** its line cost is exactly 100.00.

#### Scenario: Reference prices from the configured factors

- **WHEN** a quote costs 100.00 and the factors are 2.6, 1.8 and 1.75
- **THEN** the reference prices are 260.00, 180.00 and 175.00
- **AND** a final price of 210.00 shows an effective factor of 2.10.

#### Scenario: A quote with no factor-bearing cost

- **WHEN** every line of a quote is sold at its own price without factor
- **THEN** the effective factor is empty and not shown
- **AND** the quote remains valid below that cost with the reason empty.

### Requirement: Quote snapshot and freeze

A quote SHALL keep the prices of its lines at the moment they were added, including whether a season price was used. While the quote is a draft, the product SHALL warn when the catalog price of any of its materials or the effective prices or mode of the workshop differ from its snapshot. It SHALL let the user update while preserving the final price she wrote. Once the quote is sent, its lines and prices SHALL NOT change. The mode in a new snapshot SHALL be recorded on its principal reference and SHALL freeze with the reference list. A pre-change snapshot with no mode SHALL be interpreted as using independent factors.

#### Scenario: The catalog changes while a quote is a draft

- **WHEN** the price of a material used in a draft quote changes in the catalog
- **THEN** the quote shows a stale-price warning
- **AND** updating it recalculates the cost and the effective factor but keeps the final price the user wrote.

#### Scenario: A sent quote

- **WHEN** a sent quote is opened after a catalog change
- **THEN** its lines, cost and final price are the ones it was sent with.

#### Scenario: A snapshot predates the two modes

- **WHEN** a quote snapshot predates the mode field
- **THEN** it reads with independent factors and preserves all saved numbers
- **AND** the server validates those numbers using its snapshot references.

### Requirement: Unique order identity and own lines

Every order SHALL have a folio made of the device code and a sequence number, unique even when devices work offline, and SHALL carry its own lines: copied from the quote when it is converted, or captured for a platform order. A quote SHALL produce at most one order. The server SHALL keep a repeated folio with a suffix and mark it for review, and SHALL answer a second conversion of the same quote with the existing order as a conflict.

#### Scenario: Two devices convert the same quote offline

- **WHEN** two devices convert the same accepted quote while offline and later synchronize
- **THEN** only one order exists for that quote
- **AND** the second device sees the existing order as a conflict.

#### Scenario: The materials summary includes platform orders

- **WHEN** the materials summary is computed for a period with a converted order and a platform order
- **THEN** it adds the lines of both orders by material.

### Requirement: Capture audit

Every record SHALL keep the user who created it and when. Payments and deliveries SHALL also keep their effective date, separate from the capture instant and the user who captured them.

#### Scenario: A payment received by another person

- **WHEN** a user records a cash payment that the shop received the day before
- **THEN** the payment keeps the effective date of the day before, the capture instant and the user who captured it.

### Requirement: Append-only payments and derived balance

Payments SHALL be append-only records with amount, method, effective date, capture instant and the user who captured them. A correction SHALL be a reversal entry of exactly the negative amount, a payment SHALL be reversed at most once, and the order balance SHALL be derived from the order total and its payments, never stored.

#### Scenario: A payment is corrected

- **WHEN** a user records a reversal of a payment that was already reversed
- **THEN** the second reversal is rejected
- **AND** the balance reflects the original payment and the first reversal only.

### Requirement: Retention of personal fields

The dictionary SHALL mark every personal field: `name`, `phone` and `notes` of a client; `imageKeys` of a quote; and `address`, `addressRefs`, `recipientName`, `recipientPhone`, `cardMessage`, `receiverName`, `receiverRelation` and `imageKeys` of an order. A required personal field SHALL stop being required once its record is anonymized.

Every day, before the backup, the Worker SHALL clear these fields with the periods of `setting/global`:
- an order delivered or cancelled longer ago than `retentionRecipientDays`, together with the receiver kept in its delivery history;
- the reference images of a quote rejected or cancelled longer ago than `retentionRecipientDays`, of a quote sent or drafted longer ago than `retentionOpenQuoteDays`, of an accepted quote whose order is anonymized, and of an accepted quote with no live order accepted longer ago than `retentionRecipientDays`;
- a client created longer ago than `retentionClientMonths` whose merge group, the main client and every client merged into it, has no open order and no order or quote created, sent or delivered within that period.

Each period SHALL run from the later of the record's date, as the phone wrote it, and the instant the server received that date, kept in the `received` column of `records` and never sent to devices; the activity that keeps a client's group busy SHALL be measured the same way. A date that is new or changed SHALL take the instant of that write, and so SHALL a date whose transition is entered again (deliver, cancel, send, accept or close) even when the phone repeats it; an unchanged date SHALL keep its instant, and a change to other fields SHALL NOT move it. A record last written before the server kept these instants SHALL use its date, as before. A record written afterwards whose date has no instant, or an instant kept for another date, SHALL count from its last write in `change_log`, and SHALL NOT be cleared while that time cannot be read. A date the phone wrote that cannot be read as a date SHALL count from the server's instant for it or, without one, from the record's last write in `change_log`, so it expires once; without either it SHALL NOT expire. The retention's own write SHALL NOT move these instants: anonymizing is not activity, and a date with no reliable time counts once from that write. A device SHALL NOT write an instant that does not exist on the calendar or the clock; a value the record already had SHALL still be accepted, so an old record keeps syncing. The record SHALL keep the phone's dates.

Each anonymized record SHALL get `anonymizedAt` and keep folio, dates, amounts, recipe, origin and state. The Worker SHALL write each change as a server change with a new revision, a `change_log` entry and a new `seq`, so devices receive it on their next pull. It SHALL check, in the same write that clears a client, that her merge group is still not busy. It SHALL delete the reference images from KV only after the write that clears their record applied, never an image that a live record still holds in any image field, and an image whose deletion fails SHALL stay pending for the next run; a run SHALL take off the pending list only the annotations it read. The backup SHALL copy `meta` after `records`. The Worker SHALL refuse a device update that writes a personal field on an anonymized record, and a counter sale over an anonymized draft. Each run SHALL delete at most 300 images from KV, and `retencion/estado` SHALL say `incompleto` when the page limit, that budget or a record that changed during the run leaves work for the next run, and `sin_marcador`, clearing nothing, when the tracking mark of migration 0004 is missing. A second run SHALL change nothing. A retention failure SHALL NOT stop the backup. No real personal data SHALL be loaded before MACA confirms the retention periods.

When a device receives an anonymized record it SHALL remove, in the same write, the personal fields kept in the rejected changes, the conflicts and the recovered copy of that record. When it receives or makes a deletion, or receives an anonymized record, it SHALL remove the stored reference images of that record that no other record, operation, catalog photo or upload queue uses. It SHALL NOT remove an unsent operation, a photo waiting to be uploaded, or the amount and reason of an unsaved payment. A rejected change and a conflict SHALL stay visible without the personal data. If the write fails, nothing SHALL change and the next sync SHALL finish the cleanup. Once the server anonymized a record, a rejected change of it SHALL NOT hold its later updates: the device SHALL send them on the next sync and finish the cleanup with the answer. The notice of an update refused or in conflict because the record is anonymized SHALL say that the retention period ended and that the change can no longer be saved. A downloaded image SHALL be stored only while a record uses it.

#### Scenario: A delivered order passes its retention period
- **WHEN** an order was delivered longer ago than the recipient retention period
- **THEN** its recipient, receiver, address, card message and reference images are cleared, also in its delivery history and in KV
- **AND** its folio, dates, amounts, recipe, origin and state remain, and it still validates.

#### Scenario: A cancelled order passes its retention period
- **WHEN** an order was cancelled longer ago than the recipient retention period
- **THEN** the same personal fields are cleared
- **AND** the anonymized order still validates although its address was required for a shipment.

#### Scenario: A client with recent activity
- **WHEN** a client was created three years ago and a client merged into her received a quote last month
- **THEN** the retention leaves the name, phone and notes of both
- **AND** once no order or quote of either is newer than the period and no order is open, the next run clears both.

#### Scenario: Devices receive the change and cannot undo it
- **WHEN** the retention anonymizes an order and a device syncs
- **THEN** the device receives the anonymized order
- **AND** a later update from a device that writes its recipient name is refused as `anonymized`.

#### Scenario: Running twice
- **WHEN** the retention runs a second time on the same day
- **THEN** it changes no record and writes no `change_log` entry.

#### Scenario: A phone with a slow clock
- **WHEN** a phone whose clock is 800 days behind registers a client today, or delivers an order today with a date 40 days old
- **THEN** that night's retention leaves the client's and the recipient's personal fields
- **AND** the records keep the dates the phone wrote.

#### Scenario: A record that arrives weeks late
- **WHEN** a draft created offline 120 days ago reaches the server 30 days ago
- **THEN** the retention keeps its reference images until 90 days after it arrived
- **AND** the draft keeps its creation date.

#### Scenario: A period that really ran out
- **WHEN** a client created and received 25 months ago is edited today in a field that is not personal
- **THEN** the retention clears her personal fields as it does today.

#### Scenario: A phone with a fast clock
- **WHEN** a quote's send date is five hours later than the instant the server received it
- **THEN** the open quote period runs from the phone's later date.

#### Scenario: Data written before the change
- **WHEN** a record has no receipt instants because it was written before the change
- **THEN** its periods run from its dates, as before, and an edit that does not change a date adds no instant.

#### Scenario: A second delivery with the same date
- **WHEN** an order delivered 40 days ago is corrected to «En camino» and delivered again today with the same date to a new receiver
- **THEN** that night's retention leaves the new receiver and the recipient.

#### Scenario: Activity that arrives during the cleanup
- **WHEN** a quote for an inactive client arrives after the retention read her as a candidate and before it clears her
- **THEN** the retention skips her.

#### Scenario: The photo of a quote that changed during the cleanup
- **WHEN** a quote read as expired changes before the retention writes it
- **THEN** its reference image stays in KV
- **AND** when KV fails to delete the image of a record that was cleared, the image stays pending and the next run deletes it.

#### Scenario: Data written while the change was reverted
- **WHEN** a reverted Worker writes, after migration 0004, a client with a slow clock or a second delivery with a new date
- **THEN** the retention counts their periods from that write in `change_log` and leaves their personal fields.

#### Scenario: A date that cannot be read
- **WHEN** a client's creation date cannot be read as a date and the server received it, or last wrote her, longer ago than the period
- **THEN** the retention clears her once
- **AND** a client with such a date written today keeps her personal fields.

#### Scenario: Anonymizing is not activity
- **WHEN** the retention anonymizes an order or a quote written before the change, or by a reverted Worker, whose client is past her period
- **THEN** that same run clears the client, as before
- **AND** a second run changes neither record nor the time their dates count from.

#### Scenario: A date that does not exist
- **WHEN** a device creates or edits a record, or appends a payment, with an instant such as hour 25, minute 61, month 13 or 31 February
- **THEN** the server refuses it as `bad_fields:<field>:instante`
- **AND** an edit to another field of an old record that already holds such a date is applied
- **AND** a text field whose value only looks like such an instant, like a title, is accepted.

#### Scenario: A stored date that SQLite moves to another day
- **WHEN** a client written before the change has a creation date like 31 February or hour 24, which SQLite reads as another day
- **THEN** the retention counts her period from the server's instant or her last write, not from the moved day.

#### Scenario: A photo that a live record still holds
- **WHEN** the retention clears a quote and, before its images are deleted, a new draft arrives with the same image key
- **THEN** the image stays in KV
- **AND** when another run annotates the same image again while one run is deleting it, that annotation stays pending and the next run deletes the image.

#### Scenario: Migration 0004 without its mark
- **WHEN** the tracking mark of migration 0004 is missing
- **THEN** the retention clears nothing and its status says `sin_marcador`, while the backup goes on.

#### Scenario: A record skipped during the run
- **WHEN** a record past its period changes between the read and the write of the retention
- **THEN** the status of that run says `incompleto` and the next run clears it.

#### Scenario: The phone keeps copies outside the record
- **WHEN** a device with a rejected change, a conflict and a downloaded reference image receives the anonymized record
- **THEN** the notices stay without the personal data and the image is deleted
- **AND** a catalog photo and an image of another record stay.

#### Scenario: An unsent change meets the retention
- **WHEN** a record is anonymized while the phone has an unsent change of it
- **THEN** the unsent change stays until the server answers
- **AND** once it is refused, the phone keeps neither the personal data nor the record as it was, and later changes are sent.

#### Scenario: An unresolved rejection has another change behind it
- **WHEN** the anonymized record arrives while the phone shows a rejected change of it and holds a later unsent one
- **THEN** the rejected change loses its personal data and the unsent one stays
- **AND** the next sync sends it, the server saves what it still accepts, and the phone keeps no personal data.

#### Scenario: The cleanup is interrupted
- **WHEN** the write that cleans the device fails halfway
- **THEN** the device keeps what it had, with the same cursor
- **AND** the next sync leaves it clean.

### Requirement: Workshop pricing stores both calculation inputs

`setting/global` SHALL own the workshop mode and store every price's percentage, independent multiplier, principal flag, identifier, name and promotion flag after the first pricing write. The list SHALL contain one to ten unique prices and exactly one principal price. The app SHALL use the independent multiplier of each price and write independent on an explicit pricing save. Existing percentages SHALL remain unchanged on edits. The v3 dictionary SHALL continue to accept and validate both representations. A pricing save SHALL be rejected if either mode would have an out-of-range or zero effective multiplier.

Legacy settings SHALL load in independent mode («Como en tu Excel»). Initialization SHALL use the independent multiplier divided by the base and expressed as a percentage, rounded half up to 16 decimal places. A percentage-only label on a secondary row SHALL express that ratio rounded to a whole percent unless the new name would duplicate another row. Free names, IDs, order, and multipliers SHALL be preserved. The promotion flag SHALL default to false. Loading a legacy record SHALL be idempotent, with no write on read.

#### Scenario: Starting from the historical seed
- **WHEN** the legacy configuration has the labels «100 %», «80 %», «75 %» and the factors × 2.6, × 1.8, × 1.75
- **THEN** the secondary names become «Al 69 %» and «Al 67 %» and the original independent multipliers remain in use.

#### Scenario: Starting from a named reference
- **WHEN** a legacy price named «Clienta frecuente» has factor 1.8 and base 2.6
- **THEN** the initial percentage is 69.2307692307692308 and the independent factor stays 1.8.

#### Scenario: Reading an existing v3 price pair
- **WHEN** a valid record stores percentage as its mode
- **THEN** the app uses independent factors and reading the record leaves storage untouched
- **AND** an explicit price edit retains the existing percentages and stores independent.

#### Scenario: An existing v3 pair still has seed names
- **WHEN** a v3 row retains its original seed identifier, label and nominal percentage
- **THEN** the displayed label reflects the rounded ratio of its independent factor to the complete factor, subject to the same collision rule
- **AND** the app preserves stored percentages, identifiers, promotion flags, factors, custom names and frozen quote snapshots.

#### Scenario: A derived value cannot be stored
- **WHEN** a proposed save would cause a derived factor to round to zero or overflow the multiplier range
- **THEN** the app identifies the invalid row and the Worker rejects that configuration if it receives it
- **AND** the existing configuration stays usable.

### Requirement: Versioned and atomic pricing synchronization

The Worker SHALL require sync protocol v3 for push and pull at pricing cutover and SHALL return `protocol_unsupported` with HTTP 426 and minimum version 3 to older clients before a sync write or record response. The older app SHALL reach `update_required` and retain pending work. The new app SHALL accept legacy records and keep pending work if its Worker rejects v3. Pricing writes SHALL atomically update the two pricing fields under the accepted revision or same-device operation chain. Retries SHALL be idempotent and conflicts SHALL retain a recoverable proposed edit. After a restore, the device SHALL compare pending pricing operation IDs with its receipts in the restored epoch. A failed operation SHALL retain its original reason, identifier and patch. Rule-only writes SHALL preserve the mode and list. The dictionary, protocol contract and convergence simulator SHALL cover the forward transition and a data-preserving recovery.

#### Scenario: An old app has a saved price edit
- **WHEN** an old app pushes a four-field factor list at the cutover
- **THEN** the Worker rejects the sync request before writing
- **AND** the old app retains the pending entry with an update-needed state
- **AND WHEN** the app is upgraded, an applied entry is reconciled by operation ID and an unapplied price edit stays available for review.

#### Scenario: An old app tries to save after a new app
- **WHEN** a new app syncs a mode and a list with percentages and a promotional price, and the old app attempts push and pull
- **THEN** both sync requests receive the required-update response
- **AND** upgrading and pulling yields the same mode, percentages, independent multipliers and promotion flags.

#### Scenario: Two phones edit at the same revision
- **WHEN** two v3 phones start from the same pricing revision and one saves an independent factor while the other saves a mode change
- **THEN** the accepted operation preserves the whole pair and the other is recoverable as a conflict
- **AND** replaying the accepted operation after a lost response makes no second write.

#### Scenario: A malformed pricing patch comes in a v3 envelope
- **WHEN** a sync client submits a pricing write missing the mode or the new list fields
- **THEN** the Worker rejects the operation and returns the canonical record without altering prices.

### Requirement: Delivery rules synchronize by row operations

`setting.shifts`, `setting.zones`, `setting.noDeliveryWeekdays` and `setting.noDeliveryDates` SHALL be written with `baseRevision`, as pricing is. The Worker SHALL reject a write of any of them without `baseRevision` with `missing_revision`, and one whose `baseRevision` is no longer current with `stale_revision`, applying nothing. No new first-level field SHALL be added to `setting` or `order`.

A shift row SHALL start before it ends, and MAY carry `off`, `replacedBy` and `lastWeekdays`. A shift with `off: true` SHALL have no weekdays, and `replacedBy` SHALL NOT name the shift itself.

Each change SHALL travel as a small operation on one row together with what this phone saw. When a write is rejected with `stale_revision`, the app SHALL apply the same operations to the winning lists and send them again without asking, so both phones' changes are kept. It SHALL ask only when the other phone changed the same datum to another value («Conservar la otra», «Usar la mía») or removed the row («Volver a ponerlo»). The operations SHALL be kept per queued write, so two writes with the same result each apply their own operations again, in the order the writes were saved whatever order the phone's storage lists its conflicts in, and SHALL be forgotten once the Worker accepted the write. An operation on a replaced shift SHALL follow `replacedBy` to the shift in force.

Changing the hours of a shift with future orders SHALL create a new shift in the same position and turn the old one off with `replacedBy`, keeping what was promised. When an earlier row of that shift already has the new name and hours, that row SHALL come back in the same position instead of a new one. A shift with orders SHALL only be turned off; one without orders SHALL be removed, and «Deshacer» SHALL bring it back with its id and position. Making several days equal to another SHALL replace their shifts, not add to them. `noDeliveryWeekdays` SHALL be derived from the shifts, past `noDeliveryDates` SHALL be dropped on save, and the app SHALL NOT go past 10 shown shifts (off ones included), 30 zones or 60 dates. Earlier rows hidden behind the shift that replaced them (`replacedBy`) SHALL NOT count in the 10 shown; they SHALL be kept, never removed or merged, up to 30 stored rows, a limit that only bounds storage. The Worker SHALL reject a write with more than 10 shown shifts or more than 30 stored rows. At either limit, the notice SHALL ask to remove a shift only when one can be removed; the notice at the 10 shown SHALL speak only of the shifts shown, and the one at the 30 stored SHALL say that it counts the earlier rows kept for their orders.

#### Scenario: Write without baseRevision
- **WHEN** a client pushes an update of `setting.shifts` without `baseRevision`
- **THEN** the Worker answers `missing_revision` and the setting is unchanged.

#### Scenario: Two phones change different rows
- **WHEN** one phone adds a 19:30 shift and the other, from the same revision, adds the zone «Centro»
- **THEN** the second write is rejected with `stale_revision`, the app reapplies its operation without asking, and both the shift and the zone are kept.

#### Scenario: Two phones change the same hours
- **WHEN** both phones change the hours of «Tarde» to different values
- **THEN** the second phone keeps the other's hours and asks; «Usar la mía» writes its hours and «Conservar la otra» writes nothing.

#### Scenario: Shift with future orders gets new hours
- **WHEN** «Tarde» has future orders and its hours change from 16:00–20:00 to 17:00–21:00
- **THEN** a new shift with the new hours takes its position, and «Tarde» stays with `off: true`, no weekdays and `replacedBy` naming the new one.

#### Scenario: Back to hours an earlier row has
- **WHEN** «Tarde» was changed from 16:00–19:00 to 16:00–20:00 with future orders, and later back to 16:00–19:00 with future orders in the 16:00–20:00 shift
- **THEN** the 16:00–19:00 row comes back on in that position with the current days, the 16:00–20:00 row stays off with `replacedBy` naming it, and the list does not grow.

#### Scenario: Same patch written twice while offline
- **WHEN** a phone without connection turns Monday off, on and off again in one shift, and the other phone wrote meanwhile
- **THEN** each of the three writes is applied again with its own operation, Monday ends off on both phones, and no conflict notice is left.

#### Scenario: The phone's storage lists conflicts in another order
- **WHEN** the same three writes come back `stale_revision` and the storage lists their conflicts by a random `opId` (IndexedDB) with «on» last
- **THEN** they are applied again in the order they were saved, and Monday ends off on both phones.

#### Scenario: Earlier rows do not fill the shown shifts
- **WHEN** «Turno 2» has future orders and its hours change eight times to hours it never had
- **THEN** every change is accepted, three shifts are shown, the eight earlier rows stay hidden with their orders, and adding a shift is refused only once 10 shifts are shown.

#### Scenario: Stored rows reach their limit
- **WHEN** 30 rows are stored, earlier hidden rows included, and the hours of a shift with future orders change to hours no earlier row has
- **THEN** the change is refused with a notice that counts the earlier rows kept for their orders, and asks to remove a shift only when one can be removed.

### Requirement: Protect the private v1.17 options on one quote record

The dictionary SHALL permit a bounded private draft field for a complete proposal. The isolated workshop service SHALL check the owner, record identifier, state and agreement between both the private value and its active projection before committing. The service SHALL retain existing revision and authorization checks.

#### Scenario: Check the draft envelope
- **WHEN** a device attempts a write with another workshop or proposal, unsupported data, divergent projected amounts or an excessive byte length
- **THEN** the write fails without replacing a valid record.

#### Scenario: Preserve protected edits
- **WHEN** an offline operation is replayed or a second device submits a conflicting edit
- **THEN** a replay does not duplicate the proposal and the conflict cannot replace the complete newer proposal.

#### Scenario: Respect retention and recovery
- **WHEN** a private copy is restored in the authorized workshop or retention anonymizes the quote
- **THEN** authorized recovery preserves complete options, anonymization removes the private field, and a later update cannot reintroduce it.

### Requirement: Revisar actualizaciones de presentaciones de un insumo existente

El cliente y el Worker SHALL proteger cambios a la lista de presentaciones con revisión vigente, tanto en ficha como en Excel, dejando el estado del servidor intacto ante una revisión obsoleta.

#### Scenario: Dos dispositivos editan la misma lista

- **WHEN** dos usuarios con permiso cambian presentaciones a partir de la misma revisión
- **THEN** el segundo cambio obsoleto se rechaza y conserva intacta la edición aplicada

#### Scenario: Dos operaciones encadenadas desde el mismo dispositivo

- **WHEN** el insumo recibe dos cambios locales de presentaciones antes de sincronizar
- **THEN** el motor conserva la cadena correcta y repetir el envío no pierde ni duplica presentaciones

#### Scenario: Rechazar una actualización sin revisión

- **WHEN** un cambio a presentaciones existentes llega sin revisión o antecedente válido
- **THEN** se rechaza el cambio sin modificar la lista almacenada

### Requirement: Identidad de existencia por presentación

El dominio de existencias SHALL distinguir material, unidad y presentación cuando se conoce su ID, conservando las claves antiguas para importes sin identificación.

#### Scenario: Leer un saldo guardado con formato anterior

- **WHEN** se lee una existencia con clave de material y unidad sin ID de presentación
- **THEN** se conserva la cantidad bajo la identidad anterior sin asignarla simultáneamente a otras presentaciones

### Requirement: Conciliar existencias por identidad de presentación

La sincronización SHALL preservar recuentos, compras y consumos resolviendo el insumo, unidad y presentación. SHALL conservar el orden de movimientos y el precio de snapshots anteriores.

#### Scenario: Compra legada comprobable

- **WHEN** se materializa una presentación equivalente a una única compra legada
- **THEN** se conserva el saldo y la identidad de sus movimientos. Compras no cuenta dos veces la compra legada.

#### Scenario: Cambio simultáneo o interrupción

- **WHEN** se confirma una unión con revisión atrasada o se interrumpe y repite su aplicación
- **THEN** el sistema conserva una sola aplicación válida, o la cancela completa antes de cambiar el catálogo.

### Requirement: Versión de sincronización para catálogo con presentaciones

El Worker SHALL exigir un lector compatible antes de entregar o actualizar registros con presentaciones. La app SHALL conservar la cola local al actualizar. Una operación persistida con su versión anterior SHALL conservar su revisión y ser validada con las reglas actuales.

#### Scenario: Pestaña abierta con versión anterior

- **WHEN** una app versión 4 solicita sincronizar un taller con el contrato activado
- **THEN** el Worker responde actualización requerida antes de entregar registros o aplicar operaciones.

#### Scenario: Cola anterior desde lector actualizado

- **WHEN** una app versión 5 vuelve a enviar una operación válida creada en 4
- **THEN** el Worker aplica las validaciones y revisiones, conserva la idempotencia y ofrece para revisión las operaciones incompatibles sin perder sus datos.

### Requirement: Conditional client phone is validated on the real write path

The product SHALL require a valid normalized phone for client writes whose channel is `whatsapp` or `telefono`, and SHALL allow no phone for client writes whose channel is `instagram`, `visita`, `facebook`, `plataforma` or `otro`. The rule SHALL be implemented in the shared dictionary validation used by the local client save and by the Worker synchronization path for both create and update of the merged record, not only in form UI. An invalid Worker operation SHALL be rejected as a whole with a `bad_fields:phone:*` reason and SHALL store no partial record. Existing client rows SHALL remain readable; a write that does not change the channel or phone SHALL not become invalid merely because it is a legacy combination, while changing the channel to `whatsapp` or `telefono` or clearing the phone for those channels SHALL require a valid phone.

#### Scenario: Create WhatsApp or Teléfono without a phone

- **WHEN** a client create or update through the local save or the Worker sync path sets channel `whatsapp` or `telefono` without a valid phone
- **THEN** the write is rejected with a `bad_fields:phone:obligatorio` or invalid-phone reason
- **AND** no client record is created or modified on the server or in local storage

#### Scenario: Other channels may omit the phone

- **WHEN** a client is created with `instagram`, `visita`, `facebook`, `plataforma` or `otro` and no phone
- **THEN** the write is accepted and the channel and absent phone are stored as sent

#### Scenario: Legacy rows remain readable and unchanged writes stay valid

- **WHEN** an existing client has a legacy channel or a legacy channel/phone combination and the florist edits only its name or notes
- **THEN** the record remains readable and the unchanged channel and phone are accepted
- **AND** changing that record's channel to `whatsapp` or `telefono` without a valid phone is rejected

### Requirement: Existing channels and records survive without destructive migration

The product SHALL keep all existing stored client channel values readable and displayed without coercing them to the four new-form options. The change SHALL NOT add a destructive migration, rewrite, merge or delete existing clients, orders, quotes, portraits, stamps or redemptions; it SHALL preserve existing function signatures, session and workshop scoping, and backup/restore readability. The `Apartar` six-channel form SHALL remain out of scope and unchanged.

#### Scenario: Legacy channel survives edit and deploy

- **WHEN** a client stored with `plataforma`, `facebook` or `otro` is read and an unrelated field is edited after the change
- **THEN** the stored channel value remains unchanged and readable in the profile and history

#### Scenario: Data survives rollback

- **WHEN** the change is reverted
- **THEN** existing clients, legacy channels, orders, quotes, stamps, redemptions and portraits remain intact and readable without a data migration

### Requirement: Duplicate phone offers the existing profile without automatic merge

When a client save matches another active, non-anonymized, non-binned client in the same workshop by normalized phone, the product SHALL offer the existing profile and SHALL NOT create a second client or merge the two automatically. Reunification SHALL happen only through the explicit authenticated #629 operation with its receipts and undo.

#### Scenario: Save with an existing phone

- **WHEN** a florist saves a new or edited client with a phone that normalizes to another active client in the same workshop
- **THEN** the product offers to open that existing profile and does not write a duplicate
- **AND** both profiles remain separate until the florist explicitly confirms reunification through the #629 writer

#### Scenario: Existing duplicates are not merged automatically

- **WHEN** a workshop already has two profiles with the same normalized phone
- **THEN** reading or syncing them does not merge their histories or stamps automatically
- **AND** only the explicit reunification or separation operation changes their membership

### Requirement: Persistencia lateral compatible de marcas de cotización

El sistema SHALL persistir las marcas reversibles de archivo y Papelera de una cotización en la entidad sincronizada nueva `quoteMarks118`, una fila por cotización con `id = quoteId`, sin añadir campos a `quote`, sin editar su `status`, `draft117`, `sent117`, `answer117`, recetas, importes ni fotos, y sin reescribir registros anteriores. La fila lateral SHALL tener `createdBy` y `createdAt` obligatorios, `quoteId` inmutable igual al id del registro, `archivedAt118` opcional (ausente o `null` = no archivada) y `binnedAt117` opcional (ausente o `null` = fuera de Papelera). El diccionario compartido y el Worker SHALL validar forma, campos desconocidos, instantes reales, coincidencia de `quoteId` y que la cotización exista viva y no esté descartada; el Worker SHALL rechazar valores inválidos, revisión obsoleta, operaciones no autorizadas o sobre cotización inexistente/borrada/anonimizada/descartada sin alterar el registro. Las escrituras SHALL ser patches exclusivos de marcador con `opId` idempotente y revisión protegida; SHALL usar el permiso de `quote` (sin permiso adicional) para archivar, sacar del archivo y mover a Papelera, y la regla de #555 para recuperar de Papelera (administradora o Deshacer del mismo dispositivo dentro de 15 minutos por `prevOpId`). No SHALL existir borrado físico, purga, vaciado ni cambio de retención.

#### Scenario: Crear, leer y quitar marcas sin tocar quote

- **WHEN** una cuenta archiva una cotización, la saca del archivo, la mueve a Papelera y la recupera
- **THEN** solo cambian `archivedAt118`/`binnedAt117` y la revisión de `quoteMarks118`
- **AND** el registro `quote` permanece idéntico en `status`, `draft117`, `sent117`, `answer117`, recetas, importes y fotos
- **AND** una cotización sin fila lateral se lee como activa, no archivada y fuera de Papelera

#### Scenario: Concurrencia, reintento y permisos

- **WHEN** dos dispositivos escriben marcas sobre la misma cotización, o se repite el mismo `opId`, o una colaboradora sin administración intenta recuperar fuera de su ventana de Deshacer
- **THEN** el segundo conflicto de revisión se rechaza con el estado vigente; el reintento idempotente no duplica efecto; la recuperación fuera de ventana se rechaza con la indicación de pedir a una administradora
- **AND** las operaciones rechazadas no cambian `quote` ni `quoteMarks118`

#### Scenario: Cotización muerta o descartada

- **WHEN** existe una fila lateral para una cotización borrada, anonimizada o con `discard117`, o se intenta marcar/descartar en combinación prohibida
- **THEN** la proyección ignora la fila huérfana y no muestra la cotización como activa
- **AND** el Worker rechaza iniciar archivo/Papelera sobre una cotización descartada y rechaza descartar una que está en Papelera, conservando las marcas existentes y todos los datos

#### Scenario: Respaldos y retención

- **WHEN** se ejecuta el respaldo diario/mensual o la retención con filas `quoteMarks118`
- **THEN** el respaldo incluye las filas de la tabla genérica `records` y la restauración las conserva
- **AND** la fila lateral no contiene datos personales y la retención no la usa para conservar datos de una cotización anonimizada; no se purga ni se reescribe ninguna cotización

### Requirement: Proyección compatible y convivencia de versiones

La lectura v1.18 SHALL proyectar `quote` + `quoteMarks118` en funciones puras para filtros, búsqueda, agrupación y Papelera, con `binnedAt117` con precedencia sobre la lista activa/archivada y `discard117` de #635 con precedencia de ocultamiento en Mis cotizaciones. Los clientes v1.17 SHALL seguir validando `quote` con su diccionario estricto y leyendo el registro sin la entidad nueva; la entidad `quoteMarks118` SHALL ser tolerada como registro desconocido por el motor de sincronización anterior (mismo patrón de `redemption` en #566). El contrato SHALL compartirse con el escritor de #635 (sin mover su `discard117` de `quote`) y con la Papelera única de F10 (#648), que consumirá `quoteMarks118`/`kind: 'quote'` sin crear otro almacén, destino o filtro.

#### Scenario: Lector v1.17 con filas laterales presentes

- **WHEN** el lector, el catálogo, las reglas, la ayuda o la Papelera de v1.17 reciben registros `quoteMarks118` además de las cotizaciones canónicas
- **THEN** ignoran la entidad desconocida sin lanzar error y siguen leyendo y editando todas las cotizaciones
- **AND** el Worker nuevo acepta las operaciones v1.17 sobre `quote` y conserva la fila lateral existente

#### Scenario: Proyección v1.18 y recuperación

- **WHEN** una cotización está archivada y se mueve a Papelera, o estaba en Papelera y se recupera
- **THEN** la proyección la saca de todos los filtros de Mis cotizaciones mientras está en Papelera y la muestra solo en la única Papelera de Más
- **AND** al recuperarla vuelve a `Archivadas` si conservaba `archivedAt118`, o a su estado activo si no estaba archivada

#### Scenario: Rollout y rollback ejecutables

- **WHEN** se publica primero el Worker compatible con el escritor nuevo apagado, después la UI v1.18, y luego se revierte la UI o el Worker
- **THEN** la UI v1.17 sigue leyendo y editando las cotizaciones sin pérdida y las filas laterales quedan inertes y recuperables si vuelve v1.18
- **AND** una operación lateral rechazada por un Worker anterior no modifica `quote`; no se requiere migración de datos ni limpieza destructiva

### Requirement: Proyección de visibilidad v1.18 de tamaños

La visibilidad de tamaños del catálogo v1.18 SHALL resolverse con el contrato `sizes118` version:1 de #649 (referencias `{kind:'base'}|{kind:'variant',id}` dentro de `variants[0].sizes118`, base `id:null`), cuya proyección `fromModel117` asigna la propiedad derivada `Size117.hidden`, y con una sola función pura `visibleSizes118(bouquet)` en `product/shared/src/domain/bouquet-size117.ts` que consulta esa propiedad derivada. #647 SHALL consumirla sin persistir campos nuevos en `model` ni en `quote`, sin reescribir tamaños guardados y sin crear su propio escritor o guarda de `sizes118`, que pertenecen exclusivamente a #649. La proyección SHALL alimentar tarjetas, conteos, filtros y ofertas de `Por monto` sin duplicar reglas y sin quitar los tamaños ocultos de `Bouquet117.sizes`, de modo que `forSize117`/`pricedSize117` mantengan la continuidad del editor y de las cotizaciones históricas.

#### Scenario: Tamaño base y variantes ocultas en la proyección

- **WHEN** `fromModel117` proyecta un ramo con `Size117.hidden` derivado para una variante o para el tamaño base (`id:null`)
- **THEN** `visibleSizes118` excluye exactamente esos tamaños y conserva los demás sin mutar el ramo ni sus recetas
- **AND** una cotización anterior que use el tamaño excluido conserva su receta, opción y precio sin reescritura
- **AND** ningún registro `model` o `quote` recibe campos nuevos por esta proyección y #647 no añade los cinco flags, escritor ni guarda de `sizes118`

### Requirement: Contrato único v1.18 de tamaños ocultos compatibles con base y variantes

El modelo de datos SHALL definir un solo contrato aditivo `sizes118` (versión 1) para los tamaños ocultos de un ramo, con referencias tipadas que distingan el tamaño base (`id: null`, centinela propio) de las variantes por su `id`, nunca por etiqueta ni alias, y con referencias canónicas deduplicadas y libres de colisión entre el centinela base y un `id` de variante como `base` o `Normal`. El contrato SHALL vivir anidado en `variants[0].sizes118` como única ubicación canónica, sin añadir un campo raíz desconocido a `model`; el lector v1.17 SHALL seguir validando `model` estricto en la raíz y tolerando la clave extra dentro de `isVariant`, y el contrato SHALL leerse mediante la proyección existente de Cotizar (`fromModel117`/`Size117`) sin crear listas paralelas de flags. Ocultar o mostrar SHALL cambiar solo el contrato, SHALL conservar `recipe`, `sizeName`, `variants[].label`, `multiplier` y `recipe117`, SHALL impedir dejar cero tamaños visibles y SHALL ser reversible sin reescribir cotizaciones ni pedidos previos.

#### Scenario: Ocultar el tamaño base y una variante
- **WHEN** la florista oculta el tamaño base `id:null` de un ramo con otra talla visible y oculta también una variante
- **THEN** el contrato contiene el centinela base y el `id` de la variante una sola vez cada uno, la proyección de Cotizar marca ambas tallas como ocultas y la lista visible conserva al menos una talla

#### Scenario: Escritor v1.17 reconstruye variants
- **WHEN** un escritor v1.17 guarda un ramo que tenía `sizes118` y reconstruye `variants` con solo `id`, `label`, `multiplier` y `recipe117`
- **THEN** el escritor actualizado conserva el contrato en la variante portadora y, si aun así llega sin él, la guarda del Worker reaplica el contrato previo por identidad de base/variante, poda referencias inexistentes y garantiza al menos un tamaño visible sin inventar receta

#### Scenario: Desocultar es explícito
- **WHEN** la florista pone de nuevo a la venta el último tamaño oculto y guarda desde v1.18
- **THEN** el contrato se escribe con la lista oculta vacía de forma explícita o se retira conforme al invariante de portador, y la guarda del Worker no vuelve a ocultarlo

#### Scenario: Referencias inválidas, duplicadas o alias
- **WHEN** un registro contiene referencias repetidas, una referencia a una variante que ya no existe, un contrato ausente o con versión desconocida, o una variante con `id` «base»
- **THEN** la lectura muestra todas las tallas sin romper el ramo, la normalización deduplica y poda solo referencias inválidas, y la clave canónica distingue base de la variante sin alias duplicados

#### Scenario: Receta y tamaño anteriores permanecen
- **WHEN** se oculta, vuelve a mostrar, renombra o recupera un ramo con tallas heredadas (multiplicador o `recipe117`) y con `sizeName`
- **THEN** cada talla conserva exactamente su receta, multiplicador, etiqueta y nombre de tamaño, y toda cotización o pedido previo sigue resolviendo su talla incluso oculta

### Requirement: Conservación de existencias, alias e historial en datos v1.18

Los datos de existencias y compras SHALL seguir usando `setting/global.shelf117`, las claves legadas de dos partes y las claves de presentación existentes, `stockAliases117` solo del servidor y el historial de movimientos de `changeStock541`, sin migración de esquema ni reescritura de registros previos. Un conteo SHALL actualizar solo las filas cambiadas en un lote atómico con revisión y autor; un reintento o duplicado no SHALL aplicar dos veces el mismo cambio; Deshacer SHALL registrar la reversa exacta; la pausa #615 de presentaciones SHALL conservarse y ningún registro de material, modelo, cotización, pedido, foto o historial SHALL perderse o duplicarse por este change.

#### Scenario: Conteo atómico y reversa
- **WHEN** se guarda un conteo con dos filas cambiadas y después se pulsa Deshacer
- **THEN** el historial registra el cambio y su reversa con el modo y autor correctos, las existencias vuelven al valor anterior y las demás filas y claves de presentación quedan intactas

#### Scenario: Presentación en pausa
- **WHEN** llega una escritura de `presentations` o de una fila de existencia con presentación durante la pausa #615
- **THEN** el Worker la rechaza con el motivo vigente y las filas legadas, los materiales y el historial siguen disponibles

#### Scenario: Rollback y lectura de datos previos y nuevos
- **WHEN** se revierte la interfaz y el contrato nuevo y se leen registros escritos antes y durante el change
- **THEN** los registros con `sizes118` se leen como todos visibles en v1.17 sin perder el campo crudo, y los registros previos sin el campo se leen como todos visibles en v1.18 sin pérdida de receta, existencias ni historial

### Requirement: Política lateral de limpieza del taller compatible con lectores previos

El sistema SHALL persistir la política de limpieza del taller en un registro lateral por taller (`retentionPolicy118`, nombre a confirmar en implementación), con identificador igual al taller, revisión/versión protegida, `policyEpoch`, archivo automático de pedidos entregados a 7 días, purga opt-in a 30 días, `purgeEnabled`, `purgeEligibleFrom`, `confirmedBy`, `confirmedAt` y referencia de última corrida. El registro SHALL ser sincronizado de forma tolerada: los clientes v1.17 lo ignoran como entidad desconocida (mismo patrón de `redemption`/`quoteMarks118`) y conservan su diccionario y lectores estrictos. NO SHALL añadirse campos nuevos a `order`, `quote`, `client`, `model`, `material`, `setting/global` ni a sus presentaciones, ni reescribirse registros existentes. La política SHALL ser independiente de `retentionRecipientDays` y de la retención de privacidad existente, que no cambia. El respaldo SHALL incluir la política y su auditoría; restaurar o cambiar de versión SHALL dejar la purga apagada hasta nueva confirmación con nuevo `purgeEligibleFrom` y nueva época. Ningún código destructivo del servidor SHALL activarse antes de que el contrato coherente de #648 esté integrado y existan QA reales; en el tramo independiente la UI de Limpieza queda explicativa/en lectura y la purga apagada.

#### Scenario: Cliente v1.17 lee datos con política nueva

- **WHEN** un lector y escritor v1.17 con diccionario congelado recibe `order`, `quote`, `client`, `model`, `material`, `setting/global` y además el registro lateral de política
- **THEN** valida y edita sus registros sin rechazarlos ni perder filas, e ignora la política como entidad desconocida
- **AND** ninguna clave nueva aparece en los registros canónicos ni en `setting/global`

#### Scenario: Restaurar respaldo con política activa

- **WHEN** se restaura un respaldo que contenía la política con purga activa
- **THEN** la política se conserva para consulta pero la purga queda apagada con estado «requiere confirmar»
- **AND** no se borra nada hasta que administración confirme de nuevo y el servidor fije un `purgeEligibleFrom` nuevo

#### Scenario: Política inválida o versión desconocida

- **WHEN** el registro falta, está dañado o trae una versión desconocida
- **THEN** la limpieza falla cerrada con purga apagada y la pantalla muestra revisión pendiente sin borrar datos

### Requirement: Archivo automático reversible de pedidos entregados a 7 días sin rearchivar la misma entrega

El servidor SHALL archivar automáticamente los pedidos entregados cuando hayan pasado 7 días desde su entrega efectiva, usando únicamente el contrato coherente de marcas reversibles de archivo de pedidos propiedad de #648 (`orderMarks118`, `effectiveDeliveryKey118` y `orderAutoArchiveExcluded118`; sin copiar ni duplicar esas funciones). La entrega efectiva SHALL ser la clave que devuelve `effectiveDeliveryKey118(fields)`: el instante real de `deliveredAt` o, si falta, el último `deliveredAt` válido de `deliveryHistory`. El archivo SHALL ser reversible mediante «Sacar del archivo» de Mis pedidos y NO SHALL borrar, mover a la Papelera ni modificar pagos, folio, receta, entrega o historial. Sacar del archivo un pedido SHALL escribir en la misma operación atómica de la marca de #648 `archivedAt118: null` y `autoArchiveExcludedFor118: effectiveDeliveryKey118(orderFields)`, de modo que el job automático consulte `orderAutoArchiveExcluded118(marks, orderFields)` y NO SHALL volver a archivar ese mismo pedido con la misma entrega aunque vuelvan a pasar 7 días; si #648 registra una entrega nueva, la clave efectiva cambia y esa nueva entrega podrá ser elegible según su contrato. La excepción NO SHALL duplicarse en la política ni en un almacén paralelo y NO SHALL borrarse al desarchivar. NO SHALL archivar pedidos cancelados, no entregados, ya archivados, en Papelera o con una revisión que impida la operación; cada efecto SHALL ser idempotente y guiado por el reloj del servidor. Si el contrato de #648 no está congelado e integrado, el archivo automático de pedidos NO SHALL ejecutarse ni simularse con otro almacén o campo; el borrador local solo sirve para alinear nombres y pruebas. NO SHALL existir archivo automático de cotizaciones, clientas, ramos o insumos a la Papelera.

#### Scenario: Pedido entregado cumple 7 días

- **WHEN** un pedido entregado llega a 7 días según el servidor y el contrato de #648 está disponible
- **THEN** queda marcado como archivado en el mismo contrato de #648, sale de la Agenda y aparece en Mis pedidos › Archivados sin perder datos
- **AND** una repetición de la corrida no duplica la marca

#### Scenario: Sacar del archivo no rearchiva la misma entrega

- **WHEN** la florista saca del archivo un pedido entregado y vuelven a pasar 7 días sin que cambie su entrega efectiva
- **THEN** la marca de #648 conserva `autoArchiveExcludedFor118` igual a `effectiveDeliveryKey118(fields)` y el job automático no lo vuelve a archivar
- **AND** si #648 registra una entrega nueva con otra clave efectiva, la nueva entrega se evalúa con su propio instante sin reutilizar la excepción anterior

#### Scenario: Contrato de #648 en borrador local sin congelar

- **WHEN** existe el borrador local de `order-marks118.ts` pero el contrato de #648 aún no está congelado e integrado
- **THEN** #651 no copia `effectiveDeliveryKey118`, `orderAutoArchiveExcluded118` ni las marcas `orderMarks118` en otro módulo, no activa el archivo automático ni la purga y mantiene Limpieza en lectura
- **AND** la presentación y las pruebas de UI/preferencias pueden seguir avanzando sin declarar la retención como operativa

#### Scenario: Contrato de pedidos pendiente

- **WHEN** el contrato coherente de archivo/cesto de #648 no está integrado
- **THEN** la limpieza de pedidos no escribe marcas ni crea un segundo almacén, no hay código destructivo activo y Ajustes explica que falta esa integración
- **AND** el resto de Ajustes, Reglas y Avisos sigue operativo

### Requirement: Purga a 30 días solo opt-in, confirmada, no retroactiva y exclusiva de elegibles

La purga SHALL estar apagada por omisión. Solo administración SHALL poder activarla mediante confirmación explícita en línea; el servidor SHALL fijar `purgeEligibleFrom` en el instante de confirmar, una `policyEpoch` nueva y registrar quién y cuándo confirmó. La purga SHALL aplicar únicamente a elementos vivos que estén en la Papelera única de #648, cuyo **instante de entrada registrado por el servidor** sea mayor o igual a `purgeEligibleFrom` y hayan permanecido allí 30 días o más según el reloj del servidor. Ese instante SHALL derivarse del recibo o cambio del servidor (por ejemplo `records.received` o `change_log.at` de la escritura que entró a la Papelera, o la marca de servidor equivalente del contrato congelado) y NO SHALL tomarse de `binnedAt117`, `binnedAt`, `archivedAt118` ni de ningún ISO aportado por el cliente aunque sea válido. Si falta un instante de servidor fiable (registro previo a la instrumentación, restauración o marca corrupta), el elemento NO SHALL ser elegible y la purga SHALL fallar cerrada. Los elementos que ya estaban en la Papelera antes de activar NO SHALL purgarse nunca por esta política, aunque superen 30 días. Un elemento restaurado pierde su elegibilidad y solo puede volver a ser elegible si entra de nuevo a la Papelera después de la activación. Desactivar SHALL cancelar corridas futuras; reactivar SHALL fijar un `purgeEligibleFrom` y una época nuevos. En la misma transacción de cada baja se SHALL revalidar opt-in vigente y confirmación de administración, época y `purgeEligibleFrom`, revisión vigente del registro y de la marca/Política, pertenencia actual a la Papelera, antigüedad ≥30 días desde el instante de servidor y ausencia de restauración o cambio posterior; si algo falla, la baja se omite sin borrar. Las guardas de restauración SHALL competir por revisión/CAS: si la restauración gana, la purga no borra; si la purga gana, la restauración se rechaza con el tombstone vigente y no resucita datos. La purga automática NO SHALL aplicarse a pedidos cancelados que viven en Mis pedidos › Cancelados fuera de la Papelera, ni a elementos no recuperables de la Papelera, ni ejecutar transferencias automáticas a la Papelera, purga retroactiva o limpieza fuera de la Papelera única; las acciones manuales «Vaciar»/«Borrar definitivo» se rigen por su requisito propio y separado, aunque compartan el mismo contrato y ledger de limpieza. La interfaz NO SHALL mostrar presión, cuenta regresiva ni activación preseleccionada. Sin contrato de #648 congelado e integrado y QA reales NO SHALL existir código destructivo activo ni purga real.

#### Scenario: Elemento antiguo en Papelera al activar

- **WHEN** administración activa y confirma la purga el 21 de diciembre y ya había un pedido o cotización en la Papelera desde el 1 de noviembre
- **THEN** la purga se activa con `purgeEligibleFrom` del 21 de diciembre y ese elemento anterior nunca se purga por esta política en corridas posteriores

#### Scenario: Elemento elegible posterior a la activación

- **WHEN** un elemento entra a la Papelera después de la activación y permanece 30 días o más según el servidor
- **THEN** es elegible y la corrida lo purga de forma irreversible con la operación de borrado estándar, dejando auditoría sin datos personales
- **AND** antes de cumplir 30 días, si se restaura o se desactiva la purga, no se borra

#### Scenario: Restaurar y volver a la Papelera

- **WHEN** un elemento elegible se restaura antes de la corrida y después vuelve a la Papelera
- **THEN** la restauración lo saca de elegibilidad y la nueva entrada fija un nuevo instante de Papelera; solo cuenta si ocurre después de la activación y cumple 30 días

#### Scenario: Purga apagada o sin confirmación

- **WHEN** la purga está apagada, no hay confirmación de administración o un cliente intenta activarla sin conexión
- **THEN** no se purga ningún elemento, el cliente no encola una activación destructiva y la pantalla explica la causa conservando el estado operativo

#### Scenario: Marca de cliente con fecha antigua no adelanta la elegibilidad

- **WHEN** un cliente escribe un ISO válido antiguo en `binnedAt117`, `binnedAt`, `archivedAt118` o en un campo lateral de un elemento que acaba de entrar a la Papelera
- **THEN** el servidor ignora esa fecha para la purga y usa su propio instante de recibo/cambio de la entrada a la Papelera
- **AND** el elemento no es elegible hasta que pasen 30 días desde el instante de servidor y nunca antes de `purgeEligibleFrom`

#### Scenario: Entrada sin instante de servidor fiable

- **WHEN** un elemento en la Papelera proviene de una fila antigua sin recibo de servidor, de un respaldo restaurado o de una marca corrupta
- **THEN** la purga falla cerrada y no lo borra aunque su ISO cliente supere 30 días

### Requirement: Acciones manuales Vaciar y Borrar definitivo en el mismo contrato de limpieza

Por revisión de alcance P-134/#596, #648 conserva la vista única de Papelera pero excluye «Vaciar» y «Borrar definitivo»; estas acciones manuales SHALL pertenecer al mismo contrato y ledger de limpieza de #651, sin crear una segunda Papelera ni un almacén paralelo. Solo administración SHALL poder solicitarlas con conexión y confirmación explícita en línea, con confirmación reforzada para «Vaciar». La selección SHALL ser efectiva: el servidor SHALL calcular y revalidar los elementos concretos (tipo, id, revisión vigente y pertenencia actual a la Papelera única) y NO SHALL borrar nada fuera de la selección confirmada; una selección obsoleta o ajena SHALL omitirse o rechazarse con causa. Cada solicitud SHALL crear una operación manual pendiente con `opId` y ventana de «Deshacer» real; mientras esté pendiente, los elementos SHALL quedar ocultos de forma reversible sin tombstone irreversible, y «Deshacer» SHALL cancelar la operación con CAS y devolverlos sin pérdida. La baja irreversible SHALL aplicarse solo al vencer la ventana o cerrarse la operación, revalidando en la misma transacción `opId`, estado pendiente, revisión, Papelera vigente, dependencias y ausencia de restauración o cambio posterior; después de aplicada NO SHALL ofrecerse un «Deshacer» falso. La acción manual SHALL estar separada de la purga automática opt-in de 30 días: NO SHALL depender de `purgeEnabled`, `purgeEligibleFrom` ni antigüedad de 30 días, pero SHALL compartir autorización de administración, ledger sin datos personales, comprobación de dependencias y tombstones estándar. Antes de aceptar o ejecutar SHALL respetar dependencias, dinero, folios, pagos y reversas, privacidad y retención existente: NO SHALL borrar un registro con pagos vigentes, reversas, folios o referencias vivas que deban conservarse, ni dejar medios huérfanos; si no es seguro, SHALL omitir o rechazar con causa legible sin tocar dinero ni registros ajenos. Las bajas SHALL usar tombstones estándar para que clientes v1.17 converjan. En este tramo el contrato se registra en SDD antes de implementar y NO SHALL ejecutarse contra datos reales ni activarse sin contrato de #648 congelado + QA reales.

#### Scenario: Vaciar o borrar un elemento con confirmación y deshacer real

- **WHEN** una administradora confirma en línea «Borrar definitivo» de un elemento o «Vaciar» de la Papelera y después pulsa «Deshacer» dentro de la ventana
- **THEN** la operación queda pendiente y el elemento se oculta de forma reversible sin tombstone; «Deshacer» con CAS la cancela y devuelve el elemento intacto a la Papelera
- **AND** no se modifica ningún registro fuera de la selección efectiva

#### Scenario: Vence la ventana de deshacer

- **WHEN** la ventana de «Deshacer» vence o se cierra la operación sin cancelación
- **THEN** el servidor revalida en una transacción `opId` pendiente, revisiones, pertenencia a la Papelera, dependencias y ausencia de restauración antes de aplicar las bajas estándar con tombstone
- **AND** si cualquier revalidación falla, la operación se cancela o se omite sin borrar; una restauración concurrente que gane impide la baja irreversible

#### Scenario: La acción manual no es la purga automática

- **WHEN** la purga automática de 30 días está apagada, o un elemento no cumple `purgeEligibleFrom`/antigüedad, y administración usa «Borrar definitivo» o «Vaciar»
- **THEN** la acción manual se rige por su propia confirmación y ventana de «Deshacer», no por el opt-in de 30 días, y registra auditoría separable de la purga automática
- **AND** desactivar la purga automática no desactiva por sí sola una acción manual pendiente de cancelar, y activar la purga no ejecuta acciones manuales

#### Scenario: Colaboradora, offline o selección ajena

- **WHEN** una colaboradora sin administración, un cliente offline o una selección con ids/revisiones de otro taller intentan «Vaciar» o «Borrar definitivo»
- **THEN** el servidor rechaza la operación sin modificar la Papelera ni borrar datos, sin encolar una acción destructiva offline, y la UI explica la causa

#### Scenario: Dependencias, dinero o medios

- **WHEN** la selección incluye un pedido con pagos vigentes, reversas o folios que deban conservarse, un registro referenciado por otro vivo o un elemento con medios/privacy pendiente
- **THEN** se omite o rechaza con causa legible sin tocar dinero ni registros ajenos, y si procede solo se borran los elementos seguros con su tombstone y limpieza de medios sin huérfanos
- **AND** el ledger no guarda nombres, teléfonos, notas ni importes

### Requirement: Compatibilidad de bajas y retención sin datos nuevos en registros canónicos

La purga y el archivo SHALL escribir mediante las operaciones y tombstones estándar del protocolo existente, con revisión y ámbito de taller, de modo que un cliente v1.17 reciba la baja, elimine el registro local y no falle por entidades desconocidas. Las marcas de cotización SHALL consumirse solo de `quoteMarks118` (#647) y las de pedidos del contrato coherente de #648; los demás tipos de la Papelera SHALL usar su `binnedAt117` existente. Los registros laterales de marcas y política NO SHALL contener datos personales ni sustituir el borrado de registros canónicos. La retención de privacidad existente SHALL seguir aplicando sus plazos sin cambios y sin usar la política de limpieza como fuente de datos personales.

#### Scenario: Baja purgada llega a cliente previo

- **WHEN** el servidor purga un elemento elegible y un cliente v1.17 sincroniza después
- **THEN** recibe el tombstone estándar, elimina la copia local sin corromper otras entidades y sigue leyendo el resto de registros
- **AND** la política y filas laterales no se interpretan como datos personales ni como registros canónicos

#### Scenario: Retención de privacidad vigente

- **WHEN** se ejecuta la retención de privacidad por `retentionRecipientDays` junto con la limpieza del taller
- **THEN** cada proceso conserva su alcance y su reloj, sin compartir datos personales ni cambiar el contrato de privacidad existente

### Requirement: Calendar retirement metadata lives in a versioned lateral record

The product SHALL keep the canonical `dates117` and `noDeliveryDates` JSON shapes unchanged. The reversible removal of a factory annual date SHALL be stored in a lateral record `calendarMeta118` with stable id `global` on the generic `records` store, with required `version: 1` and `removedAnnual` as a unique list of known fixed annual ids. The shared validator SHALL reject unknown versions, other ids, unknown fixed ids, duplicates, wrong types and writes without `catalogo` permission. Readers SHALL merge canonical dates with only the valid removal marks whose fixed entry still exists, excluding retired dates from lists, reminders and editing; clearing a mark SHALL restore the previous name, day, lead and notification state. A missing or invalid lateral SHALL behave as an empty retirement list without breaking the canonical calendar. Writes SHALL use the lateral record revision/CAS and communicate conflicts without losing another phone's marks. No schema table, migration or key inside `dates117` SHALL be added.

#### Scenario: Legacy calendar remains unchanged and readable

- **WHEN** a workshop has only its pre-change `setting.dates117` and no `calendarMeta118`
- **THEN** the calendar behaves exactly as before, including all eight fixed annual entries and their `on` flags
- **AND** the canonical `dates117`/`noDeliveryDates` bytes/shape are not migrated or rewritten merely by reading

#### Scenario: Remove and restore a fixed annual date

- **WHEN** a permitted florist removes a fixed annual date and saves
- **THEN** only its fixed id is added to `calendarMeta118/global.removedAnnual` and the canonical `dates117` keeps all entries unchanged
- **AND** the date disappears from lists, alerts and editing while the lateral record has that mark
- **AND** clearing the mark restores the same name, month, day, lead time and `on` state with `Deshacer` while the lateral revision is current

#### Scenario: Concurrent or invalid lateral write is safe

- **WHEN** another phone changed `calendarMeta118/global` or a write has an unsupported version, invalid id, duplicate/unknown fixed id or no `catalogo`
- **THEN** the stale/invalid write changes nothing partial and the UI explains or asks the existing conflict choice
- **AND** a corrupt or future-version lateral record is ignored as empty and never invalidates canonical calendar reads

### Requirement: Review metadata and featured selection live in a lateral record tied to canonical ids and keys

The product SHALL keep the canonical `PageReview117` objects inside `page117` exactly as `{id, key, alt, visible}` and SHALL NOT add optional keys inside `page117` or `pagePosts117`. Red (`whatsapp`, `instagram` or `facebook`), quote (≤260), tag (≤40), background (`#RRGGBB`) and `featuredReviewId` SHALL be stored only in lateral record `pageMeta118` with stable id `global` and required `version: 1`. Each metadata entry SHALL include `id` and `key` matching the canonical review; validation SHALL reject unknown versions/ids, invalid color/source, over-limit text, duplicates and unauthorized writes, and SHALL never store costs, private notes, client data or images. A metadata entry SHALL apply only when the canonical `page117.reviews` contains an entry with the same `id` and `key`; hidden, removed or mismatched-key entries and `featuredReviewId` SHALL be ignored by readers and never published. Canonical membership and `visible` remain the sole authority. `pageStore117` SHALL save canonical page changes and lateral metadata through the existing optimistic/rebase/conflict path, atomically when the store supports batch or with canonical-first retry and orphan pruning otherwise; a stale/incomplete lateral SHALL never make a visible review disappear or corrupt page117.

#### Scenario: Legacy page117 remains valid

- **WHEN** a stored `page117` has no lateral metadata, or `pageMeta118` is absent/corrupt/invalid
- **THEN** `page117` and all legacy reviews pass the unchanged v1.17 validators and render as before
- **AND** the first visible review acts as the effective featured review with no optional metadata

#### Scenario: Save review metadata and featured choice laterally

- **WHEN** a permitted florist saves source, quote, tag, background or highlights a visible review
- **THEN** the canonical `page117` keeps only legacy review fields and `pageMeta118/global` stores the versioned metadata/`featuredReviewId` bound to the canonical `id`+`key`
- **AND** a concurrent edit to the same review/featured choice raises the existing conflict path instead of overwriting silently
- **AND** invalid values or limits fail before writing with no partial canonical or lateral record

#### Scenario: Hidden or removed review never leaks its metadata or featured id

- **WHEN** the canonical review named by `featuredReviewId` is hidden (`visible: false`) or removed from `page117`
- **THEN** readers ignore that lateral entry and any public response omits the review, its metadata and its featured id
- **AND** the effective featured review falls back to the first canonical visible review or to none
- **AND** an orphan entry with a different key or id is ignored and pruned on the next lateral save

### Requirement: Frozen v1.17 reader and writer remain compatible with new records and records survive code rollback

The change SHALL prove compatibility against a frozen v1.17 copy of readers and writers, not only current code: `readDates547`/calendar checks, `checkSettingPage117`/`readSettingPage117`/`readModelPage117`/`readPagePosts117`, `saveDates547` and `pageStore117`. A local synthetic pull containing new canonical records plus `calendarMeta118` and `pageMeta118` SHALL be accepted by the v1.17 reader without error, preserving/ignoring unknown lateral records and reading the same canonical fields; the v1.17 writer SHALL subsequently update `dates117` and `page117` without deleting or changing the lateral records' stable ids/versions; the new reader SHALL merge valid metadata and ignore orphans. Ids `global` and review ids SHALL remain stable, unsupported lateral versions SHALL be refused by the new writer, and rollback SHALL be code-only (Web back, then Worker if needed) without restoring a snapshot or overwriting newer writes. Deployment SHALL put the new Worker first and the new Web second; Worker/backup/carry/retention SHALL preserve both lateral entities without a schema migration. All compatibility tests SHALL use synthetic data only.

#### Scenario: Frozen v1.17 reader receives new records

- **WHEN** the frozen v1.17 reader loads a synthetic store/pull containing canonical `setting`/model records plus `calendarMeta118/global` and `pageMeta118/global`
- **THEN** it does not throw or reject the records, can still read the unchanged canonical `dates117`/`page117` values and ignores or safely stores the lateral entities
- **AND** its UI/domain projections match those from the same canonical records without laterals

#### Scenario: Old writer changes canonical records after laterals exist

- **WHEN** the frozen v1.17 writer updates `dates117` or `page117` after the new version created lateral records
- **THEN** the lateral records keep their schema versions, ids and previous contents
- **AND** the new reader re-evaluates the laterals against the updated canonical ids/keys, applies still-valid ones and ignores/prunes orphans without losing the old writer's changes

#### Scenario: Code rollback and redeploy without snapshot

- **WHEN** the new Web/Worker are rolled back to the earlier release with no snapshot restore and later redeployed
- **THEN** canonical and lateral records remain intact in the generic store, the v1.17 app reads/writes canonical records normally and ignores laterals, and the redeployed v1.18 app re-applies only valid laterals
- **AND** unsupported lateral versions or invalid ids are rejected/ignored without touching canonical data

### Requirement: Cost freshness and selective price publication use existing records

The existing material field `costChecked117` SHALL be the single source of cost-review freshness. A cost SHALL be treated as unreviewed when the field is absent or invalid, in the future, older than 72 hours relative to the evaluation instant, or older than a subsequent cost change. This rule SHALL live in shared price logic and be shared by the app price pages and the public page builder, without adding fields to page records or exposing cost values. Existing modes `off`, `all` and `some` with coherent `priceDecision` generation SHALL keep governing publication: an unreviewed/expired cost pauses `all` for any visible bouquet and pauses only affected selections in `some`. «Ya revisé los costos de hoy» SHALL write only fresh `costChecked117` values on relevant materials through the existing material writer/CAS and `catalogo` permission, with no price/cost/stock/page-setting change.

#### Scenario: Fresh review publishes an authorized price

- **WHEN** all selected materials have a valid `costChecked117` no older than 72 hours and no later cost change, and the bouquet is visible and selected in the current price decision
- **THEN** the public response includes its authorized `prices.fromCents` and sizes, and the app considers the cost reviewed

#### Scenario: Expired review pauses publication

- **WHEN** a visible selected bouquet uses a material whose review is older than 72 hours
- **THEN** the app reports the pause and exposes the review action, and the public response carries no price for that bouquet
- **AND** in `all` mode any such visible bouquet prevents all visible prices from publishing, matching the existing rule

#### Scenario: Review action is scoped and permission-checked

- **WHEN** a permitted florist confirms «Ya revisé los costos de hoy»
- **THEN** only `costChecked117` of the relevant materials is updated at the current instant and prices are not modified
- **AND** without `catalogo`, with a stale revision or after session revocation, nothing is written and the cause is shown

### Requirement: Public page exposes only visible authorized metadata and never exposes private recortes

The existing read-only public response SHALL remain version `1`, route, cache and rate-limit behavior, and SHALL add only optional whitelisted fields derived from canonical visible records and valid laterals: top-level `featuredReviewId` only when it names a canonical visible review, and per visible review optional `id`, `source`, `quote`, `tag` and `background` alongside required `key` and `alt`. Hidden or removed reviews, their metadata, their featured id and their image keys SHALL NOT appear in the response, image endpoint or cache. The response SHALL NOT include costs, recipes, materials, factors, notes, clients, orders, quotes, accounts, reference photos, orphan lateral entries, local drafts or any private recorte/capture from design inputs. The public image endpoint SHALL serve only keys in the current response. A legacy public consumer SHALL still read the response; a v1.18 landing reader SHALL ignore invalid optional metadata, fall back to `key`/`alt` or packaged content if response fails, and present featured+deck when valid. Neither repository artifacts nor fixtures SHALL copy or expose private recortes or real reviews. For bouquets, the durable v1.18 marker `setting.page117.published.bouquets = true` SHALL keep an explicitly hidden-empty catalog authoritative (`published.bouquets = true`, `bouquets = []`). Without that marker, a legacy state with no published visible bouquet SHALL NOT empty the storefront: it SHALL report `published.bouquets = false` with `bouquets = []` so the landing keeps its packaged public catalog, while a legacy state with at least one visible bouquet SHALL publish only the visible ones and never revive hidden ones.

#### Scenario: Public response includes only visible authorized review data

- **WHEN** the public page is requested for a workshop with visible and hidden reviews, lateral metadata and a featured selection that may point to a hidden review
- **THEN** the response lists only canonical visible reviews with validated optional metadata and exposes `featuredReviewId` only if it points to a visible canonical review
- **AND** hidden reviews/laterals, orphan entries, private recortes, reference photos and non-whitelisted fields are absent and their images return 404
- **AND** when the stored featured review is hidden, the effective featured is the first visible or none, without revealing the hidden id

#### Scenario: Legacy empty storefront does not hide the packaged catalog

- **WHEN** the stored legacy state has no visible published bouquet and no explicit v1.18 bouquets marker
- **THEN** the response reports `published.bouquets = false` and an empty list, and the landing keeps its packaged public catalog
- **AND** if the same state has an explicit v1.18 marker (`published.bouquets = true`) the response keeps `published.bouquets = true` and the landing stays empty without reviving hidden bouquets or photos
- **AND** a legacy state with some visible and some hidden bouquets publishes only the visible ones, never the hidden ones

#### Scenario: Old and new landing readers stay compatible

- **WHEN** the landing receives an old response with only `key`/`alt`, a new response with optional metadata, or an error/timeout
- **THEN** the v1.18 reader tolerates missing/invalid metadata, renders featured and deck from valid fields and falls back to packaged data on failure
- **AND** an old reader that only knows `key`/`alt` still renders the returned reviews without error

#### Scenario: Public route contract and privacy remain unchanged

- **WHEN** the public page/image endpoint is called with an unknown key, unsupported method, missing published-workshop configuration or over the rate limit
- **THEN** it responds as before (404/405/429) without revealing existence or private data
- **AND** no private recorte, local draft, cost, recipe, material, factor, note, client, order, quote, account or reference photo enters the public projection or cache

### Requirement: Photos, permissions and retention survive without destructive migration

The change SHALL keep photo staging, type/size validation, random 32-hex keys, atomic page save, first-visibility companion, optimistic revision and reference-photo blocking on the real Worker path. Existing `settingPageImageKeys117` and server retention protection SHALL continue counting all review image keys, visible or hidden, plus Nosotras and post photos; moving/hiding a review SHALL NOT delete an image still referenced. `catalogo` permission SHALL gate dates, page, cost-review and lateral writes, with revoked/stale sessions writing nothing. No destructive migration, rewrite or deletion of existing dates, page, reviews, photos, models, posts, orders, payments, accounts or lateral records SHALL occur. Backup/carry/export SHALL preserve both lateral entities when the new version runs; a missing lateral in an older backup/export SHALL read as empty without data loss.

#### Scenario: Existing data survives deploy and rollback

- **WHEN** the change is deployed over existing workshops and later rolled back by code without a snapshot
- **THEN** all existing dates, page settings, legacy reviews, photos, models, posts, orders, payments and valid lateral records remain readable and are not deleted or coerced
- **AND** any record containing lateral entities remains compatible with the frozen v1.17 reader/writer path

#### Scenario: Privacy and permissions fail closed

- **WHEN** a photo key is a reference photo, a write lacks `catalogo`, a session is revoked or a page/lateral record is invalid
- **THEN** the Worker or writer rejects the write without partial canonical/lateral records, public exposure or image serving
- **AND** synthetic tests use only fictional data and do not write real workshop data
