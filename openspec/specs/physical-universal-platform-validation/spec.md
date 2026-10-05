# physical-universal-platform-validation Specification

## Purpose
Registrar la validación física del spike de Expo por superficie (dispositivo, sistema, conexión, fecha y resultado), con el mismo flujo local-first mínimo en cada una y sin datos privados ni conclusiones que la evidencia no respalde.
## Requirements
### Requirement: Execution is traceable by physical surface
The repository SHALL record each attempted physical execution of the isolated Expo spike as an independent surface in E-006, including device model, operating-system version, connection mode, execution date and outcome. E-006 SHALL include the numeric Expo Go or browser version when captured; when it is not captured, it SHALL instead record the test date, the owner's attestation that the latest official store release was installed and the resulting reproducibility limitation.

#### Scenario: Native Android execution is recorded
- **WHEN** the operator opens the spike through Expo Go on an Android device
- **THEN** E-006 records the Android device and system version, numeric Expo Go version or dated latest-store attestation with limitation, connection mode and result without reusing an iPhone or desktop result.

#### Scenario: Native iPhone execution is recorded
- **WHEN** the operator opens the spike through Expo Go on an iPhone
- **THEN** E-006 records the iPhone device and system version, numeric Expo Go version or dated latest-store attestation with limitation, connection mode and result without reusing an Android or desktop result.

#### Scenario: Mobile browser execution is recorded
- **WHEN** the operator opens the spike from Chrome on Android or Safari on iPhone
- **THEN** E-006 identifies the browser and physical device separately from Expo Go and desktop web evidence, preserving a numeric browser version or dated latest-store attestation with limitation.

### Requirement: Each attempted surface exercises the same minimum local-first flow
The repository SHALL record the outcome of create-offline, pending state, persistence after close/reopen, reconnect-and-sync, stale-quotation conflict, and two independent fictitious payment annotations for every attempted physical surface.

#### Scenario: An execution completes the full flow
- **WHEN** a physical surface completes the protocol
- **THEN** E-006 records a `PASS` or `FAIL` outcome for every listed step and states whether the fictional ramo, conflict and two payments remained visible after synchronization.

#### Scenario: A surface cannot reach the full flow
- **WHEN** a platform cannot load the bundle, persist data or complete any protocol step
- **THEN** E-006 records `FAIL`, `BLOCKED` or `SKIP` with the platform, exact step and concise observed error, and the repository SHALL NOT label that surface as verified.

### Requirement: Evidence preserves privacy and decision limits
The validation evidence SHALL use only the fictional spike data and SHALL state that its result does not select a production architecture, provider, backend, identity service, hosting configuration or multi-device synchronization guarantee.

#### Scenario: Results are documented after manual execution
- **WHEN** manual outcomes are incorporated into E-006 and the technical discovery
- **THEN** the documents preserve failed or pending surfaces, do not include MACA data and limit every conclusion to the recorded device, version and test scope.

#### Scenario: No physical execution occurs for a surface
- **WHEN** a device, browser or network is unavailable
- **THEN** the evidence identifies the missing execution as `SKIP` or `BLOCKED` and the discovery keeps that surface pending.
