## ADDED Requirements

### Requirement: Workshop quote flow in the native application

The enabled application SHALL bind the v1.17 quote workspace, saved options and recovery to the currently authorized workshop session and its guarded writer.

#### Scenario: Local round trip

- **WHEN** an enabled user edits two options and saves offline
- **THEN** reopening the saved quote after restart retains both options and their prices

#### Scenario: Guarded access

- **WHEN** the configured workshop differs or access is locked or lost
- **THEN** the workspace SHALL NOT reveal or mutate an earlier session's data

#### Scenario: Save failure

- **WHEN** a local save fails while the same session remains authorized
- **THEN** the user can retry without losing the edit
