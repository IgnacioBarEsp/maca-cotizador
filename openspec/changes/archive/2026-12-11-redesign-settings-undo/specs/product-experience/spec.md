## MODIFIED Requirements

### Requirement: Special date reminders

«Ajustes» SHALL keep the special dates on its own page (`Ajustes A`), as the last row of the board: «Fechas especiales», a general switch, one datum and the list of upcoming Mexican dates, graduations and the florist's own dates, without instructional help lines or duplicate accents. The datum SHALL say how many dates send a reminder and which one will send it first, «Todas apagadas» or «Sin avisos».

The general switch SHALL rule every reminder. While it is on, each date SHALL show its own switch; turning a date off SHALL stop its reminder, keep it in the list with «sin aviso» and delete nothing. While the general switch is off, no date SHALL show a switch and each one SHALL keep its choice for when it is turned on again. Where the platform has no reminders, the general switch SHALL be off and disabled and say «Solo en la app del teléfono».

Adding or changing a date SHALL open a short sheet with its name and its day written as «15 de mayo», «15 may» or «15/5», and SHALL write nothing until «Guardar fecha». An impossible day SHALL say why under its field. A Mexican date SHALL never be deleted; when its name or day was changed, its sheet SHALL offer to bring back the original. A date the florist added SHALL be removable from its sheet, and its line SHALL become «Quitaste <fecha>.» with «Deshacer», without a timer, until she leaves «Ajustes», while the list has room for it; with the list full again «Deshacer» SHALL NOT be offered. The lock SHALL keep the sheet's text and the «Deshacer».

Dates saved by an earlier version SHALL keep their name, day and reminder. A Mexican date the florist had removed SHALL come back turned off. Every date SHALL be saved in one write, apart from the copy that an earlier version reads. An earlier version of the app that opens the saved dates SHALL NOT remind about a date that was turned off, and SHALL NOT lose it. When the earlier version changed its copy, what it received SHALL count as it left it, and a date that did not fit in the copy SHALL come back with its name, day and switch. A Mexican date that sends a reminder and did not fit SHALL stay as it was, unless the copy shows that the earlier version restored the Mexican dates and the date is not there, in which case it SHALL come back turned off. A write interrupted at any step SHALL NOT lose a date, change its name or day, or turn it on or off. If the saved reminders cannot be read, a Mexican date that was turned off SHALL stay off. The florist SHALL be able to keep 30 dates of her own; the Mexican ones SHALL NOT count, and at the limit «Ajustes» SHALL say why another does not fit.

When enabled, the app SHALL schedule local device notifications (`maca-fechas-` prefix, separate from order reminders `maca-pedidos-`) 7 days before each date that is turned on at `09:00` (`America/Mexico_City`), and tapping a notification — including cold start — SHALL open «Ajustes → Precios y descuentos» with a draft promotional price prefilled and selected without auto-saving (`Aviso A`).

#### Scenario: Ajustes displays Fechas especiales switch and upcoming dates inline
- **WHEN** the florist opens «Ajustes»
- **THEN** «Fechas especiales» appears after the other rows, with its switch, its datum and the upcoming dates directly in «Ajustes» (`Ajustes A`), keeping at most 12 visible elements at rest and 0 instructional help lines.

#### Scenario: Turning one date off
- **WHEN** the florist turns off «Navidad» and later turns it on
- **THEN** its reminder stops and the date stays in the list as «25 de diciembre · sin aviso»
- **AND** turning it on schedules it again with the day it had.

#### Scenario: Turning every reminder off
- **WHEN** the florist turns off the general switch
- **THEN** the datum says «Sin avisos», no date shows a switch and no date reminder stays scheduled
- **AND** turning it on again restores the choice of each date.

#### Scenario: Removing her own date
- **WHEN** the florist removes «Aniversario del taller» from its sheet
- **THEN** its line says «Quitaste Aniversario del taller.» with «Deshacer», which returns the same date, day and switch
- **AND** a Mexican date does not offer «Quitar fecha».

#### Scenario: Opening dates saved by an earlier version
- **WHEN** the saved list has «Día de las Madres» moved to 9 May, one date of her own and no «Navidad»
- **THEN** the first two keep their day and their reminder, and «Navidad» appears turned off.

#### Scenario: Coming back after an earlier version changed the dates
- **WHEN** the florist has 30 dates of her own and «Navidad del taller» on 20 December, and an earlier version renames one of her dates
- **THEN** «Navidad del taller» comes back on 20 December with its reminder, and the renamed date keeps its new name.

#### Scenario: Tapping a special date reminder opens Precios y descuentos without saving automatically
- **WHEN** the florist enables «Fechas especiales», receives a scheduled reminder 7 days before an active date, and taps it
- **THEN** the app opens «Ajustes → Precios y descuentos» with «Promoción de <fecha>» prefilled, marked as a promotion and selected without writing any price change until «Guardar precios» is tapped (`Aviso A`)
- **AND** toggling or updating special dates never cancels or alters order reminders (`maca-pedidos-`).

## ADDED Requirements

### Requirement: Ajustes takes nothing away without a way back

In «Ajustes», every action that takes something away SHALL leave what it did and «Deshacer» in the place of what is gone, without a timer, while that screen stays open, and SHALL move the focus there.

In «Precios y descuentos», «Descartar cambios» SHALL say how many changes it discarded, and «Deshacer» SHALL return the whole draft, with the prices it was based on, until she makes another real change. A removed price SHALL leave «Deshacer» in its line and SHALL come back to it. No figure SHALL split between lines at 200 % text. Nothing SHALL be written until «Guardar precios».

In «Tu cuenta y este teléfono», the action of a rejected change SHALL say its real effect: «Quitar aviso» when the account keeps what was already saved, and «Borrar» with the name of the record when it never reached the account and would be deleted from this phone. Several rejected changes of one record SHALL be one notice, except those reviewed on another screen. A record SHALL NOT be deleted while another notice of it remains, a later change is pending or another record names it. Prices and quote rules SHALL never be deleted: their notice SHALL say «Quitar aviso». That action and «Entendido» SHALL be written only when the florist leaves the screen. While «Deshacer» is open, the lock, the background, closing the app or changing the account SHALL write nothing and delete nothing. If the record changed in the meantime and the action would now delete it without having said so, it SHALL NOT delete it and the notice SHALL stay.

#### Scenario: Discarding price changes by mistake
- **WHEN** the florist changes one price, taps «Descartar cambios» and then «Deshacer»
- **THEN** the screen says «Descartaste un cambio.» and the changed price comes back ready to save
- **AND** no operation is queued.

#### Scenario: Taking away the notice of a bouquet that never reached the account
- **WHEN** «Ramo Luna» was rejected and the account does not have it
- **THEN** the notice says «Solo está en este teléfono.» and its action is «Borrar Ramo Luna»
- **AND** after tapping it, the line says «Ramo Luna se borra al salir de aquí.» and the bouquet stays saved until she leaves the screen.

#### Scenario: Two rejected changes of the same bouquet
- **WHEN** the account rejected «Ramo Luna» twice and the florist taps «Borrar Ramo Luna», «Deshacer» and leaves the screen
- **THEN** there was one notice for both, and the bouquet and both rejected changes are still saved
- **AND** if the bouquet is saved again while «Deshacer» is open, leaving the screen does not delete it.

#### Scenario: A client that a quote still names
- **WHEN** a new client was rejected and a quote or an order names her
- **THEN** the action is «Quitar aviso» and the client stays saved.

#### Scenario: Taking away the notice of a bouquet the account has
- **WHEN** only the last change of «Ramo Sol» was rejected and the florist taps «Quitar aviso» and leaves the screen
- **THEN** the notice is gone and «Ramo Sol» stays in the catalog as the account has it.

#### Scenario: The phone locks or another account enters
- **WHEN** «Deshacer» is open for «Ramo Luna» and MACA locks, closes or opens another account's data
- **THEN** nothing is deleted, and the notice is there again when its account opens the screen after a restart.

### Requirement: The phone's status bar is readable

On the phone, the clock and icons of the system's status bar SHALL be dark wherever the app leaves a light background behind them, including the welcome, loading and lock screens.

#### Scenario: Opening a cream screen
- **WHEN** the florist opens any tab, the welcome or the lock screen
- **THEN** the status bar's icons are dark over the cream.
