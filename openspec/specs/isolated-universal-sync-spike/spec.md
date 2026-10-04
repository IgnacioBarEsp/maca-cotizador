# isolated-universal-sync-spike Specification

## Purpose
Definir el contrato del spike aislado de Expo en `spikes/expo-universal-sync`: con datos ficticios y sin cuentas ni secretos, demuestra que las mutaciones locales son durables antes de sincronizar, que la reconexión es idempotente y que los cambios concurrentes respetan las salvaguardas acordadas, con evidencia precisa por plataforma.
## Requirements
### Requirement: The Expo spike remains isolated and fictional

The repository SHALL keep the Expo proof of concept under `spikes/expo-universal-sync` and SHALL identify it as a technical spike rather than the MACA product. It MUST use only explicitly fictional records and MUST NOT require secrets, real accounts, a remote provider, private MACA data or payment processing.

#### Scenario: The proof of concept starts

- **WHEN** a developer opens the spike in web or Expo Go
- **THEN** the screen identifies the work as a technical spike with fictional data
- **AND** no product claim, real customer detail, cost, recipe, payment credential or remote service configuration is required.

### Requirement: Local mutations are durable before synchronization

The spike SHALL persist each fictional mutation and its pending operation locally before attempting the simulated remote gateway. It MUST expose pending, synchronized and failed states without treating a network failure as data loss.

#### Scenario: A recipe is created while offline

- **WHEN** the user creates a fictional recipe while the gateway is unavailable
- **THEN** the recipe and one pending operation are durable in local SQLite storage
- **AND** reloading the web application restores that recipe and pending state.

#### Scenario: Pull cannot be completed

- **WHEN** the simulated gateway fails during pull
- **THEN** the spike retains the existing local records and pending operations unchanged
- **AND** it surfaces a recoverable failed/offline state.

### Requirement: Reconnection follows an idempotent local-first protocol

The spike SHALL push durable pending operations serially before pulling the simulated remote state. The gateway MUST accept a given `operationId` at most once and a retry MUST NOT duplicate the associated mutation.

#### Scenario: Pending operations reconnect

- **WHEN** the gateway becomes available after one or more offline operations
- **THEN** the spike pushes each pending operation before pulling remote state
- **AND** a second synchronization without new mutations does not duplicate remote records, payments or pending operations.

### Requirement: Concurrent fictional changes preserve the agreed safeguards

The spike SHALL model two fictional accounts and server acceptance order. It MUST use the server acceptance sequence, not a device clock, to resolve ordinary editable recipe changes; it MUST reject stale quote/order revisions visibly; and it MUST keep payment annotations append-only and idempotent.

#### Scenario: Two accounts change a recipe while disconnected

- **WHEN** Mayra-demo and Stephanie-demo submit conflicting changes for the same recipe field
- **THEN** the gateway records the last accepted change as current and retains a trace of the prior revision
- **AND** the spike displays that a remote change was accepted rather than silently claiming both edits succeeded.

#### Scenario: A stale quote or order is submitted

- **WHEN** a fictional quote edit or order transition carries a revision older than the gateway revision
- **THEN** the gateway returns a conflict result without replacing the remote current revision
- **AND** the spike records a visible conflict/revision for later resolution.

#### Scenario: Two payments are synchronized or one is retried

- **WHEN** two distinct fictional payment annotations are submitted and one operation is retried
- **THEN** both distinct annotations remain in the aggregate
- **AND** the retried `operationId` does not create a duplicate annotation.

### Requirement: Platform evidence is precise and reproducible

The change SHALL run automated domain tests and a real web smoke against SQLite persistence. It MUST provide an Expo Go protocol for Android and iPhone and MUST label physical-platform evidence as pending unless an actual run is recorded.

#### Scenario: The web smoke passes

- **WHEN** the web server responds and the smoke reloads the spike
- **THEN** the evidence records the browser result for create-offline, reload, reconnection and visible status
- **AND** it does not infer Android or iPhone verification from that web result.

#### Scenario: A physical device is unavailable

- **WHEN** Android or iPhone hardware cannot be exercised during this change
- **THEN** the evidence includes the exact Expo Go protocol and records the platform as manual-pending
- **AND** the ADR recommendation remains conditional on that missing evidence.
