## ADDED Requirements

### Requirement: Acceptance after «No la mandé» matches the accepted version

An acceptance sent after «No la mandé» or «Ya la mandé» SHALL repeat the accepted version (the frozen quote fields and its client), and the server SHALL apply it only when that version matches the current quote; otherwise the order and its payment SHALL wait for review as a conflict. The phone that marked the quote as not sent SHALL learn that the client's answer was already accepted.

#### Scenario: Same version

- **WHEN** a phone accepts a quote whose frozen fields and client are those of the current version
- **THEN** the server applies the acceptance.

#### Scenario: Same send date and another price

- **WHEN** a phone accepts with the same send date but another price, recipe or title
- **THEN** the acceptance becomes a conflict and the order and payment wait for review.

#### Scenario: The partner already had the answer

- **WHEN** the phone that tapped «No la mandé» syncs after the partner recorded the acceptance
- **THEN** it shows «Tu socia ya tenía la respuesta de la clienta: «…» quedó aceptada.».

#### Scenario: No catalog loaded

- **WHEN** a quote is ready to send and no catalog is loaded
- **THEN** the app says that the prices were not checked and still allows sending.
