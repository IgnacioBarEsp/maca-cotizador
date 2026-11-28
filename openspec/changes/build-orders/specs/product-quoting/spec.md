## MODIFIED Requirements

### Requirement: Quote states and history

A quote SHALL have the states of the data model: `borrador`, `enviada`, `aceptada`, `rechazada` and `cancelada`, with its transitions, including a direct single-step transition from `borrador` to `aceptada` when `entry` is `mostrador` (D-017). Sharing a draft, or marking it as sent, SHALL move it to `enviada` and set its sending date and its validity date. The validity date SHALL be the local date of `America/Mexico_City` plus the days of the editable setting, 3 by default. A sent quote whose validity date has passed SHALL be shown as «Vencida» without writing anything. The «Cotizaciones» tab SHALL list every quote with its client, bouquet, total, state and date. An accepted quote SHALL offer «Convertir en pedido» (or «Ver pedido» once converted). The tab SHALL filter by state and search by client or bouquet, ignoring case and accents. The quoting tab SHALL list the drafts and, under «Por responder», the sent quotes without an answer. Each quote SHALL say who made it and when.

#### Scenario: Sending a draft
- **WHEN** the florist shares a draft that has a client
- **THEN** the quote becomes `enviada`, with its sending instant and a validity date three local days later
- **AND** its prices are frozen.

#### Scenario: The client answers
- **WHEN** the florist taps «Ya aceptó» on a sent quote
- **THEN** the quote becomes `aceptada`, with its acceptance instant
- **AND WHEN** she taps «No le interesó» on another one
- **THEN** that quote becomes `rechazada`, with its closing instant.

#### Scenario: An expired quote
- **WHEN** the local date passes the validity date of a sent quote
- **THEN** the lists and the quoting tab show it as «Vencida»
- **AND** its stored state stays `enviada` and nothing is written.

#### Scenario: A transition the data model does not allow
- **WHEN** an operation moves an accepted quote back to `borrador`
- **THEN** the server rejects it as invalid.

#### Scenario: Another version
- **WHEN** the florist taps «Hacer otra versión» on a sent quote
- **THEN** a new draft starts with the same client and lines, at today's prices
- **AND** the sent quote does not change.

#### Scenario: Quotes waiting for an answer
- **WHEN** there are sent quotes without an answer
- **THEN** the quoting tab lists them under «Por responder» with their number.

#### Scenario: Searching the history
- **WHEN** the florist types part of a client's name without its accents in «Cotizaciones»
- **THEN** the list shows that client's quotes.

#### Scenario: A quote made on the other phone
- **WHEN** the other account made a quote
- **THEN** the quote says «La hizo tu socia» and its date.

#### Scenario: Converting an accepted quote
- **WHEN** the florist views an accepted quote that has not been converted yet
- **THEN** she sees «Convertir en pedido» as its primary next action
- **AND** once converted she sees «Ver pedido» with its folio.

#### Scenario: Counter sale in one step
- **WHEN** the florist taps «Venta en tienda» while creating a counter quote
- **THEN** the quote is saved with `entry` `mostrador` and status `aceptada` in one step.

### Requirement: Minimal client file

A client file SHALL hold the name, the phone normalized to E.164 (a 10-digit number gets +52), the contact channel and short notes, and SHALL list the client's quotes and orders. The florist SHALL find a client by name, ignoring case and accents, or by phone, in any format. A sent quote (or non-counter accepted quote) SHALL need a client. Creating a client with the phone of another client on the same phone SHALL warn and offer the existing client. Merging and deletion on request remain out of this requirement until #97.

#### Scenario: Searching by phone
- **WHEN** the florist types «555 000 0001» and a fictitious client has the phone +525550000001
- **THEN** that client appears.

#### Scenario: Sending without a client
- **WHEN** the florist shares a draft that has no client
- **THEN** the product first asks «¿Para quién es?» and sends the quote only after she picks or creates a client.

#### Scenario: A client's quotes
- **WHEN** the florist opens a client's file
- **THEN** it lists that client's quotes with their states.

#### Scenario: A repeated phone
- **WHEN** the florist creates a client with the phone of an existing client
- **THEN** the product warns her and offers to use the existing client.

#### Scenario: A client's orders
- **WHEN** the florist opens a client's file that has converted orders
- **THEN** the file lists those orders with folio, date, total and remaining balance alongside quotes.
