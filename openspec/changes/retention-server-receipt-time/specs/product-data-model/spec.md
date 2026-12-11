## MODIFIED Requirements

### Requirement: Retention of personal fields

The dictionary SHALL mark every personal field: `name`, `phone` and `notes` of a client; `imageKeys` of a quote; and `address`, `addressRefs`, `recipientName`, `recipientPhone`, `cardMessage`, `receiverName`, `receiverRelation` and `imageKeys` of an order. A required personal field SHALL stop being required once its record is anonymized.

Every day, before the backup, the Worker SHALL clear these fields with the periods of `setting/global`:
- an order delivered or cancelled longer ago than `retentionRecipientDays`, together with the receiver kept in its delivery history;
- the reference images of a quote rejected or cancelled longer ago than `retentionRecipientDays`, of a quote sent or drafted longer ago than `retentionOpenQuoteDays`, of an accepted quote whose order is anonymized, and of an accepted quote with no live order accepted longer ago than `retentionRecipientDays`;
- a client created longer ago than `retentionClientMonths` whose merge group, the main client and every client merged into it, has no open order and no order or quote created, sent or delivered within that period.

Each period SHALL run from the later of the record's date, as the phone wrote it, and the instant the server received that date, kept in the `received` column of `records` and never sent to devices; the activity that keeps a client's group busy SHALL be measured the same way. A date that is new or changed SHALL take the instant of that write, an unchanged date SHALL keep its instant, and a change to other fields SHALL NOT move it. A record written before the server kept these instants SHALL use its date, as before. The record SHALL keep the phone's dates.

Each anonymized record SHALL get `anonymizedAt` and keep folio, dates, amounts, recipe, origin and state. The Worker SHALL write each change as a server change with a new revision, a `change_log` entry and a new `seq`, so devices receive it on their next pull. It SHALL delete the reference images from KV, never a catalog photo. The Worker SHALL refuse a device update that writes a personal field on an anonymized record, and a counter sale over an anonymized draft. Each run SHALL delete at most 300 images from KV, and `retencion/estado` SHALL say `incompleto` when the page limit or that budget leaves records for the next run. A second run SHALL change nothing. A retention failure SHALL NOT stop the backup. No real personal data SHALL be loaded before MACA confirms the retention periods.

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
