## ADDED Requirements

### Requirement: Refresh the cached web document when headers change

The web build SHALL revise the cached entry document when its headers change even if the HTML bytes stay identical. It SHALL keep the revision deterministic and preserve unrelated assets and local user storage.

#### Scenario: Change only the document headers
- **WHEN** a new build changes only the headers
- **THEN** the cached document revision changes, other asset revisions remain stable and the header file has no precache URL.

#### Scenario: Restore the previous connection policy
- **WHEN** the browser installs an update and then installs a rollback to the previous headers
- **THEN** after each reload the cached document enforces the corresponding policy offline and previously stored local state is preserved.
