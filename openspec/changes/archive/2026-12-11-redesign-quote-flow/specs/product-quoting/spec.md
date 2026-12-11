## MODIFIED Requirements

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
