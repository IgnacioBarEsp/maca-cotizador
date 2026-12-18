## ADDED Requirements

### Requirement: Project a scoped workshop catalog into the v1.17 quote flow

The app SHALL translate the authorized catalog into the existing in-memory quote and budget contracts without using sample prices, writing a record or activating a screen.

#### Scenario: Read the authorized catalog
- **WHEN** the host supplies a valid workshop catalog and the current session
- **THEN** active models, size recipes, purchases and workshop factors are available without administrative notes, author identifiers or private photo keys.

#### Scenario: Open a scoped selection
- **WHEN** a user chooses a model and size from home or a valid budget result
- **THEN** the editor opens with the correct recipe and price, or starts with a blank recipe and the requested amount when the user chooses to start from scratch.

#### Scenario: Refuse an unsafe selection
- **WHEN** settings are missing, the size is ambiguous, a required purchase is pending or the originating catalog session is stale
- **THEN** the unsafe selection cannot open an editor with a guessed price or a replacement scope.

#### Scenario: Isolate price history and catalog changes
- **WHEN** unrelated sales are present or source records change after projection
- **THEN** the projected model and budget remain isolated from other workshops and later mutations of the original records.
