## MODIFIED Requirements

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

