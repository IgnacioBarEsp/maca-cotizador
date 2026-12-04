## MODIFIED Requirements

### Requirement: Agenda and confirmed supplies summary

For the pilot, the «Pedidos» tab SHALL open with its title («Hoy») acting as the in-place filter selector for `Hoy`, `Mañana`, `Próximos días` (after tomorrow) and `Cancelados` as ink-check rows, without segmented controls, eyebrows or extra header drawings, and SHALL display the full selected day without truncation. Its search field SHALL be labeled «Clienta o ramo» and search across all delivery days and cancelled orders by folio/base/suffix, client or bouquet, showing the order's day or cancelled label when it differs from the selected filter or under `Próximos días`. Agenda rows SHALL display time, bouquet, client, abbreviated delivery area (never full address) and balance in editorial ink without repeated cards or amount panels. The full agenda SHALL define `Semana` as Monday–Sunday in `America/Mexico_City`, sort by local date then shift/time, distinguish last successful pull from local capture time, and expose cancelled orders in searchable history without counting them active. When the post-pilot supplies summary is approved, it SHALL group `type: 'material'` quantities for `confirmado`, `en_produccion` and `listo` by compatible recipe unit only, using exact rational conversion and each line's frozen `unitsPerPackage`; it SHALL flag incompatible units, exclude `ajuste` and cancelled orders, and state that it does not deduct store stock.

#### Scenario: Supplies summary includes platform orders and excludes adjustments
- **WHEN** today has one converted order and one platform order in `confirmado`, plus one `cancelado` order and one free-amount `ajuste` line
- **THEN** «Flores e insumos por comprar» sums only the `material` lines of the converted and platform orders
- **AND** uses florist headings without displaying the banned word «materiales».

#### Scenario: Mixed package and unit quantities
- **WHEN** the approved supplies summary contains package and unit lines for the same material with a saved `unitsPerPackage` snapshot
- **THEN** it converts them exactly into the recipe unit and sums them
- **AND** a later catalog package-size edit does not change the historical order quantity.

#### Scenario: Incompatible recipe units
- **WHEN** two lines cannot be converted to a common recipe unit
- **THEN** the summary keeps them separate and visibly flags the incompatibility instead of adding unlike quantities.

#### Scenario: Agenda timezone and cancelled history
- **WHEN** a week boundary or delivery time crosses midnight in `America/Mexico_City`
- **THEN** the Monday–Sunday view and date/shift/time ordering use that local calendar
- **AND** cancelled orders are findable in history but excluded from active totals.

#### Scenario: Operational details on an agenda card
- **WHEN** the florist reads a row in Hoy or Mañana or finds it by folio with or without a suffix
- **THEN** the row shows pickup or delivery, «Recoge en tienda» or the abbreviated delivery area, and the exact remaining or overpaid amount.

#### Scenario: Filtering the agenda from the title including upcoming days
- **WHEN** the florist taps «Hoy» on «Pedidos» and chooses «Próximos días»
- **THEN** only non-cancelled orders with a delivery date strictly after tomorrow appear in date/shift/folio order, each showing its day without duplicating `Hoy` or `Mañana`.

#### Scenario: Closing the agenda filter with system Back
- **WHEN** the system Back action is used while the agenda title filter is open
- **THEN** the filter closes and the Agenda keeps its selected day and search.

#### Scenario: Global agenda search across days and cancelled orders
- **WHEN** the florist is viewing «Hoy» and types a client, bouquet or folio suffix matching tomorrow's or a cancelled order
- **THEN** the list shows that matching order with its day or «Cancelado» label and keeps full delivery addresses hidden.
