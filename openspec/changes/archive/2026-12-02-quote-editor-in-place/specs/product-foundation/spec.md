## ADDED Requirements

### Requirement: Local writes respect the session data scope

The local synchronization engine SHALL reject writes on the revoked engine instance, including writes already queued when it receives `device_revoked`, and SHALL clear local records and pending operations. The quote editor SHALL tie its writer to the data scope in which it opened and SHALL discard obsolete saves without publishing a save error to the replacement session.

#### Scenario: Revocation while a local write is queued

- **WHEN** a linked engine receives `device_revoked` while a local write is queued
- **THEN** it rejects that write and the local records and pending operations are empty after revocation.

#### Scenario: The editor remains in its data scope

- **WHEN** the editor is re-rendered or the same session locks and unlocks while a save is pending
- **THEN** the valid write persists in its original data scope.

#### Scenario: A persisted revocation is already known

- **WHEN** a linked engine opens local data marked as revoked
- **THEN** the engine rejects local mutations before it makes a network request.

#### Scenario: An expired credential is renewed

- **WHEN** the credential of the same device is renewed while a valid write is pending
- **THEN** the engine keeps the write in the same queue and future syncs use the renewed credential.
