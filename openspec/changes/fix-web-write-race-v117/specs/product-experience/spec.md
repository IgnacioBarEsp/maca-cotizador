## ADDED Requirements

### Requirement: Keep web writes live across catalog refresh

Every web write SHALL stay authorized while the same store, engine, author and dataScope remain active and the florist keeps permission, even when a sync finishes and refresh replaces the catalog context.

#### Scenario: Sync finishes mid-save

- **WHEN** a sync finishes during a save and refresh creates a new catalog context
- **THEN** the save completes, the screen does not say it failed, and the next save does not duplicate the queued write

#### Scenario: Dates load crosses a refresh

- **WHEN** Dates loads while refresh replaces the catalog context
- **THEN** the load completes for the same session instead of failing because the view changed

### Requirement: Reject writes before queueing when authority changes

A web write SHALL be rejected before queueing when the session closes or changes, or when the florist loses permission to edit.

#### Scenario: Closed or changed session

- **WHEN** the session ends, changes account, changes store, engine, author or dataScope, or loses permission before queueing
- **THEN** nothing is written and the save reports that it is not authorized

#### Scenario: Permission removed between opening and saving

- **WHEN** allowed or canEdit turns false after the action starts but before the write is queued
- **THEN** the workspace preserves the current data and the write is not queued

### Requirement: Never report failure after queueing a write

A store or save flow SHALL NOT report failure when its write is already queued, even if a later live check or reload fails.

#### Scenario: Store check changes after queueing

- **WHEN** the live check turns false just after an inventory or date write is queued
- **THEN** the save returns the saved result and the outbox keeps a single operation

### Requirement: Show the saved booking and release busy

Apartar SHALL show the order already saved even if current() changes while saving, and SHALL release its busy state whenever the component remains mounted.

#### Scenario: Booking saved across a sync

- **WHEN** a sync finishes while a booking save is in flight and the order is already saved
- **THEN** the screen shows the saved order without an error and the confirm button is no longer busy

#### Scenario: Reserve folio across a sync

- **WHEN** a sync replaces the catalog context while the folio is reserved
- **THEN** the reservation completes and the review keeps the folio instead of reporting failure
