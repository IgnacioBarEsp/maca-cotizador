# release-pipeline Specification

## Purpose
TBD - created by archiving change add-release-pipeline. Update Purpose after archive.
## Requirements
### Requirement: Current repository README

The README SHALL describe the current product in Spanish and link to module evidence, local commands, SDD, CI and Releases. It SHALL exclude QA endpoints, account identifiers and private business data.

#### Scenario: A developer opens the repository
- **WHEN** a developer follows the README
- **THEN** they can find module status and the commands for each package.

### Requirement: Continuous delivery to QA

The pipeline SHALL deploy the Worker and web on a push to main that changes product files. It SHALL use the qa environment, apply remote D1 migrations and verify both the Worker health response and the web shell. If publishing or the probes fail, it SHALL attempt to restore the previously active Worker version and report failure. A job missing required secrets SHALL be skipped with a clear reason.

#### Scenario: The published Worker or page fails its probe
- **WHEN** the pipeline cannot verify the newly deployed Worker or page
- **THEN** it attempts rollback to the previously active version
- **AND** the deployment run reports failure.

#### Scenario: QA secrets are missing
- **WHEN** one or more required QA secrets are absent
- **THEN** automatic delivery remains skipped
- **AND** the log lists the missing variable names without values.

### Requirement: Signed private Android releases

A matching existing v-tag or a manual request for that tag SHALL build a signed arm64 preview release with Java 17 and Gradle. The pipeline SHALL check the signature, alignment and version, and attach the APK, SHA-256 and change notes to a private Release. It SHALL skip publishing when signing secrets are missing and SHALL refuse to overwrite an existing Release.

#### Scenario: A matching tag builds successfully
- **WHEN** an existing tag matches the application version and the signed arm64 APK passes 16 KB checks
- **THEN** the private Release contains the APK, its SHA-256 and notes with evidence links.

#### Scenario: Signing settings are missing
- **WHEN** a signing secret is absent
- **THEN** the build and publishing job is skipped with a clear reason.

