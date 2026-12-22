# product-quoting Specification

## Purpose
Gobernar la cotización desde un ramo del catálogo: precio a la vista en dos toques, receta ajustable sin cambiar el ramo, precio final editable, cliente obligatorio para enviar, tarjeta y texto para el cliente sin costos ni referencias, estados con su vigencia congelados al enviar, historial con filtros y sincronización entre las dos cuentas. Los requisitos que nombran el taller web, v1.17 o v1.18 rigen la web publicada; los demás de pantalla describen la app sin las banderas del taller web, que es la que lleva el APK de Android. Donde los dos hablan de lo mismo, en la web manda el del taller.
## Requirements
### Requirement: Quote from a catalog bouquet

The product SHALL let the florist start a quote from a catalog bouquet, from «Cotizar → Desde un ramo» or from «Cotizar este ramo» on the bouquet screen. The quote SHALL show the bouquet's photo, recipe, its price at 100 % and the other reference prices without capturing the recipe again. Inside the quote, the florist SHALL be able to change quantities with − and +, choose a size, replace a line with one of its alternatives or with another flower or supply, remove a line and add one. Choosing a size inside the quote editor SHALL compute scaled representable material quantities up to seven decimal places (`decimalPattern(7)`) using exact rational arithmetic and SHALL preserve exact unrounded rational quantities across consecutive size changes unless material lines are manually edited, so that starting from the same recipe and catalog prices produces the same quantities and the exact same price to the cent whether the size price is read from the size list of the bouquet sheet or the size is chosen inside the quoter. Any representable positive scaled quantity within the quote precision range SHALL remain selectable across both paths, while quantities that would underflow to zero or exceed nine integer digits SHALL be rejected explicitly. Changing size SHALL preserve florist-edited material lines, added materials, free adjustment lines, and any manually entered final price and reason without mutating catalog bouquets or sent quotes.

Edits to a quote SHALL leave the source bouquet intact. Saving as a new bouquet SHALL keep the original bouquet and its recipe. A quote SHALL be saved as a draft only after the florist changes it or prepares it to send.

#### Scenario: Price in two taps
- **WHEN** the florist taps «Desde un ramo» and then a bouquet
- **THEN** the quote shows the bouquet's photo, its recipe with − and +, its price at 100 % and its gain. The reference prices and the cost are visible under the final price without opening anything. The final price and gain are visible in the editor.

#### Scenario: Adjusting the quote keeps the bouquet
- **WHEN** the florist removes two stems of a flower in the quote
- **THEN** the quote's prices change
- **AND** the bouquet in the catalog keeps its recipe and its price.

#### Scenario: Saving the adjustment as a new bouquet
- **WHEN** the florist taps «Guardar como ramo nuevo» in the draft preview and gives it a name
- **THEN** the catalog gets a new bouquet with the adjusted recipe
- **AND** the original bouquet does not change.

#### Scenario: A size
- **WHEN** the florist picks a size whose multiplier is 2 starting from the base size
- **THEN** every material quantity of the quote doubles.

#### Scenario: Only looking
- **WHEN** the florist opens a bouquet's quote and leaves without changing anything
- **THEN** no draft is saved.

#### Scenario: Parity between opening a size from the catalog and resizing inside the quoter
- **WHEN** a bouquet has a line with `0.5` packages and a size with multiplier `1.3333`
- **THEN** opening that size directly and switching to that size from the base size inside the quoter both yield quantity `0.66665` and the exact same cost and reference prices to the cent.

#### Scenario: Size prices on the bouquet sheet match the quoter
- **WHEN** the bouquet sheet lists each size with its price and the florist taps «Cotizar este ramo»
- **THEN** the quote opens with the base recipe and the base price shown next to the bouquet name
- **AND WHEN** she chooses one of the listed sizes inside the quote
- **THEN** the quote shows that size's quantities and the exact price to the cent that the sheet listed for it.

#### Scenario: Small positive scaled quantities remain reachable in both paths
- **WHEN** a bouquet has quantity `0.001` and a size with multiplier `0.2`
- **THEN** choosing that size inside the quoter succeeds with quantity `0.0002`, matching opening that size from the catalog.

#### Scenario: Consecutive size switches and manual adjustments keep fidelity
- **WHEN** the florist switches through multiple sizes without intermediate line edits, adds a line or adjustment, or enters a manual final price before switching sizes again
- **THEN** consecutive switches incur no intermediate rounding drift, manual additions, line edits, adjustments, and the manual final price remain intact, and quantities exceeding representable bounds are refused cleanly.

### Requirement: Reference prices and the final price

The quote SHALL show, directly under the final price and without a disclosure, the cost and one reference price for each configured price, using the workshop's independent multipliers when the quote takes its price snapshot. The reference prices SHALL be a single-choice group without dividers between them, and the reference the final price stands on SHALL carry the only ink check; choosing another reference SHALL take one tap and SHALL set the final price to it. A chosen reference, including the one already checked, SHALL keep the final price linked to its rule, so that later quantity, line, size or season changes recalculate the final price with that same reference; only a final price the florist writes SHALL stay fixed and offer the new reference price. The final price SHALL be prefilled with the complete price at 100 %, and the florist SHALL be able to edit it. When the final price matches no reference, no reference SHALL be checked and the editor SHALL show the effective factor in the florist's words, as «tu costo ×» with two decimals, with its position between the reference prices, and SHALL store it with four decimals. The editor SHALL NOT repeat the list price beside the final price, because the reference prices are in sight. A reason SHALL be optional, chosen from «Cliente recurrente», «Ramo sencillo», «Flor de temporada barata» or «Otro» with text. A discount, promotion or charge below the lowest reference or the cost of the lines charged at their own price SHALL NOT require a reason. A supplied reason SHALL remain private. When no line carries the factor, the effective factor SHALL be neither shown nor stored.

#### Scenario: References and the effective factor
- **WHEN** a quote costs 100.00, every line carries the factor, and the prices in «Como en tu Excel» are ×2.6, ×1.8 and ×1.75
- **THEN** the reference prices are 260.00, 180.00 and 175.00
- **AND WHEN** the florist writes a final price of 210.00
- **THEN** the quote shows «tu costo ×2.10», between «al 69 %» and «al 100 %», stores `2.1000`, checks no reference, and the reason stays optional.

#### Scenario: Choosing a reference price in one tap
- **WHEN** the editor opens a quote at its price at 100 %
- **THEN** the reference prices and the cost are visible under the final price, with the check on the price at 100 %
- **AND WHEN** the florist taps another reference price
- **THEN** the final price becomes that reference, the check moves to it and the gain is recomputed.

#### Scenario: A chosen reference follows the recipe
- **WHEN** the florist taps the checked price at 100 % or the price at 69 % of a quote with one stem, and then adds a stem with +
- **THEN** the final price becomes the same reference recomputed for two stems, the check stays on it, and no reason or suggestion appears
- **AND WHEN** she writes that same amount instead and then adds a stem
- **THEN** the written price stays fixed and the editor offers the new price at 100 %.

#### Scenario: A discount below the lowest reference
- **WHEN** the final price of that quote is 170.00, below the lowest reference price of 175.00
- **THEN** the price can be reviewed without a reason.

#### Scenario: Only lines charged at their own price
- **WHEN** every line of a quote is charged at its own price
- **THEN** no effective factor is shown or stored.

#### Scenario: Below the cost of the lines charged at their own price
- **WHEN** the final price is below the cost of the lines charged at their own price
- **THEN** the product warns the florist and permits a valid positive price without a reason.

#### Scenario: Independent references in a new quote
- **WHEN** a florist starts a quote for a bouquet costing $200 entirely subject to the factor, with base × 2.6 and the legacy «80 %» price at × 1.8
- **THEN** the renamed «Al 69 %» reference is $360 and its initial final price is $520.

### Requirement: Season prices in a quote

A quote SHALL be able to use the season price of every flower or supply that has one. Each line SHALL record whether it used the season price.

#### Scenario: Turning season prices on
- **WHEN** the florist turns on «Usar precios de temporada» in a quote with one flower that has a season price
- **THEN** that line uses its season price and records that it did
- **AND** the other lines keep their regular price.

### Requirement: Draft snapshot, price notice and freeze

A draft SHALL keep the prices and calculation mode it was built with. When the price, the season price or the availability of a flower or supply in a draft changes in the catalog, or the configured reference prices or mode differ from the draft, the draft SHALL show a notice. Updating a draft via «Usar los precios de hoy» SHALL recompute materials, cost, reference prices and the effective factor using the active mode and the draft's season choice and SHALL record the active mode. The florist's manually entered final price and reason SHALL stay as written. A final price following the automatic suggestion SHALL follow the updated full price. Sending SHALL freeze the quote: after it, its lines and prices SHALL never change, neither on the phone nor on the server.

#### Scenario: The catalog changes while a quote is a draft
- **WHEN** the price of a flower used in a draft changes in the catalog
- **THEN** opening the draft shows how many of its lines changed price
- **AND WHEN** the florist taps «Usar los precios de hoy»
- **THEN** the cost, the reference prices and «tu costo ×» are recomputed
- **AND** the final price stays as she wrote it.

#### Scenario: A sent quote
- **WHEN** the catalog or the workshop calculation mode changes after a quote was sent
- **THEN** the quote shows no notice and keeps its prices.

#### Scenario: Editing a sent quote on the server
- **WHEN** an operation changes the lines, the prices or the snapshotted mode of a sent quote
- **THEN** the server rejects it as invalid and keeps the record unchanged.

#### Scenario: A draft has an earlier calculation snapshot
- **WHEN** a draft was saved with a historical percentage snapshot, even if the resulting reference amounts agree
- **THEN** the draft shows the price notice and keeps its snapshot across reopening and ordinary edits
- **AND WHEN** the florist taps «Usar los precios de hoy»
- **THEN** the draft records independent, captures its references and clears the price notice for that change
- **AND** an automatic final price follows the updated suggestion while a manual final price and its reason are preserved.

### Requirement: Quote states and history

A quote SHALL have the states of the data model: `borrador`, `enviada`, `aceptada`, `rechazada` and `cancelada`, with its transitions, including a direct single-step transition from `borrador` to `aceptada` when `entry` is `mostrador` (D-017). Sending a draft or marking it as sent with «Ya la mandé» SHALL move it to `enviada` and set its sending and validity dates. Both dates SHALL be those of the tap on «Enviar», even when the share sheet returns on another day. The app SHALL treat every return from the Android share sheet as unknown, with or without an image and whatever the library answers: the quote SHALL be «Por responder», written no later than the moment the sheet covers the app. Only an error opening the sheet, or a dismissal reported by a platform whose contract guarantees it (the browser and iOS), SHALL leave the quote as a draft. No text, label, announcement, history row or client file SHALL say that the message was sent or delivered. «No la mandé» SHALL be available, without a timer, while the quote is «Por responder» or «Vencida» and has no answer, also after leaving the preview or restarting the app: next to the result right after sharing, and as a secondary text row later or after «Ya la mandé». It SHALL return the quote to `borrador`, clearing only what sending wrote (sending instant, validity date, shared description, deposit percentage and shared photo). Validity SHALL use the local `America/Mexico_City` date plus the editable setting (3 days by default). An expired sent quote SHALL display «Vencida» without a write. «Ya aceptó» and «No le interesó» SHALL act in one tap, in both active sent and expired states, and SHALL offer «Deshacer» without a timer; the answer SHALL be written when the florist leaves the preview, takes the next step or the app goes to the background, and undoing it before that SHALL write nothing. Cancellation SHALL retain its explicit in-place confirmation, restoring focus on cancel and leaving the quote unchanged if dismissed. Concurrent status transitions SHALL close stale inline confirmation or catalog-copy panels, SHALL discard an answer that was still waiting and say that the partner changed the quote, and SHALL guard sending against stale previews. The preview title SHALL say the moment of the quote («Lista para enviar», «Por responder», «Vencida», «Aceptada», «Rechazada» or «Cancelada») with the client and the date below («desde hoy» while it waits, «del 6 de diciembre» once expired). The main button SHALL always be the next step: «Enviar», «Ya aceptó», «Hacer otra versión» when expired, and «Apartar el pedido» or «Ver pedido» once accepted; the second tap of a double tap SHALL NOT take the following step. Where «No la mandé» and «Ya la mandé» replace each other, a repeated tap in the same place SHALL NOT write the opposite, whatever the time between taps: after «No la mandé», and until the florist leaves the preview, «Ya la mandé» SHALL ask «¿Sí la mandaste? Quedará como estaba.» in place, with «Sí, la mandé» and «No, volver», and confirming it SHALL restore the quote exactly as it was, with the sending instant, validity, description, deposit and photo that the client has; after «Ya la mandé», «No la mandé» SHALL wait in its secondary row and not next to the result. An expired quote SHALL get a new validity date only when the florist sends it, or marks it with «Ya la mandé» on a later visit. After «No la mandé», when the catalog prices or the workshop rules differ from those of the quote, the preview SHALL be titled «Por revisar», show the notice of the editor, and have «Ajustar la cotización» as its main button instead of «Enviar», so the florist decides there before sending. An acceptance SHALL repeat the fields written by sending; when the other phone took the quote back with «No la mandé» and nothing else changed, the server SHALL accept it over that draft, so the client's answer stands with the order and the payment behind it. Any other change made in between SHALL be a conflict. After sending, the way back SHALL lead to the list the quote came from, or to «Cotizar» for a new quote. The customer preview SHALL keep a single gold total accent on the public card, an outlined primary action button (`>= 48 px`) directly below the card that scrolls with it, preserves its area while image preparation completes, and offers «Enviar texto» if image capture fails, plus flat secondary text actions, with dividers only from four rows, including «Ya la mandé», inline «Guardar como ramo nuevo» (with focus return), «Enviar otra vez», «Hacer otra versión» and «No la mandé». A new version SHALL refresh recipe-line snapshots and references at current catalog snapshots, while preserving the negotiated final price and reason; it SHALL never silently reset the agreed amount. The quote history SHALL be opened from «Cotizar» through «Ver todas» (accessible as «Ver todas las cotizaciones») and open on «Todas las cotizaciones» with the title acting as the in-place state selector displaying all seven states («Todas las cotizaciones», «Por responder», «Aceptadas», «Rechazadas», «Vencidas», «Canceladas» and «Borradores») as ink-check rows without segmented controls or an «Otros estados» disclosure. Its search field SHALL be labeled «Clienta o ramo» and search across all quote states ignoring case and accents; rows that do not match the selected filter, or all rows under «Todas las cotizaciones», SHALL show their state on the secondary line. History rows SHALL display the bouquet title, client/date/author context and price in editorial ink without repeated cards, cream-gold panels, tags or eyebrows, and opening a quote SHALL preserve access to conversion and linked order actions in `QuoteShareScreen`. Each quote SHALL show its author and date. A converted accepted quote SHALL show «Ver pedido» with the canonical folio. An accepted quote not yet converted SHALL offer «Apartar el pedido» as its primary next action. «Cotizar» SHALL show drafts, sent quotes without an answer and expired quotes under «Pendientes», with a total count and a summary that opens each listed quote.

#### Scenario: Sending a draft
- **WHEN** the florist taps «Enviar» on a draft that has a client and the share sheet opens
- **THEN** the quote becomes `enviada`, with its sending instant and a validity date three local days later
- **AND** its prices are frozen, the title says «Por responder» and «Ya aceptó» takes the place of «Enviar».

#### Scenario: Sharing the customer card next to it and falling back to text
- **WHEN** the florist views a shareable quote preview on a 360×800 or 320×560 screen
- **THEN** the outlined «Enviar» button (`>= 48 px`) sits directly beneath the card and scrolls cleanly with long descriptions or enlarged text
- **AND WHEN** image capture fails
- **THEN** the button remains in place labeled «Enviar texto» without shifting controls under the florist's finger, omits costs and reference prices, and marks a draft as sent when shared.

#### Scenario: The client answers
- **WHEN** the florist taps «Ya aceptó» on a sent quote
- **THEN** the preview says «Aceptada» with «Deshacer» and «Apartar el pedido», and the quote becomes `aceptada`, with its acceptance instant, when she leaves, takes the next step or the app goes to the background
- **AND WHEN** she taps «No le interesó»
- **THEN** it behaves the same way and the quote becomes `rechazada`
- **AND WHEN** she taps «Cancelar cotización» and confirms
- **THEN** the quote becomes `cancelada`.

#### Scenario: Dismissing a status confirmation
- **WHEN** the florist dismisses the in-place confirmation for «Cancelar cotización»
- **THEN** the quote keeps its previous state, focus returns to the triggering action, and no operation is written.

#### Scenario: An expired quote
- **WHEN** the local date passes the validity date of a sent quote
- **THEN** the preview and lists show it as expired
- **AND** its stored state stays `enviada`, «Hacer otra versión» is the main button, «Ya aceptó», «No le interesó» and «No la mandé» remain available, and nothing is written on view.

#### Scenario: Sharing the customer card
- **WHEN** the florist chooses «Enviar» from «Lista para enviar»
- **THEN** the same action offers the PNG and its public caption wherever the destination supports both
- **AND** a browser with text-only sharing shares the text and downloads the PNG.

#### Scenario: Android cannot tell what happened
- **WHEN** the florist returns from the Android share sheet and the library answers `CANCELED`, also after she chose WhatsApp
- **THEN** the quote is «Por responder» with «No la mandé» available, and nothing says that it was sent or that it was not
- **AND** the shared image stays readable for the other app during the grace period, and the clipboard does not change.

#### Scenario: The share sheet closes without sending
- **WHEN** the browser reports that the share sheet was closed without choosing an app
- **THEN** the quote stays `borrador`, nothing is written and the preview says «No se envió. Sigue lista.».

#### Scenario: The share sheet does not open
- **WHEN** the phone reports an error opening the share sheet
- **THEN** the quote is a `borrador` and the preview says that it could not be shared.

#### Scenario: The phone closes the app behind the share sheet
- **WHEN** Android closes the app while its share sheet or another app is in front
- **THEN** the quote opens later as «Por responder», with the date of the tap and «No la mandé» available.

#### Scenario: The sheet returns after midnight
- **WHEN** the florist taps «Enviar» before midnight and returns after it
- **THEN** the sending instant and the validity date are those of the tap, the ones on the card that left the phone.

#### Scenario: A tap right after midnight
- **WHEN** the florist taps «Enviar» seconds after midnight, while the card still shows the validity of the day before
- **THEN** the quote is «Por responder» with the validity date that the card shows.

#### Scenario: The share sheet fails and the correction cannot be written
- **WHEN** the quote was written as the sheet opened, the sheet failed, and taking it back could not be saved
- **THEN** the preview shows the error, says «Quedó por responder.» and offers «No la mandé».

#### Scenario: Prices changed before sending again
- **WHEN** the florist taps «No la mandé» and a price or a workshop rule changed since the quote was made
- **THEN** the preview says «Por revisar» with the notice of the editor, and the main button is «Ajustar la cotización», without «Enviar»
- **AND** in the editor she updates the prices or keeps them, and «Ver tarjeta» leads to «Enviar».

#### Scenario: One phone accepts while the other takes the quote back
- **WHEN** a phone without internet accepts a quote and books its order with a deposit, and the other phone taps «No la mandé» before it synchronizes
- **THEN** the account keeps the quote accepted with its original sending data, the order and the payment, and both phones show them
- **AND** if the other phone also edited, sent again, rejected or cancelled the quote, the acceptance is a conflict and the order stays for review with its payment.

#### Scenario: The message was not sent after all
- **WHEN** the florist taps «No la mandé» right after sending, or later on a quote that is «Por responder» or «Vencida» without an answer
- **THEN** the quote returns to `borrador`, editable and without a sending instant or validity date, and «Enviar» is available again
- **AND** the server accepts that transition only when nothing else in the quote changes
- **AND** sending it again, edited or not, sets a new sending instant and validity date on the same quote.

#### Scenario: Marking a quote sent by other means
- **WHEN** the florist taps «Ya la mandé» on a draft that has a client
- **THEN** the quote becomes `enviada` without opening the share sheet, with «No la mandé» among the secondary rows.

#### Scenario: Tapping twice on «No la mandé»
- **WHEN** the florist taps «No la mandé» two or more times in the same place, quickly or slowly, on a quote that is «Por responder» or «Vencida»
- **THEN** the quote stays `borrador`, without a sending instant or validity date.

#### Scenario: Taking back «No la mandé»
- **WHEN** the florist taps «Ya la mandé» right after «No la mandé» and then «Sí, la mandé»
- **THEN** the quote is exactly as it was before «No la mandé», expired included, and no sound celebrates it
- **AND** if the quote changed in between, nothing is written and the preview says so
- **AND** with «No, volver» nothing is written and focus returns to «Ya la mandé».

#### Scenario: Undoing an answer
- **WHEN** the florist taps «Deshacer» after «Ya aceptó» or «No le interesó», before leaving the preview
- **THEN** the preview returns to «Por responder» and no operation is written.

#### Scenario: The partner changes the quote while an answer waits
- **WHEN** a synced change closes the quote while the florist's answer has not been written
- **THEN** the synced state stays, her answer is discarded and the preview says «Tu socia cambió esta cotización. Revísala.».

#### Scenario: Back after sending
- **WHEN** the florist goes back from a quote she just created and sent
- **THEN** «Cotizar» opens, with the quote under «Pendientes», instead of the bouquet picker or the editor.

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
- **THEN** she sees «Apartar el pedido» as its primary next action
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

### Requirement: Minimal client file

A client file SHALL hold the name, the phone normalized to E.164 (a 10-digit number gets +52), the contact channel and short notes, and SHALL expose the existing `createdAt` instant to the app. The florist SHALL find a client by name, ignoring case and accents, or by phone, in any format. A sent quote (or non-counter accepted quote) SHALL need a client. A phone that another file already has, in any format, SHALL NOT create a second file: the product SHALL name that client with one relationship datum and offer her file.

The Clientes list SHALL show only each person's serif name and one relationship datum: delivered-order count when there is one, otherwise sent-quote count when there is one, otherwise «Nueva». A «Clienta de casa» row SHALL show the client file's bow next to its datum. It SHALL NOT show prices, balances, folios, quote states or order states.

The client file SHALL follow the order approved in D12. It shows the large serif name, the relationship level, «Te contacta por <channel>» and the creation month, the phone, Escribir, Llamar and Cotizar in one row, the conversion ribbon and figures, the note, and the complete bouquet history. The gold bow SHALL appear only with «Clienta de casa». Other levels SHALL use ordinary text.

The name, phone, note and channel SHALL show a thin underline and a small ink pencil within the same editing target. Tapping the value or its pencil SHALL edit the name, phone or note in place in the same typography. The channel SHALL open a compact window with the existing channels and an ink check beside the current one. Choosing a channel SHALL save and close the window. Each edit SHALL keep the existing validation, E.164 normalization, duplicate-phone warning and single-field patch against the seen base, including the C-02 warning. Writing SHALL happen in an input at least 48 px high, without moving the text or the rows around it.

In Clientes, the search by name or phone SHALL show who already exists before offering to create. When nobody has that name or that complete phone, a «+» row with the searched text SHALL open the short sheet «Clienta nueva» with that text already in its field; the «+» beside the title SHALL open the same sheet. The sheet SHALL ask only for the name and the optional phone, and its channel SHALL start as WhatsApp. Nothing SHALL be written until «Guardar clienta». «Cancelar», Escape or the system's back SHALL write nothing and SHALL keep what was typed for that same search while the florist stays in Clientes; from the «+» beside the title with no search, the sheet SHALL start blank after «Cancelar». A phone SHALL be complete when it has ten Mexican digits, alone or after 52, 521, +52 or +521, or when it carries another country's «+» code and 8 to 15 digits; an incomplete phone SHALL NOT be offered, saved, matched to a client or dialled. While the app is locked, no sheet or window SHALL stay over the lock, show data or take input; after unlocking, the sheet SHALL open again with what was written. A repeated phone SHALL replace the only button with «Usar esa ficha». An equal name SHALL only warn and SHALL let her open that file or save. A «+» followed by exactly ten digits that, without the «+», are another client's Mexican phone SHALL also only warn, naming her and offering her file, because it can be a real number of another country. What is written in Clientes or in an order's sheet SHALL belong to the account whose data is open: when that account leaves this phone or another one enters, it SHALL be discarded. From another client's file the sheet SHALL show only the name and one relationship datum, never her phone or note. With the keyboard open, also with text at 200 %, the field being written or what was just said about it and the only button SHALL stay in view. Creating a client from «¿Para quién es?» SHALL happen in its «+» row without a form screen. Escribir SHALL open WhatsApp and Llamar SHALL open the phone dialer. Each action SHALL leave confirmation of the message or call to the florist in the external app.

«Pedidos» SHALL count only readable, non-practice orders for that client whose state is `entregado`. Cancelled and practice orders SHALL NOT count toward orders, levels or conversion. A linked delivered order that is still pending synchronization SHALL count. The relationship figures SHALL be computed as follows:
- the quote count and conversion denominator SHALL be the number of the client's quotes with `sentAt`, regardless of their later state;
- the conversion numerator SHALL be the number of those quotes whose id occurs in at least one readable, non-cancelled, non-practice order's `quoteId`;
- each quote SHALL contribute at most once to the numerator, even if more than one readable order carries its id;
- with no sent quotes, the file SHALL NOT display «0 de 0» or a numeric ratio.

The levels SHALL be «Nueva» with zero or one delivered order, «Frecuente» with two to five, and «Clienta de casa» with six or more. «Nueva» SHALL therefore also apply when quotes were sent but no order was delivered.

When an unreadable quote or order has a readable `clientId`, that client's figures SHALL say they are incomplete. When an unreadable quote or order has no readable `clientId`, Clientes SHALL say that some figures may be incomplete rather than assigning it to a client or presenting every figure as complete. Unreadable payments SHALL NOT affect these figures.

The history SHALL combine the client's readable quotes and non-practice orders into rows showing only bouquet title, date and «Pedido» or «Cotización». A quote with a readable associated order SHALL be represented by that order's row rather than duplicated. History rows SHALL NOT show price, balance, folio, expiry, quote state or order state, and SHALL open the corresponding existing quote or order. Cotizar SHALL reuse the bouquet quote flow with `clientId` already assigned and SHALL return to the client file on cancellation or exit. Merging, archiving and deletion on request remain out of this requirement for 134-C and #97.

#### Scenario: Searching by phone
- **WHEN** the florist types «555 000 0001» and a fictitious client has the phone +525550000001
- **THEN** that client appears.

#### Scenario: Sending without a client
- **WHEN** the florist shares a draft that has no client
- **THEN** the product first asks «¿Para quién es?» and sends the quote only after she picks or creates a client.

#### Scenario: A repeated phone
- **WHEN** the florist types in «Clienta nueva» the phone of an existing client, in any format
- **THEN** the sheet says «Ese teléfono es de» with that client's name and one relationship datum, and its only button is «Usar esa ficha»
- **AND** that button opens the existing file and no second file is created
- **AND WHEN** that client reaches this phone just before saving
- **THEN** the product also refuses the second file and offers hers.

#### Scenario: The list shows only people
- **WHEN** the florist opens Clientes with fictitious clients who have quotes and orders with different prices and states
- **THEN** every row contains only the serif name and one relationship datum, plus the bow for a «Clienta de casa»
- **AND** no price, balance, folio, quote state or order state appears.

#### Scenario: The relationship datum has one priority
- **WHEN** a fictitious client has two delivered orders
- **THEN** her row says «2 pedidos»
- **AND WHEN** another has one sent quote and no delivered order
- **THEN** her row says «1 cotización»
- **AND WHEN** another has neither sent quotes nor delivered orders
- **THEN** her row says «Nueva».

#### Scenario: Five of eight quotes became orders
- **WHEN** a fictitious client has eight quotes with `sentAt`, five of their ids occur in non-cancelled, non-practice orders' `quoteId`, and an accepted quote has no order
- **THEN** the file shows «5 de 8 cotizaciones se volvieron pedido» and fills five eighths of the ribbon
- **AND** the accepted quote without an order does not increase the numerator.

#### Scenario: A sent quote changes state
- **WHEN** a quote with `sentAt` is later accepted, rejected or cancelled
- **THEN** it remains in the conversion denominator
- **AND WHEN** a counter quote is accepted without ever being sent
- **THEN** it does not enter the denominator.

#### Scenario: Duplicate conversion references
- **WHEN** two readable orders carry the same `quoteId` for one of the client's sent quotes
- **THEN** that quote contributes one to the numerator, not two.

#### Scenario: Level boundaries
- **WHEN** fictitious clients have zero, one, two, five and six delivered non-practice orders respectively
- **THEN** their levels are «Nueva», «Nueva», «Frecuente», «Frecuente» and «Clienta de casa»
- **AND** sent quotes without a delivered order do not change «Nueva».

#### Scenario: Cancelled, practice and unsynchronized orders
- **WHEN** a fictitious client has a cancelled delivered-history order, an `L0-` practice order and a linked delivered order still pending synchronization
- **THEN** only the linked delivered order counts toward «pedidos» and the level
- **AND** cancelled and practice orders do not increase conversion.

#### Scenario: Figures from a partial reading
- **WHEN** an unreadable quote or order carries the fictitious client's readable `clientId`
- **THEN** her visible figures say «Cifras incompletas»
- **AND WHEN** an unreadable quote or order has no readable `clientId`
- **THEN** Clientes says «Algunas cifras pueden estar incompletas» and no client is assigned that gap arbitrarily
- **AND** an unreadable payment alone does not mark the relationship figures incomplete.

#### Scenario: No sent quotes
- **WHEN** a fictitious client has drafts but no quote with `sentAt` and no unreadable quote or order
- **THEN** the file shows «Todavía no hay cotizaciones enviadas»
- **AND** it shows neither «0 de 0» nor a numeric conversion ratio.

#### Scenario: Creation month and contact channel
- **WHEN** a fictitious client has `createdAt` in March and channel `whatsapp`
- **THEN** the file shows «Te contacta por WhatsApp · desde marzo» using the shop's time zone
- **AND** no field other than the already stored `createdAt` is needed.

#### Scenario: Editing in place
- **WHEN** the florist taps the underlined name, note or phone, or its ink pencil
- **THEN** that value becomes an input in the same place and typography, with the keyboard open
- **AND** confirming saves a single-field patch against the seen base, and an empty name restores the previous one
- **AND** no other screen opens.

#### Scenario: Choosing the channel in place
- **WHEN** the florist taps «Te contacta por» or its pencil in an existing file
- **THEN** a compact window above the file shows the six existing channels and an ink check on the current one
- **AND** choosing an option saves one field and closes the window
- **AND WHEN** an incoming change to that field is already on this phone and conflicts with her selection
- **THEN** the window stays open with the C-02 warning.

#### Scenario: A duplicate phone typed in place
- **WHEN** the florist types the phone of another client in the file
- **THEN** the phone is not saved and the house notice offers «Usar esa ficha».

#### Scenario: Creating a client in place
- **WHEN** the florist searches «Alma Ficticia» in Clientes and nobody has that name
- **THEN** the row «+ «Alma Ficticia»» opens «Clienta nueva» with the name written and «Teléfono» focused
- **AND** the client is created only with «Guardar clienta», and her file opens
- **AND WHEN** she types a name that does not exist in «¿Para quién es?»
- **THEN** a «+» row with that name creates and assigns the client without a form screen
- **AND WHEN** a client with that normalized name reaches this phone before the creation is written
- **THEN** the picker stays open and shows the current matches for the florist to choose.

#### Scenario: Contact actions never act by themselves
- **WHEN** a fictitious client has phone +525550000001 and the florist taps Escribir or Llamar
- **THEN** Escribir opens `https://wa.me/525550000001` and Llamar opens `tel:+525550000001`
- **AND** no message is prefilled or sent and no call is completed by the app
- **AND WHEN** no phone exists
- **THEN** both controls are disabled.

#### Scenario: A client's quotes
- **WHEN** the florist opens a client's file
- **THEN** her quotes appear in the history with bouquet title, date and «Cotización», without their states or amounts.

#### Scenario: A client's orders
- **WHEN** the florist opens a client's file that has converted orders
- **THEN** those orders appear in the history with bouquet title, date and «Pedido», without folio, total or remaining balance, and each converted quote appears once as its order.

#### Scenario: A client's history without quoting or order chrome
- **WHEN** the florist opens a fictitious client's file with quotes and converted orders
- **THEN** the complete history is available through normal scrolling and each row shows bouquet title, date and «Pedido» or «Cotización»
- **AND** a converted quote is represented once by its order row
- **AND** no price, balance, folio, expiry, quote state or order state appears
- **AND** tapping a row opens its existing quote or order.

#### Scenario: A new quote for this client
- **WHEN** the florist taps Cotizar on Lía Ficticia's file and chooses a bouquet
- **THEN** the new quote opens with Lía's `clientId` already assigned
- **AND** the product does not ask for a client again
- **AND WHEN** she cancels the bouquet picker or returns without editing
- **THEN** she returns to Lía's file and no quote is saved.

#### Scenario: Leaving a new client without saving
- **WHEN** the florist writes a name or a phone in «Clienta nueva» and leaves with «Cancelar», Escape or the system's back
- **THEN** no file is written and the search is as she left it
- **AND WHEN** she opens the sheet again from the same search
- **THEN** what she typed is still there
- **AND WHEN** she opens it from another search
- **THEN** it starts with that search and never with the previous person's phone.

#### Scenario: An incomplete phone
- **WHEN** the florist writes a Mexican phone with 8, 9 or 11 digits in the search, in «Clienta nueva» or in a file
- **THEN** the product does not offer to add it, does not match it to a client and does not save it
- **AND** the sheet and the file say «Revisa el número o deja el campo vacío.»

#### Scenario: The app locks with a sheet open
- **WHEN** the app locks with «Clienta nueva», an order sheet, a menu or a confirmation open
- **THEN** only the lock shows, and no key or touch reaches the sheet
- **AND WHEN** the app is unlocked
- **THEN** the sheet opens again with what was written and nothing was saved meanwhile.

#### Scenario: The account is disconnected with a sheet open
- **WHEN** the florist has a name and a phone written in «Clienta nueva», or an amount and a note in an order's sheet, the app locks and the account is disconnected or replaced
- **THEN** after unlocking no sheet is open and nothing of what was written appears
- **AND** opening the sheet again starts it blank.

#### Scenario: A phone with a stray plus sign
- **WHEN** a fictitious client has the phone 55 5000 0001 and the florist writes «+55 5000 0001» in «Clienta nueva»
- **THEN** the sheet says «Sin el «+», es el teléfono de» with that client's name and one relationship datum, and tapping it opens her file
- **AND** «Guardar clienta» stays available and saves the number as another country's.

#### Scenario: An equal name
- **WHEN** the florist writes in «Clienta nueva» a name that a fictitious client already has, ignoring case and accents
- **THEN** the sheet says «Ya está» with that client's name and one relationship datum, and tapping it opens her file
- **AND** «Guardar clienta» stays available, because two people can have the same name.

#### Scenario: The keyboard over the new client sheet
- **WHEN** the keyboard is open over «Clienta nueva» at 360 px, or at 320 px with text at 200 %
- **THEN** the only button stays in view, together with the field being written or what was just said about the phone.

#### Scenario: The size of a field while writing
- **WHEN** the florist edits the name, the phone or the note of a file, or writes in «Clienta nueva»
- **THEN** that input is at least 48 px high
- **AND** editing in the file does not move the text or the rows around it.

### Requirement: Safe shared quote

Everything shared with a client SHALL contain only:
- the shop's name;
- the quote's title and the bouquet's description;
- the final price;
- the validity date;
- the deposit percentage needed to reserve;
- the bouquet model's catalogue photo, when available, on the preview card and in its exported image.

It SHALL NOT contain the cost, the reference prices, the effective factor, the reason, the recipe lines, the florist's notes, the client's phone or any reference image. «Lista para enviar» SHALL show exactly what the client receives. An automated test SHALL check the generated text with sentinel values.

#### Scenario: Internal values never leave
- **WHEN** a fictitious quote has a cost of 123.45, its reference prices, the reason «Ramo sencillo», the note «nota interna de prueba», a client phone and recipe lines
- **THEN** none of those values appears in the shared text
- **AND** the text contains the title, the final price and the validity date.

#### Scenario: The preview
- **WHEN** the florist opens «Lista para enviar»
- **THEN** she sees the card exactly as the client will receive it
- **AND** a note says «No incluye tus costos ni tus precios de referencia.»

#### Scenario: A bouquet with a catalogue photo
- **WHEN** the quote's bouquet model has a catalogue photo
- **THEN** the card and exported image show that photo
- **AND** generating or sharing the image leaves the client's reference-image consent unchanged.

### Requirement: Sharing without automatic messages

The product SHALL share a quote as text through the phone's share sheet, so the florist picks WhatsApp or another app. It SHALL also share it as an image of the quote card where the platform can share files. On the web it SHALL use the browser's share when it exists, and otherwise copy the text and say so. The product SHALL never send a message by itself.

#### Scenario: Sharing on the phone
- **WHEN** the florist taps «Enviar» on Android
- **THEN** the system share sheet opens with the card and the text of the quote
- **AND** nothing is sent until she picks a chat in another app.

#### Scenario: A browser that cannot share
- **WHEN** the browser has no share function
- **THEN** the text is copied
- **AND** the screen says «El texto quedó copiado; pégalo en el chat».

#### Scenario: The image cannot be made
- **WHEN** the platform cannot share files, or the capture of the card fails
- **THEN** the image option says why
- **AND** sharing the text still works.

### Requirement: Server validation of quotes and clients

The Worker and the phone SHALL validate quote and client records with the shared dictionary. The checks SHALL cover:
- field types and limits, 1 to 60 lines, the state list and immutable fields such as `entry`, `createdBy` and `createdAt`;
- the state transitions and the freeze after sending;
- the cost, reference prices and effective factor, which SHALL match the values that the shared pricing module computes from the quote's own lines;
- a phone in E.164.

The server SHALL refuse from a phone the fields that only it writes: `mergedInto` and `anonymizedAt`. These checks SHALL add no D1 reads to an operation.

#### Scenario: Numbers that do not match the lines
- **WHEN** a quote arrives with a cost that differs from the sum of its lines
- **THEN** the server rejects it as invalid
- **AND** the phone shows the rejection as a notice to review.

#### Scenario: A field only the server writes
- **WHEN** a phone sends `mergedInto` in a client
- **THEN** the server rejects the operation.

#### Scenario: A phone number in another format
- **WHEN** a client arrives with the phone «555-000-0001»
- **THEN** the server rejects it
- **AND** the app always normalizes the phone before saving.

#### Scenario: The way of quoting changes
- **WHEN** an operation changes the `entry` of a quote
- **THEN** the server rejects it as an immutable field.

### Requirement: Calculation cases through the quote

The five private validation cases SHALL give, when built as quote snapshots, the same cost and reference prices as the sheet, to the cent. The diagnostic case SHALL give the correct cost. The evidence SHALL version only «coincide» or «no coincide» for each case, without amounts (D-030).

#### Scenario: Running the private cases
- **WHEN** the private suite builds each case as a quote and computes it
- **THEN** each of the five cases «coincide» with the sheet
- **AND** the evidence lists the results without any amount, recipe or name.

### Requirement: Direct Excel comparison for the thesis

The change evidence SHALL compare the same fictitious bouquet in the app in «Como en tu Excel» and a recalculated private copy of the original workbook. The evidence SHALL include a case with the historical factors, a case with levels 100/90/60 expressed as the same factors on both sides, and a variant with an alternative full-price factor and its equivalent cost-plus-markup formula in a test cell in the copy. It SHALL publish the fictitious inputs, app and workbook identification, costs, references and per-result differences. The thesis SHALL include the resulting comparison.

#### Scenario: The private copy is recalculated
- **WHEN** the same fictitious recipe and factors are loaded, recalculated and quoted in both systems
- **THEN** a case passes only when the cost and every reference match to the cent
- **AND** a discrepancy is recorded with its diagnosis.

#### Scenario: A direct comparison is missing
- **WHEN** the workbook copy is unavailable or its formulas have not been recalculated
- **THEN** the direct comparison remains pending, including when a synthetic replica passes.

### Requirement: Quote edits stay in place

The catalog quote editor SHALL keep material search, client search and creation, size, reason, season prices and the customer card name inside the editor. Season prices SHALL be a switch that applies or removes them in one tap. Each material line SHALL offer «Quitar» on the line itself while the recipe has more than one line, and replacing a line SHALL stay behind its editable name. After a removal, «Quitaste … Deshacer» SHALL take the place of the removed line for the undo window and SHALL receive focus. It SHALL preserve cent-exact quote prices, reference amounts, cost and discount validation.

#### Scenario: Adding or replacing a recipe line

- **WHEN** the florist taps the add row or an editable material name
- **THEN** the same editor shows a searchable list of flowers and supplies at that row
- **AND** selecting a result applies the change and recalculates the price and gain without opening another screen.

#### Scenario: Choosing a client before preview

- **WHEN** the florist taps «Ver tarjeta» without an assigned client
- **THEN** the «Para» row opens the search and the inline client creation from 134-A
- **AND** picking or creating a client continues to the preview.

#### Scenario: Returning from a counter sale

- **WHEN** the florist opens «Venta en tienda» from «Para» after editing a quote and returns without saving a sale
- **THEN** the editor resumes the edited draft under the same identifier.

#### Scenario: An invalid quantity in a collapsed recipe

- **WHEN** the florist opens the card or goes back with an invalid quantity
- **THEN** the editor expands the recipe and focuses the first invalid quantity
- **AND** saving the draft requires correcting the quantity first.

#### Scenario: Back with changes

- **WHEN** the florist returns after editing
- **THEN** the editor offers inline confirmation to discard, keep the draft or continue editing
- **AND** when she returns after only looking, it makes no write.

#### Scenario: Copying an adjusted bouquet from the preview

- **WHEN** the florist gives the adjusted bouquet a new name from «Guardar como ramo nuevo» beside the draft preview sharing actions
- **THEN** the catalog gets a new bouquet with the adjusted recipe and the original stays intact.

#### Scenario: Removing a line with undo in its place

- **WHEN** the florist taps «Quitar» on a line of a recipe with more than one line
- **THEN** the line leaves the quote, the price and gain are recalculated, and «Quitaste … Deshacer» appears where the line was, with focus on «Deshacer»
- **AND WHEN** she taps «Deshacer» within the undo window
- **THEN** the line returns to the same position with its quantity and the previous price.

#### Scenario: Several pending undos
- **WHEN** the florist removes two lines in a row and taps both «Deshacer» in any order
- **THEN** each line returns to its original position
- **AND WHEN** an undo window ends while «Deshacer» has the focus
- **THEN** the focus moves to the line now in its place, or to «Ver las … flores e insumos» when the folded recipe hides it.

#### Scenario: Season prices in one tap

- **WHEN** the florist turns on the «Precios de temporada» switch
- **THEN** the lines with a season price use it, and the cost and reference prices are recomputed without opening a panel.

### Requirement: Promotional price selection and customer card

Each quote reference SHALL preserve optional `isPromo` and `selected` flags compatibly. Selecting a reference SHALL record the selected `factorId` while preserving unrelated draft edits. A manually entered amount SHALL clear the promotional selection even when it equals a promotional price.

When a quote uses a promotional reference priced below its non-promotional base reference, the customer card preview SHALL strike through the previous regular price beside the new promotional price inside the total panel and show one discreet gold line naming the promotion (`Tarjeta B`). When no promo applies, the shared card and text SHALL remain unchanged.

#### Scenario: Customer card displays promo strike-through and gold label
- **WHEN** a florist selects a promotional workshop price lower than the regular price and opens the quote preview card
- **THEN** the card displays the regular price struck through next to the promotional total and a discreet gold line naming the promotion
- **AND** editing only the quote title before sending preserves the promotional mark and client savings display
- **AND** quotes without an active promotion render without strike-through prices or extra labels.

### Requirement: Acceptance after «No la mandé» matches the accepted version

An acceptance sent after «No la mandé» or «Ya la mandé» SHALL repeat the accepted version (the frozen quote fields and its client), and the server SHALL apply it only when that version matches the current quote; otherwise the order and its payment SHALL wait for review as a conflict. The phone that marked the quote as not sent SHALL learn that the client's answer was already accepted.

#### Scenario: Same version

- **WHEN** a phone accepts a quote whose frozen fields and client are those of the current version
- **THEN** the server applies the acceptance.

#### Scenario: Same send date and another price

- **WHEN** a phone accepts with the same send date but another price, recipe or title
- **THEN** the acceptance becomes a conflict and the order and payment wait for review.

#### Scenario: The partner already had the answer

- **WHEN** the phone that tapped «No la mandé» syncs after the partner recorded the acceptance
- **THEN** it shows «Tu socia ya tenía la respuesta de la clienta: «…» quedó aceptada.».

#### Scenario: No catalog loaded

- **WHEN** a quote is ready to send and no catalog is loaded
- **THEN** the app says that the prices were not checked and still allows sending.

### Requirement: Quote by budget

«Por presupuesto» SHALL open with the amount empty and focused, and SHALL list, below it, every active bouquet and each of its sizes whose lowest regular rule price, without promotions, is at most the amount. Bouquets whose 100 % price is below the amount SHALL be listed too. The list SHALL go from the closest 100 % price to the farthest, and each row SHALL show the bouquet and its size, its 100 % price, what the florist earns and the last price charged for that bouquet and size, taken from its newest accepted quote. A bouquet whose recipe cannot be priced SHALL NOT be listed.

Picking a bouquet that fits SHALL open the quote editor charging the amount or the 100 % price, whichever is lower, never less than the lowest regular rule price; the amount written SHALL stay when the recipe changes. When no bouquet fits, the screen SHALL say so and list the 3 bouquets with the lowest regular price, and picking one SHALL open the editor at 100 %, saying how much the price goes over the amount. The amount SHALL be saved in the quote as `budgetCents`, SHALL travel to «Hacer otra versión», and SHALL NOT be written in a quote that did not start from a budget. While the price is the amount and the 100 % price still reaches it, the editor SHALL NOT show «El precio al 100 % cambió a…». The price check before sending stays as it is.

#### Scenario: Bouquets that fit $900
- **WHEN** the florist writes $900 and the bouquets cost $780, $1,040 and $1,560 al 100 %, with regular lowest prices of $525, $700 and $1,050
- **THEN** the list shows the $780 and the $1,040 bouquets, closest first, and not the $1,560 one
- **AND** picking the $1,040 bouquet opens the editor at $900.00 with «Presupuesto $900.00».

#### Scenario: A promotion does not lower the floor
- **WHEN** a promotion would price a bouquet below the amount, but its lowest regular price is above it
- **THEN** that bouquet is not listed as fitting.

#### Scenario: No bouquet fits
- **WHEN** the florist writes $300 and every bouquet's lowest regular price is above it
- **THEN** the screen says «Ningún ramo entra en $300.00. Los más cercanos:» and lists 3 bouquets
- **AND** picking one opens the editor at 100 % with «te pasas» and the difference.

#### Scenario: Another version keeps the budget
- **WHEN** a sent quote that started from a $900 budget gets «Hacer otra versión»
- **THEN** the new draft keeps the $900 budget.

### Requirement: Quote a special bouquet

«Ramo especial» SHALL list every active material with a search box. What was picked when the screen opened or the search last changed SHALL come first, in the order it was picked, and no row SHALL change place while the florist taps − or +; each row SHALL show its name, its price per unit and − and + controls, aligned with the title and the search box. From 150 % text, − amount + SHALL go under the name and its price, and no name or unit SHALL be cut or broken inside a word. Pressing − at the lowest quantity SHALL leave the material out of the recipe and the sum, and + SHALL bring it back in its place. An amount typed in the box SHALL count as it reads, also below 1 («0.5», «.5»), and an amount of 0 SHALL count for nothing. A box showing an amount that cannot count (more than 7 decimals, more than 9 digits, letters) SHALL be marked as the quote editor marks it. A footer SHALL add up the 100 % price of the picks with the same numbers as the quote editor, at season prices when the draft it reopens uses them, and «Seguir» SHALL stay disabled until at least one material is picked.

When «Ramo especial» opens from «Por presupuesto» through «Armar uno desde cero», the amount SHALL travel with it and the footer SHALL say «Quedan $X», «Justo en $X» or «Te pasas $X». «Seguir» SHALL open the quote editor with a draft whose `entry` is `cero`, with no bouquet, titled «Ramo especial» and linked to the 100 % price; the amount, when there is one, SHALL be saved as `budgetCents`. Back from the editor SHALL return to «Ramo especial» showing what the draft holds. «Seguir» again SHALL reopen the same draft: unchanged, with its price and client; with other flowers, with its recipe updated and its price following the editor's rule for a recipe change. A flower added then SHALL take the season price when the draft uses season prices, and a flower the editor counts by package SHALL keep that line. A flower the editor holds in more than one line by unit SHALL show as one row with their sum; its lines SHALL stay as they are while its amount does not change, and a new amount SHALL leave it in one line. In «Por presupuesto», picking the same bouquet and size with the same amount SHALL reopen its draft, and another bouquet SHALL open a new one.

The card of a special bouquet SHALL carry, as its description, one line per flower, mix or foliage with its quantity and unit, and SHALL NOT show costs, prices per unit or supplies. The florist SHALL be able to change that list before sending; a change in the recipe SHALL rebuild it. The list SHALL fit the 500-character description limit. Sending, or «Ya la mandé», SHALL leave the quote waiting for an answer and SHALL store as its description exactly the list the card showed.

#### Scenario: Picking flowers adds up the price
- **WHEN** the florist picks 2 stems of one flower, 1 stem of another, 1 sprig of foliage and 1 sheet of paper
- **THEN** the footer shows the 100 % price of those lines
- **AND** pressing − on the paper at 1 removes it and the footer goes down.

#### Scenario: From a budget
- **WHEN** the florist writes $300 in «Por presupuesto», no bouquet fits and she taps «Armar uno desde cero»
- **THEN** «Ramo especial» opens with «Quedan $300.00»
- **AND** as she picks flowers the footer says how much is left or «Te pasas» and the difference
- **AND** the editor says «Presupuesto $300.00» with the difference.

#### Scenario: The card does not show costs
- **WHEN** a special bouquet with flowers, foliage and paper reaches the card
- **THEN** the card lists the flowers and foliage with their quantities
- **AND** it shows no supplies, no costs and no price per unit
- **AND** the florist can change the list before sending.

#### Scenario: Sending a special bouquet
- **WHEN** the florist sends the card of a special bouquet, with the list as generated or as she wrote it
- **THEN** the quote is waiting for an answer
- **AND** its stored description is that list.

#### Scenario: Half a meter
- **WHEN** the florist types «0.5» or «.5» in the box of a ribbon sold by the meter
- **THEN** the box keeps what she typed and the footer adds half a meter.

#### Scenario: Nothing picked
- **WHEN** no material is picked
- **THEN** «Seguir» is disabled and no draft is created.

#### Scenario: Tapping + twice on the same spot
- **WHEN** the florist taps + twice on the same spot of a flower that was not picked
- **THEN** that flower has 2 and no row changed place
- **AND** the picked flowers come first only after the search changes or the screen opens again.

#### Scenario: Back from the editor and «Seguir» again
- **WHEN** the florist writes a price in the editor, goes back saving the draft and taps «Seguir» without changing the flowers
- **THEN** the same draft opens with that price
- **AND WHEN** she changes the flowers first
- **THEN** the same draft opens with the new recipe and the written price kept.

#### Scenario: A flower in two lines of the editor
- **WHEN** the editor holds 2 roses in one line and 3 in another and the florist goes back to «Ramo especial»
- **THEN** the rose row shows 5
- **AND WHEN** she adds another flower and taps «Seguir»
- **THEN** the draft still holds 2 and 3 roses
- **AND WHEN** she taps + on the roses instead
- **THEN** the footer adds one rose and the draft holds 6 roses in one line.

#### Scenario: Season prices in the draft
- **WHEN** the draft that «Seguir» reopens uses season prices
- **THEN** the footer and «Quedan $X» or «Te pasas $X» count the season prices, as the editor does.

#### Scenario: An amount that cannot count
- **WHEN** the florist types «1.23456789» or letters in a box
- **THEN** the box is marked and the amount does not count
- **AND** an empty box, 0 or «.» while typing are not marked.

### Requirement: A quote never points at an erased client

The app SHALL refuse to erase a client while a live record or a pending change on the phone names it, and the server SHALL reject a quote whose client is erased, both when it is created and when its client changes.

#### Scenario: Erasing a client with quotes

- **WHEN** the phone tries to erase a client that a quote or an order names
- **THEN** nothing is erased and the refusal says «Esta clienta tiene cotizaciones o pedidos; no se puede borrar.»

#### Scenario: A quote for an erased client reaches the server

- **WHEN** a phone sends a quote whose client was already erased
- **THEN** the server does not apply it and answers `bad_fields:clientId:borrada`.

### Requirement: Independent fractional quote calculation and order projection example

The shared quotation suite SHALL characterize the existing fractional recipe calculation with independently fixed expected cents for two sizes and a fixed adjustment outside the factor. It SHALL check the projection of an explicitly supplied accepted snapshot separately from browsing.

#### Scenario: Keep fractional costs until the final rounding
- **WHEN** the synthetic recipe in the design is priced at its base size and at 1.5 times the quantities with a fixed 215 cent adjustment
- **THEN** total costs are 830 and 1137 cents and reference prices are 1690 and 2428 cents
- **AND** manual prices of 1555 and 2222 cents yield effective factors of 2.1799 and 2.1766

#### Scenario: Distinguish an absent price from zero
- **WHEN** the required package price of an otherwise valid synthetic material is omitted
- **THEN** validation identifies the missing price and accepts an explicit zero for the same field

#### Scenario: Detect an altered reference
- **WHEN** one cent is added to a consistent reference without changing its recipe
- **THEN** the consistency check identifies the references as inconsistent

#### Scenario: Project the supplied accepted alternative
- **WHEN** alternative B is supplied to the order projection after A has been consulted
- **THEN** the projection contains the variant and lines of B and 2222 cents
- **AND** projecting A instead yields a distinguishable result

### Requirement: Sent quote option identity and reserved folios

The shared domain SHALL resolve an accepted option from its immutable workshop, proposal, version, option and variant keys and model a non-reusable folio reservation independently of viewing and payment.

#### Scenario: Select an option from a sent version
- **WHEN** the accepted option differs from the one viewed
- **THEN** only the matching sent option and price are returned
- **AND** stale, foreign or conflicting decisions are rejected

#### Scenario: Copy a proposal without carrying a decision
- **WHEN** an accepted proposal is copied
- **THEN** the copy uses a fresh proposal and version without an acceptance or a reservation
- **AND** invalid or duplicate option identities are rejected

#### Scenario: Replay and reverse a reservation
- **WHEN** a device retries the same reservation in a workshop and later links the accepted version to an order
- **THEN** exactly one folio is bound and competing reservations or links are rejected
- **AND** voiding the reservation retains its history and prevents reuse

### Requirement: Rank budget options for v1.17

The v1.17 budget reader SHALL use the first regular reference and the lowest regular price for each available size. It SHALL ignore unselected promotions. For this reader only, the ordering and sale history rules below supersede the corresponding Quote by budget rules. It SHALL NOT write drafts or change the distributed budget reader.

#### Scenario: Offer every fitting size
- **WHEN** a positive budget reaches the regular minimum for one or more sizes
- **THEN** each fitting size is offered at the lower of the budget and its first regular reference, ordered by suggested amount descending and then by catalog order.

#### Scenario: Explain the shortfall
- **WHEN** all available sizes exceed the budget
- **THEN** at most three sizes are returned by ascending regular minimum, with the shortfall to that minimum and the first regular reference to open the editor.

#### Scenario: Withhold incomplete bouquets
- **WHEN** any size cannot be priced or a cost is pending
- **THEN** the entire bouquet is excluded until corrected, and a fresh query reflects season and availability.

#### Scenario: Identify the latest sale
- **WHEN** a size has quotes or orders in more than one workshop
- **THEN** only the latest eligible accepted sale of the same workshop, bouquet and size is reported, excluding cancellations, gifts and unaccepted options.

### Requirement: Recalculate the v1.17 editor option price

The v1.17 editor price reader SHALL keep the pricing intent independent for each option and use the current recipe costs, with exact arithmetic before rounding to cents. It SHALL NOT persist a change.

#### Scenario: Recalculate a budget
- **WHEN** the recipe changes in automatic mode or the user returns to automatic pricing
- **THEN** the first regular price is capped at the budget only if the budget reaches the lowest regular price. Positive fractional costs and reference prices may round to zero. The exact total cost and final charge must remain positive even after a rule is reordered.

#### Scenario: Keep a selected rule
- **WHEN** a regular reference was selected and the rules change
- **THEN** the reader follows its identifier or blocks acceptance if that identifier no longer denotes an unambiguous regular reference.

#### Scenario: Respect a fixed amount
- **WHEN** the user fixes an amount or explicitly applies a discount or promotion
- **THEN** recalculation preserves the chosen cents and accepts an omitted reason even below the regular minimum or the exact cost of lines without a factor.

#### Scenario: Stop on incomplete costs
- **WHEN** costs are pending, stale or invalid
- **THEN** the reader withholds acceptance and recalculates only with valid inputs.

### Requirement: Edit the v1.17 draft recipe by line identity

The draft recipe editor SHALL apply changes to an isolated option using stable identities and exact decimal quantities. It SHALL leave the catalog, other options and unedited lines unchanged.

#### Scenario: Adjust an existing material
- **WHEN** an editor types a valid quantity or steps an existing material up or down
- **THEN** the amount changes by one unit or half a package per step and edited amounts round to hundredths, while invalid entries or amounts above 9999 leave the draft unchanged.

#### Scenario: Choose a supply
- **WHEN** the same supply and presentation is chosen again
- **THEN** a matching line increments by one, a different presentation keeps its own line, and inconsistent purchase prices cannot silently merge.

#### Scenario: Restore a removed line
- **WHEN** a quantity reaches zero and the user undoes the removal immediately
- **THEN** the exact line returns to its original position once and the revision advances.

#### Scenario: Reject an outdated operation
- **WHEN** a command or undo refers to a different workshop, session, proposal, option or revision
- **THEN** the current recipe remains unchanged.

### Requirement: Compose two v1.17 quote options for review

The in-memory v1.17 draft SHALL scope operations to a workshop, session, proposal, active option and revision. It SHALL allow one or two distinct options without a persistent write or an external send.

#### Scenario: Edit the active option
- **WHEN** a recipe, size, price intent or description changes
- **THEN** only the active option changes, preserving its identity and pricing intent across a size change and keeping private attachments separate.

#### Scenario: Compare and restore
- **WHEN** the user adds a second option or removes either of two options
- **THEN** a new option inherits the budget, a removal leaves one option and an immediate undo restores the prior order, active option and values.

#### Scenario: Refuse invalid transitions
- **WHEN** a stale or foreign event arrives or any option has pending costs or a nonpositive final amount
- **THEN** the invalid event cannot change the draft and an incomplete draft cannot produce a review version.

#### Scenario: Review without private fields
- **WHEN** both options have valid prices and a review version is prepared
- **THEN** the version freezes their identifiers and prices without photo keys or contact details and permits selecting a different option than the last one viewed.

### Requirement: Bind a v1.17 editor to the workshop catalog

The application adapter SHALL resolve catalog and budget choices using the active workshop, session and catalog revision. It SHALL project the existing editor contract from the two-option domain without persisting, sharing or reserving anything.

#### Scenario: Resolve a scoped catalog choice
- **WHEN** a bouquet, a budget suggestion or an empty recipe is chosen
- **THEN** the adapter resolves the requested size and initial cost using the active supplies and rejects a stale offer, unavailable size or mismatched catalog scope.

#### Scenario: Apply an edit to one option
- **WHEN** the current editor issues a quantity, price or size change
- **THEN** only its active option changes, the automatic or explicit intent governs the result, and obsolete events cannot change the proposal.

#### Scenario: Block an incomplete review
- **WHEN** a partial amount is being typed in either option
- **THEN** the entered value remains editable and the previous amount cannot be used as a completed price for review.

#### Scenario: Compare independently and prepare review
- **WHEN** the user compares two complete options or undoes an immediate removal
- **THEN** the editor preserves their separate values and the prepared version contains the displayed prices and option identities without attachment keys.

### Requirement: Encode and restore private v1.17 draft options as a unit

The domain SHALL encode a complete private proposal in a single bounded, versioned value. It SHALL refuse unsupported or incomplete states without altering the source. It SHALL NOT write records or transport a session identity.

#### Scenario: Restore both draft options
- **WHEN** one or two supported options are saved to memory and restored for the same workshop and proposal
- **THEN** the order, active option, row identities, sizes, amounts, pricing decisions, descriptions and private attachment references survive.

#### Scenario: Rebind the session
- **WHEN** a caller supplies a fresh session for the correct workshop and proposal
- **THEN** the restored draft uses that session, without any previous undo capability or session identifier, while a different workshop or proposal is refused.

#### Scenario: Reject a partial or inconsistent input
- **WHEN** either option is malformed or contains inconsistent amounts, duplicate identities, unrecognized fields or an unsupported version
- **THEN** no partial proposal is returned and prior data remains unchanged.

#### Scenario: Observe the byte limit
- **WHEN** serialized UTF-8 exceeds the existing JSON field limit
- **THEN** encoding and restoration fail without truncating either option or returning a successful save.

### Requirement: Project a scoped workshop catalog into the v1.17 quote flow

The app SHALL translate the authorized catalog into the existing in-memory quote and budget contracts without using sample prices, writing a record or activating a screen.

#### Scenario: Read the authorized catalog
- **WHEN** the host supplies a valid workshop catalog and the current session
- **THEN** active models, size recipes, purchases and workshop factors are available without administrative notes, author identifiers or private photo keys.

#### Scenario: Open a scoped selection
- **WHEN** a user chooses a model and size from home or a valid budget result
- **THEN** the editor opens with the correct recipe and price, or starts with a blank recipe and the requested amount when the user chooses to start from scratch.

#### Scenario: Refuse an unsafe selection
- **WHEN** settings are missing, the size is ambiguous, a required purchase is pending or the originating catalog session is stale
- **THEN** the unsafe selection cannot open an editor with a guessed price or a replacement scope.

#### Scenario: Isolate price history and catalog changes
- **WHEN** unrelated sales are present or source records change after projection
- **THEN** the projected model and budget remain isolated from other workshops and later mutations of the original records.

### Requirement: Save and reopen both v1.17 quote options through one protected writer

The application SHALL use one protected quote record for a complete proposal and preserve the previous record on validation failure. The legacy editor SHALL NOT write a private paired draft as a single recipe.

#### Scenario: Persist a complete proposal
- **WHEN** an authorized editor saves one or two complete options and a later authorized session opens that proposal
- **THEN** both the active selection and each option's recipe, amount and optional private reason survive as a unit without reusing the prior session.

#### Scenario: Prevent partial edits
- **WHEN** the editor has a partial price, an unresolved attachment or a stale base, or another session tries to use the previous action
- **THEN** no successful local save is reported and the valid stored proposal remains intact.

#### Scenario: Keep the legacy writer separate
- **WHEN** a device encounters a paired draft alongside a legacy quote
- **THEN** the older quote remains readable while the legacy writer cannot replace or send the paired draft.

### Requirement: Pick workshop supplies for the active v1.17 quote option

The editor SHALL search confirmed, positively priced supplies by normalized name in catalog order and SHALL apply each selection only to the intended option in the current workshop, session, proposal, revision and catalog.

#### Scenario: Find a confirmed supply
- **WHEN** an editor searches the current catalog with different case, accents or surrounding whitespace
- **THEN** matching confirmed names remain in catalog order without pending or unpriced supplies.

#### Scenario: Add the same supply twice
- **WHEN** the same valid supply is selected again
- **THEN** its existing quantity increases by one unit without losing fractions, duplicating rows, editing the other option or overriding a manual price.

#### Scenario: Reject a stale or incompatible selection
- **WHEN** the selection belongs to another context or its purchase is incompatible or ambiguous
- **THEN** the active recipe and its prices remain unchanged.

### Requirement: Protect the private details of a v1.17 quote draft

The application and service SHALL store the workshop-only job label, the selected v1.17 channel and each custom option name with the same private draft revision and SHALL keep the neutral record title.

#### Scenario: Reopen a named draft
- **WHEN** a florist gives two custom options different names, assigns a channel and a job label, then saves and reopens in a fresh session of the same workshop
- **THEN** the names follow their option IDs, the job and channel are restored and neither pricing nor selection changes.

#### Scenario: Validate details before writing
- **WHEN** a job exceeds 60 UTF-16 units, a channel is unsupported, a name refers to another option or a preset, a name is duplicated for one option, or the private value exceeds the byte limit
- **THEN** the write is rejected as a whole.

#### Scenario: Protect existing drafts
- **WHEN** an older writer reopens an original draft or attempts to replace a draft containing details with a version that lacks them
- **THEN** the original format remains readable and the downgrade is refused.

#### Scenario: Keep one current revision
- **WHEN** a device retries the same operation or a second device submits an older revision
- **THEN** the service preserves one coherent draft, including its private details.

#### Scenario: Restore or remove private content
- **WHEN** the service restores a private backup, makes a monthly copy or anonymizes a draft
- **THEN** the private restore retains the details, the monthly copy excludes them and an anonymized draft cannot receive them again.

### Requirement: Persist the v1.17 workspace and guard explicit option withdrawal

The workshop SHALL save a complete current proposal through the protected draft writer, allow a reduction only for the explicitly withdrawn option of the current proposal, and distinguish a local write from synchronization.

#### Scenario: Reopen an edited workspace
- **WHEN** a florist edits two custom options, assigns names, a job and a channel, saves locally and reopens in a different session of the same workshop
- **THEN** both options, their prices, quantities and names, the active selection and proposal details are restored with the new session and no pending undo.

#### Scenario: Undo before saving
- **WHEN** the florist removes one of two saved options and can still undo
- **THEN** the reduction cannot be persisted and undo permits saving the original two options with their names intact.

#### Scenario: Commit a deliberate withdrawal
- **WHEN** the user explicitly withdraws either option and the recovery interval is over
- **THEN** the current base and the withdrawn identity authorize exactly the transition to the other option without retaining the withdrawn option’s name or recipe.

#### Scenario: Reject accidental replacement
- **WHEN** an update would remove a saved option without a matching withdrawal, reuse a withdrawal on a later update, substitute a new identity or act on a stale workspace
- **THEN** the draft is not overwritten.

#### Scenario: Retry and recover
- **WHEN** two devices edit a proposal and one retries a withdrawal against the protected revision
- **THEN** the accepted operation is idempotent, the stale edit conflicts and the retained option can be recovered privately without defeating anonymization.

### Requirement: Distinguish an explicit discount from a freely typed final price

The v1.17 editor SHALL distinguish a freely typed price from the explicit discount and promotion actions. The additional reason check SHALL apply only to the explicit action and the customer review of a discounted option, without changing the existing price reader or blocking storage of a valid draft. For the v1.17 explicit discount action and customer review only, this requirement SHALL take precedence over the earlier general permission to review discounts without a reason. A low amount alone SHALL NOT trigger this requirement. Recalculation, free price entry and private storage SHALL continue to accept an omitted reason.

#### Scenario: Subtract an amount
- **WHEN** the florist supplies a positive amount smaller than the displayed price and a nonblank reason on a complete current option
- **THEN** the fixed price is the difference in cents, the reason is private and the other option is unchanged.

#### Scenario: Apply a current promotion
- **WHEN** a promotion is applied on either boundary of its inclusive local date interval
- **THEN** the price is computed from the first regular reference, rounded once to cents, with an automatic private reason and without stacking a prior adjustment.

#### Scenario: Reject invalid adjustments
- **WHEN** the amount is invalid, the discount would exhaust the price, a promotion is out of date or the displayed scope is no longer the same object, including after a same-session reload with equal field values
- **THEN** neither option nor its typed value changes.

#### Scenario: Review discounted options
- **WHEN** a reason is cleared from a discounted option before presentation
- **THEN** storage remains possible and customer review blocks that option until its reason is restored, while an ordinary manually entered price needs no reason.

#### Scenario: Preserve price intent
- **WHEN** the recipe changes after the discount and the proposal is subsequently reviewed
- **THEN** the fixed price remains in effect and the private reason is absent from the customer projection.

### Requirement: Retain private v1.17 reference photos by stable option identity

A private v1.17 draft SHALL retain at most one private reference image per option. The private image index SHALL agree with the retained option references. This SHALL NOT enable sharing a reference with the customer.

#### Scenario: Save a private reference
- **WHEN** the florist stores two options with different private reference keys and reopens the draft in the same workshop
- **THEN** each option retains its own key and price regardless of selection and the customer projection contains neither key.

#### Scenario: Preserve an older draft
- **WHEN** a valid prior draft has no attached reference or image index
- **THEN** the reader accepts the draft and the writer does not require a bulk migration.

#### Scenario: Reject an inconsistent index
- **WHEN** the image index disagrees with the option keys, a key is malformed or a write is attempted outside the current workshop
- **THEN** the invalid draft is rejected without changing the current record.

#### Scenario: Remove a reference
- **WHEN** an authorized current change replaces or removes one option's attachment or removes that option
- **THEN** the other option retains its own photo and the index only covers surviving attachments, including an explicit empty index when the last reference leaves.

#### Scenario: Recover without disclosure
- **WHEN** the draft is synchronized, retried, restored from a private backup or anonymized
- **THEN** retries and stale writes do not resurrect a removed reference, authorized restore retains live references and neither the monthly export nor the anonymized record reveals the private keys.

### Requirement: Discard and restore a paired quote draft in place

La cotización web SHALL permitir descartar y deshacer el descarte del mismo borrador con revisiones vigentes. SHALL conservar su identidad y sus datos y proteger las cotizaciones enviadas, apartadas o cobradas.

#### Scenario: Discard a current paired draft

- **WHEN** la florista confirma el descarte desde Opciones de cotización y se acusa la operación
- **THEN** Mis cotizaciones omite ese borrador, conserva otros registros y enfoca Deshacer

#### Scenario: Undo the paired draft discard

- **WHEN** la florista activa Deshacer mientras el descarte corresponde a la revisión vigente y el servidor lo acusa
- **THEN** la misma ficha, folio, receta y fotos regresan con foco al resultado

#### Scenario: Refuse a stale or converted draft

- **WHEN** otra sesión convirtió la cotización, adelantó la revisión o revocó una sesión
- **THEN** el descarte o la recuperación se rechazan y conservan el registro vigente

### Requirement: Inicio, catálogo y Por monto v1.18

La Web del taller SHALL permitir iniciar una cotización desde cero (F1), desde un ramo del catálogo (F2) o por monto (F3). `Desde un ramo` SHALL buscar por nombre de ramo o flor, ofrecer la hoja de filtros con orden y selección múltiple de flores, y mostrar `Todos`, `Favoritos` y `Más vendidos`; `Por monto` SHALL ofrecer monto escrito, rangos, `Otro monto`, orden por precio y las ofertas que caben, con `No alcanzan` plegado y `Armar uno desde cero con $X`. Las tarjetas SHALL usar arcos con foto instantánea y cinta, precio o `Revisar precio`, corazón de favorito y estado vacío con causa y salida. Los tamaños ocultos del catálogo SHALL quedar fuera de tarjetas, conteos, filtros y ofertas. Elegir una oferta SHALL abrir el editor con el ramo, tamaño, receta y presupuesto/precio correspondientes; un error o reintento SHALL conservar la selección y los datos ya escritos.

#### Scenario: Buscar y filtrar desde un ramo

- **WHEN** la florista busca un ramo por nombre o flor y aplica flores y orden en la hoja de filtros
- **THEN** la lista muestra solo los ramos que cumplen, con chips de filtros activos quitables y su conteo
- **AND** al quitar un filtro o borrar la búsqueda vuelve la lista correspondiente sin perder la selección previa de otra pantalla

#### Scenario: Tamaños ocultos quedan fuera

- **WHEN** el contrato `sizes118` version:1 de #649 (referencias `{kind:'base'}|{kind:'variant',id}` dentro de `variants[0].sizes118`, base `id:null`) oculta una variante o el tamaño base y `fromModel117` asigna la propiedad derivada `Size117.hidden`
- **THEN** la única proyección v1.18 `visibleSizes118(bouquet)` excluye esos tamaños de tarjetas, conteos, filtros y ofertas de `Por monto` sin añadir campos a `model` ni a `quote` ni reescribir los tamaños guardados
- **AND** una cotización anterior que use el tamaño oculto conserva su receta, su opción y su precio sin reescritura, y el editor histórico sigue resolviéndolo con `forSize117`/`pricedSize117`
- **AND** #647 solo consume la propiedad derivada: no define los cinco flags ni un escritor o guarda de `sizes118`, que pertenecen exclusivamente a #649

#### Scenario: Por monto con ofertas y sin ofertas

- **WHEN** la florista escribe un monto en `Por monto`
- **THEN** ve primero los ramos que se pueden vender en ese monto o los más cercanos, con su precio y ganancia
- **AND** los que no alcanzan quedan en `No alcanzan` y puede armar uno desde cero con ese monto
- **AND** si no hay ninguno, el vacío explica la causa y ofrece la salida correspondiente

#### Scenario: Error o reintento al abrir catálogo o presupuesto

- **WHEN** falla la lectura del catálogo o el guardado de una selección
- **THEN** se explica qué pasó junto al dato, se conserva lo escrito y la selección, y se ofrece Reintentar
- **AND** un reintento correcto no duplica borradores ni cambia la opción elegida

### Requirement: Editor y tarjeta v1.18

La Web del taller SHALL presentar el editor en tablitas y hojas del canon: receta en hoja blanca con flores e insumos, cantidades, presentaciones, costo faltante y Deshacer; ganancia en hoja verde con costo, margen, temporada, margen elegido como etiqueta colgante que muestra el precio que da cada margen y descuento explícito en hoja verde; tarjeta kraft tocable con su hoja de opciones; y precio y acciones en recibo/ticket claro dentado. El encabezado SHALL mostrar el nombre del ramo o del encargo cuando exista y `Ramo a medida` como respaldo. El recibo SHALL mostrar un solo precio final con lápiz que abre su edición y, debajo, `Guardar y salir` y `Apartar pedido` como acciones del pie. `Guardar como ramo nuevo` no SHALL aparecer en la receta: SHALL ofrecerse solo en `⋮`, con permiso de catálogo, y abrir la hoja de guardado con retorno de foco. SHALL permitir dos opciones con su tamaño y receta propios, retirar una opción con Deshacer, foto privada por opción y foto de referencia tocable en `Desde cero`. El total tras descuento SHALL coincidir en editor y tarjeta y SHALL existir un solo precio final. Abrir, guardar, recargar, reintentar, compartir o entrar a `Apartar pedido` SHALL conservar la opción, receta, tamaño y foto elegidos. Al 200 % el reflujo SHALL partir solo entre palabras completas y nunca dentro de `medida`.

#### Scenario: Ajustar receta, margen y descuento

- **WHEN** la florista cambia cantidades o añade un insumo, elige una etiqueta de margen y aplica un descuento en su hoja
- **THEN** cada etiqueta de margen muestra el precio que da, y el costo, la ganancia y el precio final se recalculan en el lugar
- **AND** el total del editor coincide con la tarjeta, el motivo del descuento se conserva si existe y no se muestra ninguna referencia interna en la tarjeta

#### Scenario: Dos opciones y tamaño

- **WHEN** la florista ofrece una segunda opción, cambia de tamaño o retira una opción y usa Deshacer
- **THEN** cada opción conserva su receta, tamaño, precio, descripción y foto privada
- **AND** Deshacer recupera la opción retirada con su selección y sin reactivar eventos anteriores

#### Scenario: Foto y tarjeta

- **WHEN** la florista toca la foto de `Desde cero` o la tarjeta para editar foto, cómo comprar, vigencia o folio
- **THEN** se abre el selector o la hoja correspondiente, la tarjeta se actualiza en vivo y al cerrar el foco vuelve al control de origen
- **AND** la foto privada solo sale en lo compartido si la florista la elige explícitamente

#### Scenario: Cierre, recarga o reintento conserva el borrador

- **WHEN** la florista guarda, cierra o recarga la página, o falla un guardado y lo reintenta
- **THEN** la opción elegida, receta, totales, descuento y foto privada se conservan sin duplicar la cotización
- **AND** si el guardado no se puede completar se ofrece seguir editando o reintentar sin perder lo escrito

### Requirement: Compartir cotización v1.18 sin datos internos

La Web del taller SHALL compartir la versión de la opción elegida con el mismo total que muestra la tarjeta. El contenido público SHALL excluir costos, márgenes, referencias, notas internas, datos de otras opciones y fotos privadas no autorizadas. Un fallo o cancelación de la hoja de compartir SHALL conservar el borrador y no afirmar que se envió; el reintento SHALL reutilizar la misma operación sin duplicar escrituras. Los contratos existentes de compartir, texto, imagen y tarjeta pública SHALL preservarse.

#### Scenario: Compartir la opción elegida

- **WHEN** la florista elige una opción y abre `Compartir cotización`
- **THEN** la tarjeta y el texto usan el nombre, tamaño, precio y anticipo de esa opción
- **AND** no incluyen costos, márgenes, referencias internas, notas privadas ni foto privada sin autorización

#### Scenario: Fallo al compartir y reintento

- **WHEN** la hoja de compartir no abre o falla la preparación de la imagen
- **THEN** la cotización sigue siendo borrador, se conserva todo lo escrito y se explica el fallo junto a la tarjeta
- **AND** Reintentar no crea una segunda cotización ni duplica la escritura de envío

#### Scenario: Abrir, compartir y Apartar conservan la opción

- **WHEN** la florista abre la cotización desde Mis cotizaciones o Inicio, comparte y después toca `Apartar pedido`
- **THEN** la opción, receta, tamaño, precio y foto elegidos se conservan en los tres pasos
- **AND** la entrada a Apartar mantiene su contrato y no se implementa ni altera su flujo completo en este change

### Requirement: Mis cotizaciones v1.18, archivo y Papelera única de Más

La Web del taller SHALL mostrar Mis cotizaciones (F5) con búsqueda por ramo, clienta o folio sin distinguir mayúsculas ni acentos, y exactamente estos seis filtros en este orden y con estos rótulos: `Todas`, `Esperan respuesta`, `Sin compartir`, `Vencidas`, `Apartadas`, `Archivadas`. No SHALL añadir un séptimo filtro. Las filas SHALL usar hojas cuadriculadas con sello de estado y agruparse en `Esta semana` y `Antes` cuando corresponda. `Todas` SHALL incluir los estados previos legibles (`borrador`, `enviada`, `aceptada`, `rechazada`, `cancelada` y `answer117`) sin reescribirlos y excluir archivadas, cotizaciones en Papelera y borradores descartados; `Esperan respuesta` SHALL mostrar enviadas vigentes, `Sin compartir` borradores, `Vencidas` enviadas fuera de vigencia, `Apartadas` las ligadas a un pedido no cancelado, y `Archivadas` las archivadas fuera de Papelera. Cada fila SHALL ofrecer `Archivar`/`Sacar del archivo` y `Mover a la papelera` con alternativa visible y operable con teclado y lector de pantalla, no solo por gesto; la confirmación de `Mover a la papelera` y el aviso con Deshacer seguirán el patrón de la casa. La Papelera SHALL ser la única de Más, propiedad de F10 (#648); #647 no SHALL crear una Papelera paralela, un destino nuevo ni un filtro nuevo, y la recuperación SHALL ocurrir en esa única vista con la regla de #555 (administradora o Deshacer del mismo dispositivo dentro de 15 minutos). Archivar, sacar del archivo y mover/recuperar de Papelera SHALL conservar todos los datos, ser reversibles y no ejecutar purga, vaciado, borrado físico, limpieza automática ni cambio de retención. Los registros anteriores sin marca de archivo/Papelera SHALL leerse como no archivados y fuera de Papelera.

#### Scenario: Filtros exactos y búsqueda

- **WHEN** la florista abre Mis cotizaciones
- **THEN** ve exactamente `Todas`, `Esperan respuesta`, `Sin compartir`, `Vencidas`, `Apartadas` y `Archivadas`, con sus conteos y sin otro filtro
- **AND** al escribir parte de un ramo, clienta o folio sin acentos, ve las coincidencias de todos los estados con su estado visible

#### Scenario: Estados anteriores sin reescritura

- **WHEN** existen cotizaciones de los estados previos, incluidas aceptadas sin pedido, rechazadas, canceladas o con `answer117`
- **THEN** se leen y se muestran con su estado real, sin cambiar su `status`, `draft117`, `sent117`, `answer117` ni sus importes
- **AND** una aceptada sin pedido conserva la entrada para Apartar y una archivada o en Papelera no se mezcla con las activas

#### Scenario: Archivar, sacar del archivo y mover a la única Papelera de Más

- **WHEN** la florista archiva una cotización, la saca del archivo, la manda a la papelera desde la acción de su fila y después la recupera en Más → Papelera
- **THEN** cada transición es reversible, conserva folio, opción, receta, fotos y totales, y devuelve el foco al control correspondiente
- **AND** no existe un destino ni filtro nuevos de Papelera de cotizaciones: la recuperación ocurre en la única Papelera de Más que comparte F10
- **AND** mover a Papelera conserva el estado de archivo previo y Recuperar lo restaura; no se ejecuta purga, vaciado, limpieza automática ni cambio de retención
- **AND** archivar/mover tiene alternativa visible y operable con teclado y lector de pantalla

#### Scenario: Propiedad de la papelera en la coordinación con #648

- **WHEN** una cotización está en Papelera y se abre Más → Papelera
- **THEN** aparece en esa única vista bajo el contrato compartido de cotización (`kind: 'quote'`), junto a los demás tipos que F10 decida mostrar
- **AND** #647 no añade una ruta, un destino de navegación ni un séptimo filtro en Mis cotizaciones
- **AND** una colaboradora sin permiso de administración solo puede recuperarla con Deshacer dentro de los 15 minutos del mismo dispositivo; pasada la ventana, la vista pide a una administradora

#### Scenario: Error y reintento del historial

- **WHEN** falla la lectura del historial o una transición de archivo/Papelera
- **THEN** la pantalla explica qué pasó junto a la lista, conserva los datos ya escritos y ofrece Reintentar
- **AND** un reintento correcto reconcilia el mismo registro sin duplicar ni perder la cotización

### Requirement: Compatibilidad observable con clientes v1.17 y estados previos

El sistema SHALL conservar las cotizaciones canónicas sin campos nuevos ni cambio de `status`, de modo que un cliente v1.17 con su diccionario estricto siga leyendo, listando, enviando, aceptando y editando sus cotizaciones sin descartar filas. Las marcas de archivo y Papelera SHALL persistirse fuera de `quote` en la entidad lateral `quoteMarks118` y proyectarse sólo en la lectura v1.18; los clientes v1.17 SHALL ignorar esa entidad desconocida sin error. Un cliente v1.17 puede ver una cotización archivada o en Papelera como activa (degradación segura), pero nunca SHALL perderla ni impedir que el cliente v1.18 la proyecte con su marca. Las operaciones de marca nuevas SHALL ser idempotentes por `opId` y rechazar revisión obsoleta, cotización inexistente/borrada/anonimizada/descartada o permiso insuficiente sin alterar datos.

#### Scenario: Cotización marcada leída por ambas versiones

- **WHEN** un cliente v1.17 y uno v1.18 leen una cotización con fila lateral de archivo o Papelera
- **THEN** v1.17 valida la cotización canónica sin error y la muestra como activa sin perderla
- **AND** v1.18 la muestra en `Archivadas` o en la Papelera de Más según su marca, con todos sus datos intactos
- **AND** una cotización anterior sin fila lateral se lee en v1.18 como activa, no archivada y fuera de Papelera

#### Scenario: Edición v1.17 con marca lateral vigente

- **WHEN** un cliente v1.17 edita, envía o acepta una cotización que tiene fila lateral en v1.18
- **THEN** la edición se aplica sobre `quote` sin borrar ni cambiar la fila lateral
- **AND** v1.18 proyecta el contenido actualizado junto con la marca vigente

#### Scenario: Conflicto, reintento y transición rechazada

- **WHEN** dos dispositivos cambian la marca de la misma cotización, o un reintento repite el mismo `opId`, o se intenta marcar una cotización descartada/muerta
- **THEN** el conflicto de revisión se rechaza conservando el estado vigente y pide releer; el reintento idempotente no duplica efecto; la transición inválida se rechaza sin tocar la cotización ni la fila lateral
- **AND** ninguna ruta reescribe `status`, `draft117`, `sent117`, `answer117`, recetas, importes o fotos, ni ejecuta purga
