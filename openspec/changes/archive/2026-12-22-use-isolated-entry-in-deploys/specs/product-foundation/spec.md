## ADDED Requirements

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
