## MODIFIED Requirements

### Requirement: Quote states and history

A quote SHALL have the states of the data model: `borrador`, `enviada`, `aceptada`, `rechazada` and `cancelada`, with its transitions, including a direct single-step transition from `borrador` to `aceptada` when `entry` is `mostrador` (D-017). Sharing a draft or marking it as sent SHALL move it to `enviada` and set its sending and validity dates. Validity SHALL use the local `America/Mexico_City` date plus the editable setting (3 days by default). An expired sent quote SHALL display «Vencida» without a write. «Ya aceptó», «No le interesó» and cancellation SHALL retain their existing explicit confirmation dialog; dismissing it SHALL leave the quote unchanged. A new version SHALL refresh recipe-line snapshots and references at current catalog prices, while preserving the negotiated final price and reason; it SHALL never silently reset the agreed amount. The quote history SHALL be opened from «Cotizar» through «Tus cotizaciones» and list every quote with client, bouquet, total, state and date. The history SHALL filter by state and search by client or bouquet, ignoring case and accents, and each quote SHALL show its author and date. History cards SHALL follow the visual contract: paper cards with the bouquet photo, bouquet name in editorial serif, protagonist price in the cream-gold `color.softGold` panel, and state. State filters SHALL use one segmented control or a menu, not seven pills. A converted accepted quote SHALL show «Ver pedido» with the canonical folio; an accepted quote not yet converted SHALL offer «Convertir en pedido» as its primary next action. «Cotizar» SHALL continue to list drafts and, under «Por responder», sent quotes without an answer.

#### Scenario: Sending a draft
- **WHEN** the florist shares a draft that has a client
- **THEN** the quote becomes `enviada`, with its sending instant and a validity date three local days later
- **AND** its prices are frozen.

#### Scenario: Sharing the customer card
- **WHEN** the florist chooses «Compartir» from «Lista para enviar»
- **THEN** the same action offers the PNG and its public caption wherever the destination supports both
- **AND** a browser with text-only sharing shares the text and downloads the PNG.

#### Scenario: The client answers
- **WHEN** the florist taps «Ya aceptó» on a sent quote and confirms in the dialog
- **THEN** the quote becomes `aceptada`, with its acceptance instant
- **AND WHEN** she taps «No le interesó» on another quote and confirms
- **THEN** that quote becomes `rechazada`, with its closing instant.

#### Scenario: Dismissing a status confirmation
- **WHEN** the florist dismisses the confirmation for «Ya aceptó» or «No le interesó»
- **THEN** the quote keeps its previous state and no operation is written.

#### Scenario: An expired quote
- **WHEN** the local date passes the validity date of a sent quote
- **THEN** the lists and the quoting tab show it as «Vencida»
- **AND** its stored state stays `enviada` and nothing is written.

#### Scenario: A transition the data model does not allow
- **WHEN** an operation moves an accepted quote back to `borrador`
- **THEN** the server rejects it as invalid.

#### Scenario: Another version
- **WHEN** the florist taps «Hacer otra versión» on a sent quote
- **THEN** a new draft starts with the same client and recipe lines recalculated from the current catalog snapshots
- **AND** it retains the negotiated final price and reason from the prior quote
- **AND** the sent quote does not change.

#### Scenario: Quotes waiting for an answer
- **WHEN** there are sent quotes without an answer
- **THEN** the quoting tab lists them under «Por responder» with their number.

#### Scenario: Searching the history
- **WHEN** the florist types part of a client's name without its accents in «Tus cotizaciones»
- **THEN** the list shows that client's quotes.

#### Scenario: Filtering and viewing the history
- **WHEN** the florist opens «Tus cotizaciones» and filters by a quote state
- **THEN** the history shows matching quotes in visual-contract paper cards with the bouquet photo, serif name, cream-gold price and state
- **AND** the filters appear as one segmented control or a menu, not seven pills.

#### Scenario: Editing a sent quote on the server
- **WHEN** an operation changes the lines or the prices of a sent quote
- **THEN** the server rejects it as invalid and keeps the record unchanged.

#### Scenario: A quote made on the other phone
- **WHEN** the other account made a quote
- **THEN** the quote says «La hizo tu socia» and its date.

#### Scenario: Converting an accepted quote
- **WHEN** the florist views an accepted quote that has not been converted yet
- **THEN** she sees «Convertir en pedido» as its primary next action
- **AND** once converted she sees «Ver pedido» with its folio.

#### Scenario: Offline conversion and canonical conflict recovery
- **WHEN** this accepted quote is converted offline and another device has already converted it before sync
- **THEN** the local conversion remains durably recoverable until conflict resolution
- **AND** «Ver pedido» opens the server's canonical order and folio without discarding payment data silently.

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
