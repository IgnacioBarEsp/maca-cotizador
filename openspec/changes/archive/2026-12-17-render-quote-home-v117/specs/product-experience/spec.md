## ADDED Requirements

### Requirement: Start a quote from the v1.17 home

The v1.17 home SHALL show the workshop date and save status, both starting shortcuts, follow-up and the bouquet catalog. It SHALL use the data supplied for the active session and keep experimental navigation out of the distributed application. For this laboratory screen alone, the shortcuts and catalog SHALL replace the three rows with sample photos and the pending list of Quoting first. The distributed home remains unchanged.

#### Scenario: Request a quote or a summary
- **WHEN** a person activates a shortcut, the save status or a summary action
- **THEN** the host receives one request for the corresponding destination.

#### Scenario: Find a bouquet by flower
- **WHEN** a flower and a search term are selected
- **THEN** matching cards show their applicable minimum or the review notice, and opening a card requests the first matching size.

#### Scenario: Recover from an empty list
- **WHEN** the catalog is empty or the filter matches nothing
- **THEN** the home offers a relevant starting point or a way to clear the filter and does not invent sample bouquets.

#### Scenario: Switch sessions and screen sizes
- **WHEN** the active session changes or text and screen size change
- **THEN** the current session alone supplies the results and summary, and keyboard and pointer users retain access to the actions.
