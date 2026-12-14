## ADDED Requirements

### Requirement: A quote never points at an erased client

The app SHALL refuse to erase a client while a live record or a pending change on the phone names it, and the server SHALL reject a quote whose client is erased, both when it is created and when its client changes.

#### Scenario: Erasing a client with quotes

- **WHEN** the phone tries to erase a client that a quote or an order names
- **THEN** nothing is erased and the refusal says «Esta clienta tiene cotizaciones o pedidos; no se puede borrar.»

#### Scenario: A quote for an erased client reaches the server

- **WHEN** a phone sends a quote whose client was already erased
- **THEN** the server does not apply it and answers `bad_fields:clientId:borrada`.
