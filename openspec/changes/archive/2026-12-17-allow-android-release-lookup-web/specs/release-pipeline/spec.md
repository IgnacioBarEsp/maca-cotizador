## ADDED Requirements

### Requirement: Restrict browser access for the Android release lookup

The web client policy SHALL allow the exact HTTPS path for public MACA release metadata without adding permission to connect to other GitHub paths or to load executable content.

#### Scenario: Allow pagination on the release listing
- **WHEN** the web client requests a page of the public release listing under the new policy
- **THEN** the browser permits the request while retaining existing application and identity sources.

#### Scenario: Deny unrelated connections
- **WHEN** a request targets a sibling path, another repository or an unrelated host
- **THEN** the browser refuses that connection before the request reaches the network.
