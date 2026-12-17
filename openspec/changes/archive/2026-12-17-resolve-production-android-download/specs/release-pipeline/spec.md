## ADDED Requirements

### Requirement: Resolve a published production Android download

The client SHALL look up public production Android releases only on demand. It SHALL return only the canonical direct URL of the highest eligible production version with evidence from the signing workflow.

#### Scenario: Compare versions across pages
- **WHEN** a later page lists a greater numeric stable version alongside previews and drafts
- **THEN** the result selects the highest published production version and its exact arm64 APK.

#### Scenario: Block incomplete publication
- **WHEN** the highest production release lacks the expected pair of assets or matching verification metadata
- **THEN** no link is returned even if a lower version is complete.

#### Scenario: Avoid downgrades
- **WHEN** no stable production version is at least as recent as the installed version
- **THEN** the result indicates that no suitable release is available.

#### Scenario: Recover from a failed lookup
- **WHEN** a request times out or is cancelled during lookup
- **THEN** the request yields no download, a later retry can succeed and simultaneous taps share the in-flight lookup.
