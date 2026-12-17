## ADDED Requirements

### Requirement: Request a stable Android download in the v1.17 interface

The application SHALL provide the same accessible download control for the welcome and More layouts. It SHALL request only the direct file approved by the production lookup on user action, display the result in place and prevent duplicate requests or stale actions after exit.

#### Scenario: Request a verified file
- **WHEN** a user activates the control more than once during the same lookup and the result is available
- **THEN** the control requests the file once and announces the version and retry action without claiming installation.

#### Scenario: Recover in place or leave
- **WHEN** no eligible version is available, the request fails or the user leaves during lookup
- **THEN** the first two cases show distinct recoverable messages and leaving prevents late downloads.

#### Scenario: Use either placement
- **WHEN** the control is rendered for welcome or More
- **THEN** the approved text, placement, keyboard operation, polite status and minimum target are preserved at mobile and desktop widths.
