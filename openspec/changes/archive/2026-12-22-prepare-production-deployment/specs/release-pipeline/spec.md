## ADDED Requirements

### Requirement: Manual production deployment

The production deployment SHALL run only on a manual request from main with the confirmation text and the produccion environment. It SHALL check that the account's workers.dev subdomain serves the production origin and check the web export before touching D1, require a backup recorded as ok within the last 26 hours before applying any pending migration (or, on a first deployment, a database with no applied migration and no table, view, index or trigger of its own), apply migrations through the destructive-change gate, verify health and the web shell, and attempt rollback when verification fails.

#### Scenario: The web export is incomplete
- **WHEN** the export lacks the app root or its linked JavaScript bundle
- **THEN** the deployment fails before any D1 migration runs.

#### Scenario: The account has no workers.dev subdomain
- **WHEN** Cloudflare reports no subdomain for the production account, or the origin is not the Worker on it
- **THEN** the deployment fails before any D1 migration runs.

#### Scenario: Migrations are pending and the last good backup is old
- **WHEN** a migration is pending and the backup state is not ok, is unreadable, or is 26 hours old or older, measured to the millisecond
- **THEN** the deployment fails before any D1 migration runs and says to run the backup by hand first.

#### Scenario: A first deployment finds applied migrations
- **WHEN** the deployment is marked as the first one and the database already has some migration applied, including all of them with none pending
- **THEN** the deployment fails before any D1 migration runs.

#### Scenario: A first deployment finds tables without a migration record
- **WHEN** the deployment is marked as the first one, every migration is pending, and the real schema has a table, view, index or trigger, or cannot be read
- **THEN** the deployment fails before any D1 migration runs.

#### Scenario: The daily backup runs while the deployment migrates
- **WHEN** a migration is applied between the start and the end of a daily or monthly backup copy
- **THEN** that copy gets no manifest and the backup state is never recorded as ok for it.

#### Scenario: A migration changes existing rows
- **WHEN** a migration contains UPDATE with spaces around the dot or ON CONFLICT DO UPDATE without approval
- **THEN** the gate reports it as destructive and the deployment stops.

### Requirement: Required QA separation

Every production deployment and production APK SHALL compare its configuration with QA references that are all required. Each QA reference SHALL be read from the same place QA uses it: the qa environment for the deployment and the APK signing certificate, and repository secrets for the values the QA APK is built with. Identifiers SHALL be compared after trimming and lowercasing, URLs by origin, and signing keys by the SHA-256 fingerprint of the certificate. The production Firebase web key SHALL differ from QA's and belong to the Worker's Firebase project.

#### Scenario: A QA reference is missing
- **WHEN** any QA reference is absent
- **THEN** the run fails and names the missing variable without its value.

#### Scenario: The Firebase web key belongs to another project
- **WHEN** Firebase reports a project for the production web key other than the Worker's project
- **THEN** the run fails without printing the key.

#### Scenario: Production signs with the QA certificate
- **WHEN** the production keystore holds the same certificate as QA, even in another file or with another password
- **THEN** the APK run fails before building.

### Requirement: Production APK release

The production APK SHALL be built only for a vX.Y.Z tag that matches the app version and points to the tested main commit. An existing production tag on another commit SHALL stop the run. Android SDK installation failures SHALL fail the step. The unsigned APK SHALL travel between jobs only encrypted to the production signing certificate.

#### Scenario: The production tag already exists elsewhere
- **WHEN** produccion-vX.Y.Z already points to a different commit
- **THEN** the run fails before building and again before publishing.

#### Scenario: The repository is public
- **WHEN** the production APK is published from a public repository
- **THEN** the Release is created as a draft that only repository writers can see, and the summary says so.
- **AND** no artifact holds a readable APK: the unsigned APK is uploaded encrypted to the signing certificate.
- **AND** a separate cleanup job deletes the encrypted APK and certificate artifacts when the run ends, even if the build fails and signing never starts.

### Requirement: Backup watcher

The backup watcher SHALL read KV with a read-only token and SHALL write only fixed messages with a validated backup identifier and date to the alert issue. It SHALL find the open alert issue across all pages by a fixed marker in its body. A manual test SHALL open and close a separate test issue without reading the workshop's data, so the alert can be tried before it is turned on.

#### Scenario: The stored state carries free text
- **WHEN** respaldo/estado holds an unknown status, an invalid identifier or an invalid date
- **THEN** the issue receives a fixed message that does not copy the stored text.

#### Scenario: Someone renames the alert issue
- **WHEN** the open alert issue has a different title
- **THEN** the watcher still finds it by its marker and comments on it instead of opening another.

### Requirement: Allowlist removal and addition

Adding an account SHALL upsert its active administrator profile with the current decision time and add the UID to the allowlist in one operation. Removing an account SHALL delete its allowlist entry and its personal profile in one operation, preserve device records and their revocation state, and refuse to remove the last administrator unless the operator explicitly supplies `--ultima-admin si`.

#### Scenario: The first administrator already requested access
- **WHEN** the operator adds a UID with a pending account profile and a device that was retained
- **THEN** the account enters the allowlist and its profile becomes an active administrator with the current decision time.

#### Scenario: The operator tries to remove the last administrator
- **WHEN** the operator confirms removal of the last administrator without `--ultima-admin si`
- **THEN** the command fails and preserves both the allowlist entry and the personal profile.

#### Scenario: An account already lost access
- **WHEN** the operator confirms removal of a UID that still has a profile but is absent from the allowlist
- **THEN** the command deletes the remaining profile and preserves all device revocation states.

### Requirement: Separate test app package

The QA preview APK SHALL use the package com.residencia.maca.qa with its own name and icon, so it installs beside the production app.

#### Scenario: The first QA build after the change
- **WHEN** a tester installs the new QA APK
- **THEN** it appears as a separate app that starts empty
- **AND** the old app must be synced before it is removed.

## MODIFIED Requirements

### Requirement: Signed private Android releases

A matching existing v-tag or a manual request for that tag SHALL build a signed arm64 preview release with Java 17 and Gradle. The pipeline SHALL check the signature, alignment and version, and attach the APK, SHA-256 and change notes to a Release that only repository writers can see: a prerelease in a private repository, or a draft prerelease in a public one. A public repository SHALL NOT stop the build. The unsigned APK SHALL travel between jobs only encrypted to the environment's signing certificate, and only the signing job SHALL decrypt it. It SHALL fail when build configuration or signing secrets are missing and SHALL refuse to overwrite an existing Release.

#### Scenario: A matching tag builds successfully
- **WHEN** an existing tag matches the application version and the signed arm64 APK passes 16 KB checks
- **THEN** the Release contains the APK, its SHA-256 and notes with evidence links.

#### Scenario: The repository is public
- **WHEN** the preview APK is published from a public repository
- **THEN** the Release is created as a draft prerelease and the summary says it is a draft.
- **AND** no artifact holds a readable APK: the unsigned APK is uploaded encrypted to the signing certificate.
- **AND** a separate cleanup job deletes the encrypted APK and certificate artifacts when the run ends, even if the build fails and signing never starts.

#### Scenario: Signing settings are missing
- **WHEN** a signing secret or a public build value is absent
- **THEN** the run fails with an error that names what is missing, and nothing is built or published.

#### Scenario: Someone downloads the intermediate artifact
- **WHEN** a person without the signing key downloads the encrypted APK artifact
- **THEN** they cannot decrypt it, and decrypting with another key fails.
