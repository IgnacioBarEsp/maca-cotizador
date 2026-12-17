## ADDED Requirements

### Requirement: Navigate the v1.17 workshop

The v1.17 navigation SHALL display Cotizar, Agenda, Clientes and Más in order, with the current destination marked once, a brand shortcut to Cotizar and access to alerts and account. For this navigation only, the four destinations and brand header supersede the older Quoting first tab list and header constraints. The exact tab name «Más» SHALL be allowed in this navigation. The distributed shell SHALL retain its working destinations during development.

#### Scenario: Select a tab
- **WHEN** an operator activates a destination by pointer or keyboard
- **THEN** the host receives one request and selection follows the destination confirmed by the host.

#### Scenario: Drag the selection
- **WHEN** a horizontal drag reaches a different destination or is cancelled
- **THEN** a completed drag requests its destination once and cancellation leaves selection unchanged, including with reduced motion.

#### Scenario: Open workshop shortcuts
- **WHEN** an operator activates the brand, notifications or account control
- **THEN** the header requests the corresponding destination and conveys the current session's alerts and account without exposing any other session.

#### Scenario: Read More in the navigation frame
- **WHEN** an operator views More on narrow and wide screens or with enlarged text
- **THEN** both navigation and the last download action remain accessible without overlap.
