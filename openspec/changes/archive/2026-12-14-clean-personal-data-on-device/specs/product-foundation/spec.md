## ADDED Requirements

### Requirement: Interrupted disconnection

When the app opens a store with no linked device, it SHALL delete the stored device credential and the cached shared images before starting the session. Photos kept in memory SHALL belong to one session and SHALL NOT be reused after the account is disconnected or changed.

#### Scenario: The app closes while it is being disconnected
- **WHEN** the account disconnects the phone and the app closes after deleting the local data and before deleting the credential
- **THEN** the next opening deletes the credential and the shared images
- **AND** the phone starts without an account.

#### Scenario: Forgetting the key on the web
- **WHEN** the florist chooses «Olvidé mi clave»
- **THEN** the app warns that unsent changes are deleted and «Cancelar» deletes nothing
- **AND** only after confirming are the encrypted database and its key deleted.
