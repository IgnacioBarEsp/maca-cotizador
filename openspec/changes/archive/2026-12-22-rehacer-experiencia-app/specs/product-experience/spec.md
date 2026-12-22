## ADDED Requirements

### Requirement: Quote in ordered steps

A new quote SHALL advance through choosing a bouquet, adjusting its recipe and price, choosing the client, and reviewing and sending. Going back SHALL keep what was written in every step. The bouquet step SHALL show the active bouquets as photo cards with search, SHALL filter the same grid by budget, and SHALL offer to build one from scratch.

#### Scenario: Budget filters the same grid
- **WHEN** the florist turns on «Por presupuesto» and writes an amount
- **THEN** the grid shows only the bouquets that fit, or the closest ones with their floor when none fits.

#### Scenario: New client from the quote
- **WHEN** the florist writes a name and a phone and taps «Listo»
- **THEN** the client is saved and linked to the quote before the sheet closes, and a failed save keeps the written text in the open sheet.

#### Scenario: Leave the client for later
- **WHEN** the florist taps «Después»
- **THEN** the quote stays saved without a client and its card asks to choose one before sending.

### Requirement: Private client photos in the quote

The client step SHALL let the florist add up to 3 photos from the camera or the gallery and remove them with «Deshacer». The photos SHALL be stored with the quote, SHALL pass to its order and to another version, and SHALL NOT appear in anything shared.

#### Scenario: Add a photo
- **WHEN** the florist picks a photo in «¿Para quién?»
- **THEN** it is saved with the quote and survives later edits of the recipe.

### Requirement: Season results stay out of the daily path

The season results SHALL open only from «Ajustes → Resultados de temporada». «Hoy» and «Pedidos» SHALL NOT offer them. The screen SHALL be read-only.

#### Scenario: Looking for the results of a season
- **WHEN** the florist opens «Ajustes» and taps «Resultados de temporada»
- **THEN** the last season that started shows what was sold, its orders by state and the accepted quotes
- **AND** «Pedidos» has no row that leads to it.

### Requirement: Reserved confirmation

After an order is reserved, the app SHALL show «Apartado» with its delivery day, its shift or hour and what is still owed, and SHALL offer «Mandar comprobante» as its single filled action and «Ver pedido». The check SHALL be drawn once in 500 ms, or appear already drawn with «Reducir movimiento». Going back SHALL return to the tab where the florist started, never to the form.

#### Scenario: Reserved for delivery
- **WHEN** an order is reserved for Saturday the 19th in the first shift
- **THEN** the screen says «Sábado 19 de diciembre · Turno 1» and «Mandar comprobante» opens the receipt.

## MODIFIED Requirements

### Requirement: Quote editor on the base system with a counter view

The quote editor SHALL show the bouquet photo and name, its size when there are several, the full recipe with a − and + stepper around a typed quantity, and an action footer with the price and «Continuar». Cost, gain and tariffs SHALL only appear in the sheet that the footer opens with «Cambiar precio», so there is no separate counter mode. The sheet SHALL offer the tariffs with the names the florists use, a typed price, the cost and gain (a loss SHALL say «pierdes»), season prices when they exist, and «Motivo del precio (opcional)» only when the price is below the lowest reference or below the cost of the lines charged at their own price. The − of a line at one step SHALL remove the line with a 5 s «Deshacer». The editor SHALL render in Day; Night SHALL only be reachable with `?tema=noche` in a development or QA build. The editor SHALL NOT write colors, radii or fonts by hand.

#### Scenario: Cost stays out of the screen
- **WHEN** the editor is open with the price sheet closed
- **THEN** the screen shows no cost, gain or tariff.

#### Scenario: Tariff names
- **WHEN** the rule keeps the seed tariffs ×2.60, ×1.80 and ×1.75
- **THEN** the sheet reads «100 %», «80 %» and «75 %» with their prices, and a typed price marks none.

#### Scenario: Remove a flower with undo
- **WHEN** the florist taps − on a line at its last step
- **THEN** the line leaves the recipe and a notice offers «Deshacer» for 5 s.

#### Scenario: Day until lote 7
- **WHEN** a production build opens the editor with `?tema=noche`
- **THEN** the editor renders in Day.

#### Scenario: Large text
- **WHEN** the editor is captured at 360 × 800 with text at 200 %
- **THEN** no word is split, no box leaves the screen, every control measures at least 48 and no text sits under a control of its own line.

### Requirement: Quote card on the base system

The quote card SHALL show a «⋮» button named «Acciones de la cotización» when the florist has actions, the quote's state as the title, the client's document, and an action footer with the price, «Anticipo $X» and a single filled button. The document SHALL show the bouquet photo at 4:5 when there is one and SHALL reserve no space and give no instruction when there is none, followed by the bouquet name, its description, «Para: …», the price, «Anticipo para apartar (N %): $X», «Válida hasta el …» and the shop's name with the bow. The document SHALL always render on Day paper. Sharing SHALL leave the quote waiting for the client's answer with a 5 s «Deshacer», and only the florist's own «Ya la mandé» SHALL make the app say that it was sent. Cancelling SHALL ask for confirmation. The card SHALL NOT write colors, radii or fonts by hand.

#### Scenario: Ready to send
- **WHEN** a draft with a client and a price opens its card
- **THEN** the title says «Revisa y envía», the document shows the price, deposit and validity, and the footer shows the price, «Anticipo $X» and «Enviar».

#### Scenario: Shared
- **WHEN** the florist shares the card or marks it sent from «⋮»
- **THEN** the title says «Esperando respuesta de» and the client's first name, the footer offers «Ya aceptó», and «No le interesó», «No la mandé» and «Cancelar cotización» wait in «⋮».

#### Scenario: Without a photo
- **WHEN** the bouquet has no photo
- **THEN** the document starts with the bouquet name, with no empty box and no «Agrega una foto».

#### Scenario: Day paper in Night
- **WHEN** a QA build opens the card with `?tema=noche`
- **THEN** the screen renders in Night, the document renders in Day and a band says the image is always exported on light paper.

#### Scenario: Large text
- **WHEN** the card is captured at 360 × 800 with text at 200 %
- **THEN** no word is split, no box leaves the screen, every control measures at least 48 and «⋮» stays at least 8 px from the title.

### Requirement: A saved payment says how much and what is left

The payment sheet SHALL offer «Todo» with the current amount due when the order has a balance. After saving, the detail SHALL report the amount recorded and the result from a fresh balance: «Falta $Y», «Ya está pagado» or «Pagado de más $Z». Every money figure, including in an editable field once it loses focus, SHALL use a format such as `$1,040.00`. An overpayment SHALL require confirmation of the excess for that amount and that balance. When the order could not be read again after a write, the app SHALL show neither the stale balance nor cached payment or history amounts, keep a fixed notice with a way to read again, and refrain from confirming outcomes based on those stale figures.

#### Scenario: Settling the balance
- **WHEN** the florist uses «Todo» and saves $480.00 on an order with $40.00 paid of $520.00
- **THEN** the detail says «Pago de $480.00 anotado · Ya está pagado» and offers no direct further charge.

#### Scenario: Paying more than what is left
- **WHEN** the florist types $700.00 on an order with $520.00 left
- **THEN** the sheet says that $180.00 stay in the client's favour and «Guardar pago» stays off until she taps «Sí, anotar de más»; if another payment arrives meanwhile, she confirms again.

#### Scenario: A view not read again
- **WHEN** a payment is saved and reading the order again fails
- **THEN** the detail may confirm only the recorded payment amount; the detail, delivery and cancellation views, receipt, history and agenda hide the stale figures, and the notice «Tu cambio se guardó, pero esta pantalla puede mostrar datos anteriores.» stays with a way to read again until a read works.

### Requirement: One place per destination

Each destination of the app SHALL live in exactly one place:
- clients SHALL be the «Clientas» tab;
- loading the Excel list of flowers and supplies SHALL be «Cargar desde Excel» in «Catálogo»;
- «Ajustes» SHALL open from the gear and hold only how the shop works, how this phone behaves and the season results, and SHALL NOT repeat an entry of «Catálogo», «Clientas» or «Pedidos».

#### Scenario: Looking for the Excel import
- **WHEN** the florist opens «Catálogo»
- **THEN** it offers «Cargar desde Excel»
- **AND** «Ajustes» does not offer loading the Excel.

#### Scenario: Opening clients
- **WHEN** the florist taps the «Clientas» tab
- **THEN** the client list opens with its search and «Agregar clienta»
- **AND** a quote opened from a client file returns to that file.

### Requirement: Ajustes explains itself with real data

The «Ajustes» home SHALL list one plain row each for «Precios», «Reglas de cotización», «Envíos», «Avisos», «Resultados de temporada», «Cuenta» and «Ayuda». Each row except «Resultados de temporada» and «Ayuda» SHALL show a real workshop or phone datum. «Precios» SHALL show the names of the prices, or how many there are when there are more than three. «Cuenta» SHALL say how many people wait for approval. When something needs the florist to keep saving, a notice above the rows SHALL say it and open «Guardado»; otherwise «Ajustes» SHALL say nothing about saving. Validity days and deposit percent SHALL be shown and edited in «Reglas de cotización».

#### Scenario: Reading what prices do
- **WHEN** the workshop keeps the three prices it started with
- **THEN** the «Precios» row reads «100 %, 80 % y 75 %».

#### Scenario: Catalog without a priced bouquet
- **WHEN** no bouquet of the catalog has a computable price
- **THEN** the «Precios» row still shows the names of the prices.

#### Scenario: Changing the deposit
- **WHEN** the florist changes the deposit percent in «Reglas de cotización» and saves
- **THEN** new quotes and the «Reglas de cotización» row use the new percent.

### Requirement: Preferences stay on this phone

«Avisos» SHALL let the florist turn vibration and sounds on or off and choose «Reducir movimiento»; while it is off, motion SHALL follow the phone. The order reminders switch SHALL be available only in a supported mobile app with a linked account. Otherwise it SHALL be disabled and explain why. The Ajustes summary SHALL reflect whether reminders can actually be delivered. Preferences SHALL be stored only on this phone, SHALL never be synced or sent to the server, SHALL apply across the app at once, and SHALL be kept after the app restarts.

#### Scenario: Turning vibration off
- **WHEN** the florist turns vibration off and then taps − or + in a quote
- **THEN** no haptic fires and the visual change still shows
- **AND** vibration is still off after the app restarts.

#### Scenario: Turning order reminders off
- **WHEN** the florist turns order reminders off
- **THEN** the scheduled order reminders are cancelled and no new one is scheduled until they are turned on again.

#### Scenario: Preferences never leave the phone
- **WHEN** the florist changes any preference while signed in with the account
- **THEN** no record or operation with that preference enters the sync outbox
- **AND** the other phone of the shop keeps its own preferences.

### Requirement: Precios y descuentos muestra los precios del taller

«Precios» SHALL show the workshop prices as plain rows with the names the florists use. The principal price SHALL be the first row. The prices the workshop started with SHALL read «100 %», «80 %» and «75 %», whatever percentage their multiplier gives, and a percentage name SHALL NOT read «Al N %». With a catalog bouquet whose cost can be computed, one line SHALL name that bouquet and its cost, and each row SHALL show its sale price, its multiplier and its gain or loss. A promotion SHALL say «Promoción». The amounts SHALL apply the workshop rules for add-ons charged at their own prices.

#### Scenario: Pricing the demonstration bouquet
- **WHEN** the bouquet costs $200 entirely subject to the multiplier and the stored factors are × 2.6, × 1.8 and × 1.75
- **THEN** «100 %», «80 %» and «75 %» show sale prices of $520, $360 and $350 respectively
- **AND** the rows show gains of $320, $160 and $150.

#### Scenario: A bouquet includes an add-on charged at its own price
- **WHEN** a bouquet has $100 under the multiplier and a $50 add-on at its own price, with × 2.6 as the base
- **THEN** the first row shows $310 and a gain of $160.

#### Scenario: No calculable example is available
- **WHEN** the catalog has no bouquet with a computable cost
- **THEN** the rows remain available without sample amounts.

### Requirement: The price editor keeps one principal price and previews edits

Tapping a price, or «Agregar precio», SHALL open its sheet with the name, the number that multiplies the cost and what the demonstration bouquet sells for and leaves with that number. «Guardar» SHALL save that price at once and close the sheet; closing the sheet any other way SHALL write nothing. While the name is empty or repeated, or the number is not valid or repeats another price, «Guardar» SHALL be disabled and say why, naming the prices as the list shows them. A new price named as a percentage SHALL offer the multiplier of that percentage of the principal price. «Quitar precio» SHALL be offered for every price except the principal one. The list SHALL hold at most ten prices.

#### Scenario: Live adjustment
- **WHEN** the florist opens «80 %» and writes 1.85 for a $200 bouquet
- **THEN** the sheet says that it sells for $370 and leaves $170
- **AND** nothing is written until «Guardar».

#### Scenario: Adding an incomplete price or reaching the limit
- **WHEN** the florist opens «Agregar precio» and leaves the name empty
- **THEN** «Guardar» is disabled and says what is missing.
- **AND WHEN** the list already contains ten prices
- **THEN** «Agregar precio» is disabled and says that one must be removed first.

#### Scenario: Discarding a change
- **WHEN** the florist changes a price in its sheet and closes the sheet without «Guardar»
- **THEN** the stored prices stay and no operation is queued.

#### Scenario: Closing a review without an overwrite
- **WHEN** the prices changed on another phone at the same time
- **THEN** «Precios» says so and «Revisar» shows what the florist had changed here, with «Guardar estos precios» and «Dejar los de ahora»
- **AND** leaving the review with changes asks first, and nothing is overwritten until she saves.

#### Scenario: An old label is a percentage
- **WHEN** the starting price «80 %» keeps multiplier × 1.8 and the base is × 2.6
- **THEN** it is shown as «80 %» with the same multiplier and amounts, and the stored name does not change.

### Requirement: Special date reminders

«Avisos» SHALL offer one switch for the special dates, «Avisarme antes de fechas fuertes». While it is on, one row, «Tus fechas», SHALL say how many dates send a reminder and open the list of Mexican dates, graduations and the florist's own dates, from the nearest to the farthest. While it is off, «Avisos» SHALL show nothing else about dates, and each date SHALL keep its choice for when it is turned on again. Where the platform has no reminders, the switch SHALL be off and disabled and say «Solo en la app del teléfono».

Tapping a date or «Agregar fecha» SHALL open a short sheet with its name and its day written as «15 de mayo», «15 may» or «15/5», and SHALL write nothing until «Guardar». An impossible day SHALL say why under its field. The sheet of a saved date SHALL have «Avisarme de esta fecha»; turning it off SHALL stop its reminder, keep it in the list with «Sin aviso» and delete nothing. «Día de la Mujer» (8 de marzo) SHALL NOT be one of the Mexican dates: a phone that saved it as it came SHALL stop offering it, and one where the florist changed its name or day SHALL keep it as her own date. A Mexican date SHALL never be deleted; when its name or day was changed, its sheet SHALL offer to bring back the original. A date the florist added SHALL be removable from its sheet, with «Deshacer» in the notice that follows; if the list is full again, the app SHALL say that the date did not come back and why.

Dates saved by an earlier version SHALL be brought in once, only while this version has saved nothing, and SHALL keep their name, day and reminder, even beyond 30. A Mexican date the florist had removed SHALL come back turned off. The key an earlier version wrote SHALL NOT be written again. Every date SHALL be saved in one write; if it fails, nothing SHALL change. If the saved dates are damaged, every date that can still be read SHALL be kept; with none, the Mexican dates SHALL come back with the general switch off. While the switch is on, «Avisos» and the list SHALL say that the dates need a review; with the switch off nothing says it, and turning it on saves the list as it is. Nothing SHALL be written until the florist saves a change. The florist SHALL be able to keep 30 dates of her own; the Mexican ones SHALL NOT count. The limit SHALL apply only when adding: more saved dates SHALL all be kept, and at the limit the list SHALL say in one line why another does not fit.

When enabled, the app SHALL schedule local device notifications (`maca-fechas-` prefix, separate from order reminders `maca-pedidos-`) 7 days before each date that is turned on at `09:00` (`America/Mexico_City`), and tapping a notification — including cold start — SHALL open «Ajustes → Precios» with the sheet of a promotional price already written, without saving it.

#### Scenario: Ajustes displays Fechas especiales switch and upcoming dates inline
- **WHEN** the florist opens «Ajustes → Avisos» with the dates off
- **THEN** she sees only the switch «Avisarme antes de fechas fuertes»
- **AND** turning it on shows «Tus fechas» with how many dates send a reminder.

#### Scenario: Turning one date off
- **WHEN** the florist turns off «Navidad» in its sheet and later turns it on
- **THEN** its reminder stops and the date stays in the list as «25 de diciembre» with «Sin aviso»
- **AND** turning it on schedules it again with the day it had.

#### Scenario: «Día de la Mujer» is not a Mexican date
- **WHEN** the florist opens the dates on a phone that saved «Día de la Mujer» (8 de marzo) as it came, or on a new one
- **THEN** the list does not offer it
- **AND** where she changed its name or its day, it stays as her own date.

#### Scenario: Turning every reminder off
- **WHEN** the florist turns off the general switch
- **THEN** «Tus fechas» is not shown and no date reminder stays scheduled
- **AND** turning it on again restores the choice of each date.

#### Scenario: Removing her own date
- **WHEN** the florist removes «Aniversario del taller» from its sheet
- **THEN** the notice says «Quitaste «Aniversario del taller».» with «Deshacer», which returns the same date, day and reminder
- **AND** a Mexican date does not offer «Quitar fecha».

#### Scenario: Opening dates saved by an earlier version
- **WHEN** the saved list has «Día de las Madres» moved to 9 May, one date of her own and no «Navidad»
- **THEN** the first two keep their day and their reminder, and «Navidad» appears turned off.

#### Scenario: Damaged saved dates
- **WHEN** the saved dates were cut while being written, after one date of her own
- **THEN** that date appears, the list asks her to review it and nothing is written
- **AND** with nothing readable, the Mexican dates come back with the general switch off, and «Avisos» does not say that dates were lost.

#### Scenario: Tapping a special date reminder opens Precios y descuentos without saving automatically
- **WHEN** the florist receives a scheduled reminder 7 days before an active date and taps it
- **THEN** the app opens «Ajustes → Precios» with «Promoción de <fecha>» written in a new price and saves nothing until «Guardar»
- **AND** toggling or updating special dates never cancels or alters order reminders (`maca-pedidos-`).

### Requirement: Ajustes takes nothing away without a way back

In «Ajustes», every price, date, shift, zone or day without delivery that is taken away SHALL be followed by a notice that says what was removed and offers «Deshacer», which returns it to its place. Removing a person's access and deleting the account SHALL ask first and say what is lost.

In «Guardado», the action of a rejected change SHALL say its real effect: «Quitar aviso» when the account keeps what was already saved, and «Borrar» with the name of the record when it never reached the account and would be deleted from this phone. Its line SHALL keep «Deshacer», without a timer, while that screen stays open. Several rejected changes of one record SHALL be one notice, except those reviewed on another screen. A record SHALL NOT be deleted while another notice of it remains, a later change is pending or another record names it. Prices and quote rules SHALL never be deleted: their notice SHALL say «Quitar aviso». That action and «Entendido» SHALL be written only when the florist leaves the screen. While «Deshacer» is open, the lock, the background, closing the app or changing the account SHALL write nothing and delete nothing. If the record changed in the meantime and the action would now delete it without having said so, it SHALL NOT delete it and the notice SHALL stay.

#### Scenario: Discarding price changes by mistake
- **WHEN** the florist removes a price and then taps «Deshacer»
- **THEN** the same price comes back to its place, with its name and its multiplier.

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

### Requirement: The saving indicator never claims what is not true

The saving indicator SHALL say «Guardado» only when the account holds every change, SHALL say «Sin conexión», with how many changes are only on the phone, whenever there is no network, and SHALL say «N por resolver» counting the same rows that the «Guardado» screen shows.

#### Scenario: No network and nothing waiting
- **WHEN** the phone is linked, has no pending change and loses the network
- **THEN** the indicator says «Sin conexión» and never «Guardado».

#### Scenario: Copies to capture again
- **WHEN** one rejected change and two copies left by a restore are shown in the «Guardado» screen
- **THEN** the indicator says «3 por resolver».

### Requirement: Notices, sections, states and unsaved exits keep the house look

Outside «Catálogo», the app SHALL NOT show boxed notices, paper cards or pills. Ignacio chose this design in round 1 of #204 on 8 Dec 2026:
- in the supply file, leaving with unsaved changes, by «‹ Catálogo» or by the system's Back, SHALL open the sheet «¿Guardar los cambios?» with «Guardar», «Descartar» in red and «Seguir editando»; its menu SHALL hold «Dejar de ofrecer» and «Borrar», and «Borrar» SHALL ask «¿Borrar «name»?» before deleting;
- in the load from Excel, leaving with rows ready to load or with a list being pasted, by «‹ Catálogo» or by the system's Back, SHALL open a sheet with «¿Salir sin cargar la lista?», «Descartar la carga» in red and «Seguir con la carga»; with nothing to lose, including a failed load, «Corrige el archivo en Excel» or a rejected catalog, «‹ Catálogo» SHALL leave without asking; touching another tab SHALL change the tab without asking and SHALL keep the load as it was (#264, #416);
- in a counter sale, leaving without saving SHALL ask «¿Salir sin guardar esta venta?» with «Descartar la venta»; the steps to reserve a quote SHALL keep what she chose instead of asking;
- every information, success and error notice SHALL be a semibold line with no background or border, in ink, sage green or red, placed right under what it answers, and an error SHALL still be announced; on the screens built from the base system (#416), it SHALL be the soft color band of that system instead of the line;
- the sections «Cambios que no se pudieron guardar», «Cambios al mismo tiempo» and «Pagos por revisar» SHALL sit on the cream without a card, and the order recipe SHALL be rows with a thin line, without a card, closed by the first row of the order footer;
- the order footer SHALL show «Comprobante del pedido», «Historial del pedido», «Corregir la etapa» when there is an earlier one, and «Cancelar pedido» in red while the order is open, aligned to the margin; Ignacio chose this footer (C) in the footer round of #204 on 9 Dec 2026;
- the welcome, the sign-in form, the key and the phone lock SHALL share one layout of the base system: the brand above and the action below, with the brand folded where she writes, and one filled button; «Olvidé mi clave» and the work done without an account SHALL ask in a sheet that says what is deleted before its buttons;
- a state SHALL be a word of its line joined with « · »: «Práctica» SHALL join the client and folio line of the order, and «¿Qué ramo se lleva?» SHALL show the photo grid of «Elige un ramo».

An automated contract test SHALL fail when a boxed notice, a paper card, a pill or the old exit bars come back.

#### Scenario: Leaving the supply file with changes
- **WHEN** the florist goes back with unsaved changes in a supply
- **THEN** the sheet «¿Guardar los cambios?» opens with «Guardar», «Descartar» and «Seguir editando»
- **AND WHEN** she chooses «Seguir editando»
- **THEN** the sheet closes and the supply keeps its changes.

#### Scenario: Leaving the supply file with the system's Back
- **WHEN** the florist uses the system's Back with unsaved changes in a supply
- **THEN** the sheet «¿Guardar los cambios?» opens
- **AND WHEN** she presses «Descartar»
- **THEN** the supply file closes without saving.

#### Scenario: Leaving the load from Excel with a list ready
- **WHEN** the florist touches «‹ Catálogo» with a reviewed list ready to load
- **THEN** a sheet opens with «¿Salir sin cargar la lista?», «Descartar la carga» and «Seguir con la carga»
- **AND WHEN** she presses «Seguir con la carga»
- **THEN** the sheet closes, the list stays ready and the focus returns to «‹ Catálogo»
- **AND WHEN** she touches another tab instead
- **THEN** the tab changes without asking, and the list is still ready when she comes back to «Catálogo».

#### Scenario: Leaving the load from Excel with nothing to lose
- **WHEN** the florist touches «‹ Catálogo» on the empty load screen, after a failed load or on «Corrige el archivo en Excel»
- **THEN** the app leaves without asking.

#### Scenario: Leaving a counter sale without saving
- **WHEN** the florist goes back from a counter sale with unsaved data
- **THEN** a sheet asks «¿Salir sin guardar esta venta?» and «Descartar la venta» leaves without writing.

#### Scenario: A payment cannot be saved
- **WHEN** saving a payment fails
- **THEN** the reason shows in the red band of the payment sheet, and what she wrote stays.

#### Scenario: The order footer
- **WHEN** the florist opens the recipe of an order
- **THEN** «Comprobante del pedido» and «Historial del pedido» follow the recipe, then «Corregir la etapa» when there is an earlier stage, and «Cancelar pedido» last, in red.

#### Scenario: Picking a bouquet to quote
- **WHEN** the florist starts a counter sale from a bouquet
- **THEN** «¿Qué ramo se lleva?» shows the offered bouquets in the photo grid of «Elige un ramo».

#### Scenario: A practice order
- **WHEN** the florist opens a practice order
- **THEN** «Práctica» reads at the end of the client and folio line, without a pill.

#### Scenario: A card or pill comes back
- **WHEN** a screen mounts a card or a tag, or a notice gets a background again
- **THEN** the design contract test fails.

#### Scenario: Signing in on a phone with work done without an account
- **WHEN** the florist enters her email and password in «Entra con tu cuenta» and the phone has work done without an account
- **THEN** a sheet says what goes to the account and what is deleted here, with «Llevarlo a mi cuenta» when it can be carried, «Seguir sin cuenta» and «Borrar de este teléfono y entrar» last, in red
- **AND** closing the sheet changes nothing.

#### Scenario: Forgetting the key
- **WHEN** the florist taps «Olvidé mi clave»
- **THEN** a sheet asks «¿Borrar lo de este navegador?», says what is lost, and «Cancelar» deletes nothing.

### Requirement: Reserve an order on the base system

Reserving an order from an accepted quote SHALL take three screens with one question each, built from the base design system: the delivery day, how it is delivered, and the deposit. Going back, or leaving to the quote, SHALL keep every choice until the order is saved. The day SHALL be picked in a month calendar that shows how many orders each day already has and dims the days without delivery; a day less than 48 hours away SHALL warn and let the florist continue. «Recoge en tienda» SHALL ask for an optional hour and who picks it up; «A domicilio» SHALL ask for the shift, the street, references, the delivery cost and who receives it. The deposit screen SHALL name the promised amount, which the delivery cost SHALL NOT change, and SHALL ask whether it was already received with nothing chosen in advance. «Todavía no» SHALL save the order without a payment and without a reason. «Ya lo recibí» SHALL ask for the method and the day, «Hoy», «Ayer» or «Otro día», without typing. An amount above the total SHALL ask «Sí, anotar de más» before it can be saved. The footer SHALL show «Falta $X» or «Pagado $total» and a single filled action, «Apartar», which SHALL say why while it is off. The screens SHALL NOT write colors, radii or fonts by hand.

#### Scenario: With the promised deposit
- **WHEN** the florist reserves a $1,080.00 quote with a 50 % deposit and an $80.00 delivery, and says that she received the deposit
- **THEN** the title asks for $540.00, and the footer shows «Falta $620.00».

#### Scenario: Without a date
- **WHEN** the calendar opens
- **THEN** no day is chosen and «Continuar» is off with «Elige el día».

#### Scenario: Without a deposit
- **WHEN** the florist chooses «Todavía no»
- **THEN** «Apartar» saves the order waiting for its deposit, with no payment and no reason.

#### Scenario: Less than 48 hours
- **WHEN** the florist picks tomorrow
- **THEN** a notice says «Faltan menos de 48 horas para la entrega.» and «Continuar» stays on.

#### Scenario: A day without delivery
- **WHEN** the florist picks a day without delivery and then «A domicilio»
- **THEN** the screen says «Ese día no hay envíos» and offers «Cambiar el día».

#### Scenario: Large text
- **WHEN** the screens are captured at 360 × 800 with text at 200 %
- **THEN** no word is split, no box leaves the screen, every choice wraps into rows and every control measures at least 48.

### Requirement: Light web start with its fonts offline

The web app SHALL load its five interface fonts as Latin-subset WOFF2 files shipped with their OFL licenses, while the Android and iPhone builds keep the full TTF files. The page SHALL NOT preload the fonts. Every font and script that the web export ships SHALL be precached by the service worker, and every file in the web export SHALL be served at a path that the host answers with the file rather than a redirect; building the service worker SHALL fail and name the path otherwise. The web bundle SHALL omit native-only worklet data.

While the app is open, a 12 s poll that brings nothing new SHALL NOT reread every record or redraw the screens, and SHALL still move the time that «Guardado» shows as «Al día». A push, a download, a conflict, a missing record, a failure, an epoch change, a change of order permission or a different sync state SHALL refresh the screens. When the read that refreshes the screens fails, every later poll SHALL read again until one succeeds, and only the newest read SHALL reach the screens, so a slower older read never hides newer data.

#### Scenario: Opening without a connection
- **WHEN** the florist opens the web app with no connection after one visit online
- **THEN** every screen uses MACA's fonts and not the system ones.

#### Scenario: A path the host would redirect
- **WHEN** any exported file, precached or not, has a character such as «@» or «+» in its path
- **THEN** building the service worker fails and names the path
- **AND** nothing is published with that file.

#### Scenario: A font left out of the offline copy
- **WHEN** an exported font is not in the precache list
- **THEN** building the service worker fails and names the font.

#### Scenario: A quiet poll
- **WHEN** a 12 s poll finds nothing to send or download
- **THEN** no screen redraws and no record is reread
- **AND** «Guardado» shows the time of that poll.

#### Scenario: A poll with news
- **WHEN** a poll downloads an order, sends a change, meets a conflict or a failure, or the order permission changes
- **THEN** the screens refresh and show the new state.

#### Scenario: The read for the screens fails
- **WHEN** a poll downloads an order but reading it for the screens fails
- **THEN** the next poll reads again even if it brings nothing new
- **AND** the order appears and the notice that the screen could not be updated goes away.

#### Scenario: An older read ends last
- **WHEN** a read started by a save ends after a newer read that already shows an order just downloaded
- **THEN** the screens keep the newer data and the order stays visible.

#### Scenario: Phones keep their fonts
- **WHEN** the Android or iPhone build is exported
- **THEN** it carries the same TTF fonts as before and no WOFF2 file.

## REMOVED Requirements

### Requirement: The florist can calculate and add a percentage of the complete price

**Reason**: The separate calculator was one more screen for a number the price sheet can offer.
**Migration**: In «Agregar precio», a name such as «85 %» offers the multiplier of that percentage.

### Requirement: Long lists keep their action in view

**Reason**: The price list has at most ten plain rows and shows them all, with «Agregar precio» fixed at the bottom; nothing is folded.
**Migration**: The client list and file are described in `product-quoting`, «Minimal client file».
