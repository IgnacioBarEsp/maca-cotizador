## ADDED Requirements

### Requirement: Isolate Metro transformations by installation and public configuration

The build SHALL keep the Expo cache prefix and distinguish the selected variant, installation and all public Expo environment inputs without exposing their values in the cache version.

#### Scenario: Change access with a shared cache
- **WHEN** a restricted build follows one allowing guest access in the same temporary directory
- **THEN** the second application uses its own policy without clearing the previous cache.

#### Scenario: Change installation or restore an earlier build
- **WHEN** an installation, public input or variant changes and the original configuration is restored
- **THEN** the new configuration uses a separate cache identity and the original recovers the same identity regardless of key order or unrelated private variables.
