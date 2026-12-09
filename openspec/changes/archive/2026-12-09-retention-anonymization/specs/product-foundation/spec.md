## MODIFIED Requirements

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
