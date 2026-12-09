## ADDED Requirements

### Requirement: Encrypted daily backup

The Worker SHALL back up every D1 table once a day from a Workflow started by a cron trigger, reading each table in pages of at most 500 rows through its binding. Each page SHALL be stored in KV encrypted with AES-256-GCM under a random key of its own, wrapped with MACA's RSA-OAEP-256 public key, with the KV key as associated data. A manifest without personal data SHALL be written last, with the format, the backup id, the epoch, the cut sequence taken when the backup starts, the public key thumbprint and, per table, each chunk with its rows and SHA-256. The Worker SHALL keep only the 30 most recent complete backups. Without a valid public key, the Worker SHALL NOT write any chunk and SHALL record the status `sin_llave`.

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
