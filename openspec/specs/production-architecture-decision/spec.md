# production-architecture-decision Specification

## Purpose
Gobernar la decisión versionada de la arquitectura de producción (ADR-001): su aprobación con evidencia de spikes aislados, ficticios y sin secretos; el costo, los límites, la licencia, la salida y el rollback de cada componente; la base de costo cero con ruta de escalamiento, y los gates de identidad, sincronización, perfiles de evidencia y datos reales que debe cumplir el trabajo de producto.
## Requirements
### Requirement: Owner-approved versioned architecture decision

The repository SHALL record the production architecture in one versioned ADR with a status, a verification date for every external fact, and the owner's approval. Product dependencies and product code SHALL NOT start before that approval. An ADR that is not approved SHALL keep the status *Propuesto* together with the missing evidence.

#### Scenario: The owner approves the ADR

- **WHEN** Ignacio approves the ADR after reviewing its evidence
- **THEN** the ADR records the approval date and the evidence references
- **AND** the selected decisions are registered in `03-decisions.md` with their state.

#### Scenario: Product work is proposed before approval

- **WHEN** a change tries to install a product dependency or start a product module while the ADR is *Propuesto*
- **THEN** the change is not proposed, and the missing approval is reported as the blocking gate.

#### Scenario: The owner does not approve

- **WHEN** Ignacio rejects or defers the ADR
- **THEN** the ADR keeps the status *Propuesto* with the reasons
- **AND** no provider, account, profile or product dependency is activated because of it.

### Requirement: Per-component cost, limits, license, exit and rollback

For each selected component the ADR SHALL declare:
- the plan and its cost;
- the free limits;
- the visible behaviour when a limit is exceeded;
- the license or terms;
- the exit path;
- the rollback.

Each discarded alternative SHALL state the reason it was discarded.

#### Scenario: A hard free limit is reached

- **WHEN** a daily free limit makes a request fail
- **THEN** the documented behaviour keeps local work and pending operations intact
- **AND** it shows a visible "not synchronized since" state, and retries after the limit resets.

#### Scenario: A component requires a payment method

- **WHEN** a candidate service requires a card or uncapped billing
- **THEN** it is excluded from the zero-cost baseline and appears only in the scaling path with its trigger and the required owner approval.

#### Scenario: A verified fact changes

- **WHEN** a provider changes a limit, a price or a term recorded in the ADR
- **THEN** the ADR keeps the old verification date visible
- **AND** the affected decision is re-evaluated through a new change instead of a silent edit.

### Requirement: Zero-cost baseline with a scaling path

The baseline architecture SHALL run on free plans that need no payment method. The only exception is a cost that the business owner approves explicitly, such as the Apple Developer account. The repository SHALL include a scaling document with triggers, costs, steps, what stays unchanged in the code, and who approves each payment.

#### Scenario: The business owner declines the Apple account

- **WHEN** MACA does not pay for the Apple Developer account
- **THEN** iPhone users use the web application with its declared limits, including the absence of scheduled reminders
- **AND** the native iPhone build stays unbuilt without blocking the other platforms.

#### Scenario: Usage crosses a scaling trigger

- **WHEN** measured usage reaches a trigger listed in the scaling document
- **THEN** the document gives the steps and the cost
- **AND** no paid plan or feature is enabled without the owner's explicit approval.

### Requirement: Evidence-based approval through timeboxed spikes

The ADR SHALL be approved only with evidence from the backend, web and Android spikes. When a spike exceeds its timebox, the ADR SHALL apply and record the fallback decided in advance instead. The native iPhone build SHALL remain a later gate that does not block the approval.

#### Scenario: A spike passes

- **WHEN** a spike meets its pass criteria
- **THEN** the evidence records the exact versions, the devices or browsers, the results and the date.

#### Scenario: A spike exceeds its timebox

- **WHEN** a spike does not meet its criteria within its timebox
- **THEN** the ADR applies the pre-committed fallback and records the unmet criteria
- **AND** it does not present the spike as passed.

#### Scenario: A surface cannot be tested

- **WHEN** a device, account or browser needed by a spike is not available
- **THEN** the evidence records that surface as not executed, which never counts as a pass
- **AND** the ADR states which decision depends on that missing evidence.

### Requirement: Isolated, fictitious and secret-free spikes

The spikes SHALL use only fictitious data and developer accounts owned by Ignacio, and SHALL stay outside the product code. Secrets, credentials and account identifiers SHALL NOT appear in versioned files, issues, commits or pull requests.

#### Scenario: A secret reaches a versioned file

- **WHEN** a scan before a commit finds a credential in a tracked or staged file
- **THEN** the commit does not proceed
- **AND** the credential is removed and rotated before work continues, and the event is recorded without its value.

#### Scenario: A provider asks for a card or a paid plan

- **WHEN** creating or using a developer resource requires a payment method
- **THEN** the step stops and Ignacio decides, and the spike records the outcome.

#### Scenario: Real MACA data is proposed for a spike

- **WHEN** someone proposes loading real MACA data into a spike
- **THEN** the proposal is rejected, and the spike keeps using fictitious data.

### Requirement: Synchronization verified by a convergence simulator

The synchronization protocol SHALL be verified by an automated simulator that runs in CI. The simulator SHALL run two or three clients with random interleavings and network faults, including a response lost after the server applied an operation. After the clients reach quiescence it SHALL check that:
- every client converges to the server state;
- no deleted record reappears;
- no payment is duplicated or lost;
- folios are unique;
- no operation stays stuck.

#### Scenario: An invariant fails

- **WHEN** any simulator invariant fails
- **THEN** the CI job fails, reports the seed that reproduces the failure, and the ADR is not approved until it passes.

#### Scenario: A response is lost after the server applied an operation

- **WHEN** a client retries an operation whose first response was lost
- **THEN** the server returns the stored result without applying the operation again.

#### Scenario: Consecutive offline edits of the same quote

- **WHEN** one device edits the same quote several times while offline and then synchronizes
- **THEN** the server accepts the chained operations without creating a conflict with itself.

### Requirement: Device-bound identity with negative cases

The identity design SHALL accept only allowlisted accounts and SHALL bind each device to a revocable credential issued by the server. Expiry and revocation SHALL be enforced by the server. The design SHALL be tested against:
- a self-registered account;
- a token issued for another project;
- an expired token;
- a revoked device;
- an expired device.

#### Scenario: A self-registered account tries to link a device

- **WHEN** a valid identity token belongs to an account that is not in the allowlist
- **THEN** the server rejects the link, and no device credential is issued.

#### Scenario: A device expires after 30 days without use

- **WHEN** an expired device synchronizes
- **THEN** the server rejects the request as expired, and the application asks for the password again
- **AND** the pending operations are kept and sent after the device is linked again.

#### Scenario: A device is revoked

- **WHEN** a revoked device contacts the server
- **THEN** the server rejects every request from it, and the application clears its local data.

### Requirement: Evidence profiles declared before activation

The ADR SHALL declare which conditional evidence profiles apply to product work, together with their gates. A product change is a change that adds or modifies something that runs or is distributed for the business: product code, product dependencies, product configuration, schemas or migrations in code, server contracts, builds or deployments. A design-only change, such as a diagram, a data dictionary, acceptance criteria or a prototype that is not product code, SHALL NOT be treated as a product change. A product change touches a declared profile when the condition of the project profile catalog that excludes the whole profile is false for the change; narrower conditions, once a governed change adds them, only exempt specific validations or evidence of a declared profile. Every product change SHALL list each profile it touches in the surfaces of its readiness metadata, and its archive gate SHALL require the validations and the manual evidence of those profiles. A validation or an evidence item SHALL be marked not applicable only under a condition that the profile itself allows; when a profile needs a narrower condition, a governed change SHALL add it to the project profile catalog before it is used. Every change SHALL declare the documentation profile among its surfaces, so that the evidence the gate requires cannot be marked not applicable. Every change SHALL record a verified product-surface review in its readiness evidence, stating which declared profiles it touches and why the others do not apply. A declared profile SHALL become globally active only through a bounded change, after a published constructor version verifies evidence receipts for that profile and the profile has real evidence from product work. No product change SHALL be proposed before the migration change of issue #103 is archived and the issue is closed.

#### Scenario: A product change declares its product surfaces

- **WHEN** a product change is proposed after the migration
- **THEN** its readiness metadata lists each declared profile whose whole-profile exclusion condition is false for the change
- **AND** the archive gate fails while any validation or manual evidence of those profiles is missing, pending or skipped.

#### Scenario: A product change omits a product surface

- **WHEN** a product change touches a declared profile but does not list that profile in its surfaces
- **THEN** the independent adversarial review classifies the omission as a Blocker
- **AND** the change does not archive until the surface and its evidence are added.

#### Scenario: A change lacks the product-surface review

- **WHEN** a change reaches the archive gate without a verified product-surface review in its readiness evidence
- **THEN** the archive gate fails on the missing evidence.

#### Scenario: A change omits the documentation surface

- **WHEN** a change reaches the archive gate without the documentation profile among its surfaces
- **THEN** the residency check of the archive gate fails.

#### Scenario: A design-only change

- **WHEN** a change only produces design artifacts, such as a data model diagram or a data dictionary, and alters no running code, configuration, schema or deployment
- **THEN** it does not declare technical profiles as surfaces
- **AND** its product-surface review records the profiles that the change implementing the design will declare.

#### Scenario: The constructor fixes the active profile set

- **WHEN** the installed constructor rejects active technical profiles or does not verify per-profile evidence receipts
- **THEN** the declared profiles stay inactive in the project profile configuration
- **AND** the per-change surfaces carry the profile evidence, and the decisions record the drift.

#### Scenario: A profile becomes eligible for global activation

- **WHEN** a published constructor version verifies evidence receipts for a declared profile and that profile has real evidence from product work
- **THEN** a bounded change activates the profile with its activation decision and its receipt
- **AND** the doctor, the parity check and the readiness gates report no FAIL after the activation.

#### Scenario: A product change is proposed before the migration closes

- **WHEN** a product change is proposed while issue #103 is still open
- **THEN** its readiness metadata lists #103 as a dependency
- **AND** the propose gate fails until #103 is closed.

#### Scenario: A product change starts before activation

- **WHEN** a product change is proposed while the declared profiles are globally inactive and after issue #103 is closed
- **THEN** its propose gate does not require a global activation
- **AND** its archive gate requires the evidence of the surfaces it declares.

### Requirement: Real-data gate by data type

Real business data that is not personal, such as the catalog and recipes, SHALL be loaded only into MACA's production accounts, and only after the restore rehearsal passes. Personal data SHALL NOT be loaded until MACA confirms the retention periods. A pilot with real data SHALL run before the delivery.

#### Scenario: Personal data before the retention confirmation

- **WHEN** someone tries to load client or recipient data before MACA confirms the retention periods
- **THEN** the load does not proceed, and the D-019 gate stays in force.

#### Scenario: Business data before the restore rehearsal

- **WHEN** someone tries to load the real catalog before the restore rehearsal passes
- **THEN** the load waits for the rehearsal evidence.

