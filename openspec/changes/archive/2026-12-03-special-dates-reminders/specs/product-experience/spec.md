## ADDED Requirements

### Requirement: Special date reminders

«Ajustes» SHALL include the «Fechas especiales» switch row and the editable list of upcoming Mexican special dates, graduations and florist custom dates on the same page (`Ajustes A`) without instructional help lines or duplicate accents. When enabled, the app SHALL schedule local device notifications (`maca-fechas-` prefix, separate from order reminders `maca-pedidos-`) 7 days before each active date at `09:00` (`America/Mexico_City`), and tapping a notification — including cold start — SHALL open «Ajustes → Precios y descuentos» with a draft promotional price prefilled and selected without auto-saving (`Aviso A`).

#### Scenario: Ajustes displays Fechas especiales switch and upcoming dates inline
- **WHEN** the florist opens «Ajustes»
- **THEN** «Fechas especiales» appears with its switch and the editable list of upcoming dates directly in «Ajustes» (`Ajustes A`), keeping at most 12 visible elements at rest and 0 instructional help lines.

#### Scenario: Tapping a special date reminder opens Precios y descuentos without saving automatically
- **WHEN** the florist enables «Fechas especiales», receives a scheduled reminder 7 days before an active date, and taps it
- **THEN** the app opens «Ajustes → Precios y descuentos» with «Promoción de <fecha>» prefilled, marked as a promotion and selected without writing any price change until «Guardar precios» is tapped (`Aviso A`)
- **AND** toggling or updating special dates never cancels or alters order reminders (`maca-pedidos-`).
