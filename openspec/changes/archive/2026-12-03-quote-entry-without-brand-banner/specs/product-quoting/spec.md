## MODIFIED Requirements

### Requirement: Quote states and history

A quote SHALL have the states of the data model: `borrador`, `enviada`, `aceptada`, `rechazada` and `cancelada`, with its transitions, including a direct single-step transition from `borrador` to `aceptada` when `entry` is `mostrador` (D-017). Sharing a draft or marking it as sent SHALL move it to `enviada` and set its sending and validity dates. Validity SHALL use the local `America/Mexico_City` date plus the editable setting (3 days by default). An expired sent quote SHALL display «Vencida» without a write. «Ya aceptó», «No le interesó» and cancellation SHALL retain their existing explicit confirmation dialog; dismissing it SHALL leave the quote unchanged. A new version SHALL refresh recipe-line snapshots and references at current catalog snapshots, while preserving the negotiated final price and reason; it SHALL never silently reset the agreed amount. The quote history SHALL be opened from «Cotizar» through «Ver todas» (accessible as «Ver todas las cotizaciones») and open on «Todas las cotizaciones» with the title acting as the in-place state selector displaying all seven states («Todas las cotizaciones», «Por responder», «Aceptadas», «Rechazadas», «Vencidas», «Canceladas» and «Borradores») as ink-check rows without segmented controls or an «Otros estados» disclosure. Its search field SHALL be labeled «Clienta o ramo» and search across all quote states ignoring case and accents; rows that do not match the selected filter, or all rows under «Todas las cotizaciones», SHALL show their state on the secondary line. History rows SHALL display the bouquet title, client/date/author context and price in editorial ink without repeated cards, cream-gold panels, tags or eyebrows, and opening a quote SHALL preserve access to conversion and linked order actions in `QuoteShareScreen`. Each quote SHALL show its author and date. A converted accepted quote SHALL show «Ver pedido» with the canonical folio. An accepted quote not yet converted SHALL offer «Convertir en pedido» as its primary next action. «Cotizar» SHALL show drafts, sent quotes without an answer and expired quotes under «Pendientes», with a total count and a summary that opens each listed quote.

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
- **THEN** the quoting tab lists them under «Pendientes» with their waiting state and includes them in the total.

#### Scenario: Searching the history
- **WHEN** the florist types part of a client's name without its accents in the quote history
- **THEN** the list shows that client's quotes.

#### Scenario: Filtering and viewing the history
- **WHEN** the florist opens the quote history and filters by a quote state
- **THEN** the history shows matching quotes in editorial rows with the bouquet name, context and price
- **AND** the title opens the state options as ink-check rows.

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

#### Scenario: Title as state filter with all seven states
- **WHEN** the florist opens the quote history and taps its title
- **THEN** all seven states («Todas las cotizaciones» and the six specific states) expand in place as ink-check rows with no «Otros estados» disclosure or segmented control
- **AND** selecting «Todas las cotizaciones» updates the title to «Todas las cotizaciones» and includes each row's state on its second line.

#### Scenario: Global search across quote states
- **WHEN** the florist is on «Por responder» and types a client or bouquet name matching an expired or accepted quote in «Clienta o ramo»
- **THEN** the list shows that matching quote even outside «Por responder» and labels its row with its actual state.

#### Scenario: Opening unfiltered quote history via Ver todas
- **WHEN** the florist taps «Ver todas» under «Pendientes» in Cotizar
- **THEN** the history opens on «Todas las cotizaciones», including all states (`todas`), even after the florist chose «Por responder» during an earlier visit
- **AND** pressing Back returns to Cotizar.

#### Scenario: Pending quotes summary on Cotizar
- **WHEN** there are sent, expired or draft quotes
- **THEN** «Cotizar» displays «Pendientes» with the total count and summary rows that preserve state, client, date and price and open the tapped quote.
