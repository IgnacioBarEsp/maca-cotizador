## MODIFIED Requirements

### Requirement: Agenda and confirmed supplies summary

For the pilot, the «Pedidos» tab SHALL open with its title («Hoy») acting as the in-place filter selector for `Hoy`, `Mañana`, `Próximos días` (after tomorrow) and `Cancelados` as ink-check rows, without segmented controls, eyebrows or extra header drawings, and SHALL display the full selected day without truncation. Its search field SHALL be labeled «Clienta o ramo» and search across all delivery days and cancelled orders by folio/base/suffix, client or bouquet, showing the order's day or cancelled label when it differs from the selected filter or under `Próximos días`. Agenda rows SHALL display time, bouquet, client, abbreviated delivery area (never full address) and balance in editorial ink without repeated cards or amount panels. When the post-pilot supplies summary is approved, it SHALL follow its declared rational-unit grouping and exclusion rules.

#### Scenario: Filtering the agenda from the title including upcoming days
- **WHEN** the florist taps «Hoy» on «Pedidos» and chooses «Próximos días»
- **THEN** only non-cancelled orders with a delivery date strictly after tomorrow appear in date/shift/folio order, each showing its day without duplicating `Hoy` or `Mañana`.

#### Scenario: Global agenda search across days and cancelled orders
- **WHEN** the florist is viewing «Hoy» and types a client, bouquet or folio suffix matching tomorrow's or a cancelled order
- **THEN** the list shows that matching order with its day or «Cancelado» label and keeps full delivery addresses hidden.
