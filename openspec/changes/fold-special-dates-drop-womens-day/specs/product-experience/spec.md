## MODIFIED Requirements

### Requirement: Special date reminders

«Ajustes» SHALL keep the special dates in «Preferencias», at its end (P-21): «Fechas especiales», a general switch, one datum and the list of upcoming Mexican dates, graduations and the florist's own dates, without instructional help lines or duplicate accents. The datum SHALL say how many dates send a reminder and which one will send it first, «Todas apagadas» or «Sin avisos».

The general switch SHALL rule every reminder. While it is off, the list of dates, «Ver tus N fechas» and «Agregar fecha» SHALL be hidden. While it is on, each date SHALL show its name, its day and its own switch, whether it is on or off; turning a date off SHALL stop its reminder, keep it in its place with its day, move no other line and delete nothing, and the line SHALL NOT say «sin aviso». With more than three dates the list SHALL be folded to the next three that send a reminder, followed by «Ver tus N fechas». «Fechas especiales» SHALL use the same letter as the other preferences, so at 200 % text it never grows past the screen title. «Día de la Mujer» (8 de marzo) SHALL NOT be one of the Mexican dates: a phone that saved it as it came SHALL stop offering it, and one where the florist changed its name or day SHALL keep it as her own date. While the general switch is off, each date SHALL keep its choice for when it is turned on again. Where the platform has no reminders, the general switch SHALL be off and disabled and say «Solo en la app del teléfono».

Adding or changing a date SHALL open a short sheet with its name and its day written as «15 de mayo», «15 may» or «15/5», and SHALL write nothing until «Guardar fecha». An impossible day SHALL say why under its field. A Mexican date SHALL never be deleted; when its name or day was changed, its sheet SHALL offer to bring back the original. A date the florist added SHALL be removable from its sheet, and its line SHALL become «Quitaste <fecha>.» with «Deshacer», without a timer, until she leaves «Ajustes», while the list has room for it; with the list full again «Deshacer» SHALL NOT be offered. The lock SHALL keep the sheet's text and the «Deshacer».

Dates saved by an earlier version SHALL be brought in once, only while this version has saved nothing, and SHALL keep their name, day and reminder, even beyond 30. A Mexican date the florist had removed SHALL come back turned off. The key an earlier version wrote SHALL NOT be written again. Every date SHALL be saved in one write; if it fails, nothing SHALL change. If the saved dates are damaged, every date that can still be read SHALL be kept; with none, the Mexican dates SHALL come back with the general switch off. Either way «Ajustes» SHALL say that the dates need a review, and nothing SHALL be written until the florist saves a change. Going back to an earlier version is not supported: on Android it requires uninstalling the app, and on the web an earlier version has no reminders. The florist SHALL be able to keep 30 dates of her own; the Mexican ones SHALL NOT count. The limit SHALL apply only when adding: more saved dates SHALL all be kept, and at the limit «Ajustes» SHALL say in one line why another does not fit.

When enabled, the app SHALL schedule local device notifications (`maca-fechas-` prefix, separate from order reminders `maca-pedidos-`) 7 days before each date that is turned on at `09:00` (`America/Mexico_City`), and tapping a notification — including cold start — SHALL open «Ajustes → Precios y descuentos» with a draft promotional price prefilled and selected without auto-saving (`Aviso A`).

#### Scenario: Ajustes displays Fechas especiales switch and upcoming dates inline
- **WHEN** the florist opens «Ajustes → Preferencias»
- **THEN** «Fechas especiales» appears at the end of «Preferencias» (P-21), with its switch, its datum and the upcoming dates, keeping at most 12 visible elements at rest and 0 instructional help lines.

#### Scenario: Turning one date off
- **WHEN** the florist turns off «Navidad» and later turns it on
- **THEN** its reminder stops and «Navidad» stays in its place with «25 de diciembre» and its switch, and no other line moves
- **AND** turning it on schedules it again with the day it had.

#### Scenario: «Día de la Mujer» is not a Mexican date
- **WHEN** the florist opens the dates on a phone that saved «Día de la Mujer» (8 de marzo) as it came, or on a new one
- **THEN** the list does not offer it
- **AND** where she changed its name or its day, it stays as her own date.

#### Scenario: Turning every reminder off
- **WHEN** the florist turns off the general switch
- **THEN** the datum says «Sin avisos», the dates, «Ver tus N fechas» and «Agregar fecha» are hidden and no date reminder stays scheduled
- **AND** turning it on again restores the choice of each date.

#### Scenario: Removing her own date
- **WHEN** the florist removes «Aniversario del taller» from its sheet
- **THEN** its line says «Quitaste Aniversario del taller.» with «Deshacer», which returns the same date, day and switch
- **AND** a Mexican date does not offer «Quitar fecha».

#### Scenario: Opening dates saved by an earlier version
- **WHEN** the saved list has «Día de las Madres» moved to 9 May, one date of her own and no «Navidad»
- **THEN** the first two keep their day and their reminder, and «Navidad» appears turned off.

#### Scenario: Damaged saved dates
- **WHEN** the saved dates were cut while being written, after one date of her own
- **THEN** that date appears, the list asks her to review it and nothing is written
- **AND** with nothing readable, the Mexican dates appear with the general switch off and the same request.

#### Scenario: Tapping a special date reminder opens Precios y descuentos without saving automatically
- **WHEN** the florist enables «Fechas especiales», receives a scheduled reminder 7 days before an active date, and taps it
- **THEN** the app opens «Ajustes → Precios y descuentos» with «Promoción de <fecha>» prefilled, marked as a promotion and selected without writing any price change until «Guardar precios» is tapped (`Aviso A`)
- **AND** toggling or updating special dates never cancels or alters order reminders (`maca-pedidos-`).
