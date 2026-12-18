## ADDED Requirements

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
