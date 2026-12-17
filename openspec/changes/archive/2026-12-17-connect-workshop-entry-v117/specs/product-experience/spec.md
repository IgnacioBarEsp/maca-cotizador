## ADDED Requirements

### Requirement: Connect the v1.17 welcome to the installed workshop session

The application SHALL select the connected welcome only for an explicitly targeted installation, respect the session and device locks, and use the existing identity services. It SHALL NOT ship simulated identities, grant workshop membership from an access request or silently discard local work.

#### Scenario: Select the entry by installation
- **WHEN** the entry target is missing or differs from the configured workshop
- **THEN** the previous startup route remains selected and no connected form is exposed.

#### Scenario: Require a session
- **WHEN** the selected workshop requires sign-in and the device has no linked account
- **THEN** a seen welcome marker cannot grant guest access and the device lock still takes priority.

#### Scenario: Register an awaiting account
- **WHEN** the service accepts an access request without linking an authorized account
- **THEN** the operator sees the pending state without access to the workshop.

#### Scenario: Sign in and recover
- **WHEN** the operator uses the connected sign-in or recovery form
- **THEN** the chosen session method runs once, recovery does not grant access and only a successful authorized link can open that account.

#### Scenario: Preserve local work
- **WHEN** linking needs a decision about work stored without an account
- **THEN** the application preserves that work without automatic discard or transfer.

#### Scenario: Keep guest data apart across sessions
- **WHEN** an authorized account opens on a device holding guest work
- **THEN** that work remains in the protected local store, outside the linked records and outbound queues, and closing the account recovers it only for permitted guest use.

#### Scenario: Interrupt or revoke an installation
- **WHEN** a transition is interrupted or access is revoked
- **THEN** a retry preserves the guest work without duplicate writes, account revocation keeps it separate and device revocation removes it.
