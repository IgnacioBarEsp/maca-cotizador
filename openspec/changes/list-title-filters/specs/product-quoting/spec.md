## MODIFIED Requirements

### Requirement: Quote states and history

A quote SHALL have the states of the data model: `borrador`, `enviada`, `aceptada`, `rechazada` and `cancelada`, with its transitions, including a direct single-step transition from `borrador` to `aceptada` when `entry` is `mostrador` (D-017). Sharing a draft or marking it as sent SHALL move it to `enviada` and set its sending and validity dates. Validity SHALL use the local `America/Mexico_City` date plus the editable setting (3 days by default). An expired sent quote SHALL display «Vencida» without a write. «Ya aceptó», «No le interesó» and cancellation SHALL retain their existing explicit confirmation dialog; dismissing it SHALL leave the quote unchanged. A new version SHALL refresh recipe-line snapshots and references at current catalog snapshots, while preserving the negotiated final price and reason; it SHALL never silently reset the agreed amount. The quote history SHALL be opened from «Cotizar» through «Tus cotizaciones» and open on «Por responder» with the title acting as the in-place state selector displaying all seven states («Todas las cotizaciones», «Por responder», «Aceptadas», «Rechazadas», «Vencidas», «Canceladas» and «Borradores») as ink-check rows without segmented controls or an «Otros estados» disclosure. Its search field SHALL be labeled «Clienta o ramo» and search across all quote states ignoring case and accents; rows that do not match the selected filter, or all rows under «Todas las cotizaciones», SHALL show their state on the secondary line. History rows SHALL display the bouquet title, client/date/author context and price in editorial ink without repeated cards, cream-gold panels, tags or eyebrows, and opening a quote SHALL preserve access to conversion and linked order actions in `QuoteShareScreen`.

#### Scenario: Title as state filter with all seven states
- **WHEN** the florist opens «Tus cotizaciones» and taps the title («Por responder»)
- **THEN** all seven states («Todas las cotizaciones» and the six specific states) expand in place as ink-check rows with no «Otros estados» disclosure or segmented control
- **AND** selecting «Todas las cotizaciones» updates the title to «Todas las cotizaciones» and includes each row's state on its second line.

#### Scenario: Global search across quote states
- **WHEN** the florist is on «Por responder» and types a client or bouquet name matching an expired or accepted quote in «Clienta o ramo»
- **THEN** the list shows that matching quote even outside «Por responder» and labels its row with its actual state.
