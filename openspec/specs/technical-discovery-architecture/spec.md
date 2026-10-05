# technical-discovery-architecture Specification

## Purpose
Exigir que la selección técnica del producto se base en evidencia: ningún perfil técnico se activa sin una comparación documentada, un ADR aprobado y un change acotado, y la universalidad sin conexión se prueba en lugar de suponerse.
## Requirements
### Requirement: Technical selection remains evidence-gated

The repository SHALL keep every product technology profile inactive until a documented comparison, proposed ADR, owner approval and a bounded implementation change exist.

#### Scenario: A preferred framework is discussed

- **WHEN** Expo/React Native or another framework is identified as a preferred candidate
- **THEN** the discovery records it as a recommendation with assumptions, risks and alternatives
- **AND** it does not install dependencies, select a provider or activate a product profile.

#### Scenario: The owner approves a technical direction

- **WHEN** the owner approves a proposed architecture
- **THEN** a separate change records the ADR, profiles, cost/license decision, privacy/ownership rules, tests and rollback before implementation starts.

### Requirement: Offline universality is tested, not assumed

The architecture discovery SHALL require a concrete validation plan for local durability, reconnection, concurrent changes, recovery and platform coverage before claiming equivalent offline behavior on Android, iPhone and web.

#### Scenario: A local storage library appears to support multiple platforms

- **WHEN** documentation describes support with alpha, experimental or platform-specific conditions
- **THEN** the discovery records that limitation and requires a targeted spike
- **AND** it does not claim equal production behavior without the spike evidence.

#### Scenario: Two accounts change the same record while disconnected

- **WHEN** the future architecture is designed for reconnection
- **THEN** it records the owner preference that the last server-accepted change wins for ordinary editable data
- **AND** it requires a server-defined revision or append-only operation for a quote, order state or payment annotation that would be unsafe to replace wholesale
- **AND** it includes a negative test that detects silent overwrite, lost revision or duplicate mutation.
