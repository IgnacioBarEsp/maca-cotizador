## MODIFIED Requirements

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
