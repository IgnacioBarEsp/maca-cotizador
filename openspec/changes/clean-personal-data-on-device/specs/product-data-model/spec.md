## MODIFIED Requirements

### Requirement: Retention of personal fields

The dictionary SHALL mark every personal field: `name`, `phone` and `notes` of a client; `imageKeys` of a quote; and `address`, `addressRefs`, `recipientName`, `recipientPhone`, `cardMessage`, `receiverName`, `receiverRelation` and `imageKeys` of an order. A required personal field SHALL stop being required once its record is anonymized.

Every day, before the backup, the Worker SHALL clear these fields with the periods of `setting/global`:
- an order delivered or cancelled longer ago than `retentionRecipientDays`, together with the receiver kept in its delivery history;
- the reference images of a quote rejected or cancelled longer ago than `retentionRecipientDays`, of a quote sent or drafted longer ago than `retentionOpenQuoteDays`, of an accepted quote whose order is anonymized, and of an accepted quote with no live order accepted longer ago than `retentionRecipientDays`;
- a client created longer ago than `retentionClientMonths` whose merge group, the main client and every client merged into it, has no open order and no order or quote created, sent or delivered within that period.

Each anonymized record SHALL get `anonymizedAt` and keep folio, dates, amounts, recipe, origin and state. The Worker SHALL write each change as a server change with a new revision, a `change_log` entry and a new `seq`, so devices receive it on their next pull. It SHALL delete the reference images from KV, never a catalog photo. The Worker SHALL refuse a device update that writes a personal field on an anonymized record, and a counter sale over an anonymized draft. Each run SHALL delete at most 300 images from KV, and `retencion/estado` SHALL say `incompleto` when the page limit or that budget leaves records for the next run. A second run SHALL change nothing. A retention failure SHALL NOT stop the backup. No real personal data SHALL be loaded before MACA confirms the retention periods.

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
