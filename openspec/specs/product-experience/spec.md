# product-experience Specification

## Purpose
Define how the MACA app looks, speaks and responds for the florists: the deck and direction B as visual ground truth, florist language enforced by a test, the day first on «Hoy», the brand identity working offline, and accessible, calm interaction with an honest saving state. Requirements that name the workshop web, v1.17 or v1.18 govern the published web; the other screen requirements describe the app without the workshop web flags, which is the one the Android APK ships. Where both cover the same surface, the workshop one prevails on the web.
## Requirements
### Requirement: Visual ground truth

Every product screen SHALL follow the design system in `docs/residencia/ux/08-protocolo-de-diseno.md` (#216). The deck given to MACA, the alpha prototype and direction B (D-045, D-046) are its antecedent and are no longer compared screen by screen. Each change with screens SHALL include captures of its screens at 360 × 800 and its «Revisión visual» table, with the four questions answered and who chose the variant: Ignacio, or delegation with its gallery number (P-NN) in `docs/residencia/ux/11-galeria.md`, where Ignacio can swap it at any time (#227). The rules of 08 are a starting point: the best variant SHALL win, and the change SHALL justify every difference from 08.

#### Scenario: A change adds a screen
- **WHEN** a change with product screens reaches its archive gate
- **THEN** its evidence holds a capture of each new or changed screen and its «Revisión visual» table
- **AND** lists the differences from 08 with their reason.

#### Scenario: A variant is chosen by delegation
- **WHEN** a change with product screens records «Elegido por delegación» in its «Revisión visual» table
- **THEN** the archive gate passes only if the row names the gallery number P-NN of that screen
- **AND** the gallery shows the variants, the chosen one and the reason, so Ignacio can swap it later.

### Requirement: Florist language

Every text the user can see SHALL use the florist's words of the glossary. An automated test over the interface sources SHALL fail when a visible text uses a banned system word.

#### Scenario: A screen uses a system word
- **WHEN** a visible text in the interface sources contains a banned word such as «material», «factor», «multiplicador», «sincronizar», «vincular», «dispositivo» or «registro»
- **THEN** the vocabulary test fails and names the text and the word to use instead.

#### Scenario: A code token looks like a banned word
- **WHEN** a string is a code token such as the entity name `material`, or an interpolation such as `${factor.label}`
- **THEN** the vocabulary test ignores it.

### Requirement: The app opens on Hoy

On the app without the workshop web flags, MACA SHALL open on «Hoy». Its navigation SHALL show four tabs, each with an icon and its text, in this order: «Hoy», «Pedidos», «Catálogo» and «Clientas». «Ajustes» SHALL open from the gear in «Hoy». «Hoy» SHALL show, in this order, the overdue orders, the deliveries of the day with tomorrow in one line, the delivered orders that still owe, and at most four quotes: first those accepted without an order, then those sent without an answer. «Ver todas» SHALL open the «Cotizaciones» tab of «Pedidos». «Nueva cotización» SHALL be its only filled button. MACA's wordmark SHALL stay in the welcome and lock screens.

#### Scenario: The app opens
- **WHEN** an unlocked user opens the app
- **THEN** «Hoy» opens with the date, the gear and «Nueva cotización»
- **AND** the navigation shows «Hoy», «Pedidos», «Catálogo» and «Clientas», and no «Más».

#### Scenario: More quotes than fit in Hoy
- **WHEN** five quotes were accepted without an order or wait for an answer
- **THEN** «Hoy» shows four of them, the accepted ones first, and «Ver todas» leads to the rest.

### Requirement: Brand identity

The interface SHALL use MACA's logo, colors and the serif and sans of direction B on every main tab. The fonts SHALL be bundled so they work offline, and the app icon SHALL be MACA's logo.

#### Scenario: The phone has no internet
- **WHEN** the app starts without a connection after its first installation
- **THEN** the logo, the colors and the brand fonts still show.

### Requirement: Accessible and calm interaction

Every control SHALL have an accessible name and a target of at least 48 px; primary buttons SHALL be 56 px high.

Motion SHALL follow decision D-047:
- frequent actions such as − and +, tab changes and changes of screen SHALL answer without animation;
- press feedback SHALL run on the UI thread, with a scale of 0.97 in 120 ms and an ease-out curve;
- other motion SHALL use the named duration and curve tokens, and SHALL never use an ease-in curve;
- when the phone asks for reduced motion, or the florist turns on «Reducir movimiento» in «Avisos», no scale or movement SHALL run, only opacity changes of 150 ms or less that explain a state.

Haptics SHALL happen at most once per action that the florist completes, on the same frame as its visual change, and never as the only feedback. When the florist turns vibration off in «Avisos», no haptic SHALL fire.

#### Scenario: Reduced motion is on
- **WHEN** the phone's accessibility setting asks for reduced motion, or «Reducir movimiento» is on in «Avisos»
- **THEN** no press scale, movement or screen transition runs
- **AND** every screen reaches the same final state.

#### Scenario: Pressing while the app is busy
- **WHEN** the florist presses a button while a quote is being saved
- **THEN** the press feedback plays without stutter, because it runs on the UI thread.

#### Scenario: Haptics are off or silent
- **WHEN** the phone has haptics off, the florist turned vibration off in «Avisos», or the app runs on the web
- **THEN** every action still shows its visual change
- **AND** no action depends on the haptic to be understood.

#### Scenario: Saving state in plain words
- **WHEN** there are changes waiting for internet
- **THEN** the brand bar says how many are waiting, in plain words and without technical terms.

#### Scenario: Something needs the florist
- **WHEN** the session expired, the app needs an update, or a change was refused or overtaken by the other account
- **THEN** the brand bar never says «Todo guardado»
- **AND** «Ajustes» says what is needed, and its «Revisar» opens «Guardado».

#### Scenario: A feature that does not exist yet
- **WHEN** a way to quote that does not exist yet is shown
- **THEN** it is marked «Muy pronto»
- **AND** no path from it edits the catalog.

### Requirement: Screens follow the client card

The quote and «Ramo» screens SHALL follow `docs/residencia/ux/08-protocolo-de-diseno.md`, the design system since #216, and SHALL keep these pieces that first came from the card the client receives in «Lista para enviar»:
- a recipe SHALL be a list of compact rows with the flower and its price on the left and the − and + on the right, shared by the quote and «Ramo»;
- a leading price SHALL use a serif amount. The quote editor SHALL place the final price and gain directly on the screen background, using a simple underline for the writable price;
- bouquets with photos SHALL sit in even, measured columns;
- an automated contract test SHALL fail when a screen rebuilds these from generic pieces.

#### Scenario: Opening a bouquet to quote it
- **WHEN** the florist opens a bouquet from «Desde un ramo» on the S21
- **THEN** the final price and gain show on the background
- **AND** each flower of the recipe takes one row with its − and +.

#### Scenario: A screen drifts back to generic pieces
- **WHEN** a change stacks the − and + under a flower's name, puts a filled or bordered panel around the editor price or lays bouquets in a fixed-width wrap
- **THEN** `designContract.test.ts` fails before the change can close.

### Requirement: Web that feels installed

On a phone's browser, the web app SHALL behave like an installed app:
- no zoom when a field is focused, because every field has text of at least 16 px, and zoom is never disabled;
- no gray flash when a control is tapped;
- feedback as the finger lands;
- a shell that fills the visible height while the browser bars appear and hide;
- no pull-to-refresh hijacking the app's scroll;
- content kept out of the notch;
- button text that is not selected by a long press, while content text stays selectable;
- a status bar with the color of the header.

#### Scenario: Searching on an iPhone
- **WHEN** the florist focuses the search field in Safari on an iPhone
- **THEN** the page does not zoom
- **AND** she can still zoom with two fingers.

#### Scenario: Tapping a button on Android
- **WHEN** the florist taps a button in Chrome on the S21
- **THEN** no gray flash appears
- **AND** the button's own feedback starts as her finger lands.

#### Scenario: The status bar
- **WHEN** the web app opens on an Android phone
- **THEN** the browser's status bar takes the blue of the MACA header.

### Requirement: Order screens follow the visual contract and the pilot boundary

Order screens SHALL use the shared `RecipeRow` and `Stepper` patterns where applicable, SHALL keep amounts and balances directly on the cream background without a filled panel or paper card, SHALL use the editorial serif for bouquet names and amounts, and SHALL keep one primary action per screen, as defined by `docs/residencia/ux/08-protocolo-de-diseno.md`. The design-contract test SHALL cover the order wizard, agenda, payments and receipt, and screenshots SHALL be checked against 08 on a Galaxy S21. The first pilot SHALL include own-quote conversion, counter sale, folio, named order states, payments and balance, receipt, `Hoy`/`Mañana` agenda and generic local alerts. Platform capture, expanded supplies summary, full configurable rules, daily summary and web-alert parity SHALL NOT be represented as pilot-ready without explicit dated scope approval.

#### Scenario: Order screens match the visual contract
- **WHEN** the order wizard, agenda, payment view or receipt is implemented
- **THEN** the shared visual-contract test covers it and the S21 evidence checks it against 08
- **AND** no generic form replaces the recipe-row pattern, and no `AmountPanel`, paper card or `color.softGold` panel comes back.

#### Scenario: Pilot scope gate
- **WHEN** release readiness is assessed for the pilot
- **THEN** counter sale, local generic alerts and the other minimum daily-loop capabilities are present
- **AND** post-pilot features remain clearly marked as gated until approval, owner and due date are recorded.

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

### Requirement: Reorganized screens avoid generic AI patterns

The reorganized screens SHALL follow `docs/residencia/ux/08-protocolo-de-diseno.md` and the anti-slop rules Ignacio approved for this redesign:
- they SHALL have at most one gold moment;
- they SHALL use no pills, chips, badges or eyebrows;
- they SHALL use no tracked capital labels;
- titles SHALL NOT end in a period;
- they SHALL use no negative letter spacing;
- they SHALL use no `rgba` shade of a brand color;
- dividers SHALL appear only in lists of four or more equal rows, with one boundary line allowed before the Catálogo utilities;
- no text SHALL be cut with «…».

The reorganized screens are the Ajustes home, «Avisos», «Precios», «Reglas», «Ayuda», the Catálogo screen, the Catálogo menu, the import wizard, the Clientes list and the client file. The Catálogo screen, Clientes list and client file SHALL be understandable without helper text, and their approved fictitious fixtures SHALL contain at most 12 visible content elements at 360 × 800 and zero helper-text lines. In Clientas, the list and the file SHALL have no gold accents, and the level SHALL be plain text. In Catálogo, there SHALL be zero gold accents and the photos SHALL carry the visual identity directly on the cream background without white cards, tags, chips, segmented controls or eyebrows. An automated contract test SHALL fail when one of these screens breaks a checkable rule.

#### Scenario: A reorganized screen drifts back to generic patterns
- **WHEN** a change adds `textTransform: 'uppercase'`, an eyebrow style, an `rgba(` literal or a negative `letterSpacing` to a reorganized screen
- **THEN** `designContract.test.ts` fails before the change can close.

#### Scenario: Catálogo drifts back to chips, eyebrows or white cards
- **WHEN** a change adds `<Chips`, `<Tag`, `<Eyebrow`, `<Segmented`, `type.eyebrow`, `type.label` or a white card background to `CatalogScreen.tsx`
- **THEN** `designContract.test.ts` fails before the change can close.

#### Scenario: Clientes drifts back to quoting or order data
- **WHEN** a change adds a price, balance, folio, quote state, order state, card or pill to the Clientes list or client file
- **THEN** `designContract.test.ts` fails before the change can close.

#### Scenario: Comparing with the approved prototype
- **WHEN** the Ajustes home, «Avisos», «Precios», «Reglas», «Ayuda», the Catálogo screen or the import wizard is captured with fictitious data
- **THEN** it matches its approved prototype in order, hierarchy and text, and the comparison is recorded in its evidence note.

#### Scenario: Comparing Clientes with its approved design
- **WHEN** the Clientes list and client file are captured on the Galaxy S21 and in Edge at 360 × 800 with fictitious data
- **THEN** the file matches the order, hierarchy and text approved for 134-A and updated by D12
- **AND** the list matches approved alternative A: only the serif name and one relationship datum
- **AND** E-021 records the comparison and the 12-element, zero-helper-text, contrast and 48 px-target audit.

#### Scenario: A newcomer reads the client file
- **WHEN** a person who did not participate in the implementation looks at the fictitious client file for five seconds without prior instructions
- **THEN** she can identify what the name and note controls do and what Escribir, Llamar and Cotizar do
- **AND** the observed result is recorded in E-021 without substituting an implementer's self-assessment for the test.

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

### Requirement: The quote editor follows alternative B

The catalog quote editor SHALL follow the approved alternative B and the design protocol with a task title, plain rows, quiet text action and pencil beside editable names. It SHALL keep the starting 360 × 800 view to at most 12 elements under the protocol and SHALL use no helper lines, chips, segments, eyebrows or price panel.

#### Scenario: A long recipe

- **WHEN** the recipe has more than four lines
- **THEN** the editor shows the first three and a row labeled with the total that expands the recipe in place
- **AND** the add row remains available.

#### Scenario: Selecting size or reason

- **WHEN** the florist opens size or reason
- **THEN** the editor uses plain option rows and an ink check on the selected option.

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

### Requirement: Catalog B navigation, independent scroll and direct add

The «Catálogo» screen SHALL keep its title «Catálogo», its direct «+» button, its accessible text tabs «Ramos» and «Insumos» (`accessibilityRole="tab"` with selected state) and its shared search box fixed above the scrollable photo grid, and SHALL show two decorative position dots above the bottom navigation. Tapping a tab, pressing arrow keys on a focused tab on the web, or swiping horizontally SHALL switch between «Ramos» and «Insumos» without vertical scrolling stealing the horizontal switch or horizontal swiping breaking vertical scrolling. Each view SHALL preserve its own vertical scroll position when switching views or returning from a file. The «+» button SHALL announce and open «Agregar un ramo» when «Ramos» is active and «Agregar flor o insumo» when «Insumos» is active.

#### Scenario: Switching views by tap, keyboard or horizontal gesture
- **WHEN** the florist taps «Insumos», presses the right arrow key on the focused «Ramos» tab, or swipes horizontally from «Ramos»
- **THEN** «Insumos» becomes selected, the indicator dots update, and the «+» button announces «Agregar flor o insumo».

#### Scenario: Independent vertical scroll position
- **WHEN** the florist scrolls down in «Ramos», switches to «Insumos», scrolls to a different position and returns to «Ramos»
- **THEN** each view keeps its own vertical scroll position.

#### Scenario: Using Catálogo with enlarged text
- **WHEN** the florist sets text to 200% on a phone-sized viewport
- **THEN** the tab marker stays below its label, «+» stays within the header and the grid remains visible and scrollable.

#### Scenario: Tabbing through Catálogo on the web
- **WHEN** the florist tabs through the catalog
- **THEN** the inactive view's controls are skipped.

#### Scenario: Direct add for the active side
- **WHEN** the florist taps «+» while «Ramos» is active
- **THEN** the new bouquet screen opens directly without an intermediate menu
- **AND WHEN** she taps «+» while «Insumos» is active
- **THEN** the new supply screen opens directly without an intermediate menu.

#### Scenario: Returning from a supply file keeps the side
- **WHEN** the florist opens a supply file from «Insumos», opens one of its options and goes back
- **THEN** «Insumos» stays selected, even if the hidden pager reports another offset while the file covers it.

### Requirement: Supply file edited in place with a tappable photo

The flower or supply file SHALL follow the approved round 3 design: the name and price SHALL show as values with the thin editing underline and a small ink pencil and turn into fields in place, sized to their text; «Compra», «Cuántos trae» (only when bought by package), «Unidad en la receta», «Tipo» and «Precio de temporada» SHALL be rows of at least 48 px whose options open in place; «Se cobra con ganancia» SHALL stay a switch; other names, note, availability and deletion SHALL sit under «Más detalles»; and saving SHALL be the text action «Guardar insumo». Leaving with unsaved changes SHALL ask «¿Salir sin guardar los cambios?». In the supply and bouquet files the photo SHALL be the button, with a small camera in its corner; tapping it SHALL veil the screen and open the house window anchored under the camera and growing from it, with «Tomar foto», «Elegir de tus fotos» and, when there is a photo, «Quitar la foto». The window SHALL close on a choice, a tap outside, going back or Escape, and SHALL give the focus back to the photo. With reduced motion it SHALL only fade in. The file SHALL NOT use white boxed buttons, chips, cards or tags, and an automated contract test SHALL fail when it does.

#### Scenario: Adding a flower
- **WHEN** the florist taps «+» on «Insumos»
- **THEN** the file opens with the name «Nueva flor o insumo» and the price to write in place, «Por pieza», «Tallos», «Flor», profit on and «Guardar insumo».

#### Scenario: Buying by package
- **WHEN** the florist chooses «Por paquete» in «Compra»
- **THEN** «Cuántos trae» appears with 10 and the price reads «el paquete».

#### Scenario: Leaving with changes
- **WHEN** the florist goes back with unsaved changes
- **THEN** the file asks «¿Salir sin guardar los cambios?» with «Descartar cambios» and «Seguir editando».

#### Scenario: Changing the photo
- **WHEN** the florist taps the photo of a supply or bouquet that has one
- **THEN** the window grows from the camera, just under it, with «Tomar foto», «Elegir de tus fotos» and «Quitar la foto»
- **AND WHEN** she taps outside the window
- **THEN** the window closes and the focus returns to the photo.

#### Scenario: The supply file drifts back to a form
- **WHEN** the supply file or the photo window uses a boxed button, chip, card or tag, or the window stops growing from the camera
- **THEN** the design contract test fails.

### Requirement: Enlarged text keeps every word whole

When the florist enlarges the text of the phone or the browser, the bottom tabs, the ways to quote on the «Cotizar» home, the total of the quote preview and the «Catálogo» title SHALL never split a word across two lines or push it off the screen:
- the five bottom tabs SHALL keep their icon and their name on one line, and the name SHALL grow at most to 1.2 times its size;
- from 150 % text, each way to quote SHALL put its photo above its title, and the title SHALL take the full width;
- from 150 % text, the preview total SHALL stack «Total», the price and the validity, and the price SHALL grow at most to 1.2 times its size so a five-digit total stays on one line;
- the «Catálogo» title SHALL grow at most to 1.5 times its size so it stays on one line beside «+»;
- with standard text, these screens SHALL look as they did before.

#### Scenario: 200 % text on a small phone
- **WHEN** the florist sets text to 200 % on a 320 × 560 or a 360 × 800 screen
- **THEN** no word of the bottom tabs, the ways to quote, the preview total or the «Catálogo» title splits across lines or leaves the screen
- **AND** every tab measures at least 48 px, a five-digit total stays inside the gold total, and the «Catálogo» grid keeps at least 45 % of the screen height.

#### Scenario: Standard text
- **WHEN** the text is at its standard size
- **THEN** each way to quote keeps its photo beside its title
- **AND** the total keeps «Total» and the validity before the price.

#### Scenario: A screen drifts back to breaking words
- **WHEN** a change removes the 1.2 cap of the tabs or of the price, the stacking of the ways or of the total, or the 1.5 cap of the «Catálogo» title
- **THEN** `designContract.test.ts` fails before the change can close.

### Requirement: Confirmations and secondary actions keep the house look

Outside «Catálogo», the app SHALL NOT show white boxed buttons. Ignacio chose this direction in rounds 1 and 2 of #201 on 8 Dec 2026, and #416 moved the confirmations to the sheets of the base system:
- in the bouquet file, leaving with unsaved changes SHALL open the sheet «¿Guardar los cambios?» with «Guardar», «Descartar» in red and «Seguir editando»;
- in the bouquet file, «⋮» SHALL hold «Dejar de ofrecerlo» or «Ofrecerlo otra vez», and «Borrar ramo», which SHALL ask «¿Borrar «name»?» and say that it cannot be undone and that the quotes and orders already made stay;
- a confirmation SHALL close on a choice, on its close button, on a tap outside, going back or with Escape, except while it is saving;
- cancelling an order SHALL need what she agreed with the client; «Confirmar cancelación» SHALL be the only filled button, in red, with «Conservar pedido» as text below it.

An automated contract test SHALL fail when a white boxed button comes back.

#### Scenario: Leaving the bouquet file with changes
- **WHEN** the florist goes back with unsaved changes in a bouquet
- **THEN** the sheet «¿Guardar los cambios?» opens with «Guardar», «Descartar» and «Seguir editando»
- **AND WHEN** she taps outside the sheet
- **THEN** it closes and the bouquet keeps its changes.

#### Scenario: Deleting a bouquet
- **WHEN** the florist taps «Borrar ramo» in «⋮» of «Ramo Aurora»
- **THEN** a sheet asks «¿Borrar «Ramo Aurora»?» and says that it cannot be undone
- **AND WHEN** she taps outside the sheet
- **THEN** nothing is deleted.

#### Scenario: Cancelling an order
- **WHEN** the florist opens «Cancelar pedido» and has not chosen what she agreed with the client
- **THEN** «Confirmar cancelación» is disabled and says what is missing, and «Conservar pedido» goes back without changing anything.

#### Scenario: A white box comes back
- **WHEN** a change brings back a secondary or destructive boxed button outside «Catálogo»
- **THEN** `designContract.test.ts` fails before the change can close.

### Requirement: Florist sounds mark the shop's achievements

The phone app SHALL play one short real foley sound at each of these moments, with the vibration each one already has. Ignacio chose the sounds by ear on 9 Dec 2026:
- a quote becomes an order: the basket;
- the florist says that she sent a quote, with «Ya la mandé»: the pluck. Returning from the share sheet SHALL play no sound and no vibration, because no platform tells that the message went out;
- a payment is registered in the order's payments: the coin, or the coins when that payment covers the remaining balance. The deposit saved while converting a quote into an order is part of that order's basket;
- an order is delivered: the small wave;
- the florist taps a bouquet card in «Catálogo», «Desde un ramo» or «Venta en tienda»: the glossy page, with no vibration.

«Avisos» SHALL offer «Sonidos», on by default and stored only on this phone like the other preferences, with the hint «Ramos, envíos, pagos y entregas». The app SHALL play no sound when «Sonidos» is off or the phone is in silent or vibrate mode. It SHALL also play none while typing, when changing tabs, on notices or errors, or when a payment is cancelled.

The web app SHALL play no sound, and «Sonidos» SHALL be disabled there with «Solo en la app del teléfono». Each sound SHALL last 0.6 s or less, and all of them together SHALL weigh under 100 KB. Sounds SHALL NOT need microphone access or background playback. If the audio module is missing or cannot load, the app SHALL keep working in silence.

#### Scenario: Registering the payment that settles an order
- **WHEN** the florist saves a payment equal to the remaining balance with «Sonidos» on
- **THEN** the coins play once and the success vibration fires
- **AND** a partial payment plays the single coin instead.

#### Scenario: Turning sounds off
- **WHEN** the florist turns «Sonidos» off and delivers an order
- **THEN** no sound plays and the success vibration still fires
- **AND** «Sonidos» is still off after the app restarts.

#### Scenario: Phone in silent mode
- **WHEN** the phone is in silent or vibrate mode and the florist sends a quote
- **THEN** no sound plays.

#### Scenario: Cancelling a payment
- **WHEN** the florist taps «Confirmar anulación» on a payment
- **THEN** no sound plays.

#### Scenario: Web app
- **WHEN** the florist opens «Avisos» in the web app
- **THEN** «Sonidos» is off and disabled with «Solo en la app del teléfono»
- **AND** no moment plays a sound.

#### Scenario: Returning from the share sheet
- **WHEN** the florist returns from the Android share sheet, after choosing an app or closing it
- **THEN** the quote waits for an answer and no sound or vibration celebrates it
- **AND** the pluck plays with its vibration only when she taps «Ya la mandé».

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

### Requirement: The app keeps the house details on every screen

Every screen of the app SHALL follow the same small rules of the house:
- a figure SHALL never stay alone on the second line, apart from its unit or from the word that introduces it («ganas $216», «10 tallos»);
- every visible date SHALL use one form, «8 de diciembre», adding the year only when it is not the current one. Times SHALL read «11:17 p. m.». No visible text SHALL show an ISO date;
- the text of rows, disclosures and in-place confirmations SHALL start at the 20 px margin of the screen;
- every value edited in place SHALL use one underline, the same while reading and while editing, with the pencil right after the text;
- no label SHALL use spaced capitals;
- the app SHALL use «» quotes, the singular with the figure 1, and a back label equal to the title of the previous screen.

#### Scenario: Twin rows in Precios
- **WHEN** «Precios y descuentos» lists three levels on a 360 × 800 screen
- **THEN** no «ganas» amount stays alone on a second line
- **AND** the three rows measure the same height.

#### Scenario: Dates in an order
- **WHEN** the florist opens an order delivered on 8 December of the current year with a payment recorded at 23:17
- **THEN** the detail, the payment history and the delivery read «8 de diciembre» and «11:17 p. m.»
- **AND** no visible text matches an ISO date.

#### Scenario: A screen drifts back
- **WHEN** a change brings back an ISO date in visible text, a spaced-capitals label, a normal space between «ganas» and «$», or the name «Pasar a producción»
- **THEN** `designContract.test.ts` or `vocabulary.test.ts` fails before the change can close.

### Requirement: The gold bow reads as a bow

The gold bow of the house SHALL be the redesigned drawing that Ignacio chose on 2026-12-09: a knot in the centre, two loops with their fold and two tails with a V cut. The app SHALL draw it with the same stroke width and gold as before, at its four sizes (22, 28, 36 and 51 px), under titles, beside a converted order, at the end of the progress ribbon and in «Clienta de casa». When the bow ties itself, it SHALL be drawn complete.

#### Scenario: The bow beside a new order
- **WHEN** a quote becomes an order and its bow ties itself at 36 px
- **THEN** the whole redesigned bow is drawn, with knot, loops and tails
- **AND** the stroke width and the gold match the other gold drawings.

### Requirement: Every screen belongs to a declared flow

The app SHALL keep a machine-readable flow registry, with a readable map in `docs/residencia/ux/10-flujos.md`. In it, every screen belongs to at least one flow, and every flow lists its steps (screen, action, place and result), its tap count, what carries from one step to the next, how to exit and the state it leaves. Every action whose label starts with one of the deleting or money verbs that the contract lists SHALL declare how it is reversed: confirmation, undo, unsaved draft or an inverse action in view. An action without a way back SHALL name the issue that resolves it. A test in the product suite SHALL fail when the code and the registry disagree.

#### Scenario: A screen is added without a flow
- **WHEN** a top-level component that renders `Screen` or `BackBar`, written as a function or an arrow function, is added to the app and no flow lists it
- **THEN** the flow contract test fails and names the screen

#### Scenario: A step points to a removed screen
- **WHEN** a screen is removed or renamed while a flow step still points to it
- **THEN** the flow contract test fails and names the flow and the step

#### Scenario: An action deletes something or moves money
- **WHEN** the code gains a label that starts with one of the listed verbs, such as «Borrar», «Quitar», «Restaurar» or «Guardar pago»
- **THEN** the registry declares how that action is reversed, or the issue that will give it a way back
- **AND** the flow contract test fails while the action is undeclared

#### Scenario: A designer starts a screen
- **WHEN** someone designs or redesigns a screen
- **THEN** step 0 of 08 places the screen in its flow in `10-flujos.md`, and an unmapped flow is written first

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

### Requirement: The phone's status bar is readable

On the phone, the clock and icons of the system's status bar SHALL be dark wherever the app leaves a light background behind them, including the welcome, loading and lock screens.

#### Scenario: Opening a cream screen
- **WHEN** the florist opens any tab, the welcome or the lock screen
- **THEN** the status bar's icons are dark over the cream.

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

### Requirement: Foto en espera con esqueleto
Una foto de ramo o de insumo que todavía se está leyendo SHALL mostrar el marco vacío durante los primeros 300 ms y después un bloque de esqueleto, y SHALL mostrar el dibujo de respaldo solo cuando no hay foto.

#### Scenario: Foto que baja del servidor
- **WHEN** la florista abre el catálogo y una foto tarda más de 300 ms
- **THEN** su tarjeta muestra el bloque de esqueleto y después la foto, sin pasar por el dibujo de respaldo

#### Scenario: Ramo sin foto
- **WHEN** el ramo no tiene foto
- **THEN** su tarjeta muestra el dibujo de respaldo de siempre

#### Scenario: Espera larga
- **WHEN** la foto tarda más de 1 s
- **THEN** el bloque, que entró quieto, empieza a pulsar

#### Scenario: Descarga que se queda a medias
- **WHEN** el cuerpo de una foto deja de llegar
- **THEN** la descarga se corta a los 30 s desde que empezó y la foto queda pendiente

#### Scenario: Menos movimiento
- **WHEN** el teléfono o Preferencias piden menos movimiento
- **THEN** el bloque de esqueleto queda quieto, sin pulso

#### Scenario: Lector de pantalla
- **WHEN** el lector recorre una tarjeta cuya foto está en espera
- **THEN** lee solo el nombre de la tarjeta; el bloque no se anuncia

### Requirement: The saving indicator never claims what is not true

The saving indicator SHALL say «Guardado» only when the account holds every change, SHALL say «Sin conexión», with how many changes are only on the phone, whenever there is no network, and SHALL say «N por resolver» counting the same rows that the «Guardado» screen shows.

#### Scenario: No network and nothing waiting
- **WHEN** the phone is linked, has no pending change and loses the network
- **THEN** the indicator says «Sin conexión» and never «Guardado».

#### Scenario: Copies to capture again
- **WHEN** one rejected change and two copies left by a restore are shown in the «Guardado» screen
- **THEN** the indicator says «3 por resolver».

### Requirement: A cancelled order owes nothing and takes no new payment

A cancelled order SHALL show what was paid and the agreement chosen when cancelling, SHALL NOT offer to collect or deliver, and the app SHALL refuse a new payment for it while still allowing an earlier payment to be reversed.

#### Scenario: Paying a cancelled order

- **WHEN** a payment is saved for an order whose state is cancelled
- **THEN** the app refuses it with «El pedido está cancelado» and stores nothing.

#### Scenario: Reversing after cancelling

- **WHEN** the florist reverses a payment of a cancelled order
- **THEN** the reversal is stored and the original stays in the history.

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

### Requirement: Base design system with Day and Night tokens

The app SHALL provide a base design system under `src/ui/system/` with the final tokens of the external design lead: Day and Night colors, the two font families the app already loads, radii, spacing, heights and motion. Every text and semantic pair SHALL read at 4.5:1 and the field border at 3:1 in both schemes. Its button SHALL have primary, secondary and tertiary levels plus destructive, a disabled state with a tonal fill at full opacity and its reason written below, and a busy state that blocks a second tap. In Night, buttons and sheets SHALL cast no shadow, and the sheet SHALL show a thin line on top instead. Its sheet SHALL open through `sheet.tsx` with a handle, title, close button, veil and spring, and with reduced motion SHALL only fade for 120 ms. Its undo notice SHALL live 5 s. Its save indicator SHALL say only the closed list of the design lead, the same one the app uses: «Guardado»; «Por guardar · N solo aquí», also while retrying; «Sin conexión», with nothing waiting; «Sin conexión · N solo aquí»; «N por resolver», with «Sin conexión ·» in front without a connection; «Comprobando…»; and, without an account, «Solo en este teléfono». It SHALL NOT say «Guardado» without a connection nor while anything is only on the phone or waits to be resolved; the check mark SHALL belong only to «Guardado». Without a connection and with nothing waiting it SHALL say «Sin conexión» with the no-network icon, and its detail SHALL say «Todo lo anterior ya está en la cuenta. Lo nuevo se guardará en este teléfono hasta que vuelva la red.» No existing screen SHALL change in this change.

#### Scenario: Night scheme
- **WHEN** the system is in dark mode or the showcase asks for «Noche»
- **THEN** the primary button is ivory with dark text and every pill reads at 4.5:1 on its tinted background.

#### Scenario: Reduced motion
- **WHEN** the person asked the phone or MACA for less motion
- **THEN** the sheet and the notice appear with a 120 ms fade and no slide.

#### Scenario: Busy button
- **WHEN** a save is running
- **THEN** the button says «Registrando…», shows a spinner and a second tap does nothing.

### Requirement: Component showcase only in development and QA

The app SHALL open a showcase of the base system at `/vitrina` or `?vitrina` only when built in development or with `EXPO_PUBLIC_VITRINA=1`. The showcase SHALL show every component in its states, in Day and Night, at 100 % and 200 % text without anything leaving a 360 px screen. A production build SHALL NOT include it.

#### Scenario: Production build
- **WHEN** the web export runs without `__DEV__` and without `EXPO_PUBLIC_VITRINA=1`
- **THEN** `?vitrina` opens the normal app.

#### Scenario: Large text
- **WHEN** the showcase is captured at 360 × 800 with text at 200 %
- **THEN** no word is split across lines or pushed off the screen.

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

### Requirement: Request a stable Android download in the v1.17 interface

The application SHALL provide the same accessible download control for the welcome and More layouts. It SHALL request only the direct file approved by the production lookup on user action, display the result in place and prevent duplicate requests or stale actions after exit.

#### Scenario: Request a verified file
- **WHEN** a user activates the control more than once during the same lookup and the result is available
- **THEN** the control requests the file once and announces the version and retry action without claiming installation.

#### Scenario: Recover in place or leave
- **WHEN** no eligible version is available, the request fails or the user leaves during lookup
- **THEN** the first two cases show distinct recoverable messages and leaving prevents late downloads.

#### Scenario: Use either placement
- **WHEN** the control is rendered for welcome or More
- **THEN** the approved text, placement, keyboard operation, polite status and minimum target are preserved at mobile and desktop widths.

### Requirement: Render the approved v1.17 welcome screen

The application SHALL present the approved welcome layout, approved brand and entry actions with Android download after the account note. The isolated route SHALL rely on host callbacks and SHALL NOT grant account or workshop access on its own.

#### Scenario: Choose a permitted entry
- **WHEN** the operator activates sign-in, account creation or permitted guest use
- **THEN** the selected callback runs once and no other entry callback runs.

#### Scenario: Restrict guest use
- **WHEN** the host disallows guest access
- **THEN** the guest action is absent and the welcome states the workshop sign-in requirement.

#### Scenario: Open at different widths
- **WHEN** the welcome layout is displayed on mobile or desktop or text is enlarged
- **THEN** the entry actions remain reachable with the approved responsive placement and missing decorative media cannot block access.

### Requirement: Navigate v1.17 account entry forms

The application SHALL present the approved sign-in, access request and recovery forms within the welcome layout. A request SHALL NOT grant access. The form SHALL reject duplicate submissions and results from a previous view.

#### Scenario: Open and leave sign-in
- **WHEN** the operator opens sign-in, toggles password visibility and returns to the welcome screen
- **THEN** reopening sign-in starts with empty fields and a concealed password.

#### Scenario: Request access
- **WHEN** the two passwords differ during creation
- **THEN** the form reports the mismatch without submitting and a corrected request can reach a pending state without granting access.

#### Scenario: Open recovery
- **WHEN** the operator chooses recovery from sign-in
- **THEN** only the email is requested and the result is accessible without exposing credentials.

#### Scenario: Leave an outstanding request
- **WHEN** submission is repeated while busy and the operator then leaves the form before the host responds
- **THEN** the host receives one request and the late result cannot replace the new view.

### Requirement: Connect the v1.17 welcome to the installed workshop session

The application SHALL select the connected welcome only for an explicitly targeted installation, respect the session and device locks, and use the existing identity services. It SHALL NOT ship simulated identities, grant workshop membership from an access request or silently discard local work.

#### Scenario: Select the entry by installation
- **WHEN** the entry target is missing or differs from the configured workshop
- **THEN** the previous startup route remains selected and no connected form is exposed.

#### Scenario: Require a session
- **WHEN** the selected workshop requires sign-in and the device has no linked account
- **THEN** a seen welcome marker cannot grant guest access and the device lock still takes priority.

#### Scenario: Register an awaiting account
- **WHEN** the service accepts an access request without linking an authorized account
- **THEN** the operator sees the pending state without access to the workshop.

#### Scenario: Sign in and recover
- **WHEN** the operator uses the connected sign-in or recovery form
- **THEN** the chosen session method runs once, recovery does not grant access and only a successful authorized link can open that account.

#### Scenario: Preserve local work
- **WHEN** linking needs a decision about work stored without an account
- **THEN** the application preserves that work without automatic discard or transfer.

#### Scenario: Keep guest data apart across sessions
- **WHEN** an authorized account opens on a device holding guest work
- **THEN** that work remains in the protected local store, outside the linked records and outbound queues, and closing the account recovers it only for permitted guest use.

#### Scenario: Interrupt or revoke an installation
- **WHEN** a transition is interrupted or access is revoked
- **THEN** a retry preserves the guest work without duplicate writes, account revocation keeps it separate and device revocation removes it.

### Requirement: Bind the approved artwork to private v1.17 entry builds

The selected private installation SHALL include only the verified pair of welcome assets and render them locally. The build SHALL keep the artwork out of unrelated packages.

#### Scenario: Open the connected welcome with approved assets
- **WHEN** the selected installation opens its welcome or forms at default scale
- **THEN** the welcome and wide forms show the verified photo and decorative flower in their approved framing without remote requests, and mobile forms omit both.

#### Scenario: Reject invalid activation
- **WHEN** a private build requests a different workshop or either resource is missing or differs from its approved digest
- **THEN** the build fails before shipping a partial or unrelated pair.

#### Scenario: Restore the build without artwork
- **WHEN** the selection and private source are removed on the next build
- **THEN** both resources stay out of the application and the entry actions remain available.

### Requirement: Present the v1.17 More menu

The application SHALL render the approved More menu in reference order, reflecting account permissions and available actions. Each enabled destination SHALL request exactly one navigation action from its host. When focused, a row SHALL expose its title and current subtitle to assistive technology.

Only for P-89, the approved v1.17 heading «Más» in `More117.tsx` and the exact bin subtitle «Recuperar registros y pedidos cancelados» in `moreMenu117.ts` SHALL take precedence over the older Quoting first and Florist language restrictions. This exception does not change the old navigation or permit other text or files.

#### Scenario: Open the menu without management rights
- **WHEN** the user lacks management rights and the host makes no bin available
- **THEN** neither management nor bin appears and the menu discloses no pending request count.

#### Scenario: Manage the workshop
- **WHEN** the host grants management rights and reports requests or makes the bin available
- **THEN** the menu reflects the permitted destinations in order and uses the correct request number and grammatical form.

#### Scenario: Reach a destination
- **WHEN** an operator selects a row by pointer or keyboard
- **THEN** it requests the matching destination once and the account row shows the current display name or the entry action.

#### Scenario: Find the Android download
- **WHEN** the operator selects Android after Help
- **THEN** the existing production lookup runs on demand and offers recovery after failure.

### Requirement: Navigate the v1.17 workshop

The v1.17 navigation SHALL display Cotizar, Agenda, Clientes and Más in order, with the current destination marked once, a brand shortcut to Cotizar and access to alerts and account. For this navigation only, the four destinations and brand header supersede the tab list and header of «The app opens on Hoy». The exact tab name «Más» SHALL be allowed in this navigation. The distributed shell SHALL retain its working destinations during development.

#### Scenario: Select a tab
- **WHEN** an operator activates a destination by pointer or keyboard
- **THEN** the host receives one request and selection follows the destination confirmed by the host.

#### Scenario: Drag the selection
- **WHEN** a horizontal drag reaches a different destination or is cancelled
- **THEN** a completed drag requests its destination once and cancellation leaves selection unchanged, including with reduced motion.

#### Scenario: Open workshop shortcuts
- **WHEN** an operator activates the brand, notifications or account control
- **THEN** the header requests the corresponding destination and conveys the current session's alerts and account without exposing any other session.

#### Scenario: Read More in the navigation frame
- **WHEN** an operator views More on narrow and wide screens or with enlarged text
- **THEN** both navigation and the last download action remain accessible without overlap.

### Requirement: Start a quote from the v1.17 home

The v1.17 home SHALL show the workshop date and save status, both starting shortcuts, follow-up and the bouquet catalog. It SHALL use the data supplied for the active session and keep experimental navigation out of the distributed application. For this laboratory screen alone, the shortcuts and catalog SHALL replace the three rows with sample photos and the pending list of Quoting first. The distributed home remains unchanged.

#### Scenario: Request a quote or a summary
- **WHEN** a person activates a shortcut, the save status or a summary action
- **THEN** the host receives one request for the corresponding destination.

#### Scenario: Find a bouquet by flower
- **WHEN** a flower and a search term are selected
- **THEN** matching cards show their applicable minimum or the review notice, and opening a card requests the first matching size.

#### Scenario: Recover from an empty list
- **WHEN** the catalog is empty or the filter matches nothing
- **THEN** the home offers a relevant starting point or a way to clear the filter and does not invent sample bouquets.

#### Scenario: Switch sessions and screen sizes
- **WHEN** the active session changes or text and screen size change
- **THEN** the current session alone supplies the results and summary, and keyboard and pointer users retain access to the actions.

### Requirement: Choose a bouquet within a budget in v1.17

The v1.17 budget panel SHALL accept an MXN amount from a field or a preset and show the results of the workshop budget reader. It SHALL keep this rehearsal separate from distributed routes and request no writes.

#### Scenario: Enter a valid amount
- **WHEN** the person enters a valid amount or selects a preset
- **THEN** each result displays its size, regular reference, minimum, latest eligible price or absence of sales, and the suggestion or shortfall.

#### Scenario: Recover an unavailable result
- **WHEN** the amount is absent or invalid or the catalog has no complete costs
- **THEN** stale offers are absent and the panel explains how to enter an amount or access supplies as appropriate.

#### Scenario: Request an editor
- **WHEN** the person chooses a result or starts from scratch
- **THEN** a single request preserves workshop and budget and distinguishes a free recipe from the exact bouquet, size and opening price.

#### Scenario: Change the session or display
- **WHEN** the user returns, switches sessions or enlarges the text
- **THEN** navigation remains accessible, both themes preserve readable amounts and no other session's amount or results appear.

### Requirement: Present a controlled draft editor in v1.17

The v1.17 rehearsal SHALL show the chosen draft and expose the selected actions to its host. It SHALL remain absent from distributed application routes and SHALL NOT write customer data.

#### Scenario: Read a selected draft
- **WHEN** a person opens an example from the quote home or budget panel
- **THEN** the editor shows its name, size, cost, references, final amount and current price mode for the active option.

#### Scenario: Request a recipe or price change
- **WHEN** the person adjusts a quantity or chooses a price control
- **THEN** the host receives the change for the chosen option and updated values reflect the supplied draft.

#### Scenario: Distinguish the two options
- **WHEN** an option changes or the session is replaced
- **THEN** the editor shows the corresponding recipe, description and private attachment state without carrying over another option's values.

#### Scenario: Reach the draft actions
- **WHEN** the person navigates at narrow or wide widths, by keyboard or with larger text
- **THEN** the draft controls and distinct booking and review actions remain reachable in both themes and each activation issues one request.

### Requirement: Open the v1.17 supply picker from the quote recipe

The editor SHALL offer a focused supply dialog that follows the approved layout, searches the current workshop catalog and commits a single choice to the active recipe.

#### Scenario: Search the active catalog
- **WHEN** the editor opens Flores e insumos and filters by name
- **THEN** only matching available supplies appear and no results still offers an explicit request to create a supply.

#### Scenario: Select and return to the recipe
- **WHEN** a current supply is selected from the dialog
- **THEN** the dialog closes, the active recipe reflects exactly one added unit and the correct price, and the editor remains available.

#### Scenario: Close or leave the current session
- **WHEN** the user dismisses the dialog or changes workshop sessions
- **THEN** dismissal does not insert a line and no selection can be applied to the next session.

#### Scenario: Reach every action at narrow widths
- **WHEN** a keyboard user opens the dialog on a narrow or enlarged display
- **THEN** search, creation, results and dismissal remain reachable within the dialog in either theme.

### Requirement: Choose another bouquet for the v1.17 proposal

The editor SHALL present a second-option dialog for a single-option proposal, list only fully priced models in catalog order with the regular first-size price, and offer a second blank recipe.

#### Scenario: Open a second option from a model
- **WHEN** the editor selects an available model
- **THEN** the second option becomes active at its first size under the existing budget without altering the first option.

#### Scenario: Start blank or dismiss
- **WHEN** the editor chooses Otra desde cero or dismisses the dialog
- **THEN** the former adds one empty option and the latter leaves the proposal unchanged.

#### Scenario: Undo a local option removal
- **WHEN** the editor removes either option and immediately undoes the action
- **THEN** both recipes, their active selection, order and option-specific data are restored.

#### Scenario: Avoid stale or duplicate choices
- **WHEN** the catalog or session changes or a selection is repeated
- **THEN** no stale choice, unauthorized image or third option enters the proposal.

### Requirement: Run the v1.17 quoting workspace with one current proposal

The v1.17 workspace SHALL keep a single proposal, catalog identity and workshop session across the approved home, budget, recipe and selection views.

#### Scenario: Start from the catalog
- **WHEN** the florist filters the current catalog by flower and chooses a model and size
- **THEN** the editor opens that model and size with the corresponding recipe and calculated price.

#### Scenario: Carry a budget or start from zero
- **WHEN** the florist selects an offer under a budget or starts an empty arrangement
- **THEN** the editor preserves the chosen amount when provided and never imports a previous proposal's lines.

#### Scenario: Edit one option and compare another
- **WHEN** the florist adds supplies, changes the quantity, fixes a price and compares another arrangement
- **THEN** the first option keeps its own recipe and price and undo restores an explicitly removed option.

#### Scenario: Hand off the current proposal
- **WHEN** the florist requests a save, a preview or to leave an edited recipe
- **THEN** the host receives the current session and proposal once for that action and the editor does not discard data or report an unconfirmed save.

#### Scenario: Switch workshop
- **WHEN** the workshop session is replaced with a selection dialog open
- **THEN** the previous dialog, recipe and filter disappear and no late action reaches the next session.

### Requirement: Resume a private v1.17 proposal from Mis cotizaciones

The v1.17 workspace SHALL save a valid draft with the existing workshop writer, show the approved list after local confirmation and resume that exact proposal without disclosing another workshop's records.

#### Scenario: Save and resume
- **WHEN** a florist chooses Guardar y salir on a complete draft while offline
- **THEN** only a successful local write opens Mis cotizaciones with the saved proposal available to resume and no duplicate row.

#### Scenario: Search from home
- **WHEN** the florist opens Mis cotizaciones from Cotizar and searches or changes category
- **THEN** the approved heading, search, six categories, matching results or empty action and return path are available to keyboard users.

#### Scenario: Continue editing a draft
- **WHEN** the florist opens a saved pair and edits it again
- **THEN** the active option, recipes, prices, names, channel and job are recovered and the next save updates the same proposal.

#### Scenario: Refuse a failed save
- **WHEN** storage rejects the proposal or its base is stale
- **THEN** the editor retains the work and does not announce success.

#### Scenario: Invalidate a late response
- **WHEN** the workshop or session changes or the screen is locked before a read completes
- **THEN** no previous private draft or late selection appears in the new view.

### Requirement: Adjust the current v1.17 option using the approved discount sheet

The workshop editor SHALL offer the approved explicit discount action and current promotions in the adjustment section. The sheet SHALL use the displayed option and revision and SHALL leave the private adjustment reason outside the customer projection.

#### Scenario: Open or cancel
- **WHEN** a florist opens the discount sheet and closes it without confirming
- **THEN** the sheet shows the current price and existing reason and returns focus without changing either option.

#### Scenario: Invalid input
- **WHEN** the amount is nonpositive, incomplete, greater than or equal to the displayed price or the reason is blank
- **THEN** the sheet remains open with the approved error and both prices remain unchanged.

#### Scenario: Apply and resume
- **WHEN** a valid discount is applied and the draft saved and resumed
- **THEN** the active option keeps its fixed discounted price and private reason, and the other option is unchanged.

#### Scenario: Current promotion
- **WHEN** a workshop promotion is chosen within its local date interval
- **THEN** the displayed price reflects the first regular reference after that promotion and the automatic private reason is recorded.

#### Scenario: Stale or locked view
- **WHEN** the screen locks or the session, catalog, promotion or option becomes stale during the gesture
- **THEN** the sheet cannot expose the editor over the lock or apply a change to a different or stale option.

### Requirement: Workshop quote flow in the native application

The enabled application SHALL bind the v1.17 quote workspace, saved options and recovery to the currently authorized workshop session and its guarded writer.

#### Scenario: Local round trip

- **WHEN** an enabled user edits two options and saves offline
- **THEN** reopening the saved quote after restart retains both options and their prices

#### Scenario: Guarded access

- **WHEN** the configured workshop differs or access is locked or lost
- **THEN** the workspace SHALL NOT reveal or mutate an earlier session's data

#### Scenario: Save failure

- **WHEN** a local save fails while the same session remains authorized
- **THEN** the user can retry without losing the edit

### Requirement: Private references in the web quote editor

The enabled web quote editor SHALL keep each attachment private and bound to the active workshop session and to its own option.

#### Scenario: Persist two independent references

- **WHEN** an authorized florist attaches a different photo to each option and reopens the saved draft
- **THEN** the editor restores each reference with its original option and price without adding it to customer content

#### Scenario: Replace or undo removal

- **WHEN** a replacement is cancelled or a removal is undone
- **THEN** the previous attachment remains available on that option

#### Scenario: Ignore an obsolete selection

- **WHEN** a selection completes after the user switches option or session or the application locks
- **THEN** the editor SHALL NOT show or attach the stale result

### Requirement: Review and confirm a web quote

The linked web workshop SHALL let the florist review the public content of a one or two option quote and explicitly confirm sharing without exposing private working data.

#### Scenario: Choose customer content

- **WHEN** the florist reviews a valid quote and selects photos, purchase instructions, validity and a folio
- **THEN** the preview and exported content show the selected public information, each price and deposit, excluding internal details and unselected private images

#### Scenario: Cancel or retry

- **WHEN** the browser cancels sharing or fails to prepare the image
- **THEN** the draft remains editable and the florist can retry without marking it sent

#### Scenario: Confirm and reverse

- **WHEN** a florist confirms a reviewed version and reopens it in the same workshop
- **THEN** it is pending a response with the confirmed terms and an undo can return it to a draft without withdrawing external messages

#### Scenario: Prevent a stale or foreign write

- **WHEN** a caller changes a confirmed snapshot or uses an obsolete or foreign context
- **THEN** the application and synchronization contract reject the change without weakening legacy quote validation

### Requirement: Record the customer response to a web quote

The workshop SHALL record and correct the response to a sent proposal without changing quoted prices or booking an order.

#### Scenario: Agree on the second bouquet

- **WHEN** the florist selects the second of two options and records acceptance
- **THEN** the selected option and its price persist on reopening, ready to start booking

#### Scenario: Explore and change an agreement

- **WHEN** the florist views the other option
- **THEN** the agreement remains unchanged until an explicit confirmation, and the change can be undone

#### Scenario: Correct an answer

- **WHEN** the florist declines, undoes or corrects a response before booking
- **THEN** the list and detail reflect the decision and preserve the original shareable proposal

#### Scenario: Reject a conflicting answer

- **WHEN** an obsolete or foreign session submits an answer or a client alters frozen data
- **THEN** the application and server reject the invalid write without changing the stored proposal

### Requirement: Book an agreed bouquet from the workshop web application

The workshop SHALL book the agreed option with delivery information and any initial payment exactly once.

#### Scenario: Recover the chosen bouquet

- **WHEN** a florist begins booking after accepting one of two options
- **THEN** the agreed option and quoted cents are used even if the other option was last viewed

#### Scenario: Arrange collection or delivery

- **WHEN** the florist chooses collection or shipping and confirms the order
- **THEN** the workshop checks the appropriate date, time, recipient, delivery details, fee and exceptions before showing the recorded order

#### Scenario: Record an advance

- **WHEN** an initial payment is entered
- **THEN** it is saved together with the order, reflected in the balance and reversible with an auditable movement

#### Scenario: Protect the agreement and folio

- **WHEN** a booking is repeated, the selected option or amount is stale, or a foreign reservation is presented
- **THEN** the server prevents a duplicate or mismatched order and preserves the existing folio and payments

### Requirement: Manage web workshop orders from the agenda

The workshop SHALL present the v1.18 Agenda and order detail with the signed-in workshop's orders, protect balances through handover and preserve the existing balance invariants. In the v1.18 Web workshop the Agenda SHALL open in Corcho style on phones and as a list on wide screens, with states readable by word and color/legend, calendar counts, search, filters and an accessible menu; compatible current shortcuts SHALL remain until the gesture phase. With a positive balance the primary action SHALL be collecting first; delivering with a balance SHALL be an explicit secondary action. A new payment SHALL NOT exceed the reviewed amount due, and an excess received during synchronization SHALL remain visible as credit. Cancelling SHALL preserve the chosen outcome (`credito`, `reembolso` or `ninguno`) and reopen SHALL reuse the #555 guards and history.

#### Scenario: Find a booking

- **WHEN** a florist selects a date or searches for a folio
- **THEN** the Agenda opens the matching order with its agreed bouquet, delivery, state and balance in Corcho or wide-list presentation

#### Scenario: Collect and reverse money

- **WHEN** the florist records a payment and confirms its reversal
- **THEN** the balance accounts for the original and inverse movements without double collection
- **AND** the order detail shows collecting first while a balance remains

#### Scenario: Prepare and hand over

- **WHEN** a florist prepares an order and completes pickup or delivery
- **THEN** the application validates the current state, required delivery details, receiver and explicit settlement choice before recording completion

#### Scenario: Cancel and reopen

- **WHEN** a florist cancels an order with credit, refund or none and an administrator later reopens it
- **THEN** the cancellation outcome and history are preserved, credit keeps payments unchanged, refund uses the atomic reversal guard, and retired delivery data cannot be reopened

#### Scenario: Check the customer receipt

- **WHEN** a florist requests a receipt
- **THEN** the receipt shows the correct order and financial summary without internal costs or unrelated private information

### Requirement: Use workshop clients from the web quotation

The web workshop SHALL present its client directory, preserve the selected person's identity through a quotation and keep contact information out of shared outputs.

#### Scenario: Look up a client

- **WHEN** the florist searches for a name or a phone number
- **THEN** the directory presents matching clients from the active workshop and the chosen profile shows only its own history

#### Scenario: Save a profile

- **WHEN** the florist creates or edits a client
- **THEN** the workshop protects against duplicate phone numbers and stale updates and shows the saved profile on reopening

#### Scenario: Keep the relationship

- **WHEN** a florist selects a client for a bouquet and reopens the saved quotation
- **THEN** the same client is selected and cancelling a later selection preserves the recipe

#### Scenario: Protect the client

- **WHEN** the florist prepares a shared quotation or the receipt of a linked order
- **THEN** the output excludes the person's private contact information and notes

### Requirement: Maintain workshop material prices in the web catalogue

The web workshop SHALL allow a florist to maintain supplies, verify the cost per unit and use the applicable price when quoting.

#### Scenario: Maintain a supply

- **WHEN** a florist opens supplies from More and confirms a new material
- **THEN** the material is searchable in the same workshop after reopening

#### Scenario: Convert a package price

- **WHEN** the florist uses a valid package quantity and price
- **THEN** the form presents the unit cost before committing and the catalogue keeps the purchase basis

#### Scenario: Apply the effective price

- **WHEN** a new bouquet is quoted with a dated seasonal price
- **THEN** the price applies through its last shop day and the regular cost applies thereafter

#### Scenario: Preserve existing prices

- **WHEN** an edit is cancelled or based on a stale material
- **THEN** the workshop keeps the current material and prior quotations unchanged

### Requirement: Review pasted workshop costs before applying them

The web workshop SHALL let a florist review, resume, confirm and undo material costs pasted from a worksheet.

#### Scenario: Resume the review

- **WHEN** the florist leaves a valid worksheet for later
- **THEN** the same workshop account can resume the unapplied rows on this device

#### Scenario: Reject an invalid review

- **WHEN** a selected row duplicates a name or conflicts with the material unit
- **THEN** the review identifies the issue and no cost is applied

#### Scenario: Confirm reviewed costs

- **WHEN** the florist confirms the selected valid rows
- **THEN** the local catalogue and its pending operations change together while seasonal prices remain intact

#### Scenario: Reverse a confirmed review

- **WHEN** the florist undoes the application before another edit
- **THEN** the prior costs and pending review are recovered without overwriting later changes

### Requirement: Keep and reuse workshop bouquet recipes in the web catalogue

The workshop SHALL let a florist save a quoted bouquet, manage its sizes and reuse a selected recipe in a new quotation.

#### Scenario: Save a new bouquet

- **WHEN** a florist saves a named recipe from the current quote
- **THEN** the recipe can be opened again from the workshop catalogue without replacing the original bouquet

#### Scenario: Select a size

- **WHEN** a florist selects a bouquet size and starts a quotation
- **THEN** the editor opens with the selected recipe and the corresponding material prices

#### Scenario: Maintain the catalogue

- **WHEN** an authorized florist saves an edited bouquet with distinct sizes
- **THEN** the catalogue shows the saved sizes and earlier quotations retain their original lines

#### Scenario: Reject an unsafe edit

- **WHEN** a change is cancelled, unauthorized or based on an outdated record
- **THEN** the stored bouquet remains unchanged

### Requirement: Plan purchases against confirmed workshop orders

The workshop SHALL calculate material shortages by unit, respect reservations and keep purchasing marks separate from on-hand quantities.

#### Scenario: Plan purchases

- **WHEN** a florist selects a date range
- **THEN** the shopping list groups the missing quantities of matching confirmed orders and shows their breakdown

#### Scenario: Record a count

- **WHEN** the florist checks off a purchase and enters a new total for a material
- **THEN** only the count changes available quantities and both changes survive a reload

#### Scenario: Account for preparation

- **WHEN** the order becomes ready, is delivered or returns to preparation
- **THEN** the selected rule reserves, consumes or restores the corresponding amount exactly once

#### Scenario: Prevent lost updates

- **WHEN** a user tries to save stale counts or lacks workshop permission
- **THEN** the write does not replace the current count

### Requirement: Show workshop sales by delivery period

The workshop SHALL summarize visible orders and their current payments by inclusive delivery dates and rank bouquets separately from extra charges.

#### Scenario: Select a period

- **WHEN** a florist selects a period or custom dates
- **THEN** the summary includes matching orders, excludes cancellations and shows agreed, collected and outstanding amounts

#### Scenario: Rank bouquets

- **WHEN** orders include bouquets and other charges
- **THEN** the ranking orders bouquets by quantity and then amount without delivery or extras

#### Scenario: Handle dates without results

- **WHEN** the date range is invalid or no orders match
- **THEN** the summary is replaced by the appropriate message

#### Scenario: End the session

- **WHEN** the current workshop session ends
- **THEN** the previous workshop summary is no longer visible

### Requirement: Group additional bouquets and details in a single workshop order

The workshop SHALL preserve the accepted bouquet, record optional additional items at booking, and calculate the order and downstream views from one consistent snapshot.

#### Scenario: Add and undo

- **WHEN** the florist adds a second bouquet, enters a detail or removes a line
- **THEN** the amount reflects each line exactly once and a removal can be undone before booking

#### Scenario: Confirm one order

- **WHEN** a booking with additional items and delivery is confirmed
- **THEN** the order and receipt include the additional items and use one total and payment balance

#### Scenario: Reject invalid additions

- **WHEN** an invalid quantity or a total inconsistent with the accepted bouquet and additions is submitted
- **THEN** the workshop rejects the write without replacing the accepted bouquet

#### Scenario: Derive quantities and ranking

- **WHEN** purchases and sales are consulted
- **THEN** purchases reflect all ingredients and details and sales count a single order while ranking each bouquet separately

#### Scenario: Preserve prior orders

- **WHEN** a previous order has no additional items
- **THEN** its original total and material quantities are unchanged

### Requirement: Manage workshop dates and optional promotions

The workshop SHALL provide a shared calendar with annual reminders, peak periods, delivery exclusions and voluntary promotions in the connected web app.

#### Scenario: Configure annual reminders

- **WHEN** a florist enables a special date and chooses its notice period
- **THEN** the next occurrence and reminder use the local calendar and the chosen lead time

#### Scenario: Recover a removal

- **WHEN** a saved entry is removed and the florist invokes undo on the same version
- **THEN** the entry is restored and retained on reload

#### Scenario: Warn on delivery

- **WHEN** a booking falls on a day without shipping
- **THEN** the delivery form notifies the florist and collection is still available

#### Scenario: Choose an active offer

- **WHEN** a valid promotion is current
- **THEN** the quote editor offers the discount without applying it automatically or changing budget search

#### Scenario: Reject unsafe changes

- **WHEN** an invalid period, stale write or unauthorized update is submitted
- **THEN** the workshop preserves the current settings

### Requirement: Manage device preferences in the connected web app

The connected web app SHALL store appearance, sound, vibration, reduced motion, large text and PIN lock on the device and apply them without syncing or changing workshop data.

#### Scenario: Choose appearance

- **WHEN** the florist chooses Día, Noche or Como en este dispositivo
- **THEN** the class night applies immediately to the whole web app (following the system preference after a change while Como en este dispositivo is chosen) and the choice is restored after reload

#### Scenario: Toggle sound, vibration, reduced motion and large text

- **WHEN** the florist toggles sound, vibration, reduced motion or large text
- **THEN** the choice is saved on the device, reduced motion removes animations and transitions across the web app, large text raises the root size to 140 %, sounds use HTMLAudioElement with the assets in assets/sounds when the browser can play audio, and vibration uses navigator.vibrate when it exists
- **AND** «Probar entrega» plays the delivery sound and vibration when those preferences are on

#### Scenario: Lock with PIN

- **WHEN** the florist sets a PIN
- **THEN** the app asks for it on open and after 15 minutes without activity, warns that local data is not encrypted and does not lock without a PIN
- **AND** the PIN screen is a modal dialog that cannot be dismissed with Escape, traps focus and captures every key
- **AND** after 5 wrong PINs the app waits 30 seconds, doubling the wait for each further group of 5 up to 15 minutes, persisted in localStorage
- **AND** «Olvidé mi PIN» only removes the PIN and unlocks when signing out succeeded; unsent changes stay parked on the device for the next sign-in

#### Scenario: Keep preferences on the device

- **WHEN** preferences are saved
- **THEN** they are not synced and do not change workshop data

### Requirement: Gate web writes by permission family

Every web write SHALL require the permission of its family: quoting and clients need no extra permission; orders and payments require `pedidos`; catalog and settings require `catalogo`. Reads SHALL NOT require write permission.

#### Scenario: Orders and payments without `pedidos`

- **WHEN** an account without `pedidos` opens Orders or the review
- **THEN** the buttons to charge, deliver, cancel and book an order are not shown, and no order or payment write is queued

#### Scenario: Catalog without `catalogo`

- **WHEN** an account without `catalogo` tries to save a bouquet, a favorite, a sheet or a material
- **THEN** nothing is written and the screen reports that it is not authorized

#### Scenario: Read without write permission

- **WHEN** an account without `pedidos` or `catalogo` loads Orders, Dates, Alerts, Purchases or Sales
- **THEN** the read completes without asking for a write permission

### Requirement: Keep web writes live across catalog refresh

Every web write SHALL stay authorized while the same store, engine, author and dataScope remain active and the florist keeps the permission of its family, even when a sync finishes and refresh replaces the catalog context.

#### Scenario: Sync finishes mid-save

- **WHEN** a sync finishes during a save and refresh creates a new catalog context
- **THEN** the save completes, the screen does not say it failed, and the next save does not duplicate the queued write

#### Scenario: Dates load crosses a refresh

- **WHEN** Dates loads while refresh replaces the catalog context
- **THEN** the load completes for the same session instead of failing because the view changed

#### Scenario: New catalog context keeps screen state

- **WHEN** a new catalog context replaces the previous one during the same session and workshop
- **THEN** Orders and Clients stay mounted and keep their state instead of remounting

#### Scenario: Favorite and recipe during a refresh

- **WHEN** a favorite or a recipe save starts and a new catalog context replaces the view
- **THEN** the stable guard keeps the action available instead of rejecting it as stale

### Requirement: Reject writes before queueing when authority changes

A web write SHALL be rejected before queueing when the session closes or changes, when the permission of its family is removed, or when the phase is `bloqueada` or `frase`.

#### Scenario: Closed or changed session

- **WHEN** the session ends, changes account, changes store, engine, author or dataScope before queueing
- **THEN** nothing is written and the save reports that it is not authorized

#### Scenario: Permission removed between opening and saving

- **WHEN** the permission of the write's family is removed after the action starts and before the write is queued
- **THEN** the workspace preserves the current data, shows «No tienes permiso para pedidos y pagos. Pide a una administradora que te lo active.» for orders and payments, and the write is not queued

#### Scenario: Locked or phrase phase

- **WHEN** the phase is `bloqueada` or `frase` and a web save is attempted
- **THEN** the write is rejected before queueing and the workspace preserves the current data

### Requirement: Never report failure after queueing a write

A store or save flow SHALL NOT report failure when its write is already queued, even if a later live check or reload fails. If the fresh read after an order write fails, the screen SHALL show an optimistic saved row marked as reloading and SHALL NOT offer the same action again until it has the current row.

#### Scenario: Store check changes after queueing

- **WHEN** the live check turns false just after an inventory or date write is queued
- **THEN** the save returns the saved result and the outbox keeps a single operation

#### Scenario: Reload fails after charging an order

- **WHEN** the payment is queued and the fresh agenda read fails
- **THEN** the order shows its optimistic paid row marked as reloading, the notice says «Cambio guardado, recargando…», and charging again is disabled until the current row arrives

### Requirement: Show the saved booking and release busy

Apartar SHALL show the order already saved even if current() changes while saving, and SHALL release its busy state whenever the component remains mounted.

#### Scenario: Booking saved across a sync

- **WHEN** a sync finishes while a booking save is in flight and the order is already saved
- **THEN** the screen shows the saved order without an error and the confirm button is no longer busy

#### Scenario: Reserve folio across a sync

- **WHEN** a sync replaces the catalog context while the folio is reserved
- **THEN** the reservation completes and the review keeps the folio instead of reporting failure

### Requirement: Answer calendar questions without overwriting other phones

The Fechas web screen SHALL show every calendar question, including a full list of days without delivery, and answering a calendar question SHALL preserve changes made on the other phone.

#### Scenario: Full list of days without delivery

- **WHEN** a calendar retry finds that the union of days without delivery exceeds 60 and creates a full-list question
- **THEN** Dates117 shows the question with its text and its «Entendido» button

#### Scenario: Old queued calendar write without a base snapshot

- **WHEN** an old queued calendar write without a base snapshot is retried over a newer calendar
- **THEN** each date, promotion, day without delivery or annual-alerts switch that differs becomes its own question, nothing is written until she answers, and the text says what each phone has without claiming which phone added or removed it

#### Scenario: Row answered without a base snapshot

- **WHEN** the florist answers one of those per-row questions
- **THEN** only that row or day is written over the current calendar and the rows that only the other phone has stay

#### Scenario: Cannot recover a custom date at the limit

- **WHEN** recovering a custom date would exceed 30 custom dates
- **THEN** the answer is rejected with «Tienes 30 fechas propias; quita una para recuperar esta.» and no full JSON is written

### Requirement: Expire old calendar questions

Calendar questions SHALL expire when their row changes or disappears, a whole-field question SHALL expire only with a new version from the other phone, no question SHALL revive a row already removed, and each list (own dates, strong dates, promotions, days without delivery, the annual-alerts switch, the whole calendar, shifts and zones) SHALL keep at most its 20 newest questions.

#### Scenario: Row changes or disappears

- **WHEN** the current calendar row no longer matches what the other phone left when the question was made
- **THEN** the question expires and is not offered again

#### Scenario: Row already removed

- **WHEN** a question refers to a row the florist already removed and she chooses «Usar la mía»
- **THEN** the row is not brought back and nothing is written

#### Scenario: More than 20 questions in one list

- **WHEN** more than 20 questions of the same list would be stored
- **THEN** only the 20 newest of that list are kept, the oldest of that list are discarded and the other lists keep theirs

#### Scenario: Whole-field question and this phone's own upload

- **WHEN** this phone uploads its own edit of a field that has a whole-field question
- **THEN** the question stays, and it expires only when the other phone writes a new version of that field

#### Scenario: Old «Usar la mía» on an expired whole-field question

- **WHEN** the florist chooses «Usar la mía» on a whole-field question still on screen after the other phone wrote a new version
- **THEN** nothing is written, the question is dropped and she reads that it no longer applies

### Requirement: Explain removed calendar rows and announce calmly

The question text SHALL say when the other phone removed a row and what each button does, the live region SHALL read only the questions that just arrived and name the ones that no longer apply, and the question SHALL be announced as a polite status without breaking the section divider.

#### Scenario: A row was removed on the other phone

- **WHEN** the conflict has a removed row on the other phone
- **THEN** the text says «En el otro teléfono se quitó X.» and the buttons are «Quitarla también» and «Conservarla»

#### Scenario: Question appears in Dates117

- **WHEN** Dates117 renders a calendar question between two sections
- **THEN** the question is announced once through the screen's live region with role status and aria-live polite instead of role alert, and the divider between the sections remains

#### Scenario: Live region on a change of questions

- **WHEN** a new question arrives while others stay and another one expires before she answers it
- **THEN** the live region reads only the new question and names the expired one, for example «Ya no aplica la pregunta sobre Promo P: la lista cambió.»

### Requirement: Keep the other phone's rows when a calendar list is full

When a merged calendar list passes its cap, every row and day of the other phone SHALL stay, this phone's own additions SHALL fill the free places, and the full-list question SHALL name only this phone's rows or days that did not fit. Notices of full lists closed with «Entendido» SHALL keep at most the 20 newest.

#### Scenario: Full list of days keeps the other phone's days

- **WHEN** the other phone saved 60 days without delivery from 3 January to 3 March and this phone added 1 January
- **THEN** 3 March stays, nothing is removed from the other phone's days and the question says «No cupo: 1 ene.»

#### Scenario: Own days before, between and after the other phone's

- **WHEN** this phone's added days fall before, between or after the other phone's days, some in the past and some from today on
- **THEN** all of the other phone's days stay, this phone's days from today on take the free places before its past days and the question names the rest

#### Scenario: Full list of dates names the row

- **WHEN** this phone's new own date, strong date or promotion does not fit and the same write also changed another row
- **THEN** the question names the row that did not fit, the other change is saved and the other phone's rows stay

### Requirement: Show special-date questions with the section closed

The special-dates section SHALL tell how many questions of the other phone wait inside it and SHALL open by itself when new ones arrive.

#### Scenario: Question visible with the details closed

- **WHEN** a question about an own date or the annual-alerts switch arrives and the special-dates section is closed
- **THEN** its summary shows how many questions wait, such as «2 preguntas del otro teléfono», and the section opens by itself

### Requirement: Save calendar without promising a reload

The date store SHALL keep returning the linked next calendar when the read-back after queueing fails or differs, SHALL NOT report a false save failure, and its comment SHALL NOT claim that the page reloads.

#### Scenario: Read-back fails after queueing

- **WHEN** the live check or read-back fails after the calendar write is queued
- **THEN** the queued write stays saved, no duplicate is created and the comment describes the next load instead of a reload

### Requirement: Edit workshop rules and prices on the web

The workshop SHALL let a florist open Reglas y precios from Más and edit the deposit, lead days, shifts, zones, shift-change cutoff, settle-before-delivery, reference prices and delivery-data retention days of the active workshop, in the order of v1.17.

#### Scenario: Open the screen

- **WHEN** a florist chooses Reglas y precios in Más
- **THEN** the screen shows the price explanation, an example with a workshop bouquet, the purchase steps, the rule fields, the reference prices and the retention days with the saved values

#### Scenario: Reject an invalid value

- **WHEN** a field holds a deposit outside 0 to 100, an hour outside 0 to 23, a non-whole number of days, an empty or repeated shift or zone name, or a factor not greater than zero
- **THEN** the field names the problem and Guardar reglas does not write

#### Scenario: Discard changes

- **WHEN** the florist chooses Descartar cambios
- **THEN** every field returns to the last read revision and nothing is written

### Requirement: Explain reference prices

Each reference price row SHALL show its percentage over cost, its cost multiplier and the price of a $100 cost before extras, and the test action SHALL fill the rows without saving.

#### Scenario: Read a row

- **WHEN** a row has multiplier 2.6
- **THEN** it shows +160 %, «Multiplica el costo por» 2.6 and «Con $100 de costo, cobras $260 antes de extras.»

#### Scenario: Try the sample factors

- **WHEN** the florist chooses Probar con 2.6, 1.8 y 1.75
- **THEN** the three rows show those multipliers and the workshop record is unchanged until Guardar reglas

### Requirement: Save rules without losing concurrent changes

Guardar reglas SHALL write the scalar setting fields on the read revision and, when shifts or zones changed, a second setting write with row operations through `saveDeliveryOps` on the same read revision, leave quotes already sent with their price, and keep an accepted scalar write when the row write conflicts so only the conflicting row asks.

#### Scenario: Another phone saved first

- **WHEN** the server answers that the revision is stale
- **THEN** the screen reads the newer revision, reapplies its shift and zone operations, and asks only when the same value was changed to a different one

#### Scenario: Conservar la otra in prices after another rebase

- **WHEN** a reference-price question survives another rebase that adds a conflict in a different price row and the florist chooses Conservar la otra
- **THEN** the result keeps the other phone's value in every conflicting price row, including the earlier one, and does not keep a local value in any of them

#### Scenario: The scalar write lands and the row write conflicts

- **WHEN** the scalar setting write is accepted and the delivery row write with `saveDeliveryOps` then conflicts for a stale revision
- **THEN** the scalar write stays saved as a valid intermediate state, the row operations rebase onto the newer list, and a question appears only for the conflicting row or value

#### Scenario: A shift with orders is removed from the text

- **WHEN** a shift name used by orders is removed from the shifts field
- **THEN** that shift is turned off with its hours and days kept, and its orders still point to it

#### Scenario: Prices change after a quote was sent

- **WHEN** new reference prices are saved
- **THEN** a quote sent before keeps its effective factor and final price

#### Scenario: The session is revoked

- **WHEN** the session is revoked or lacks membership of the workshop
- **THEN** nothing is written and the edited values stay on screen

### Requirement: Confirm a shorter retention period

Lowering the delivery-data retention days SHALL require a confirmation that warns that data past the period is deleted and cannot be recovered.

#### Scenario: Lower the period

- **WHEN** the florist saves fewer retention days than the read revision
- **THEN** a confirmation states the irreversible deletion and nothing is written unless the florist confirms

#### Scenario: Raise the period

- **WHEN** the florist saves more retention days
- **THEN** the value is written without a confirmation

### Requirement: Review flagged payments in the connected web app

The connected web app SHALL let the florist flag payments from an order, void them with confirmation, correct their date atomically, or confirm them while preserving the balance, history, append-only payments, and workshop state.

#### Scenario: Flag a payment

- **WHEN** the florist flags a payment from the order with reason Rechazado, Duplicado or Fecha incorrecta
- **THEN** the app writes only `paymentChecks117` on the order with `{ issue, by, at }` and leaves the payment record untouched
- **AND** the payment amount remains in the received total

#### Scenario: Confirm a payment

- **WHEN** the florist confirms that the flagged payment is correct
- **THEN** the app writes `result: 'verificado'` and `resolvedAt` in `paymentChecks117` without touching the payment
- **AND** the payment leaves «Pagos por revisar»

#### Scenario: Void a payment with confirmation

- **WHEN** the florist chooses «Anular pago» on a flagged payment
- **THEN** a native modal `<dialog>` asks «¿Anular pago?» with «Quedarán por cobrar <saldo>. El pago original seguirá en el historial.», «Confirmar anulación» and «Volver»
- **AND** only after confirming does the app append the existing reversal with `reverses` and a negative amount
- **AND** in the same transaction it writes `result: 'anulado'` and `resolvedAt` in `paymentChecks117`
- **AND** a notice with «Deshacer» is shown for 8 s before queueing; «Deshacer» cancels without writing and, when the timer ends, the screen or Pedidos is left, the component unmounts, the page fires `pagehide` or becomes hidden, the reversal is queued once with the write guard of that moment
- **AND** the reversal also carries `reviewIssue117` and `reviewResult117: 'anulado'`
- **AND** the original payment remains in the history

#### Scenario: Keep the void when the order trace loses a conflict

- **WHEN** the reversal is applied but the order update with `paymentChecks117` of the same batch comes back as a conflict
- **THEN** the payment reads as voided with the reason carried by the reversal
- **AND** it does not come back to «Pagos por revisar»

#### Scenario: Correct the date atomically

- **WHEN** the florist enters a past date different from the original payment date and confirms «¿Corregir fecha?» with «Se anula el original y se anota el pago con la fecha correcta.»
- **THEN** the app performs one append of a new positive payment with `replaces: <original id>`, the same amount and method, the corrected day in `effectiveDate` and the real capture instant in `createdAt`
- **AND** the server rejects a replacement whose `createdAt` is earlier than the original's beyond `FUTURE_DATE_MARGIN_MS`
- **AND** the server in the same D1 transaction validates the original exists in the same order and workshop, is neither reversed nor replaced, has the same amount and method, and that the new date is past (with `FUTURE_DATE_MARGIN_MS`) and different
- **AND** the server marks the original in `payment_reversal` so the balance and the advance check count only the replacement, with no double charge
- **AND** when the date is in the future or equal to the original, or any validation fails, it rejects the change without effects and shows «Elige una fecha distinta que ya haya pasado.» for the date

#### Scenario: Reject double correction or correcting a reversed payment

- **WHEN** a second payment tries to replace a payment already replaced, or tries to replace a payment already reversed
- **THEN** the server rejects it without inserting the payment or the `payment_reversal` marker

#### Scenario: Keep stale or foreign checks untouched

- **WHEN** a `paymentChecks117` change comes from another revision or names a payment from another order or workshop
- **THEN** the server rejects it without modifying the order or any payment

#### Scenario: Older app receives the update notice

- **WHEN** an older app with protocol version 3 pushes a payment with `replaces` or an order with `paymentChecks117`, or pulls
- **THEN** the server answers 426 `protocol_unsupported` with `minProtocolVersion: 4` so the app shows «actualiza» instead of discarding data

### Requirement: Book from the workshop web quote draft

The workshop web draft editor SHALL offer «Apartar pedido», named «Apartar opción N» when the draft has two options, to accounts that can write orders, and one tap SHALL save the draft, record it as sent by other means without a folio and then accepted in the visible option, in the two ordered writes the server accepts, and open Apartar naming that option, without showing «Esta función aún no está disponible.».

#### Scenario: Book the visible option

- **WHEN** the florist with permission to write orders taps «Apartar pedido» in a draft that saves
- **THEN** the draft is saved, recorded as sent without a folio and then accepted in the visible option, and Apartar opens on that quote with focus on its title

#### Scenario: Draft with two options

- **WHEN** the draft has two options
- **THEN** the button says «Apartar opción N» for the visible option, only that option is accepted and Apartar shows «Opción N · ramo · tamaño»

#### Scenario: No permission to write orders

- **WHEN** the account cannot write orders
- **THEN** the draft footer shows «Revisar mensaje» without «Apartar pedido», and nothing is saved or recorded if the booking reaches the desk anyway

#### Scenario: Recording fails

- **WHEN** recording the send or the acceptance fails
- **THEN** any send already recorded is removed, the draft reopens from what was saved and says «No se pudo apartar. Vuelve a intentarlo.», and if the send cannot be removed Mis cotizaciones opens in «Por responder» with «No se pudo apartar. Quedó en Por responder.»

#### Scenario: Back from Apartar opened from the draft

- **WHEN** the florist taps «Volver» in Apartar opened from the draft and the quote has no order
- **THEN** the acceptance and then the send are removed, Apartar stays busy until the draft reopens with focus on its booking button, and if they cannot be removed Mis cotizaciones opens where the quote stayed, «Falta apartar» or «Por responder», saying so

#### Scenario: Tab from Apartar opened from the draft

- **WHEN** the florist taps a tab in Apartar opened from the draft and the quote has no order
- **THEN** the acceptance and the send are removed before going where tapped with «Borrador guardado en Mis cotizaciones», and if they cannot be removed the notice says where the quote stayed; the account button does not leave Apartar

#### Scenario: Book the same option again

- **WHEN** the florist goes back from Apartar and books the same option of the same draft again
- **THEN** Apartar opens with what was typed in it before

### Requirement: Leave the workshop web quote draft by saving it

«Volver» and the tab bar in the workshop web draft editor SHALL save the draft like «Guardar y salir» and go where the florist tapped with «Borrador guardado en Mis cotizaciones», «Volver» SHALL return to where the draft was opened, and when what was typed cannot be saved the florist SHALL confirm before losing it.

#### Scenario: Back from the draft

- **WHEN** the florist taps «Volver» in the draft and it saves
- **THEN** the screen the draft was opened from opens with «Borrador guardado en Mis cotizaciones»: Mis cotizaciones in the tab the florist picked, Clientes or the start of Cotizar

#### Scenario: Tab from the draft

- **WHEN** the florist taps Cotizar, Agenda, Clientes, Más or Avisos with the draft open and it saves
- **THEN** the destination opens with «Borrador guardado en Mis cotizaciones»

#### Scenario: Save fails on leaving

- **WHEN** the save fails on leaving and the draft has something typed
- **THEN** the house window «No se pudo guardar» opens with focus on «Seguir editando», which keeps everything, and «Salir sin guardar» goes where tapped without the saved notice

#### Scenario: Leave an empty new draft

- **WHEN** a new draft the florist has not touched (one option with no bouquet, flowers, description, photo, price, name, budget, job or client) cannot be saved on leaving
- **THEN** the editor closes without asking and without a notice

#### Scenario: Undo pending on leaving

- **WHEN** «Deshacer» is still pending
- **THEN** nothing is saved, nothing navigates and «Espera a que termine Deshacer.» appears

### Requirement: Show workshop settings on the web

The workshop SHALL open Ajustes del taller from Más with the v1.17 sections in order: Apariencia, Acceso, Datos del taller, Compras and the rows for Reglas y precios and Preferencias, showing Acceso and Datos del taller only to an administrator. While the Papelera of #555 does not exist, the batch deletion section of Datos del taller SHALL stay hidden behind `BATCH_BIN_ENABLED117 = false` («se enciende en #555»), and the rest of the screen SHALL stay available. The screen SHALL show the Reglas y precios row to every account: an administrator or a collaborator with catalog rights («Editar catálogo, precios y reglas») SHALL be able to edit it, and the rest SHALL see it in read-only mode.

#### Scenario: Open as an administrator

- **WHEN** an administrator chooses Ajustes del taller in Más
- **THEN** the screen shows Apariencia, Acceso, Compras and the two rows, with the saved values, and no Datos del taller section appears while #555 is pending

#### Scenario: Open as a collaborator

- **WHEN** a collaborator chooses Ajustes del taller
- **THEN** the screen shows Apariencia, Compras, Reglas y precios and Preferencias, and neither Acceso nor Datos del taller

#### Scenario: Open Reglas y precios with catalog rights

- **WHEN** an administrator or a collaborator with catalog rights opens Reglas y precios
- **THEN** she can edit the rules and prices (#549)

#### Scenario: Open Reglas y precios without catalog rights

- **WHEN** a collaborator without catalog rights opens Reglas y precios
- **THEN** she sees the rules and prices in read-only mode

#### Scenario: Allow entry without an account

- **WHEN** an administrator turns on Permitir entrar sin cuenta
- **THEN** only this browser offers entry without an account, in a separate local space, and only when the deployment already allows it

### Requirement: Choose when workshop stock is discounted on the web

Ajustes del taller SHALL let a florist with catalog rights choose Descontar flores e insumos as Al entregar, Al marcar listo or Manual with the help text of each mode, and a new mode SHALL apply only from the time it is saved.

#### Scenario: Change the mode

- **WHEN** the florist saves a different discount mode
- **THEN** the new mode applies from the time it was saved and discounts recorded before keep their mode

#### Scenario: Another device saved first

- **WHEN** another device saved the stock record after it was read
- **THEN** the screen reads the newer version and applies only the chosen mode without losing the other change

#### Scenario: No catalog rights

- **WHEN** a collaborator without catalog rights opens the section
- **THEN** she sees the current mode and cannot save it

### Requirement: Defer workshop list batches until the bin is available

Until #555 is available, Ajustes del taller SHALL hide Datos del taller and all batch actions. The server SHALL restrict the bin fields for clients, models and materials to administrators. End-to-end batch actions and undo for collaborators belong to #555.

#### Scenario: The batch section is hidden while #555 is pending

- **WHEN** an administrator opens Ajustes del taller while the bin is unavailable
- **THEN** Datos del taller and Borrar todos do not appear and other settings remain available

#### Scenario: A collaborator tries to change bin fields

- **WHEN** a collaborator tries to set or clear binnedAt117 or binBatch117
- **THEN** the server refuses the write with forbidden and preserves the record

#### Scenario: An administrator restores records from a batch

- **WHEN** an administrator clears the bin fields of a record placed in a batch
- **THEN** the server restores access to the record and preserves its references

### Requirement: Manage workshop people on the web

The workshop SHALL show Personas del taller only to an administrator, in the groups Por aprobar, Con acceso and Sin acceso, and SHALL let her approve, reject, change permissions, remove and give back access through account operations the server checks, never on her own account. The v1.17 web Personas screen SHALL manage collaborators only: it SHALL NOT offer a role selector nor actions on an active administrator, so `last_admin` is covered by the server tests instead of the UI.

#### Scenario: Open as an administrator

- **WHEN** an administrator chooses Personas del taller in Más
- **THEN** the screen lists Por aprobar, Con acceso and Sin acceso, each row with the name, the email and Solicitud, the permissions or Sin acceso

#### Scenario: Open as a collaborator

- **WHEN** a collaborator reaches Personas del taller
- **THEN** the screen redirects to Mi cuenta (or to Ajustes del taller while #562 does not exist) and shows no other account's data

#### Scenario: An active administrator is not managed from the web

- **WHEN** an administrator opens the detail of another active administrator
- **THEN** the screen offers no role selector and no actions over her; `last_admin` is enforced and tested on the server

#### Scenario: Approve a request

- **WHEN** the administrator chooses Aprobar acceso
- **THEN** the person joins with the switches chosen in her detail, which start off, and a toast says Permisos guardados with her name

#### Scenario: Remove and give back access

- **WHEN** the administrator confirms Quitar acceso and later chooses Devolver acceso
- **THEN** the person moves to Sin acceso without losing quotes, clients or orders, and then returns to Con acceso with her previous permissions

#### Scenario: Forget a removed account after 90 days

- **WHEN** an account has been in Sin acceso for 90 days without getting access back
- **THEN** the daily retention deletes it with its name and email and it can no longer be given back access

#### Scenario: Reject a request

- **WHEN** the administrator confirms Rechazar solicitud
- **THEN** the request is forgotten, does not appear in Sin acceso, and the confirmation does not offer to give back access

#### Scenario: Protect the last administrator

- **WHEN** a server change would remove or demote the last administrator, including two removals in a race in the strict workshop
- **THEN** the server refuses it with `last_admin` and an active administrator remains; the server tests in `product/server/test/accounts.test.ts` cover this rule because the v1.17 web Personas screen only manages collaborators

#### Scenario: Another device decided first

- **WHEN** the person was already approved, rejected, removed or given back access from another device
- **THEN** the screen shows that the state changed and reloads the list without applying anything

#### Scenario: A collaborator calls the operations

- **WHEN** an account without the administrator role requests the people list or any account action
- **THEN** the server refuses it and no personal data of other accounts is returned
#### Scenario: Hold account removal while preparing a compatible rollback

- **WHEN** the first publication prepares a rollback version that recognizes removed accounts
- **THEN** the app and the Worker withhold account removal. A later publication enables removal after confirming that the exact version saved for rollback recognizes removed accounts

### Requirement: Existencias y faltantes desde Ajustes web v1.17

La web conectada SHALL abrir Compras cuando se pulse «Ver existencias y faltantes» desde Ajustes del taller y regresar al origen al pulsar Volver en Compras.

#### Scenario: Consultar existencias desde Ajustes

- **WHEN** una cuenta con acceso al taller pulsa «Ver existencias y faltantes» desde Ajustes
- **THEN** ve Compras con las existencias y faltantes sujetos a sus permisos actuales
- **AND** al pulsar Volver, regresa a Ajustes del taller, con foco en el botón que abrió Compras

#### Scenario: Volver a Más al entrar por el menú

- **WHEN** se abre Compras desde Más y se pulsa Volver
- **THEN** regresa a Más

### Requirement: Seleccionar presentaciones debajo del insumo en v1.17

En la vista agrupada, el selector de receta de ramo y cotización SHALL mostrar un resultado por insumo y permitir elegir su presentación bajo ese resultado.

#### Scenario: Añadir la única presentación válida

- **WHEN** se elige un insumo con una sola presentación activa y con costo
- **THEN** la misma receta recibe el insumo con dicha presentación sin otro paso

#### Scenario: Elegir entre varias presentaciones

- **WHEN** se elige un insumo con varias presentaciones activas
- **THEN** se expanden debajo de la fila con nombre y costo, manteniendo la búsqueda
- **AND** al elegir una con costo, la receta muestra su nombre junto al costo por unidad

#### Scenario: Presentación sin costo

- **WHEN** la presentación activa carece de costo
- **THEN** la hoja la identifica como pendiente y no la añade con costo cero

#### Scenario: Cerrar la selección

- **WHEN** se cierra la hoja antes de elegir
- **THEN** la receta queda igual y se devuelve el foco al disparador

### Requirement: Faltantes, apartados y existencias por presentación

La web v1.17 SHALL separar la demanda y las existencias de las presentaciones identificadas en los ingredientes y conservar la forma de consulta anterior.

#### Scenario: Dos presentaciones con la misma unidad en pedidos

- **WHEN** se consultan dos presentaciones del mismo insumo con unidad idéntica y paquetes distintos
- **THEN** Compras y En el taller muestran cantidades, existencias, apartados y paquetes por presentación sin mezclar ambas

#### Scenario: Extras y compra anterior

- **WHEN** se consulta un pedido anterior sin ID de presentación y otro cuyos extras guardan el ID
- **THEN** el primero sigue en su clave de legado y el segundo conserva los extras en la presentación correspondiente

### Requirement: Preferencia local de vista de insumos y ramos

La web v1.17 SHALL ofrecer una preferencia reversible para agrupar variantes bajo su ficha o mostrar una fila por presentación o tamaño. SHALL usar Agrupadas si el navegador todavía no eligió.

#### Scenario: Cambiar y recargar

- **WHEN** una florista elige Por separado, abre el catálogo o la receta y vuelve a cargar la web
- **THEN** el navegador conserva su elección. Cambiar a Agrupadas restaura la vista agrupada sin modificar registros

#### Scenario: Dos navegadores

- **WHEN** se cambia la vista en un navegador y otra persona usa otro navegador del mismo taller
- **THEN** se conserva la elección de cada navegador.

### Requirement: Recuperación dentro de la entrada web v1.17

El taller web v1.17 SHALL mostrar su entrada correspondiente cuando la cuenta requiera credencial, actualización o acceso restablecido y mantener intactos los pendientes mientras se intenta recuperar.

#### Scenario: Reingresar con pendientes

- **WHEN** la cuenta requiere contraseña o no tiene credencial
- **THEN** se puede reingresar con la misma cuenta en la entrada v1.17 y el trabajo pendiente se conserva

#### Scenario: Necesitar una versión compatible

- **WHEN** el taller responde que hace falta una actualización
- **THEN** presenta una acción web de actualización y conserva la cola local

#### Scenario: Revocación

- **WHEN** se revoca el dispositivo o la cuenta
- **THEN** se distingue reingreso de retiro de acceso y no se abre el taller sin la autorización que corresponda

### Requirement: Operación web legada durante la pausa de presentaciones

La fase previa del taller SHALL conservar los recorridos legados y deshabilitar las escrituras nuevas de presentaciones que estén temporalmente en pausa.

#### Scenario: Guardar un dato de la ficha existente

- **WHEN** la florista abre una ficha en la fase previa y modifica un dato de su compra legada
- **THEN** el guardado se mantiene disponible y sus datos anteriores no cambian al leerlos.

### Requirement: Bandeja de pagos por revisar desde Más web v1.17

La web conectada SHALL abrir desde Más la bandeja de pagos por revisar de su taller únicamente con el permiso de pedidos, manteniendo las reglas de revisión y el origen de retorno de quien la abre.

#### Scenario: Abrir la bandeja global con permiso

- **WHEN** una cuenta con permiso de pedidos pulsa «Pagos por revisar» desde Más
- **THEN** abre la bandeja con los movimientos pendientes del taller
- **AND** al pulsar Volver desde esa entrada regresa a Más

#### Scenario: Denegar la consulta cuando no hay permiso

- **WHEN** una cuenta sin permiso de pedidos pulsa la fila
- **THEN** la app explica el requisito y no abre la bandeja ni ofrece resolución

#### Scenario: Volver al detalle desde la revisión de un pedido

- **WHEN** se abre la revisión desde un pedido y se pulsa Volver
- **THEN** se conserva el regreso al detalle de ese pedido

### Requirement: Browse the workshop bin on the web

The workshop SHALL let a florist open the single Papelera from Más and list the orders, quotes, clients, bouquets and supplies of the active workshop that are recoverable through Bin555 and the #635 discard contract, with filters by type and the search «Nombre o folio». Cancelled orders SHALL live in Mis pedidos › Cancelados and SHALL NOT fall into the bin automatically, while legacy cancelled rows remain readable and recoverable.

#### Scenario: Open the bin

- **WHEN** a florist chooses Papelera in Más
- **THEN** the screen shows one canonical bin with its filters, search and the recoverable records of the active workshop

#### Scenario: Show the empty states

- **WHEN** the bin has no records, the chosen filter has none, or the search finds none
- **THEN** the screen shows an empty state for the bin, the filter or the search without offering a parallel bin

#### Scenario: Search by name or folio

- **WHEN** the florist types part of a name or an order folio, with or without accents or capitals
- **THEN** the list keeps only the matching records

### Requirement: Move records to the bin with undo

Removing a client, bouquet, supply, quote or order SHALL move it to the single bin through its reversible writer instead of deleting it, use the sheet «Mover a la papelera» for clients, bouquets and supplies, remove it from active lists and pickers where applicable, keep its historical references and offer Deshacer. Moving an active order through the Agenda basket SHALL open Cancelar instead of sending it to the bin; archiving a delivered order through the box SHALL be reversible and SHALL NOT delete it.

#### Scenario: Read the sheet

- **WHEN** a florist chooses to remove a client, bouquet or supply
- **THEN** the sheet shows «Conservar ficha» or «Conservar <tipo>», the red link «Mover a la papelera» and the note «Se conservan pedidos, pagos y cotizaciones. Puedes recuperar este cliente en Más → Papelera.» (or «este ramo», «este insumo» by type)

#### Scenario: Move and undo

- **WHEN** the florist moves a recoverable record to the bin and then chooses Deshacer
- **THEN** the record leaves the active list and Deshacer returns it when no other write happened in between
- **AND** its original fields, history and references are preserved

#### Scenario: Deshacer after 15 minutes

- **WHEN** an account that is not an administrator chooses Deshacer 15 minutes or more after the move, by the server's clock of that write
- **THEN** the server rejects it with `forbidden`, the notice says «Pasaron 15 minutos. Pide a una administradora que lo recupere.» and the record stays in the bin

#### Scenario: Active order basket and delivered box

- **WHEN** the florist uses the basket on an active order or the box on a delivered order
- **THEN** the basket opens Cancelar without moving the order to the bin
- **AND** the box archives the delivered order reversibly without deleting it

#### Scenario: Keep historical references

- **WHEN** a record is in the bin
- **THEN** its historical orders, payments, quotes and history remain readable, the server rejects new incompatible references, and recovery restores the original data
- **AND** the server rejects a new quote for a client in the bin, and an order of a quote already accepted is still booked

### Requirement: Only an administrator recovers

The server SHALL accept recovering a record from the bin or reactivating a cancelled order only from an administrator account, except Deshacer by the same account on the revision that moved it and less than 15 minutes after that move.

#### Scenario: An administrator recovers

- **WHEN** an administrator chooses Recuperar on a record without an active duplicate
- **THEN** the record returns to its active list with all its fields

#### Scenario: A collaborator tries to recover

- **WHEN** an account that is not an administrator tries to recover a record or reactivate an order
- **THEN** the server rejects the write, nothing changes and the screen shows «Pide a una administradora que recupere el registro.»

#### Scenario: The session is revoked

- **WHEN** the session is revoked or lacks membership of the workshop while recovering
- **THEN** nothing is written and the record stays in the bin

### Requirement: Prevent duplicates on recovery

Recovering SHALL be refused when an active client has the same phone or, without phone, the same name, or an active bouquet or supply has the same name.

#### Scenario: An active duplicate exists

- **WHEN** an administrator recovers a client whose phone matches an active client
- **THEN** the screen shows «Ya existe … La copia sigue en la papelera.» and the record stays in the bin

#### Scenario: Two sessions recover at once

- **WHEN** two sessions recover copies of the same client phone
- **THEN** the server accepts at most one and the other copy stays in the bin

### Requirement: Reactivate a cancelled order while it keeps its delivery data

A cancelled order SHALL return to its previous state and to Agenda with its date only while its delivery data has not been retired by the retention period of Reglas y precios.

#### Scenario: Reactivate in time

- **WHEN** an administrator reactivates a cancelled order without retired delivery data
- **THEN** the order returns to its state before cancelling, appears in Agenda on its date and keeps its payments

#### Scenario: The cancellation refunded the money

- **WHEN** an administrator reactivates an order whose cancellation recorded a refund
- **THEN** the order returns to «Falta anticipo», the confirmation says the advance is charged again and which amount it writes down as given back, the same confirmation appends the reversal of each positive payment still counted, with the note «Reembolso al cancelar», in one atomic write with the order, «Recibido» reads 0, and confirming it later asks for a payment or a reason

#### Scenario: A refund without its reversals

- **WHEN** a reactivation of an order cancelled with a refund reaches the server without the exact confirmed set of effective payments and their reversals
- **THEN** the server rejects it with `refund_reversal_required` and the order stays cancelled

#### Scenario: Delivery data already retired

- **WHEN** a cancelled order already had its delivery data retired
- **THEN** its row shows «Se retiraron los datos de entrega por privacidad.» and offers no reactivation

#### Scenario: The cancellation recorded a refund or credit

- **WHEN** an administrator reactivates an order whose cancellation recorded a refund or a credit
- **THEN** the confirmation names it before writing and the order shows its balance from its payments

### Requirement: Retirar y recuperar una presentación

La ficha SHALL permitir retirar una presentación de nuevas elecciones y recuperar la acción desde Deshacer y Papelera, con una identidad estable.

#### Scenario: Recuperar una presentación retirada

- **WHEN** se recupera con permisos y revisión vigentes
- **THEN** vuelve a las elecciones activas con su compra anterior. No se altera un pedido ya acordado.

### Requirement: Open my account on the web

The workshop SHALL open Mi cuenta from its row in Más and from the account icon of the header for an authorized session. It SHALL show the portrait, name, role, e-mail, bio and account actions for that session. The workshop SHALL keep its v1.17 entrance for a visitor without an authorized account.

#### Scenario: Open without an account

- **WHEN** a person without an account opens the production workshop
- **THEN** the entrance offers Iniciar sesión and Crear cuenta according to the current workshop policy and protects its account pages

#### Scenario: Open with an account

- **WHEN** a signed-in florist opens Mi cuenta from Más or from the header
- **THEN** the screen shows her photo or initial, her name, Administradora or Colaboradora, her e-mail and bio, Editar perfil, Cambiar de cuenta and Cerrar sesión, and after them Cambiar contraseña and Borrar mi cuenta

#### Scenario: A collaborator reads her permissions

- **WHEN** a collaborator opens Mis permisos
- **THEN** it says that she can quote, register clients and consult the workshop, and names what an administrator changes; an administrator does not see Mis permisos

#### Scenario: A collaborator reaches Personas

- **WHEN** a florist who is not an administrator opens the Personas destination
- **THEN** the screen shows Mi cuenta and no account of another person

### Requirement: Edit my profile

Editar perfil SHALL let a signed-in florist change only her own photo, name and bio, with a name of at most 36 characters not used by another active account of the workshop, a bio of at most 140 characters, and a photo cropped to 240 × 240 JPEG of at most 30 KB.

#### Scenario: Save the profile

- **WHEN** the florist picks a photo, writes a valid name and bio and chooses Guardar perfil
- **THEN** her own account stores them and the screen says Perfil guardado

#### Scenario: Photo that cannot be read

- **WHEN** the chosen file cannot be opened as an image or stays above 30 KB after cropping
- **THEN** the sheet says No se pudo abrir esa foto. Prueba otra. and nothing is saved

#### Scenario: Name already used

- **WHEN** the name is empty or equals the name of another active account of the workshop
- **THEN** the sheet says Escribe un nombre distinto. Puedes añadir un apellido. and nothing is saved

#### Scenario: Another account tries to change the profile

- **WHEN** a request tries to change the profile of a different account
- **THEN** the server refuses it and no profile changes

### Requirement: Erase profile data with the account or when access is removed

Deleting an account or removing a person SHALL erase her bio and photo at once, and a removed person's account row SHALL stay without access for 90 days and then be forgotten, as in #557.

#### Scenario: Delete the account erases profile data

- **WHEN** a florist deletes her own account
- **THEN** her account row, including her bio and photo, is erased

#### Scenario: Remove a person erases profile data at once

- **WHEN** an administrator removes a person who has a bio and photo
- **THEN** her bio and photo are erased at once and her account row stays without access for 90 days, as in #557

#### Scenario: Forget a removed account after 90 days

- **WHEN** 90 days pass after a person was removed
- **THEN** her account row is forgotten completely, as in #557

### Requirement: Sign in or create an account without losing local work

Signing in or creating an account from Mi cuenta SHALL follow the rules of the v1.17 entry and SHALL not erase work done without an account or work of another account unless the person chooses it.

#### Scenario: Request an account

- **WHEN** a person sends Crear cuenta with a valid new password
- **THEN** the screen says that an administrator reviews the request and shows no workshop data until the account is approved

#### Scenario: Sign in with local work

- **WHEN** a person signs in on a browser with work done without an account
- **THEN** the window offers Llevarlo a mi cuenta first, Seguir sin cuenta, and Borrar de este teléfono y entrar last, and nothing is erased before a choice

#### Scenario: An account without access signs in

- **WHEN** an account that is pending or without access signs in
- **THEN** the screen says it has no access to this workshop yet or anymore and shows no workshop data; an account without access that was linked on this phone can delete itself with its password through the confirmation sheet, while one that never linked (no saved e-mail and uid) only sees Cerrar sesión

### Requirement: Sign out and delete my account safely

Cerrar sesión and Borrar mi cuenta SHALL say what happens to unsent work on this browser, SHALL ask before acting, and SHALL leave no data of the previous account on screen.

#### Scenario: Sign out with unsent changes

- **WHEN** a florist with two unsent changes chooses Cerrar sesión
- **THEN** the confirmation says that 2 unsent changes stay set aside on this phone until she signs in again, and nothing is erased

#### Scenario: Delete the account

- **WHEN** a florist chooses Borrar mi cuenta, from Mi cuenta or from the without-access screen if she was linked on this phone
- **THEN** a sheet asks for her password, says what is lost and that it cannot be undone, and Conservar mi cuenta closes it without changes

#### Scenario: The last administrator tries to delete her account

- **WHEN** the only administrator of the workshop confirms Borrar mi cuenta
- **THEN** the server refuses before deleting anything and the screen says the workshop needs at least one administrator

#### Scenario: Leave or switch the account

- **WHEN** the session signs out, switches account, deletes the account or is revoked
- **THEN** no data of the previous account, photo included, remains on screen

### Requirement: Open help and the walkthrough

Ayuda y recorrido SHALL offer the v1.17 replays, the help topics without the demo simulators, real workshop values in the operating assumptions, the storage check and the installed version taken from app.json.

#### Scenario: Replay a walkthrough

- **WHEN** the florist chooses Recorrer el taller, Bienvenida or Cómo sale el precio under Volver a ver
- **THEN** that walkthrough opens with a way back and no workshop data changes

#### Scenario: Read the operating assumptions

- **WHEN** the florist opens Supuestos de operación
- **THEN** the deposit, lead time, shifts and periods shown are the ones saved in the workshop rules

#### Scenario: Keep the workshop sign-in boundary

- **WHEN** the production workshop requires an account and the person has no authorized session
- **THEN** the web stays at the v1.17 entrance and does not display guest tools for erasing local data or changing the workshop.

#### Scenario: Read the version

- **WHEN** the florist opens Ayuda y recorrido on the web
- **THEN** the screen shows the version of app.json and the platform, and that version matches package.json

### Requirement: Turn on order tracking from workshop settings

Ajustes del taller SHALL show the section «Seguimiento de pedidos» of v1.17 with the switch «Activar en pedidos nuevos», its small text, the field «Folio de un pedido anterior» and the link «Abrir consulta de folio», and SHALL let an account with the right permission turn tracking on for new orders or for one earlier order.

#### Scenario: Turn on for new orders

- **WHEN** an account allowed to edit the catalog, prices and rules turns on «Activar en pedidos nuevos»
- **THEN** the workshop setting is written on the read revision and every order created afterwards starts with tracking on

#### Scenario: Turn on an earlier order by folio

- **WHEN** an account allowed to manage orders types the folio of an order of the active workshop and turns on «Activar para <folio>»
- **THEN** that order is written with tracking on and the section offers «Ver seguimiento de <folio>» and «Ver pedido y elegir foto»

#### Scenario: Copy the link

- **WHEN** a florist chooses «Copiar enlace» on an order with tracking on
- **THEN** the link with its code is copied and the notice «Enlace copiado · Comparte también el folio» appears

#### Scenario: Unknown folio

- **WHEN** the typed folio matches no order of the active workshop
- **THEN** the section says it found no order and writes nothing

#### Scenario: Account without permission

- **WHEN** an account without the required permission tries to change either switch
- **THEN** the server rejects the write and nothing changes

### Requirement: Generate the tracking code on the server

The server SHALL generate an unguessable tracking code when an order's tracking is turned on, a new code each time it is turned on again, and SHALL refuse any device write that sets the code.

#### Scenario: First activation

- **WHEN** an order's tracking is turned on for the first time
- **THEN** the server stores a random code of about 50 bits and the instant of activation in the same write

#### Scenario: Turn off and on again

- **WHEN** an order's tracking is turned off and later turned on again
- **THEN** the server stores a new code and the earlier link no longer opens the order

#### Scenario: A device sets the code

- **WHEN** a device operation writes the tracking code or its instant
- **THEN** the server rejects the operation

### Requirement: Open public tracking only with folio and code

The public tracking page SHALL open an order only with its folio and its current code, without a session, and SHALL answer every other case with the same not-found response under a request limit.

#### Scenario: Open a shared link

- **WHEN** someone opens a shared tracking link that carries the current code in the fragment and types the order's folio
- **THEN** the page sends both in the request body, shows «Buscando tu pedido…» and then the order's tracking

#### Scenario: Folio alone or wrong code

- **WHEN** a request carries an unknown folio, a folio without code, a wrong code, an order with tracking off or an expired tracking
- **THEN** the server answers the same not-found response without saying which case it was, and the page shows «No pudimos consultar este folio. Revisa el número o pide al taller que active este pedido.»

#### Scenario: Network failure

- **WHEN** the page cannot reach the server
- **THEN** it shows «No pudimos conectar con el taller. Intenta de nuevo.»

#### Scenario: Too many attempts

- **WHEN** an address passes the per-minute limit or a folio passes the hourly limit of failed attempts
- **THEN** the address limit stops the lookup. The folio limit rejects further wrong codes, and a matching current code still opens that order

### Requirement: Show only minimal public data

The public tracking response SHALL hold only the brand, folio, description, the v1.17 stage, modality, delivery date, shift and the chosen photo, and SHALL never hold the delivery time, money, personal fields, notes or reference photos.

#### Scenario: Read the tracking

- **WHEN** a valid request opens an order in preparation with a chosen photo
- **THEN** the page shows «¿Cómo va tu ramo?», the folio, the description, the stage «En preparación», the modality, the date, the shift and the photo, without the delivery time

#### Scenario: Stage by modality

- **WHEN** an order is ready or delivered
- **THEN** the stage reads «Listo» or «Entregado» for a home delivery and «Listo para recoger» or «Recogido» for a pickup

#### Scenario: Order without deposit

- **WHEN** the order still waits for its deposit
- **THEN** the stage reads «Aceptada · Falta apartar», and no stage of a quote without an order is shown

#### Scenario: Keep private data out

- **WHEN** the order has a total, payments, a cancellation agreement, client or recipient names and phones, an address, a card message, notes or reference photos
- **THEN** none of them appears in the response or the page

#### Scenario: Choose a reference photo

- **WHEN** a device sets as tracking photo a key held in the reference photos of the order or its quote
- **THEN** the server rejects the write

### Requirement: Expire public tracking

Public tracking SHALL stop answering when the order's tracking is turned off, once its delivery or cancellation is older than the workshop's delivery-data retention days, or once the retention removes its delivery data.

#### Scenario: After the retention period

- **WHEN** the order's delivery or cancellation is older than the workshop's delivery-data retention days
- **THEN** a request with the right folio and code gets the not-found response

#### Scenario: Delivery data removed

- **WHEN** the retention has removed the order's delivery data
- **THEN** a request with the right folio and code gets the not-found response

#### Scenario: Turned off

- **WHEN** a florist turns off the order's tracking
- **THEN** the next request with the earlier folio and code gets the not-found response

### Requirement: Edit delivery in the v1.17 order detail

The web workshop SHALL show the delivery action and editor from the approved v1.17 design, with accessible delivery warnings and no changes committed merely by opening or leaving the editor.

#### Scenario: Reopen an unfinished edit

- **WHEN** a permitted editor changes an editable delivery field, returns to the same order, and reopens the editor
- **THEN** the current session restores the draft, the order still shows its saved delivery, and focus returns to the delivery action on leaving

#### Scenario: Explain a delivery rule override

- **WHEN** a permitted editor selects a constrained delivery and tries to save without the required reason
- **THEN** the rule is announced, the reason receives focus, and saving waits for an explicit reason

### Requirement: Platform order flow in web v1.17

The web workshop SHALL follow the approved sequence of manual capture and delivery for a platform order, with accessible validation and a stable return to the saved order.

#### Scenario: Complete the platform capture

- **WHEN** a permitted florist chooses «Pedido de plataforma», confirms a priced recipe and advances to delivery
- **THEN** the delivery step keeps the selected items and amount, requires the buyer and external folio, and «Agregar a la agenda» opens the same confirmed order

#### Scenario: Focus a missing required field

- **WHEN** the florist tries to save without the external folio or required reason
- **THEN** the step remains open, announces the error and focuses the relevant input

### Requirement: Avisos del taller web

La web SHALL mostrar avisos derivados de la sesión autorizada del taller en el diseño Avisos v1.17. La campana SHALL contar los mismos avisos que la lista.

#### Scenario: Resumen y destinos reales

- **WHEN** cambia el día o una operación sincronizada modifica pedidos, pagos, apartados, borradores o fechas
- **THEN** los avisos se vuelven a calcular y la fila abre el destino vigente de la operación.

#### Scenario: Cambio de permiso o sesión

- **WHEN** se retira el permiso de pedidos o de administración, o cambia la cuenta o taller
- **THEN** la bandeja y el contador dejan de presentar los datos del alcance anterior.

#### Scenario: Descartar y volver a mostrar

- **WHEN** la florista descarta un aviso, recarga el mismo navegador y elige «Recuperar avisos descartados»
- **THEN** la lista restaura los avisos vigentes. Un cambio relevante del aviso permite que aparezca de nuevo.

### Requirement: Show the Club Florece progress in the web client profile

The web client profile SHALL show the row «Club Florece» with how many stamps of 8 the client's garden has, counted with the existing Club domain, and SHALL open the screen «Arreglo sorpresa» from that row when the garden is full.

#### Scenario: A garden in progress

- **WHEN** a florist opens the web profile of a client with three counting orders
- **THEN** the row «Club Florece» shows 3 of 8 and does not open the redemption screen

#### Scenario: A full garden

- **WHEN** the client's card in hand has 8 of 8 inside the Club dates
- **THEN** the row opens «Arreglo sorpresa» with the label «Canje · 8 sellos»

### Requirement: Redeem a full garden for a surprise arrangement on the web

The screen «Arreglo sorpresa» SHALL show the client's garden of 8 stamps, the text «Al confirmar, inicia un jardín nuevo. El regalo queda guardado en el taller y puedes deshacer el canje antes de entregarlo.», the section «Elige la entrega» and a confirmation that writes the redemption and its gift order in one write.

#### Scenario: Confirm the redemption

- **WHEN** the florist chooses an available pickup day and confirms
- **THEN** one redemption and one gift order at $0 to pick up on that day are saved together, and the client's next card starts at 0 of 8

#### Scenario: The write fails

- **WHEN** the server rejects the write or the session is revoked
- **THEN** neither the redemption nor the gift order is saved and the garden stays full

### Requirement: Choose an allowed pickup day

«Elige la entrega» SHALL say «De lunes a sábado, con dos días de anticipación. Primer día disponible para recoger, <fecha>.» and SHALL offer only days at least two calendar days after today in the workshop's time, from Monday to Saturday, outside the workshop's rest days and no-delivery days and outside the high-demand days of the strong dates; blocked days SHALL NOT be selectable and the high-demand notices SHALL only explain why.

#### Scenario: The first available day

- **WHEN** today is a Thursday with no rest day or strong date near
- **THEN** the first available day to pick up is the following Saturday

#### Scenario: High-demand days

- **WHEN** the next days are high-demand days of a strong date
- **THEN** those days cannot be chosen, the notice names the strong date and the first available day is the next allowed one

#### Scenario: A no-delivery day

- **WHEN** the workshop marked a day as a no-delivery day
- **THEN** that day cannot be chosen to pick up the gift

#### Scenario: A stale phone sends a forbidden day

- **WHEN** a phone sends a pickup day that is too soon, a Sunday, a rest day, a no-delivery day or a high-demand day
- **THEN** the server rejects the write with `bad_pickup_date` and nothing is saved

### Requirement: Redeem each card once across phones

The server SHALL keep at most one active redemption and one gift order per card of a group of merged clients, recount the garden from its own records before accepting a redemption, store a redemption only with its gift order in the same write and answer a second redemption of the same card with `id_in_use` and the stored record.

#### Scenario: Two phones redeem the same card

- **WHEN** two phones offline redeem the same full card and then sync
- **THEN** the server keeps the first redemption and its gift, the second phone adopts it, and the workshop has one gift

#### Scenario: A redemption without its gift

- **WHEN** a phone sends a redemption record without its gift order
- **THEN** the server rejects it with `bad_gift`, stores nothing and the 8 stamps stay available

#### Scenario: A phone with an old count redeems

- **WHEN** a phone redeems a card that the server counts as not full, because an order was cancelled or another card was already redeemed
- **THEN** the server rejects it with `jardin_incompleto` or `tarjeta_equivocada` and nothing is saved

### Requirement: Undo the redemption before the gift is delivered

Undoing SHALL apply only to the latest active card of the group, cancel its gift order and return the 8 stamps in one write, and the server SHALL reject it when the gift was delivered or any revision changed. Cancelling or deleting a gift order that was not delivered SHALL undo its redemption in the same write, with the same rules.

#### Scenario: Undo in time

- **WHEN** the florist undoes the latest redemption whose gift was not delivered
- **THEN** the redemption is marked undone, its gift order is cancelled and the garden shows 8 of 8 again

#### Scenario: Deliver and undo at once

- **WHEN** one phone delivers the gift while another undoes the redemption
- **THEN** the server accepts only the write that arrives first, and the other phone sees the gift delivered or the redemption undone

#### Scenario: The gift is cancelled in Pedidos

- **WHEN** a florist cancels the gift order of the latest card from Pedidos
- **THEN** its redemption is undone in the same write, the garden shows 8 of 8 again and the card can be redeemed again without `id_in_use`

#### Scenario: Undo with unsent writes

- **WHEN** the phone has writes waiting to be sent
- **THEN** the screen does not offer to undo until they are sent

### Requirement: Show the state without a full garden

When the screen opens or returns without a full garden available, it SHALL show «Ya no hay un jardín completo disponible.» with «Abrir la ficha».

#### Scenario: Another phone redeemed first

- **WHEN** the server answers `id_in_use` because another phone redeemed the card
- **THEN** the screen shows «Ya no hay un jardín completo disponible.» and «Abrir la ficha» returns to the client's profile

### Requirement: Keep the redemptions saved on a phone

The app SHALL upload once each active redemption kept in the phone's meta with its $0 gift order in the same write, adopt any that the server already has and clear the meta only after the server confirmed all of them.

#### Scenario: A phone with earlier redemptions

- **WHEN** a phone that redeemed cards before the entity existed starts with the entity
- **THEN** each of its redemptions is on the server once, and the notice «El canje se guarda solo en este teléfono» no longer shows

### Requirement: Open Mi página on the web

The workshop SHALL let a florist with catalog, price and rule permission open Mi página from Más and from a bouquet record, showing in the order of v1.17 the preview action, the price controls, the five section rows with their counts and the «¿Qué puedo cambiar?» details.

#### Scenario: Open the start screen

- **WHEN** a florist chooses Mi página in Más
- **THEN** the screen shows «Vista previa», the price controls, «Ramos y precios», «Reseñas» and «Blog y redes» with «N de M visibles», «Vitrina 3D» with its opening bouquet, «Fotos de Nosotras» with «Retratos y taller · N de 7 visibles», the note «Los cambios se ven en tu página en unos minutos.» and «¿Qué puedo cambiar?»

#### Scenario: Open from a bouquet

- **WHEN** a florist chooses Mi página in a bouquet record
- **THEN** Ramos y precios opens on that bouquet

#### Scenario: Demo actions are absent

- **WHEN** the start screen or a section is shown
- **THEN** it offers no «Probar publicación», «Restablecer página» or «Restablecer apartado» action

#### Scenario: Florist without permission

- **WHEN** a session without catalog, price and rule permission or a revoked session tries to save Mi página
- **THEN** the server rejects the write and the screen keeps what was typed

### Requirement: Choose visible bouquets and authorize prices

Ramos y precios SHALL let the florist show or hide each active bouquet and publish only authorized prices, SHALL start with prices off, SHALL show one v1.17 status message for the price state, and SHALL authorize no price while a visible bouquet has an unreviewed cost.

#### Scenario: Hide a bouquet

- **WHEN** the florist hides a bouquet and saves
- **THEN** the bouquet keeps its content and the public response no longer lists it

#### Scenario: Binned or inactive bouquet

- **WHEN** a bouquet is inactive or in the Papelera
- **THEN** the public response does not list it even if it was marked visible

#### Scenario: Prices start off

- **WHEN** a workshop with visible bouquets has never shown prices
- **THEN** prices are off, the public response carries no price and the status says «Precios ocultos. Conservamos tu selección por ramo.»

#### Scenario: No visible bouquet

- **WHEN** no bouquet is visible
- **THEN** the status says «Primero elige qué ramos mostrar.»

#### Scenario: Hide prices keeps the selection

- **WHEN** the florist chooses Ocultar precios
- **THEN** the public response carries no price and the per-bouquet selection is kept for the next time prices are shown

#### Scenario: Show prices together

- **WHEN** the florist chooses Mostrar precios and every material of every visible bouquet has a reviewed cost
- **THEN** each visible bouquet stores a copy of its current price per size in cents, without its cost, the public response carries those prices and the status says «Los N ramos visibles muestran su precio.» or, with one, «El ramo visible muestra su precio.»

#### Scenario: Unreviewed cost pauses all prices

- **WHEN** the florist chooses Mostrar precios and one visible bouquet uses a material without a reviewed cost or changed after its review
- **THEN** no bouquet is authorized, the button reads «Revisar autorización» and the status says «Todos los precios están en pausa. Revisa los costos de» followed by those bouquets

#### Scenario: Some bouquets still unauthorized

- **WHEN** prices are chosen by bouquet and a visible bouquet has no authorized price
- **THEN** the status says «Precios en pausa. Falta autorizar» followed by those bouquets and the other button reads «Mostrar todos»

#### Scenario: Cost changes after authorization

- **WHEN** a cost or a pricing factor changes after a price was authorized
- **THEN** the public response keeps the authorized price, the row shows «Revisar precio» until the florist authorizes again and the status adds « K por revisar.» to «N de M con precio.»

### Requirement: Choose the 3D showcase bouquet

Vitrina 3D SHALL open with the chosen featured bouquet or, when it is hidden, binned or has no model, with the first visible bouquet that has a model, and SHALL only link prepared models from the v2 folder of the landing.

#### Scenario: Featured bouquet is hidden

- **WHEN** the featured bouquet is hidden
- **THEN** the public response names the first visible bouquet with a model as the showcase and the row says «Abre con» that bouquet

#### Scenario: Link a prepared model

- **WHEN** the florist links a model with Subir modelo 3D
- **THEN** only a path matching `assets/3d-web-v2/<slug>.glb` is saved and no file is uploaded or generated

#### Scenario: No visible bouquet with a model

- **WHEN** no visible bouquet has a model
- **THEN** the row says «Elige un ramo visible» and the landing keeps its packaged showcase

### Requirement: Publish photos, reviews and posts safely

Fotos de Nosotras, Reseñas and Blog y redes SHALL store images through the existing photo pipeline, SHALL keep hidden items without publishing them, and SHALL never publish a reference photo of a quote or an order.

#### Scenario: Renew a Nosotras photo in place

- **WHEN** the florist replaces the photo of one of the seven slots
- **THEN** the public response carries the new key for that slot and the other slots keep the packaged photos

#### Scenario: Add a review

- **WHEN** the florist adds a review capture with its description
- **THEN** the screen shows «Elige capturas con permiso y sin nombres, teléfonos ni fotos de perfil.» and the review is published only after saving

#### Scenario: Reject a reference photo

- **WHEN** a key listed in the image keys of a quote or an order is used for Mi página
- **THEN** the server rejects the write

#### Scenario: Add a social post

- **WHEN** the florist adds a post from social networks with a link outside instagram.com or facebook.com over https
- **THEN** the field names the problem and nothing is saved

#### Scenario: Empty filter

- **WHEN** the chosen filter has no visible posts
- **THEN** the list shows «Aún no hay publicaciones aquí.»

### Requirement: Serve the public page data read-only

The server SHALL expose the published workshop page as a read-only public response built field by field, with images only for keys in that response, a short cache and a per-address limit, and the landing SHALL fall back to its packaged data when the response fails.

#### Scenario: Read the public page

- **WHEN** anyone requests the public page data
- **THEN** the response lists visible bouquets with name, description, technique, photo key, model path and authorized prices, the showcase, the Nosotras keys, visible reviews and visible posts, with `Cache-Control: public, max-age=300`

#### Scenario: No private data

- **WHEN** the public response is built
- **THEN** it contains no cost, recipe, material, pricing factor, client, order, quote, account, personal field or reference photo key

#### Scenario: Unpublished image key

- **WHEN** someone requests an image whose key is not in the current public response
- **THEN** the server answers 404 without saying whether the key exists

#### Scenario: Route not configured

- **WHEN** the published workshop variable is not set
- **THEN** both public routes answer 404 and the landing shows its packaged data

#### Scenario: Too many requests

- **WHEN** one address passes 60 requests in a minute
- **THEN** the server answers 429

#### Scenario: Landing fallback

- **WHEN** the landing cannot read the public page data within 3 seconds or receives an error
- **THEN** it renders its packaged bouquets, showcase, photos, reviews and posts without a visible error

### Requirement: Keep client portraits private and contact channels explicit

La ficha SHALL permitir gestionar y recuperar un retrato privado. Contactar SHALL abrir solo un destino específico autorizado por la acción de la florista y los datos confirmados en la ficha.

#### Scenario: Edit and recover a private portrait

- **WHEN** la florista añade, reemplaza o retira un retrato en Editar ficha
- **THEN** la edición conserva las iniciales o foto, permite Deshacer y guarda el resultado bajo la misma clienta

#### Scenario: Keep portraits private through storage and restore

- **WHEN** se publica la vitrina, se abre Seguimiento o se exporta la copia mensual
- **THEN** esas superficies omiten la identidad y el archivo de retrato. La restauración diaria autorizada conserva ambos durante la ventana de retención

#### Scenario: Contact the client through a valid channel

- **WHEN** la florista elige un destino con datos confirmados en la hoja
- **THEN** se abre ese destino y al volver el foco regresa a Contactar. Un dato ausente no genera enlace

### Requirement: Compare and reunite customer profiles without rewriting their business history

The connected v1.17 workshop SHALL compare eligible duplicate customer profiles, allow a florist to retain them separately or confirm their reunification, and present the canonical result once the authorized operation is acknowledged. Each original client, order, quote, and payment SHALL retain its identifier, frozen figures, and original attribution.

#### Scenario: Keep duplicate profiles separate

- **WHEN** an authorized florist chooses to keep the compared profiles separate
- **THEN** both histories remain available and the suggestion can be restored from Deshacer

#### Scenario: Confirm and acknowledge one reversible reunification

- **WHEN** a florist with current permissions confirms the selection using both current profiles and retries the same operation
- **THEN** the primary profile displays each authorized record once, the existing records keep their original ids and figures, and the workshop acknowledges one reversible operation

#### Scenario: Separate profiles after new work on the primary profile

- **WHEN** the florist confirms separation against the current membership and the attribution is safe
- **THEN** both original histories reappear, new work created for the primary remains there, and the receipt permits scoped recovery

#### Scenario: Refuse stale, cross-workshop, or unsafe changes

- **WHEN** a revision, epoch, permission, workshop, or the attributed redemption history no longer allows the operation
- **THEN** the workshop preserves the profiles and their histories, explains the refusal, and leaves no partial membership or duplicate stamp or gift

#### Scenario: Recover memberships and older profiles

- **WHEN** another device reads the latest workshop or an authorized operator restores a daily backup containing older or new profiles
- **THEN** current memberships and source histories remain interpretable, and a monthly anonymized backup contains no private profile data

### Requirement: Canon web v1.18 y alcance del protocolo

El HTML final v1.18, elegido por Ignacio el 21 de diciembre de 2026, SHALL ser la referencia visual y de comportamiento de la Web y SHALL mandar sobre lo desplegado, v1.17, las guías y las alternativas en alcance WEB. D-046 SHALL quedar sustituida para WEB, no como mera precisión. El HTML v1.17 SHALL conservarse como línea base y las piezas en tránsito entre v1.17 y v1.18 SHALL quedar acotadas como no canon. El protocolo 08 SHALL declarar este alcance sin duplicar el canon completo ni adjuntar entregables privados.

#### Scenario: Un cambio visible posterior a la elección de v1.18

- **WHEN** un change visible de producto se prepara después del 21 de diciembre de 2026
- **THEN** su referencia de diseño y comportamiento web es el HTML final v1.18
- **AND** conserva su revisión de diseño de 08 en cada cambio visible

#### Scenario: Se consulta la fuente privada

- **WHEN** la galería o la decisión nombran la fuente del HTML final v1.18
- **THEN** la nombran como fuente privada sin enlaces ni rutas privadas versionadas
- **AND** no se adjunta el entregable privado ni se copia el canon completo al repositorio

#### Scenario: Una pieza queda en tránsito

- **WHEN** una pieza ya construida en v1.17 todavía no alcanza el HTML final v1.18
- **THEN** v1.17 se trata como línea base de lo existente
- **AND** la pieza no se presenta como canon nuevo de v1.18

#### Scenario: Se consulta el canon de folio

- **WHEN** una pantalla de consulta pública muestra el folio
- **THEN** aplica el canon de folio de la landing
- **AND** ese canon no rige el talón ni el folio interno

### Requirement: Selección, estados y piezas del taller v1.18

En la Web v1.18 la selección SHALL marcarse con trazo dorado; en listas, el círculo SHALL convertirse en estrella solo al elegir, como señal de selección independiente del indicador visual de estado. La web del taller SHALL evitar píldoras, con excepción explícita de la consulta pública temática de la landing. En el legado P-53 el estado es un círculo de 16 que se llena por cuartos con palabra en tinta; en v1.18 los estados SHALL usar amarillo para apartado, azul para armando, verde para listo, lila para en camino y crema para entregado, siempre acompañados de texto o leyenda. Las hojas SHALL nacer del control que las abre y SHALL restaurar el foco a ese control al cerrarse. Los vacíos SHALL estar dibujados. Los detalles iconográficos SHALL tener nombre accesible.

#### Scenario: Se elige una fila o un control

- **WHEN** la florista elige una fila o un control en la Web v1.18
- **THEN** la selección muestra trazo dorado y, en listas, el círculo se convierte en estrella solo al elegir
- **AND** la señal de selección es independiente del indicador visual de estado
- **AND** no se usan píldoras en la web del taller salvo la consulta pública temática de la landing

#### Scenario: Se muestra un estado del pedido v1.18

- **WHEN** una pantalla muestra un pedido apartado, armando, listo, en camino o entregado
- **THEN** usa amarillo, azul, verde, lila o crema respectivamente
- **AND** acompaña el color con texto o leyenda comprensible sin depender solo del color
- **AND** no confunde el círculo→estrella de selección con el indicador visual de estado

#### Scenario: Se muestra el estado legado P-53

- **WHEN** una pantalla conserva el legado P-53
- **THEN** el estado usa el glifo de círculo de 16 que se llena por cuartos y la palabra en tinta

#### Scenario: Se abre y se cierra una hoja

- **WHEN** la florista abre una hoja desde un control y después la cierra
- **THEN** la hoja nace de ese control y al cerrarse devuelve el foco al control de origen

#### Scenario: Un vacío o un detalle iconográfico

- **WHEN** una pantalla muestra un vacío o un detalle iconográfico
- **THEN** el vacío está dibujado además de explicar qué va ahí y cómo empezar
- **AND** el detalle iconográfico tiene nombre accesible cuando comunica algo, o se oculta al lector de pantalla si es decorativo

### Requirement: Escritorio, medidas y temas v1.18

La Web v1.18 SHALL usar barra superior única de escritorio desde 851 px. Clientes SHALL mostrar lista y ficha lado a lado desde 1100 px; a 1024 px SHALL componerse dentro del ancho como composición, no como nuevo breakpoint de navegación. El efecto visual SHALL ser el mismo en escritorio. La Agenda SHALL mostrar pared semanal desde 1180 px cuando no haya búsqueda ni filtro activos y lista ancha v1.18 entre 851 y 1179 px o con búsqueda/filtro, conservando la Agenda de teléfono por debajo de 851 px. La rejilla de espaciado SHALL usar 8 pasos exactos de 4, 8, 12, 16, 20, 24, 32 y 40 px (`--s1` a `--s8`); la escala tipográfica SHALL usar 9 pasos exactos de 32, 28, 22, 20, 17, 16, 15, 13 y 12 px (`--fs-title` a `--fs-cap`). Los radios efectivos del kit v1.18 SHALL ser control 10, botón 14, tarjeta/superficie 18 y hoja 24 px; los 4 px pertenecen a la rejilla y el radio de control de 4 px es legado v1.17, no un radio del kit v1.18. Los temas SHALL ser Día y Noche, y los mínimos accesibles de 08 SHALL preservarse.

#### Scenario: Se abre la web en escritorio

- **WHEN** la web se muestra desde 851 px de ancho
- **THEN** usa la composición de escritorio con barra superior única y el mismo efecto visual que en móvil
- **AND** conserva margen, objetivo táctil de 48 px, contraste y texto al 200 % sin cortes

#### Scenario: Se abre Clientes desde 1100 px

- **WHEN** Clientes se muestra desde 1100 px de ancho
- **THEN** la lista y la ficha se ven lado a lado

#### Scenario: Clientes se compone a 1024 px

- **WHEN** Clientes se muestra a 1024 px
- **THEN** la pantalla se compone dentro del ancho sin desbordamiento horizontal
- **AND** 1024 px no actúa como nuevo breakpoint de navegación

#### Scenario: Se elige pared o lista de Agenda según ancho y filtros

- **WHEN** la Agenda se muestra a 850, 851, 1100, 1179, 1180 y 1280 px, con o sin búsqueda o filtro
- **THEN** a 850 px se conserva la Agenda de teléfono, entre 851 y 1179 px se muestra la lista ancha v1.18 y desde 1180 px sin búsqueda ni filtro se muestra la pared semanal
- **AND** con búsqueda o filtro activos se muestra la lista ancha de #648 y una sola barra superior desde 851 px

#### Scenario: Se cambia de tema

- **WHEN** la florista usa Día o Noche
- **THEN** cada rol mantiene su contraste medido en el tema correspondiente

#### Scenario: Se revisan medidas y tipografía

- **WHEN** se revisa la composición de una pantalla web v1.18
- **THEN** el espaciado usa los 8 pasos exactos de 4 a 40 px y la escala tipográfica tiene los 9 pasos exactos de 32 a 12 px
- **AND** los radios efectivos del kit son 10/14/18/24 px
- **AND** los 4 px se tratan como rejilla y el radio de control de 4 px como legado v1.17, no como radio del kit v1.18

### Requirement: Movimiento y salvaguardas v1.18

El movimiento de la Web v1.18 SHALL usar los tiempos de 120, 180, 220, 260, 400 y 800 ms. Con movimiento reducido SHALL mantener señales estáticas y limitar los efectos. Los borrados y las acciones que mueven dinero SHALL ofrecer Deshacer, y lo irreversible SHALL pedir confirmación antes de ejecutarse, según la regla 9; Deshacer y confirmación no son sustitutos intercambiables. Los mínimos accesibles de 08 SHALL preservarse en todos los casos.

#### Scenario: Se activa movimiento reducido

- **WHEN** el sistema o la preferencia piden movimiento reducido
- **THEN** la interfaz conserva señales estáticas para cada cambio de estado
- **AND** limita los efectos de movimiento sin ocultar información

#### Scenario: Una acción mueve dinero o borra

- **WHEN** una acción que mueve dinero o un borrado se ejecuta con movimiento normal o reducido
- **THEN** ofrece Deshacer
- **AND** el movimiento reducido no elimina esa salvaguarda

#### Scenario: Una acción es irreversible

- **WHEN** una acción irreversible está por ejecutarse
- **THEN** pide confirmación antes de ejecutarse
- **AND** no sustituye la confirmación por Deshacer ni Deshacer por confirmación

#### Scenario: Se usa un tiempo de movimiento

- **WHEN** la Web v1.18 anima una respuesta visual
- **THEN** usa uno de los tiempos de 120, 180, 220, 260, 400 o 800 ms
- **AND** no usa el movimiento para adornar

### Requirement: Tokens exactos del kit v1.18 en capa lista

La base web SHALL declarar los tokens exactos de día y noche del kit privado saneado como valores nuevos nombrados, incluidas las duraciones de 120, 180, 220, 260, 400 y 800 ms, las curvas, los radios y las familias tipográficas que el kit define. `themeStyle117.ts` SHALL añadir solo una capa CSS lista con esos nombres y SHALL conservar sin cambios los valores vigentes de `theme.ts` y del sistema base. Ninguna ruta actual SHALL cambiar de píxel ni de interacción por esta capa.

#### Scenario: Se revisan los tokens nuevos

- **WHEN** se inspeccionan los tokens nuevos de día y noche y sus duraciones
- **THEN** coinciden exactamente con los valores del kit privado saneado
- **AND** los valores vigentes de tema y sistema base permanecen iguales

#### Scenario: Se abre una ruta actual

- **WHEN** una persona usa cualquier ruta ya existente de la Web
- **THEN** no hay cambio de píxel ni de interacción atribuible a esta fase
- **AND** la capa de tokens queda lista para llamadas futuras sin aplicarse a esas rutas

### Requirement: Sonido y vibración web independientes con preferencias guardadas

El servicio web SHALL reutilizar `sounds.ts`, `sound-cues.ts`, `haptics.ts` y las preferencias web existentes, conservando los contratos de sus callers actuales. Sonido y vibración SHALL tener interruptores independientes, ambos apagados por defecto en Web, y SHALL respetar las elecciones guardadas, incluidos los nombres anteriores `audio`, `sounds` y `vibration`.

#### Scenario: No hay preferencias guardadas

- **WHEN** el almacén no tiene preferencias guardadas
- **THEN** el sonido y la vibración del kit permanecen apagados por defecto

#### Scenario: Solo se enciende uno de los interruptores

- **WHEN** una elección guardada enciende solo el sonido o solo la vibración
- **THEN** solo responde el canal encendido y el otro permanece en silencio o sin vibración

#### Scenario: Se usan los callers existentes

- **WHEN** un caller actual invoca `playSound`, `paymentCue`, `selectionTick` o `successHaptic`
- **THEN** conserva su contrato y comportamiento previos

### Requirement: Movimiento reducido según sistema y almacén actual

El servicio web SHALL considerar movimiento reducido cuando el sistema pida `prefers-reduced-motion: reduce` o cuando el almacén actual de preferencias guarde `motion: 'reducido'`, incluido el alias anterior `reduceMotion`. Con movimiento reducido SHALL conservarse las señales estáticas y limitarse los efectos sin ocultar información.

#### Scenario: El sistema pide movimiento reducido

- **WHEN** el sistema informa `prefers-reduced-motion: reduce`
- **THEN** el servicio lo trata como movimiento reducido aunque la preferencia guardada no lo pida

#### Scenario: La preferencia guardada pide movimiento reducido

- **WHEN** el almacén actual guarda `motion: 'reducido'` o el alias `reduceMotion` activo
- **THEN** el servicio lo trata como movimiento reducido aunque el sistema no lo pida

#### Scenario: No hay movimiento reducido

- **WHEN** ni el sistema ni el almacén piden movimiento reducido
- **THEN** el servicio informa movimiento normal

### Requirement: Fanfarria del kit y hápticos por evento sin duplicados

El servicio web SHALL generar la fanfarria de victoria del kit con Web Audio puro, sin adjuntar archivos de media. Los hápticos SHALL usar los patrones exactos por evento: selección `[8]`, paso `[12]`, éxito `[16, 70, 28]` y error `[34, 46, 34]`. Si faltan las API o el contexto o la vibración rechazan, el servicio SHALL quedar en silencio sin lanzar error. Un disparo SHALL producir una sola señal de cada efecto, sin duplicados.

#### Scenario: Se dispara la victoria

- **WHEN** se invoca la fanfarria de victoria con sonido encendido o forzado
- **THEN** se sintetiza una sola fanfarria con Web Audio y sin media adjunta

#### Scenario: Se dispara un evento háptico

- **WHEN** se dispara selección, paso, éxito o error con vibración encendida
- **THEN** se envía una sola vez el patrón exacto correspondiente a ese evento

#### Scenario: Falta la API o hay rechazo

- **WHEN** no existe `AudioContext` ni `navigator.vibrate`, o el contexto o la vibración rechazan
- **THEN** la llamada no lanza error y no deja efectos duplicados

#### Scenario: Se repite un disparo dentro de la ventana del toque

- **WHEN** el lápiz del kit recibe dos disparos dentro de `--t-tap`
- **THEN** solo suena una vez y no se duplica el efecto

### Requirement: Alcance acotado de la fase 1

La fase 1 SHALL limitarse a tokens y servicio base web. NO SHALL portar panel, envolturas DOM, iframes, flags de URL ni lógica de simulación, y NO SHALL tocar producción, backend, datos, nativo, presets en uso, vistas ni perfiles salvo los artefactos pertinentes.

#### Scenario: Se revisa el diff de la fase

- **WHEN** se revisan los cambios de la fase 1
- **THEN** solo contienen tokens, capa lista, servicio de feedback reutilizado, prueba dirigida y artefactos SDD pertinentes
- **AND** no aparece panel, DOM envuelto, iframe, flag de URL, simulación ni cambios fuera de alcance

### Requirement: Client directory groups active work and keeps search fixed

The v1.18 web client directory SHALL show `Clientes`, `Nuevo cliente` and `Buscar nombre o teléfono` in a fixed top area while only the list scrolls. Without an active search it SHALL group clients under `Con pedido en curso` and `Las demás` (or `Todas` when no client has an active order) with counts, sorting active-order clients by next live delivery date and then name, and the rest by name. Each row SHALL show portrait or initials with the drawn ring, name, phone and channel, the next delivery in house form, `Resta $X` in gold when money is owed, otherwise the state word in its semantic color, and `Regalo listo` when the Club card has 8 stamps. The accessible name SHALL include the client, next delivery and amount due when present. Search SHALL match name or phone, show a flat name-sorted list, and when empty offer `Borrar búsqueda` and `Nuevo cliente`.

#### Scenario: Grouped directory with active and idle clients

- **WHEN** a florist opens Clientes with clients who have live orders and clients without them
- **THEN** the list shows `Con pedido en curso` and `Las demás` with their counts
- **AND** active-order clients appear by nearest delivery date then name and the rest by name

#### Scenario: Fixed search and empty search result

- **WHEN** the florist scrolls the client list and then searches for a name or phone with no match
- **THEN** the title, `Nuevo cliente` and search remain fixed while only the results move
- **AND** the empty result offers `Borrar búsqueda`, which clears and focuses the search, and `Nuevo cliente`

#### Scenario: Row shows nearest delivery and gold balance

- **WHEN** a client has a live order with a delivery date and an outstanding balance
- **THEN** the row shows the nearest delivery in house form and `Resta` with the amount in gold
- **AND** when the order is paid the row shows its state word in the corresponding semantic color
- **AND** a client with 8 Club stamps also shows `Regalo listo`

### Requirement: Client profile keeps one primary action and complete history

The client profile SHALL show the client face or initials, name, phone and channel, `Editar`, a summary of orders, amount paid and start date, a favor balance only when a cancelled order chose to keep the paid amount as credit, the internal note when present, and one primary action `Cotizar para <first name>` plus `Contactar`. `Cotizar para` SHALL open the quote flow with that client preselected and returning SHALL land back on the client context without losing the recipe. The profile SHALL show current and previous orders with bouquet, delivery, state and `Resta` or `Pagado`, quotes with their state and price, and the `Fichas reunidas` slot. Empty lists SHALL explain that there are still no orders or quotes.

#### Scenario: Start a quote for the client and return

- **WHEN** the florist taps `Cotizar para Ana` on Ana's profile
- **THEN** the quote flow opens with Ana preselected as the client
- **AND** going back returns to the client context without losing the quote recipe

#### Scenario: Favor balance and history

- **WHEN** a client has a cancelled order whose paid amount was kept as favor balance and also has orders and quotes
- **THEN** the profile shows `Saldo a favor` with the exact amount and explanation, and lists orders and quotes without duplicating them

#### Scenario: Client action sheet keeps context

- **WHEN** the florist opens the client action sheet
- **THEN** it shows the face, phone, next delivery with balance or `Sin pedidos en curso`, and Club count when present
- **AND** `Mover a la papelera` appears apart from the ordinary actions and keeps the existing confirmation and recovery behavior

### Requirement: Club Florece lists only stamp-earning orders and explains its rule through a question button

The `Club Florece` row SHALL show 8 dots, the current count of 8 or `Regalo listo`, and a `?` button named `Cómo suma un sello en Club Florece`. The `?` SHALL open a small dialog with the rules: delivered and settled order, $500 or more in flowers and details, shipping, cuts and the gift do not count, the configured date window, and 8 stamps for a surprise arrangement; closing SHALL return focus to `?`. The card detail SHALL be labelled `Ver sus sellos` and SHALL list only orders that added a stamp plus the gift when present, never orders that did not count.

#### Scenario: Non-counting orders are absent from the Club detail

- **WHEN** a client has delivered and paid orders, one order under the minimum and one gift order
- **THEN** `Ver sus sellos` lists only the orders that added a stamp and the count equals the existing Club domain count
- **AND** the non-counting and gift orders do not appear in that detail

#### Scenario: Rules dialog opens from the question button

- **WHEN** the florist presses `?` next to `Club Florece` and then closes the dialog with its button or Escape
- **THEN** the small dialog shows the Club rule and configured date window when present
- **AND** focus returns to the `?` button

#### Scenario: No stamp-earning orders yet

- **WHEN** no order of the client has added a stamp
- **THEN** the detail shows `Todavía ningún pedido suma sello.` and no false counting rows

### Requirement: Redeem eight stamps with delivery and dedication and undo before delivery

With 8 stamps available, the client SHALL be able to open the surprise-arrangement redemption, see `Canje · 8 sellos`, choose an allowed delivery day and time under the existing Club calendar rules, write the card dedication, and confirm. Confirming SHALL use the existing redemption and gift-order contract in one write, leave the garden at 0 of 8, and keep the garden full if the write fails. `Deshacer canje` SHALL be offered only for the latest active redemption whose gift has not been delivered, SHALL ask confirmation, and SHALL restore the 8 stamps; it SHALL not be offered while writes are pending. The server SHALL reject forbidden pickup dates and racing or repeated redemptions without duplicating a gift or stamp.

#### Scenario: Confirm redemption and undo before delivery

- **WHEN** the florist chooses a valid delivery day and time, writes a dedication and confirms the redemption
- **THEN** one redemption and its gift order are saved with that delivery and dedication and the next card starts at 0 of 8
- **AND** `Deshacer canje` restores the 8 stamps and cancels the gift only after confirmation and before delivery

#### Scenario: Invalid pickup or failed write

- **WHEN** the florist submits a forbidden pickup day or the server rejects the write
- **THEN** the write is rejected with the existing error and neither redemption nor gift is saved
- **AND** an invalid pickup sent directly to the server is rejected with `bad_pickup_date`

#### Scenario: Gift delivered or another phone redeems first

- **WHEN** the gift is delivered or another phone has already redeemed the same card
- **THEN** `Deshacer canje` is not offered after delivery and the other phone adopts the single existing redemption without creating a second gift

### Requirement: Desktop split layout and 200 percent reflow without horizontal overflow

From 1100 px wide, Clientes SHALL show the list and the profile side by side, with the list in its own sticky scroll column and the selected row marked with `aria-current` and the selection mark. Selecting another client SHALL replace the profile in place while preserving the list scroll position. With no selected client the right side SHALL show `Elige una clienta` and `Su ficha abre aquí, sin perder la lista.`. Below 1100 px the layout SHALL remain a single screen with its back control. Crossing the 1100 px threshold and using 200 percent text or zoom at 360, 390 and 1280 px in day and night SHALL keep all labels, amounts and controls readable with zero horizontal overflow, including not reproducing the 2 px overflow of the prototype, and without hiding the undo or confirmation paths.

#### Scenario: Select another client beside the list

- **WHEN** the viewport is at least 1100 px wide and the florist selects another client in the list
- **THEN** the profile changes in place, the selected row shows the current selection mark and the list keeps its scroll position

#### Scenario: Breakpoint and 200 percent reflow

- **WHEN** the viewport crosses 1100 px or text is enlarged to 200 percent at 360, 390 or 1280 px in day and night
- **THEN** the layout switches without losing the current screen state
- **AND** measured horizontal overflow is 0 px, no label or amount is clipped, and targets remain at least 48 px

### Requirement: Client form offers four channels, preserves legacy channels on read, and validates conditional phone

The client form SHALL offer `WhatsApp`, `Instagram`, `Mostrador` and `Teléfono` for new and edited clients. Records stored with legacy `facebook`, `plataforma`, `otro` or another existing channel value SHALL stay readable, displayed with their stored label, and preserved when an edit does not change the channel. Phone SHALL be required for `WhatsApp` and `Teléfono` with a valid normalized phone, and optional for the other channels. A duplicate normalized phone SHALL offer the existing profile and SHALL NOT create a second profile or merge automatically. The six-channel `Apartar` form SHALL remain unchanged in this change.

#### Scenario: Four-channel form and legacy preservation

- **WHEN** a florist creates a client or edits a client whose stored channel is `plataforma` or another legacy value
- **THEN** a new client can choose only `WhatsApp`, `Instagram`, `Mostrador` or `Teléfono`
- **AND** the legacy value remains visible and is saved unchanged when the florist edits another field

#### Scenario: Conditional phone requirement

- **WHEN** the florist saves `WhatsApp` or `Teléfono` without a complete valid phone
- **THEN** the form explains the missing or invalid phone and does not write
- **AND** `Instagram`, `Mostrador` and legacy non-phone channels can be saved without a phone

#### Scenario: Duplicate phone offers the existing profile

- **WHEN** the entered phone normalizes to another active profile in the same workshop
- **THEN** the form offers to open that existing profile
- **AND** no new profile is created and no automatic merge happens

### Requirement: Reunification and separation reuse the existing writer and undo

Duplicate suggestions and the actions reunir, mantener separadas, separar and deshacer SHALL reuse the existing authenticated #629 profile writer, projection, receipts, journal and undo contract. No new route, table, field or flag SHALL be added for reunification. Operations SHALL require explicit confirmation, SHALL preserve original histories, orders, quotes, stamps and Club attribution, and SHALL acknowledge the exact operation before showing it as saved. Stale revisions, session or workshop changes, missing permissions, Club attribution uncertainty and retries SHALL preserve data and explain the refusal or pending state.

#### Scenario: Join and undo through the existing writer

- **WHEN** the florist confirms reunification of a duplicate pair with valid permissions and retries the same operation
- **THEN** the existing #629 writer records one reversible operation and the existing projection shows each history once
- **AND** `Deshacer` restores the original separate profiles and receives focus after the acknowledgement

#### Scenario: Keep separate, split and unsafe operations

- **WHEN** the florist keeps two profiles separate, later separates a joined profile, or an operation is blocked by uncertain Club attribution or stale data
- **THEN** allowed operations use the existing undo receipts and preserve histories and stamps
- **AND** blocked or stale operations leave profiles, stamps and histories unchanged and explain why

### Requirement: Gestures are shortcuts, focus is preserved, and effects follow reduced motion and preferences

Any gesture in Clientes SHALL be only a shortcut: an equivalent visible button or menu action with at least a 48 px target SHALL remain available and focus SHALL be manageable without the gesture. Dialogs, sheets and action controls SHALL return focus to their opener when closed. The interface SHALL reuse `themeStyle117` and `kitWeb`; sound and vibration SHALL stay independently off by default and respect stored preferences, and system reduced motion or stored `motion: reducido` SHALL disable movement, transforms and animations, allowing only opacity of 150 ms or less when needed for a state change. Missing or rejected sound or vibration APIs SHALL stay silent, undo and confirmation SHALL remain available, and effects SHALL not duplicate.

#### Scenario: Alternative path without gestures

- **WHEN** a florist uses only keyboard or buttons for a client row, sheet or dialog action
- **THEN** every action is reachable through the visible control and focus returns to the control that opened the surface

#### Scenario: Reduced motion and effect switches

- **WHEN** reduced motion is active by system or saved preference, or sound and vibration switches are off or unavailable
- **THEN** no motion animation runs, static state and undo/confirmation remain, and no sound or vibration is required to understand or complete the action

### Requirement: Client data stays private, scoped and verified on the real shell

Client data SHALL remain scoped to the current session, account and workshop. External or public views and monthly backups SHALL NOT expose private client data or portraits, and tests SHALL use only fictional data and fictional photos. The change SHALL preserve privacy assertions for external views, Club and retry behavior while adapting the Edge fixtures to the current shell, and SHALL prove the real flows end to end: client→quote, create/dedupe/join/split, stamps→redeem→undo, negative cases and 200 percent text.

#### Scenario: External views and fixtures keep private data out

- **WHEN** private client fixtures are rendered or an external view is opened
- **THEN** no private client values or real photos appear in external output and the privacy assertions pass

#### Scenario: Real end-to-end flows pass

- **WHEN** the end-to-end run uses the current shell, store and Worker validation path with fictional data
- **THEN** it covers client to quote, create/dedupe/join/split, stamps to redeem and undo, negative cases and 200 percent text without weakening existing coverage

### Requirement: Cotizar y Mis cotizaciones web v1.18

La Web del taller SHALL usar el HTML final v1.18 (P-134, D-064) como referencia visual y de comportamiento de Cotizar y Mis cotizaciones para F1 Desde cero, F2 Desde un ramo, F3 Por monto y F5 historial. En Cotizar SHALL mostrar `¿Cómo quieres cotizar hoy?` con los modos `Desde cero` (`Ramo a medida`), `Desde un ramo` (`Elige uno del catálogo`) y `Por monto` (`Según el presupuesto`), seguidos de `Mis cotizaciones` con sus filas recientes y `Ver todas`; en escritorio SHALL ofrecer además `Para cotizar rápido` con favoritos y ramos más vendidos. SHALL conservar la entrada a `Apartar pedido` desde el editor y la opción elegida al abrirla. SHALL aplicar papel/tablitas, foto instantánea con cinta, hojas cuadriculadas y sello de estado con la tipografía, radios, rejilla, temas Día y Noche, selección dorada y ausencia de píldoras del canon. Las etiquetas de margen SHALL ser etiquetas colgantes que muestran el precio que da cada margen. En Mis cotizaciones, `Mover a la papelera` SHALL ser una acción accesible de la fila y la recuperación SHALL vivir en la única Papelera de Más (F10, #648), sin un destino ni filtro paralelos. Los mínimos de 08 SHALL cumplirse a 360, 390 y 1280 px, al 200 %, con teclado, foco visible y movimiento reducido; toda captura de evidencia SHALL usar referencias sintéticas locales y no se SHALL adjuntar material privado ni real al repositorio.

#### Scenario: Inicio Cotizar en teléfono y escritorio

- **WHEN** la florista abre Cotizar en la Web v1.18 a 360, 390 o 1280 px en Día o Noche
- **THEN** ve el título, los tres modos en el orden del canon, `Mis cotizaciones` con recientes y `Ver todas`
- **AND** en escritorio ve además `Para cotizar rápido` con los ramos favoritos y los más vendidos
- **AND** no hay píldoras, desborde horizontal ni acciones menores a 48 px

#### Scenario: Revisión visual de una pantalla visible

- **WHEN** se revisa una pantalla nueva o cambiada de este port antes de cerrar el change
- **THEN** la evidencia contiene la tabla `Revisión visual` con las cuatro preguntas respondidas y la elección P-134 de Ignacio
- **AND** contiene capturas a 360, 390 y 1280 px de Día y Noche, al 100 % y al 200 %, con foco, teclado, movimiento reducido y datos ficticios locales
- **AND** las 30 referencias visuales ficticias de la propuesta sirven de comparación de diseño sin versionarse, y las diferencias con 08 o con v1.17 quedan registradas en la galería P-134 sin abrir variantes nuevas

#### Scenario: La Web se usa con texto al 200 % o movimiento reducido

- **WHEN** la florista amplía el texto al 200 % o activa movimiento reducido
- **THEN** los rótulos, importes, etiquetas de margen, sellos y hojas se leen completos sin cortes ni superposición
- **AND** se conservan las señales estáticas, las salvaguardas de Deshacer/confirmación, los objetivos de 48 px y el retorno de foco

### Requirement: Pantallas F13 del taller v1.18 con estados, temas y accesibilidad

La Web del taller SHALL portar Flores e insumos, la ficha de materia, «En el taller» y Compras al canon P-134 con los roles y tokens del kit v1.18 en día y noche, tipografía Caslon/Libre Franklin, rejilla de espaciado de 4 px, radios efectivos 10/14/18/24, margen de 20 px, objetivos táctiles de 48 px, sin píldoras en la web del taller y con contraste de texto >=4.5:1 e indicadores >=3:1. Las pantallas SHALL reflow sin corte ni desbordamiento horizontal a 360×800, 390×844 y 1280×850, al 200 % de texto, con teclado y foco visible, y con movimiento de 120/180/220/260 ms o reducido conservando señales estáticas. Las hojas y paneles SHALL nacer del control que los abre, cerrarse con Escape, volver y acción explícita, y devolver el foco al control de origen; los avisos breves SHALL ser anunciados y las acciones destructivas o que cambian dinero SHALL conservar confirmación o Deshacer.

#### Scenario: Recorrido F13 en teléfono de día y de noche
- **WHEN** la florista recorre Flores e insumos, la ficha, «En el taller» y Compras a 360×800 y 390×844 con tema de día y de noche
- **THEN** cada pantalla usa los roles, letras y medidas del canon, no hay desbordamiento horizontal ni texto cortado y los estados vacíos, de carga y de error se ven dibujados y explican qué hacer

#### Scenario: Texto al 200 % y teclado
- **WHEN** se recorre F13 a 360 px con el texto al 200 % y solo con teclado
- **THEN** todos los campos, botones y el foco son alcanzables y legibles, las hojas permiten desplazarse por dentro y el foco vuelve al control que las abrió al cerrar

#### Scenario: Movimiento reducido
- **WHEN** el sistema o la preferencia guardada pide movimiento reducido
- **THEN** los cambios de cubeta, avisos y transiciones se muestran sin animación pero conservan la palabra, el nivel y el aviso de faltante

#### Scenario: Sin conexión o rechazo en F13
- **WHEN** se guarda un material o un conteo sin conexión o el taller rechaza la escritura
- **THEN** la pantalla conserva lo escrito, explica la causa junto al dato y permite reintentar sin duplicar el cambio

### Requirement: Pantallas F14 del taller v1.18: Administrar ramos y receta de libreta

La Web del taller SHALL portar Administrar ramos, ficha y edición al canon P-134: tarjetas con la misma forma que Cotizar, buscador con acción «Por flor», segmento horizontal Todos/Favoritos/Por revisar, receta como hoja de libreta con el dibujo en el margen, tarjetas dibujadas de tamaño con precio y estado de venta, acciones bajo el tamaño elegido y «+ Tamaño» en la misma tarjeta, y panel «Añadir flores e insumos» lateral/derecho con agrupación por tipo, contador por toque y −/+. La pantalla SHALL cumplir los mínimos de 08 v2 (48 px, 20 px, contraste, 200 %, foco, día/noche, movimiento reducido) y SHALL conservar el estado del borrador, las recetas previas y las cotizaciones/pedidos ante error, rechazo, salida o cambio de tema.

#### Scenario: Recorrido F14 en teléfono y escritorio
- **WHEN** la florista abre Administrar ramos, edita un ramo, cambia un tamaño, añade flores y guarda a 360×800, 390×844 y 1280×850 en día y noche
- **THEN** las tarjetas, la libreta, las tarjetas de tamaño y el panel lateral usan el canon P-134, no hay desbordamiento horizontal y las acciones quedan junto al dato que mueven

#### Scenario: Panel de flores con foco y teclado
- **WHEN** la florista abre «Añadir flores e insumos» con teclado, busca, suma, corrige y pulsa Listo o Escape
- **THEN** el foco permanece dentro del panel mientras está abierto, el panel no se cierra al sumar, y al cerrar vuelve a «Añadir flores e insumos» resaltando los renglones añadidos

#### Scenario: Salir con cambios o error de foto
- **WHEN** la florista intenta salir con cambios sin guardar o falla la foto
- **THEN** se conserva el borrador, la confirmación de descarte nace del control de salida y devuelve el foco al cerrarlo o al seguir editando

#### Scenario: Acciones reversibles de tamaño
- **WHEN** la florista oculta un tamaño o quita una línea/tamaño permitido
- **THEN** la acción ofrece Deshacer en el aviso o en la confirmación de la casa, se anuncia al lector de pantalla y no se pierde la receta original al revertir

### Requirement: Flujos F11/F13/F14/F20 con tira, toques medidos y reversión

La Web del taller SHALL registrar en `docs/residencia/ux/10-flujos.md` y `product/app/src/flows/registry.ts` la tira de pasos y los toques medidos de F11 (catálogo/insumos), F13 (conteo y Compras), F14 (Administrar ramos) y F20 (Compras) antes de implementar las pantallas, incluyendo para cada paso la pantalla, la acción, su lugar (dato, hoja o pantalla) y el resultado. Toda acción nueva que borre, oculte o cambie el modo de descuento SHALL declarar si es reversible o pide confirmación, conservar Deshacer para lo reversible y mantener `npx vitest run src/flows` en verde; los toques publicados solo podrán provenir de recorridos automatizados reales, no estimados sin medir.

#### Scenario: Se revisa la tira antes de codificar
- **WHEN** se abre `10-flujos.md` y `flows/registry.ts` antes de implementar F13/F14
- **THEN** existen las filas de tira con pantalla, acción, lugar y resultado, los toques usual y largo están marcados como medidos en Edge y las acciones nuevas declaran su reversión

#### Scenario: Una acción reversible nueva
- **WHEN** se implementa ocultar un tamaño, guardar existencias o cambiar el modo de descuento
- **THEN** la prueba de flujos reconoce el verbo o la acción con su mecanismo de Deshacer/confirmación y falla si falta la reversión

#### Scenario: Los toques no coinciden con el prototipo
- **WHEN** el recorrido automatizado en Edge mide un número de toques distinto del objetivo de diseño
- **THEN** se corrige la tira o el flujo en el change y se registra el número real, sin declarar PASS con un número no medido

### Requirement: Apartar v1.18 con seis canales, calendario kraft y validación

El taller SHALL portar Apartar al canon v1.18 con clienta existente o nueva, seis canales visibles, calendario kraft, hora escrita en 24 horas, entrega en tienda o domicilio con zona y costo, receptor, dedicatoria/tarjeta, anticipo y validación completa. El calendario SHALL mostrar días bloqueados y conteo, conservar seis renglones estables y ofrecer una alternativa sin animación cuando el movimiento esté reducido. La hora SHALL ser opcional, aceptar formato de 24 horas dentro de 7:00–21:00 y avisar si ya hay entregas a esa hora. El costo de envío por zona SHALL sumarse al total y el anticipo SHALL calcularse sobre el total con envío. La clienta nueva SHALL usar el contrato de canales y teléfono de #645: teléfono obligatorio solo en WhatsApp o Teléfono y opcional en los demás canales; un número existente SHALL ofrecer su ficha sin fusionar automáticamente. Ante error, regreso, recarga o reintento SHALL conservarse lo escrito y mostrarse el error junto al dato, enfocando el primer campo inválido.

#### Scenario: Apartar con clienta existente o nueva

- **WHEN** la florista elige una clienta existente o crea una nueva con uno de los seis canales y completa día, hora, entrega, receptor, tarjeta y anticipo
- **THEN** Apartar conserva la identidad de la clienta, valida el teléfono según su canal y muestra el total con envío y el anticipo calculado
- **AND** un teléfono ya registrado ofrece abrir su ficha sin fusionar ni sobrescribir datos

#### Scenario: Calendario y hora inválidos

- **WHEN** la florista elige un día bloqueado, escribe una hora fuera de 7:00–21:00 o deja datos de domicilio incompletos
- **THEN** Apartar explica el problema junto al dato, enfoca el primer campo inválido y no crea el pedido
- **AND** lo ya escrito se conserva si vuelve, recarga o reintenta

#### Scenario: Anticipo y reglas reales

- **WHEN** la florista elige anticipo por porcentaje, pago total, otro importe o sin pago inicial
- **THEN** Apartar valida que el importe no sea negativo, no supere el total y no use una fecha futura
- **AND** si alguna regla de compra se sale, avisa y exige o registra el motivo según la regla existente sin impedir el apartado cuando corresponde

#### Scenario: Movimiento reducido

- **WHEN** el sistema o la preferencia guardada piden movimiento reducido
- **THEN** el calendario, la hora y las hojas conservan su información y funcionamiento sin animaciones dependientes de movimiento

### Requirement: Confirmación única de pedido y anticipo ante reintentos y fallos

Apartar SHALL confirmar un único pedido y, si corresponde, un único anticipo a través del Worker usando la operación idempotente existente. Un fallo de red, una respuesta perdida, un reintento, una recarga o dos sesiones SHALL conservar lo escrito y devolver el mismo pedido y folio canónicos sin duplicar pedido ni pago. La Agenda y el detalle SHALL mostrar un cambio solo después de la confirmación local y SHALL reconciliar fallos, rechazos y conflictos con un aviso accionable sin dejar una fila optimista falsa.

#### Scenario: Respuesta perdida y reintento

- **WHEN** la confirmación de Apartar llega al Worker pero la respuesta se pierde y la florista reintenta
- **THEN** se muestra el mismo pedido, folio y pago sin crear un segundo pedido ni duplicar el anticipo

#### Scenario: Fallo o rechazo del Worker

- **WHEN** el Worker rechaza la reserva por sesión, permiso, revisión o regla
- **THEN** Apartar conserva lo escrito, explica el motivo y permite corregir o reintentar sin mostrar el pedido como guardado

#### Scenario: Dos sesiones reservan la misma cotización

- **WHEN** dos dispositivos intentan convertir la misma cotización aceptada
- **THEN** solo uno crea el pedido y el otro muestra el pedido canónico con su folio, sin duplicar pagos

#### Scenario: Cambio en la Agenda tras confirmación

- **WHEN** una acción del pedido se guarda localmente o falla
- **THEN** la Agenda refleja el cambio solo tras la confirmación local y, si falla o hay conflicto, conserva el estado confirmado y muestra el aviso correspondiente

### Requirement: Agenda Corcho y estados v1.18 con atajos compatibles

La Agenda SHALL usar el estilo Corcho por omisión en teléfono y lista en ancho grande, con estados legibles por palabra y color/leyenda, calendario con conteo de pedidos, búsqueda, filtros y un menú accesible. Cada estado SHALL distinguirse sin depender solo del color: Apartado, Armando, Listo, En camino, Entregado y Cancelado. Los atajos actuales compatibles SHALL conservarse hasta la fase de gestos. La Agenda de pared, los gestos nuevos globales y el motor de gestos de F7 NO SHALL implementarse en este cambio.

#### Scenario: Abrir Agenda en teléfono y en ancho grande

- **WHEN** la florista abre Agenda a 360, 390 o 1280 px
- **THEN** en teléfono ve el estilo Corcho por omisión y en ancho grande la lista, con estados, hora, cliente, ramo y saldo legibles
- **AND** el calendario y el menú son accesibles por teclado y lector de pantalla

#### Scenario: Estados y filtros

- **WHEN** la florista revisa pedidos en distintos estados o busca por clienta, ramo, folio o fecha
- **THEN** cada estado muestra su palabra y su señal visual o leyenda, y la búsqueda y los filtros compatibles siguen funcionando

#### Scenario: Atajos compatibles y límite de F7

- **WHEN** la florista usa los atajos actuales compatibles de la Agenda
- **THEN** funcionan como antes
- **AND** no aparece una Agenda de pared ni gestos nuevos globales en este cambio

### Requirement: Comanda v1.18 con folio, cotización de lectura y cobro primero

El detalle del pedido SHALL presentarse como comanda v1.18 y conservar folio visible y copiable, estados, entrega editable, pagos append-only, movimientos, notas y receptor. «Ver cotización» SHALL abrir una copia de solo lectura que no permita editar, cobrar ni cambiar el pedido. Con saldo pendiente mayor que cero, la acción principal SHALL ser cobrar primero; entregar con saldo SHALL ser una acción secundaria explícita que avise el saldo y no se ejecute por omisión. Sin saldo, la acción principal SHALL ser el siguiente paso de preparación, ruta o entrega. Los pagos SHALL conservar su contrato de anulación y reversa con confirmación y auditoría.

#### Scenario: Abrir la comanda con saldo

- **WHEN** la florista abre un pedido activo con saldo pendiente
- **THEN** la comanda muestra folio copiable, estado, entrega, pagos, movimientos y saldo
- **AND** la acción principal es cobrar y entregar con saldo solo aparece como acción explícita con aviso

#### Scenario: Ver cotización en solo lectura

- **WHEN** la florista elige «Ver cotización» en la comanda
- **THEN** se muestra la cotización de origen en modo lectura sin acciones de edición, cobro ni cambio de estado

#### Scenario: Pedido pagado o cancelado

- **WHEN** el pedido ya no tiene saldo o está cancelado
- **THEN** la comanda no ofrece cobrar ni entregar según corresponda y conserva el historial y los movimientos visibles

### Requirement: Entrega con saldo explícita y receptor a domicilio

La entrega SHALL registrar la fecha y hora efectivas y quién recibe, sin fotos ni firmas. En un pedido a domicilio SHALL exigirse nombre y relación de quien recibe; en recolección por otra persona SHALL exigirse al menos el nombre. Entregar con saldo pendiente SHALL requerir una elección explícita de la florista, avisar el saldo y conservar el pago posterior como saldo pendiente; el sistema NO SHALL cobrar automáticamente ni marcar entregado por omisión. Si la entrega se registra por error, corregir el estado SHALL pedir motivo y conservar el historial append-only.

#### Scenario: Entrega a domicilio con receptor

- **WHEN** la florista marca entregado un pedido a domicilio
- **THEN** la aplicación exige fecha/hora válida, nombre y relación de quien recibe y guarda el evento de entrega
- **AND** no pide fotos ni firmas

#### Scenario: Entregar con saldo

- **WHEN** la florista elige entregar un pedido que aún tiene saldo
- **THEN** la aplicación muestra el saldo, pide confirmación explícita y, si confirma, registra la entrega dejando el saldo pendiente visible
- **AND** no registra ningún pago de forma automática

#### Scenario: Falta el receptor

- **WHEN** falta el nombre o la relación requerida para la entrega
- **THEN** la aplicación explica el dato faltante, enfoca el campo y no marca el pedido como entregado

### Requirement: Cancelación con crédito y reapertura reversible

Cancelar un pedido SHALL requerir elegir qué pasa con el anticipo (`credito`, `reembolso` o `ninguno`) y una nota, y SHALL conservar el pedido en Mis pedidos › Cancelados. Con crédito, el monto pagado SHALL quedar visible como saldo a favor de la clienta y reabrir NO SHALL cambiar los pagos. Con reembolso, reabrir SHALL reutilizar la reversa atómica y las guardas de #555, avisar el monto y devolver el pedido a «Falta anticipo» cuando corresponda. Reabrir SHALL estar reservado a administración, conservar el estado anterior y el historial, y rechazarse si los datos de entrega ya fueron retirados por privacidad o si el pedido es un reverso de mostrador no reabrible.

#### Scenario: Cancelar con crédito

- **WHEN** la florista cancela un pedido con pagos y elige crédito
- **THEN** el pedido sale de la Agenda activa y aparece en Mis pedidos › Cancelados con el monto a favor visible
- **AND** no se mueve dinero ni se borra el historial

#### Scenario: Reabrir un cancelado con crédito

- **WHEN** una administradora reabre un pedido cancelado con crédito
- **THEN** el pedido vuelve a su estado anterior y a la Agenda con sus pagos intactos y el saldo visible
- **AND** la confirmación nombra el crédito antes de escribir

#### Scenario: Reabrir un cancelado con reembolso

- **WHEN** una administradora reabre un pedido cancelado con reembolso
- **THEN** la confirmación nombra el monto devuelto y escribe la reversa de cada pago vigente en la misma operación atómica
- **AND** el pedido vuelve a «Falta anticipo» y pide un pago o motivo al confirmar después

#### Scenario: Sin permiso o sin datos de entrega

- **WHEN** una colaboradora intenta reabrir o el pedido ya no conserva datos de entrega por privacidad
- **THEN** no se reabre y la pantalla explica la causa

### Requirement: Mis pedidos v1.18 con archivo y cesto reversibles

Mis pedidos SHALL abrir en Entregados y ofrecer Archivados y Cancelados, con búsqueda por clienta, ramo o folio cuando haga falta, fila con foto o dibujo, sello, total y resta pendiente. Desde Mis pedidos SHALL poder archivarse un entregado, sacarse del archivo, reactivarse un cancelado y mandarse un pedido a la Papelera con «Deshacer». En la Agenda, el cesto sobre un pedido activo SHALL abrir Cancelar y no mandarlo a la Papelera; la caja sobre un entregado SHALL archivarlo. Archivar, sacar del archivo, mandar a la Papelera y recuperar SHALL conservar el original, folio, pagos e historial, y ofrecer reversión visible.

#### Scenario: Mis pedidos con sus tres listas

- **WHEN** la florista abre Mis pedidos
- **THEN** ve Entregados por omisión y puede cambiar a Archivados o Cancelados, con conteo, búsqueda y fila con foto, sello, total y resta cuando aplica

#### Scenario: Archivar y sacar del archivo

- **WHEN** la florista archiva un pedido entregado o lo saca del archivo
- **THEN** el pedido sale o vuelve a la lista correspondiente y la Agenda deja de mostrarlo o lo vuelve a mostrar
- **AND** la acción ofrece «Deshacer» y conserva folio, pagos e historial

#### Scenario: Cesto activo y caja de entregado

- **WHEN** la florista usa el cesto sobre un pedido activo o la caja sobre un pedido entregado
- **THEN** el cesto activo abre el flujo de Cancelar sin enviar el pedido a la Papelera
- **AND** la caja de entregado archiva el pedido de forma reversible

#### Scenario: Mandar a la Papelera con Deshacer

- **WHEN** la florista manda un pedido a la Papelera desde Mis pedidos
- **THEN** el pedido aparece en la Papelera y «Deshacer» lo devuelve a su lista original conservando todos sus datos

### Requirement: Una sola Papelera en Más sobre Bin555 y descarte #635

El taller SHALL tener una sola Papelera canónica en Más para pedidos, cotizaciones, clientas, ramos e insumos, construida sobre Bin555 y el escritor de descarte #635. La vista SHALL ofrecer filtros por tipo, búsqueda por nombre o folio, foto o dibujo y «Recuperar» o «Restaurar» según el tipo, con «Deshacer» cuando corresponda y guardas de administración. Los pedidos cancelados NO SHALL caer solos en la Papelera: viven en Mis pedidos › Cancelados, aunque los cancelados antiguos sigan siendo legibles y recuperables por compatibilidad. #647 es dueño del lado cotización/archivo y de su contrato compatible; #648 es dueño de la vista global y del lado de pedidos. NO SHALL existir una Papelera alternativa de cotizaciones ni una ruta paralela.

#### Scenario: Abrir la Papelera única

- **WHEN** la florista abre Papelera desde Más
- **THEN** ve una sola vista con los registros recuperables de pedidos, cotizaciones, clientas, ramos e insumos, sus filtros, búsqueda y acciones de recuperar o restaurar

#### Scenario: Cotizaciones y descarte #635

- **WHEN** una cotización descartada o archivada aparece en la Papelera
- **THEN** se muestra y recupera mediante el contrato compatible y el escritor de descarte #635 definidos por #647
- **AND** no se crea una segunda papelera ni se añaden campos nuevos incompatibles al registro `quote`

#### Scenario: Pedidos cancelados y antiguos

- **WHEN** la florista revisa un pedido cancelado nuevo o un cancelado antiguo
- **THEN** el cancelado nuevo vive en Mis pedidos › Cancelados y el antiguo sigue siendo legible y recuperable sin purga retroactiva

#### Scenario: Permisos de recuperación

- **WHEN** una colaboradora intenta recuperar un registro que no puede restaurar
- **THEN** la acción se rechaza con la explicación correspondiente y el registro permanece en la Papelera

### Requirement: Contrato compatible con lector v1.17 y aislamiento de #645/#647

El cambio SHALL conservar compatibilidad real con lectores y escritores v1.17: los registros existentes de `quote` y `order` SHALL seguir siendo legibles sin claves desconocidas y las marcas de archivo/Papelera de pedidos SHALL vivir en el contrato compatible acordado con #647, no en campos nuevos que rompan la lectura anterior. La implementación de archivo/Papelera de #648 SHALL esperar el contrato compatible de #647; la conexión de clienta nueva en Apartar SHALL reutilizar el contrato de canales/teléfono de #645. #648 NO SHALL cambiar el alcance, pantallas ni datos de Clientes/Club (#645) o Cotizar/Mis cotizaciones (#647), y SHALL prever un ensayo de integración conjunto antes de cerrar.

#### Scenario: Lector v1.17 lee registros después del cambio

- **WHEN** una versión v1.17 lee una cotización o un pedido guardado por la versión nueva
- **THEN** el registro sigue siendo válido y conserva folio, pagos, movimientos e historial
- **AND** no aparece un rechazo por clave desconocida

#### Scenario: Dependencia de integración con #647 y #645

- **WHEN** comienza la implementación de archivo/Papelera o de la clienta nueva de Apartar
- **THEN** existe el contrato compatible de #647 para cotizaciones/archivo y el contrato de canales/teléfono de #645
- **AND** las pruebas de integración cubren ambos cambios sin editarlos ni duplicar rutas

#### Scenario: Rollback conserva datos

- **WHEN** se revierte la UI y el contrato/guardas de esta fase
- **THEN** pedidos, pagos, folios, historial y registros guardados permanecen legibles en la versión anterior

### Requirement: Sin purga ni automatismos en este cambio

Este cambio NO SHALL añadir ni activar vaciado del cesto, borrado definitivo, archivo automático, limpieza periódica, retención nueva ni purga retroactiva. La retención de privacidad existente conserva su contrato sin ejecutar purgas nuevas por este cambio.

#### Scenario: No hay acciones de purga nuevas

- **WHEN** la florista revisa Mis pedidos, la Papelera y Ajustes
- **THEN** no encuentra vaciar cesto, borrar para siempre, limpieza automática ni programación de purga nuevas en este cambio
- **AND** ninguna acción de archivo, cesto o cancelación borra datos de forma automática

### Requirement: Portar Personas, Cuenta, Entrada, PIN y Ayuda al canon P-134

Las superficies web de Personas del taller, Mi cuenta, Bienvenida/entrada, PIN local y Ayuda SHALL seguir la estructura, jerarquía y comportamiento del HTML final v1.18 registrado como P-134, sin abrir variantes nuevas de diseño. Cada pantalla SHALL conservar los mínimos del protocolo 08: margen de 20 px, objetivos táctiles de 48 px, contraste por par, texto legible al 200 % sin cortes, navegación por teclado y retorno de foco al control de origen.

#### Scenario: Superficie visible en móvil y escritorio
- **WHEN** se abre una de las superficies portadas a 360, 390 y 1280 px en Día o Noche
- **THEN** el contenido cabe sin desborde horizontal, las acciones están junto al dato que mueven y los objetivos táctiles miden al menos 48 px.

#### Scenario: Texto ampliado y teclado
- **WHEN** el texto se lleva al 200 % y se recorre la pantalla con Tab, Enter, Espacio y Escape
- **THEN** ningún rótulo se corta, el foco es visible, la hoja o ventana se cierra y el foco vuelve al control que la abrió.

### Requirement: Personas del taller usa solicitudes y permisos reales

Personas del taller SHALL mostrarse solo a una administradora y SHALL cargar las solicitudes y personas reales del taller, agrupadas en Por aprobar, Con acceso y Sin acceso. El tablero SHALL permitir aprobar con los permisos elegidos, rechazar, guardar permisos, quitar acceso y devolver acceso mediante las operaciones reales de cuentas. SHALL mostrar el contador de solicitudes pendientes a administración y SHALL ocultar las acciones sobre la propia cuenta y sobre una administradora activa. Una colaboradora que llegue al destino SHALL ser llevada a Mi cuenta sin ver datos de otras personas. El servidor SHALL seguir siendo la autoridad de autorización.

#### Scenario: Administradora resuelve una solicitud
- **WHEN** una administradora aprueba una solicitud pendiente con los permisos elegidos
- **THEN** la persona pasa a Con acceso con esos permisos, el contador baja y la acción se confirma mediante el servidor.

#### Scenario: Colaboradora sin permiso de administración
- **WHEN** una colaboradora abre Personas del taller o intenta una operación de cuentas
- **THEN** la interfaz la lleva a Mi cuenta sin listar personas y el servidor rechaza cualquier operación no autorizada sin cambiar datos.

#### Scenario: Cuenta propia o administradora activa
- **WHEN** una administradora intenta cambiarse permisos, quitarse acceso o quitar a otra administradora activa
- **THEN** los controles no se ofrecen para esos casos y el servidor rechaza la operación; la última administradora permanece.

#### Scenario: Quitar y devolver acceso
- **WHEN** una administradora confirma quitar acceso a una persona y después la devuelve
- **THEN** la persona queda en Sin acceso conservando la posibilidad de volver durante 90 días, y al devolverla recupera su acceso con los permisos anteriores.

#### Scenario: Solicitud ya decidida o error de red
- **WHEN** otra sesión ya decidió la solicitud o la carga falla
- **THEN** la lista se recarga o conserva sin reenviar derechos viejos, se explica el resultado y se puede reintentar.

### Requirement: Mi cuenta muestra el gafete, datos vigentes y vuelve al origen

Mi cuenta SHALL mostrar un gafete del taller para una sesión vinculada y un pase de invitada cuando no hay cuenta. SHALL cargar el perfil vigente con foto o inicial, nombre, rol, correo o vista local, bio y, para colaboradora, Mis permisos. SHALL ofrecer Editar perfil, Cambiar de cuenta, Cerrar sesión, Cambiar contraseña y Borrar mi cuenta con sus confirmaciones y la separación entre cuenta y guardado. Un borrador válido de perfil SHALL guardarse y un fallo SHALL conservar lo escrito; la carga sin conexión o no disponible SHALL explicarse con reintento. Al cerrar Mi cuenta SHALL regresar a la pantalla de origen con su estado y foco.

#### Scenario: Abrir y volver desde distintos orígenes
- **WHEN** se abre Mi cuenta desde la cabecera, Más, Ajustes, Personas o Ayuda y se pulsa Volver
- **THEN** se regresa a esa misma pantalla, con su estado conservado y el foco en el control que la abrió.

#### Scenario: Perfil cargando o sin conexión
- **WHEN** el perfil todavía carga o no hay conexión
- **THEN** se muestra el estado correspondiente con reintento y nunca se afirma que no hay cuenta.

#### Scenario: Guardar perfil con datos inválidos o fallo
- **WHEN** el nombre está vacío o repetido, la bio excede el límite, la foto no es válida o el servicio falla
- **THEN** el error se muestra junto a su campo o acción, el borrador no se pierde y el perfil vigente no cambia.

#### Scenario: Invitada abre Mi cuenta
- **WHEN** una persona sin cuenta abre Mi cuenta
- **THEN** ve el pase de invitada y las acciones para iniciar sesión o crear cuenta, sin datos de una cuenta ajena.

#### Scenario: Cerrar sesión o borrar con trabajo pendiente
- **WHEN** hay cambios sin enviar y la florista elige Cerrar sesión o Borrar mi cuenta
- **THEN** la confirmación dice qué pasa con ese trabajo, Cancelar o Conservar mi cuenta no cambia nada y el servidor rechaza a la última administradora.

### Requirement: La entrada mantiene caminos separados y conserva el trabajo local

La Bienvenida SHALL presentar Iniciar sesión como acción principal, Crear cuenta debajo y Seguir sin cuenta al pie solo cuando la política y la preferencia del taller lo permitan. Acceso, alta con solicitud pendiente, recuperación de contraseña e invitada SHALL ser caminos con nombre propio y ninguno SHALL conceder acceso por sí solo. La entrada SHALL conservar los estados de cuenta bloqueada, revocada o que requiere actualización y la decisión explícita sobre trabajo hecho sin cuenta. No se generará una APK nueva.

#### Scenario: Invitada no permitida
- **WHEN** la política del taller no permite entrar sin cuenta
- **THEN** la Bienvenida no muestra Seguir sin cuenta y explica que se requiere iniciar sesión.

#### Scenario: Crear cuenta
- **WHEN** una persona envía una solicitud de cuenta válida
- **THEN** se informa que una administradora la revisará, no se abre el taller y no se muestra ningún dato del taller hasta la aprobación.

#### Scenario: Recuperar contraseña
- **WHEN** una persona pide recuperar acceso con su correo
- **THEN** se envía el enlace sin conceder acceso, se explica el resultado y Volver conserva el formulario limpio sin borrar datos del taller.

#### Scenario: Trabajo sin cuenta al entrar
- **WHEN** hay trabajo hecho sin cuenta y la persona intenta vincular una cuenta
- **THEN** se ofrece llevarlo a la cuenta, seguir sin cuenta o borrarlo solo tras confirmación, y nada se borra antes de elegir.

#### Scenario: Error de red o envío repetido
- **WHEN** el servicio falla o se intenta enviar dos veces el mismo formulario
- **THEN** el error queda junto al campo o acción, lo escrito se conserva y solo se envía una petición.

#### Scenario: Cuenta revocada o actualización requerida
- **WHEN** la cuenta vinculada requiere contraseña, fue revocada o la app necesita actualizarse
- **THEN** la entrada explica el motivo, conserva el trabajo pendiente y no muestra datos de la cuenta anterior.

### Requirement: El PIN local bloquea la entrada sin duplicar la configuración de #651

La superficie de desbloqueo del PIN local SHALL mostrar el teclado del canon P-134, los dígitos escritos, el error o espera y la acción Olvidé mi PIN. La configuración, activación, cambio y retiro del PIN SHALL pertenecer a #651 con una sola fuente de estado y almacén. El PIN SHALL bloquear la pantalla y el árbol accesible sin poder cerrarse, SHALL aplicar la espera creciente tras cinco intentos fallidos y SHALL persistirla al recargar. Olvidé mi PIN SHALL quitar el PIN y desbloquear solo si el cierre de sesión termina bien, sin borrar los datos del taller.

#### Scenario: Desbloquear con el teclado o el táctil
- **WHEN** el taller está bloqueado y se escribe el PIN correcto con teclado o botones
- **THEN** el taller se desbloquea y vuelve a la misma pantalla y foco previos.

#### Scenario: Intentos fallidos consecutivos
- **WHEN** se escriben cinco PIN incorrectos
- **THEN** se muestra la espera de 30 segundos, se duplica en tandas posteriores hasta 15 minutos y la espera persiste al recargar.

#### Scenario: Olvidé mi PIN con cierre fallido
- **WHEN** la florista confirma Olvidé mi PIN pero el cierre de sesión no termina bien
- **THEN** el PIN y los datos del taller se conservan y se explica el error.

#### Scenario: Olvidé mi PIN con cierre exitoso
- **WHEN** la florista confirma Olvidé mi PIN y el cierre de sesión termina bien
- **THEN** el PIN se quita, el taller se desbloquea sin borrar sus datos y no existe un segundo control de configuración del PIN en esta pantalla.

### Requirement: Ayuda ofrece diez temas, recorridos y diagnóstico

Ayuda y recorrido SHALL presentar los diez temas del canon P-134 como renglones que abren su respuesta, con un resumen breve y Leer la respuesta completa para mostrar el texto v1.17 sin perder información. SHALL conservar los valores reales del taller, los recorridos de Volver a ver, el diagnóstico Revisar que todo guarde bien y las pruebas sin cuenta solo para invitada autorizada. Volver desde Ayuda SHALL regresar al origen con su foco y los recorridos no SHALL modificar datos.

#### Scenario: Abrir un tema
- **WHEN** la florista elige uno de los diez temas
- **THEN** se abre su hoja o expansión con la respuesta breve y, cuando corresponde, Leer la respuesta completa muestra el texto extenso sin cortes.

#### Scenario: Diagnóstico correcto o con fallo
- **WHEN** la florista elige Revisar que todo guarde bien
- **THEN** se muestra el estado de revisión, Todo guarda bien si todo pasa y el detalle técnico de lo que falla si algo no guarda bien o hay error de red, con reintento.

#### Scenario: Pruebas sin cuenta en cuenta vinculada
- **WHEN** una cuenta vinculada abre Ayuda
- **THEN** las pruebas sin cuenta y el vaciado local no se ofrecen, y el resto de temas y el diagnóstico siguen disponibles.

#### Scenario: Volver a ver un recorrido
- **WHEN** la florista elige Recorrer el taller, Bienvenida o Cómo sale el precio
- **THEN** el recorrido se muestra, Volver regresa a Ayuda con el foco en el control de origen y no se modifica ningún dato.

### Requirement: First-run welcome

On the app without the workshop web flags, MACA SHALL open on a welcome with the brand the first time it runs on a device without a linked account. From there, the florist SHALL be able to sign in with her account in place, with a way to show the password and a way to request a new-password link, or to continue without an account on that device only. After the welcome, the app SHALL land on «Hoy» with a single tip that goes away when she dismisses it or starts a quote from «Hoy». The welcome SHALL be reachable again from Ajustes › Ayuda. A device that already has a linked account SHALL NOT see the welcome.

#### Scenario: First opening without an account

- **WHEN** MACA opens for the first time on a device without a linked account
- **THEN** the welcome shows before the tabs, with «Entrar con mi cuenta» and «Usar sin cuenta, solo en este teléfono».

#### Scenario: Forgotten password

- **WHEN** the florist taps «Olvidé mi contraseña» and «Enviarme el enlace» with an e-mail
- **THEN** the app answers with the same message whether or not the e-mail has an account, and nothing on the device changes.

#### Scenario: The welcome only once

- **WHEN** the florist has left the welcome and opens MACA again
- **THEN** the app opens on the tabs without the welcome, and the tip shows only until it is dismissed.

### Requirement: A reading width on wide screens

On a screen wider than 720 px, the app without the workshop web flags SHALL keep its content in a centered column of at most 720 px. Below 1024 px the tab bar SHALL stay at the bottom of that column. From 1024 px the four tabs SHALL leave the bottom and SHALL become a 168 px vertical rail to the left of the column, drawn before the screen so the keyboard reaches it first; the column SHALL keep at least 208 px on its left and 24 px on its right, and SHALL be centered from 1160 px. A phone at 360 px SHALL look as before.

#### Scenario: A computer at 1280 × 800

- **WHEN** the florist opens MACA in a 1280 × 800 browser window
- **THEN** the content measures 720 px and is centered on cream, and the four tabs stand one under the other to its left, each at least 48 px tall, at least 24 px from the column.

#### Scenario: A phone and a tablet keep the bar

- **WHEN** the florist opens MACA at 360 × 800 or at 768 px wide
- **THEN** the four tabs stay in one row at the bottom, as before.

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

### Requirement: Marco móvil, navegación, cabeceras y pie común v1.18

La Web del taller SHALL usar un solo marco común de P-134 para F15–F18 y el resto del shell: cabecera con título, volver, campana y cuenta según corresponda; navegación inferior en teléfono con los destinos vigentes Cotizar, Agenda, Clientes y Más; barra superior única desde el ancho de escritorio del canon; y pie de acción solo cuando la pantalla declare una acción principal o guardado. La navegación y el pie SHALL respetar `safe-area`, teclado abierto y texto o zoom al 200 %, sin cortar rótulos ni tapar contenido, con objetivo mínimo de 48 px, iconos, foco visible, destino seleccionado marcado una sola vez y alternativa de teclado a cualquier arrastre. A 200 % el dock SHALL refluir conservando siempre los cuatro destinos, sus iconos y el foco, sin ocultar destinos por ancho ni partir rótulos como Agenda o Clientes letra por letra: en 360 y 390 px pasa a rejilla 2×2 con el icono encima del rótulo y en escritorio mantiene los cuatro destinos en una fila si caben, sin desborde horizontal ni solapamientos. Cambiar de pantalla o pestaña SHALL conservar la guarda vigente de borrador y la dirección/retorno real; no SHALL existir una pestaña, ruta o control muerto. El shell y la navegación SHALL seguir disponibles en carga, vacío, error, sin red, sin permiso y sesión cambiada.

#### Scenario: Navegar en teléfono y escritorio

- **WHEN** la florista abre el taller a 360, 390 y 1280 px en Día y Noche
- **THEN** ve la cabecera, el destino actual marcado una sola vez y el pie o dock común según el ancho, con todos los rótulos completos y objetivos de al menos 48 px
- **AND** puede recorrer y activar los mismos destinos con teclado y lector de pantalla

#### Scenario: Texto al 200 % y movimiento reducido

- **WHEN** el texto o zoom llega al 200 % o el sistema/preferencia pide movimiento reducido
- **THEN** cabecera, contenido, pie y navegación refluyen sin desborde horizontal, sin palabras cortadas y sin animación de indicador o arrastre
- **AND** las acciones, el foco y la guarda de borrador siguen disponibles

#### Scenario: Dock al 200 % desde 360, 390 y escritorio

- **WHEN** la florista abre el taller al 200 % en 360, 390, 1024 o 1280 px en Día o Noche
- **THEN** el dock conserva Cotizar, Agenda, Clientes y Más con sus iconos, objetivos de al menos 48 px, foco visible y activación con teclado, y Agenda y Clientes no se parten en varias líneas
- **AND** en 360 y 390 px refluye a 2×2 con icono encima y `safe-area` inferior, y en escritorio mantiene los cuatro destinos en una fila sin desborde ni ocultar ninguno por ancho

#### Scenario: Error o pérdida de red dentro del marco

- **WHEN** una pantalla de F15–F18 no puede leer o guardar por error, falta de red o permiso
- **THEN** conserva el marco, la navegación y el retorno, explica el problema junto al dato y ofrece reintento o salida cuando aplica
- **AND** no deja una pantalla vacía ni un control que aparente éxito

### Requirement: Más en cuatro grupos con destinos reales y sin repetición

Más SHALL mostrar cuatro grupos en el orden y con los textos de P-134: Pedidos y cotizaciones (Mis cotizaciones, Mis pedidos cuando exista, Pagos por revisar, Avisos), El taller (Compras, Flores e insumos, Administrar ramos), Tu tienda y tus ventas (Mi página, Fechas y promociones, Ventas por temporada, Reglas y precios) y Tú y la app (Ajustes, Personas del taller solo para administración, Papelera cuando haya tipos recuperables y Ayuda y recorrido). Mi cuenta SHALL ser el gafete o acceso de cabecera y NO SHALL repetirse como fila. Preferencias, Reglas, Ayuda y Precios NO SHALL repetirse fuera de sus destinos únicos; Ajustes SHALL absorber Preferencias. Cada fila SHALL mostrar el dato o subtítulo real del canon, ocultar o explicar con causa lo que no tiene permiso o destino, y abrir exactamente ese destino. En teléfono SHALL verse en una columna de tarjetas de papel y desde escritorio en cuatro tarjetas en dos columnas.

#### Scenario: Abrir Más con permisos de administración

- **WHEN** una administradora abre Más con datos ficticios de cotizaciones, pedidos, personal y Papelera
- **THEN** ve los cuatro grupos en orden, Mi cuenta arriba y cada fila una sola vez
- **AND** Mis pedidos, Personas del taller y Papelera aparecen solo cuando existen datos o permiso, y cada fila abre su destino real

#### Scenario: Colaboradora sin permiso de catálogo o administración

- **WHEN** una colaboradora sin administración abre Más
- **THEN** no ve Personas del taller ni acciones reservadas, y una fila sin permiso explica la causa sin abrir una pantalla falsa
- **AND** ningún contador de solicitudes o Papelera se muestra fuera de su permiso

#### Scenario: Teléfono y escritorio

- **WHEN** Más se abre a 360, 390 y 1280 px en ambos temas y al 200 %
- **THEN** en teléfono los grupos se apilan en una columna y en escritorio forman cuatro tarjetas de papel en dos columnas
- **AND** todos los textos, datos y acciones caben sin cortes ni desborde

### Requirement: Ajustes único con personalización, temas, seis estilos de Agenda y cambio de post-it

Ajustes SHALL ser una sola pantalla con las secciones del canon para Cómo se ve, La Agenda, Sonido y movimiento, Compras, Seguimiento de pedidos, En este teléfono, Datos del taller solo administración, Limpieza del taller solo administración y Créditos de sonido plegados. Preferencias NO SHALL ser una pantalla o fila separada. La apariencia SHALL ofrecer exactamente tres opciones: Día, Noche y Sistema; Sistema SHALL seguir en vivo a `prefers-color-scheme` sin reescribir la elección guardada. La Agenda SHALL ofrecer exactamente seis estilos en una sola fila, con los nombres y dibujos exactos de P-134: **Corcho, Pizarra, Kraft, Libreta, Casillas y Foto**; **Corcho** SHALL ser el estilo por omisión aprobado cuando no hay elección o es inválida y una elección válida guardada SHALL conservarse. Cada opción SHALL mostrar su variante de teléfono en la misma muestra, con el mapeo **Corcho→Corcho, Pizarra→Pizarra, Kraft→Kraft, Libreta→Libreta, Casillas→Libreta y Foto→Libreta con foto grande**; el teléfono deriva su variante del mismo estilo guardado, sin segunda preferencia ni filas separadas de teléfono/escritorio. El cambio de estado del post-it SHALL ser una preferencia aparte de exactamente tres opciones: **Se arranca, Se colorea y Otro encima**; en **Pizarra** el cambio SHALL borrarse y reescribirse con gis. Esta preferencia NO SHALL ser una transición general de tema, navegación o pantalla y NO SHALL exponerse como selector de animación global. Tema, estilo, cambio de post-it, letra Normal/Grande y vista de insumos/ramos SHALL aplicarse al momento y conservarse al recargar, abrir otra pestaña y reabrir el taller, usando la API compatible de una sola fuente local de preferencias y su escritor real sin duplicar estado.

#### Scenario: Cambiar tema y estilo

- **WHEN** la florista elige Noche, después Sistema, después un estilo de Agenda distinto de Corcho y recarga la página
- **THEN** el tema efectivo cambia al momento, Sistema sigue al dispositivo, el estilo elegido se aplica a la presentación de la Agenda con su variante de teléfono derivada, y ambos se conservan tras recargar y en otra pestaña

#### Scenario: Seis estilos exactos en una fila, con Corcho por omisión

- **WHEN** la florista abre Ajustes › La Agenda sin preferencia de estilo, con valor inválido o con un estilo válido guardado
- **THEN** ve exactamente Corcho, Pizarra, Kraft, Libreta, Casillas y Foto en una sola fila, y sin valor válido la Agenda abre en Corcho mientras que un valor válido guardado se conserva
- **AND** Casillas y Foto se muestran en teléfono como Libreta, con foto grande en Foto, sin crear un séptimo estilo ni renombrar ninguno

#### Scenario: Cambio de post-it y pizarra con gis

- **WHEN** la florista elige Se arranca, Se colorea u Otro encima, o usa el estilo Pizarra cuando un post-it cambia de estado
- **THEN** la preferencia se guarda y se aplica solo al cambio de estado del post-it; en Pizarra se borra y reescribe con gis
- **AND** no cambia la transición del tema ni la navegación, y con movimiento reducido no hay animación de post-it

#### Scenario: Sistema cambia mientras la app está abierta

- **WHEN** la apariencia elegida es Sistema y el dispositivo cambia entre claro y oscuro
- **THEN** el tema efectivo cambia en vivo sin modificar la opción guardada
- **AND** los pares de contraste cumplen en ambos temas y al 200 % sin cortes

### Requirement: Sonido, vibración, movimiento reducido y PIN/sesión

Sonidos de florería y Vibración al tocar SHALL ser controles separados, apagados por omisión en Web y elegibles de forma independiente, conservando elecciones previas y alias. Cada efecto SHALL consultar ambos por separado y no activar el otro; sin soporte de vibración SHALL mostrarse la causa y no un control engañoso. «Probar una entrega» y «Escuchar los sonidos» SHALL ser vistas previas explícitas que solo reproducen al toque, sin modificar pedidos ni activar preferencias, con créditos existentes y sin dependencias nuevas. Movimiento reducido SHALL ser efectivo si lo pide el sistema o la preferencia guardada, aplicarse a todo el módulo y conservar señales estáticas, foco, Deshacer y confirmación. El PIN local y la sesión SHALL conservar las guardas existentes: PIN de 4 dígitos con confirmación al crear, confirmación al quitar, «Bloquear ahora» solo con PIN activo, bloqueo tras 15 minutos y «Olvidé mi PIN» que solo cierra sesión y quita el PIN si el cierre termina bien, conserva cambios sin enviar y no borra datos del taller. El PIN SHALL ser local del dispositivo y no heredarse al cambiar de cuenta o taller.

#### Scenario: Activar solo sonido o solo vibración

- **WHEN** la florista enciende Sonidos con Vibración apagada y completa una acción con sonido, o al contrario
- **THEN** solo se reproduce el efecto elegido; el otro permanece apagado y desactivarlo no cambia al primero
- **AND** recargar conserva ambas elecciones por separado

#### Scenario: Vista previa sin tocar datos

- **WHEN** la florista abre Probar una entrega o Escuchar los sonidos y toca una muestra
- **THEN** la muestra se reproduce o muestra su escena estática según movimiento reducido, sin crear ni cambiar pedidos y sin activar el ajuste de sonido o vibración
- **AND** al cerrar vuelve el foco al control que abrió

#### Scenario: PIN, bloqueo y PIN olvidado

- **WHEN** la florista activa el PIN, pulsa «Bloquear ahora» o pulsa «Olvidé mi PIN» y confirma
- **THEN** crear o quitar PIN pide confirmación; bloquear cubre el taller sin desmontarlo; y olvidar cierra sesión y quita el PIN solo si el cierre termina bien, conservando cambios sin enviar y sin borrar datos del taller
- **AND** el PIN no se sincroniza ni se reutiliza en otra cuenta o taller

### Requirement: Reglas y precios en libreta con guardas existentes

La pantalla Reglas y precios SHALL presentarse como libreta con las hojas Para apartar, Entregas, Precios de referencia y Datos de entrega, mostrando anticipo, días de anticipación, cuándo liquidan, turnos de entrega, zonas de envío, hora límite para cambiar turno, formas de nombrar y probar referencias/márgenes, y días para borrar domicilios. Los controles −/+ y los campos SHALL operar sobre los mismos valores, mínimos, máximos, pasos, validaciones, revisión protegida y permisos del formulario existente, actualizando el ejemplo y el dibujo sin crear reglas, fórmulas ni almacenes nuevos. Guardar SHALL conservar precios, fechas y campos que la libreta no edita; un error SHALL explicarse junto al dato y enfocar el primero sin perder el borrador; salir con cambios, descartar, acortar el plazo de retiro, conflicto de revisión, permiso insuficiente o cambio de sesión/taller SHALL conservar las guardas existentes y nunca aplicar cambios a otro taller. Los cambios SHALL aplicar a la siguiente operación y NO SHALL recalcular cotizaciones, pedidos ni documentos congelados.

#### Scenario: Editar y guardar reglas

- **WHEN** una administradora cambia anticipo, días, hora límite o referencias con −/+ y pulsa Guardar reglas con revisión vigente
- **THEN** se guardan los mismos campos existentes con sus validaciones y el ejemplo refleja los valores; precios y fechas no editados permanecen intactos
- **AND** un documento ya guardado mantiene sus importes y reglas congeladas

#### Scenario: Error, salida con cambios y revisión obsoleta

- **WHEN** un valor sale del rango, la florista intenta salir con cambios, o el servidor rechaza por revisión obsoleta o permiso
- **THEN** el error se muestra junto al campo o bajo la pantalla, se enfoca el primero inválido y el borrador se conserva
- **AND** no se escribe nada en otro taller ni se pisa el cambio vigente

#### Scenario: Plazo más corto y modo solo lectura

- **WHEN** se acorta el plazo de retiro de domicilios o una colaboradora sin permiso abre Reglas
- **THEN** acortar pide la confirmación existente con el plazo anterior y el nuevo; sin permiso se muestra lectura con la causa escrita y sin guardar

### Requirement: Avisos navegables con campana, grupos y retorno

Avisos SHALL mostrar la campana con conteo real y una animación/sonido único al entrar solo si hay avisos y el movimiento no es reducido; el pizarrón SHALL resumir solo grupos reales: Pedidos y apartados, Cobros, Cotizaciones, Fechas y recordatorios y Personas del taller. Cada fila SHALL mostrar imagen o dibujo, cuándo/estado, nombre, detalle, saldo cuando exista y descarte con nombre accesible; los filtros o grupos visibles SHALL operar sobre avisos reales sin conteos inventados. Tocar una fila SHALL abrir el destino real correspondiente conservando el origen, y volver SHALL regresar a Avisos con foco en la fila de origen; si el dato desaparece SHALL mostrarse estado vacío o error recuperable. El descarte y «Recuperar avisos descartados» SHALL conservar la guarda existente. La opción de avisos fuera de la app SHALL habilitarse solo con soporte y cuenta y, si no, explicar la causa. La bandeja SHALL seguir operativa en carga, vacío, error, sin red, sin permiso y cambios concurrentes.

#### Scenario: Abrir un aviso y volver

- **WHEN** la florista toca la campana o Más › Avisos y elige un aviso de pedido, cotización, cobro, fecha o persona
- **THEN** abre el dato real correspondiente una sola vez y volver la regresa a Avisos con el foco en esa fila de origen

#### Scenario: Aviso cuyo dato ya no existe o falla la lectura

- **WHEN** el pedido o registro del aviso fue eliminado, o la lectura falla sin red
- **THEN** Avisos explica qué pasó, conserva la navegación y ofrece volver o reintentar sin pantalla en blanco

#### Scenario: Descartar y recuperar

- **WHEN** la florista descarta un aviso y después elige recuperar avisos descartados
- **THEN** el descarte y la recuperación siguen la guarda existente y los conteos del pizarrón y la campana reflejan solo avisos vigentes

#### Scenario: Avisos fuera de la app no disponibles

- **WHEN** el taller está en Web o sin cuenta compatible
- **THEN** «Sí, avísame / Solo aquí» explica que no está disponible y no simula permiso, suscripción ni aviso push

### Requirement: Limpieza del taller con controles de administración y acciones manuales reversibles de la Papelera

Ajustes › Limpieza del taller SHALL mostrar el estado real y, con #648 integrado, habilitar controles únicamente a administración con sesión en línea; la purga automática de 30 días SHALL estar apagada por omisión y solo activarse tras confirmación explícita en línea, sin activación preseleccionada, presión ni cuenta regresiva, y el archivo automático de 7 días SHALL explicarse como reversible. Por la revisión de alcance P-134/#596, las acciones manuales «Vaciar» y «Borrar definitivo» de la Papelera única de #648 pertenecen al mismo contrato de limpieza y auditoría de #651 (no a una segunda Papelera): SHALL ofrecerse solo a administración en línea con confirmación explícita, selección efectiva visible y revalidada por el servidor, y «Deshacer» real con CAS antes de aplicar la baja irreversible; al vencer la ventana o confirmarse el cierre, la baja usa tombstones estándar. La pausa de despliegue, la incompatibilidad del contrato, la falta de red o la falta de permiso SHALL dejar la limpieza en lectura con causa visible y fallo cerrado, sin ejecutar archivo, purga ni baja manual ni mostrar controles destructivos engañosos. Offline o colaboradora NO SHALL ejecutar esas acciones. La limpieza NO SHALL confundirse con la retención de privacidad por `retentionRecipientDays` ni mostrar nombres, teléfonos, notas o importes en su auditoría visible.

#### Scenario: Limpieza con #648 integrado y administración en línea

- **WHEN** administración abre Ajustes › Limpieza del taller o la Papelera única con #648 integrado, sin pausa y con conexión
- **THEN** ve el estado real, la purga de 30 días apagada por omisión hasta confirmar en línea y el archivo de 7 días explicado como reversible, sin cuenta regresiva ni presión
- **AND** «Vaciar» y «Borrar definitivo» solo aparecen con permiso de administración en línea, confirmación explícita y selección efectiva; la Papelera, Reglas, Avisos y el resto de Ajustes siguen operativos

#### Scenario: Pausa, incompatibilidad o falta de permiso dejan lectura

- **WHEN** la limpieza está en pausa por despliegue, el contrato no está disponible o es incompatible, no hay red o quien mira no es administración
- **THEN** la pantalla muestra la causa en lectura, mantiene el fallo cerrado sin archivo, purga ni cierre irreversible y no ofrece controles destructivos engañosos
- **AND** la pausa no impide «Deshacer» pendiente, desactivar la política, consultar la proyección ni respaldar

#### Scenario: Acción manual con deshacer real

- **WHEN** una administradora en línea confirma «Borrar definitivo» o «Vaciar» y pulsa «Deshacer» antes de que venza la ventana
- **THEN** la operación pendiente se cancela con CAS y los elementos vuelven intactos a la Papelera; solo al vencer la ventana o confirmarse el cierre se aplica la baja irreversible con tombstone
- **AND** colaboradora, offline o selección obsoleta no pueden ejecutarla y la causa queda visible

### Requirement: Pantallas operativas en carga, vacío, error, sin red y sesión cambiada

Más, Ajustes, Reglas, Avisos y Limpieza del taller SHALL conservar su estructura y permitir navegación, lectura o reintento en carga, vacío, error, sin red, sin permiso y sesión o taller cambiados. La carga SHALL reservar el espacio sin saltos ni desplazar controles; el error SHALL ir junto al dato o bajo la acción y conservar el borrador; el estado sin permiso SHALL explicar la causa; y una mutación en curso SHALL bloquear solo su control sin inmovilizar la pantalla. Ninguna pantalla SHALL quedar en blanco o congelada, salvo la cubierta local de PIN.

#### Scenario: Abrir Ajustes o Reglas sin conexión

- **WHEN** la florista abre Ajustes, Reglas o Limpieza sin red o con error del servidor
- **THEN** la pantalla y la navegación siguen visibles, muestra el último estado conocido o el error, y deshabilita solo lo que necesita servidor con su causa y reintento
- **AND** el borrador de Reglas y las preferencias locales legibles no se pierden

#### Scenario: Sesión o taller cambian durante una edición

- **WHEN** cambia la cuenta o el taller mientras hay un borrador de Reglas o una confirmación de limpieza abierta
- **THEN** el borrador o confirmación se invalida para el nuevo ámbito, no se aplica ni se envía a otro taller, y la pantalla vuelve a un estado operativo explicando el cambio

### Requirement: Pagos por revisar v1.18 uses the cash-book presentation and draws its empty state

The v1.18 web «Pagos por revisar» SHALL use the cash-book presentation of the HTML final v1.18 (P-134, D-064), with its green book and clip, while keeping the title «Pagos por revisar», the pending count, and the review rows that name the reason, amount, client, folio, and date. With no pending payment, it SHALL show the drawn sealed receipt with «Todo cuadra», the explanation «No hay pagos por revisar. Si uno sale rechazado, duplicado o con la fecha equivocada, aparece aquí para que lo compruebes en el banco o en caja.», and «Volver» returning to the screen it came from. Opening a row SHALL keep the existing review sheet for confirming, voiding with confirmation, correcting the date, and opening the order.

#### Scenario: Pending payments appear on the cash book

- **WHEN** a florist with order permission opens «Pagos por revisar» with payments flagged as Rechazado, Duplicado, or Fecha incorrecta
- **THEN** the screen shows the v1.18 cash-book presentation, the pending count, and each row with its reason, amount, client, folio, and date
- **AND** opening a row shows the existing review sheet with its confirm, void, correct-date, and open-order actions

#### Scenario: No pending payments shows the drawn receipt

- **WHEN** there are no payments waiting for review
- **THEN** the screen shows the drawn receipt with «Todo cuadra», the explanation of which payments will appear there, and «Volver»
- **AND** «Volver» returns to Pedidos or Más according to the origin

### Requirement: Pagos por revisar v1.18 keeps loading, error, permission, stale, and recovery states visible

The v1.18 web «Pagos por revisar» SHALL keep loading, offline, error, missing-permission, stale-review, already-voided/already-corrected, and retry states next to the affected data without presenting a failure as an empty list. It SHALL preserve the confirmation and «Deshacer» path for a void or date correction, including the deferred intent and the actionable notice when the write did not reach the server. No state SHALL allow editing or deleting the original payment.

#### Scenario: Offline or server failure is not shown as empty

- **WHEN** the screen cannot load or the server returns an error while payments may be pending
- **THEN** it shows the error or offline state with a retry path and does not show «Todo cuadra» as if there were nothing to review

#### Scenario: Missing permission or stale review

- **WHEN** the account lacks order permission or another session changed the order/payment first
- **THEN** the screen explains the permission or conflict and leaves payments, balances, and review marks unchanged

#### Scenario: Undo and deferred recovery

- **WHEN** the florist voids a payment or corrects its date and the write is deferred with «Deshacer»
- **THEN** the notice keeps its recovery path and focus, and leaving the screen, firing pagehide, hiding the page, or the timer ending queues the write once
- **AND** if that write did not save, returning to Pedidos shows the existing actionable notice with «Anular ahora» or «Corregir ahora» and «Descartar»

### Requirement: Consulta pública de folio v1.18 follows the landing folio canon and shows only allowed states

The v1.18 public folio consultation SHALL follow the landing folio canon and the public landing theme of the HTML final v1.18, using v1.17 tracking as the functional complement where v1.18 does not redefine behavior. It SHALL keep the route `/seguimiento`, read the access code from the URL fragment, require both folio and code, and send them only in the request body. For a valid access it SHALL show the advance stages by modality, with «Pedido cancelado» as the only current step for a cancelled order and with no prior progress revealed; expired, turned-off, deleted, anonymized, or retention-closed orders SHALL close with the same not-found response and never reveal which reason applied.

#### Scenario: Open an active order through the access link

- **WHEN** someone opens a link carrying the current access code in the fragment and enters or carries the matching folio
- **THEN** the page shows the v1.18 public folio presentation with the order's stage, delivery modality, date, and shift when present
- **AND** the code is removed from the visible URL and kept only in the tab session bound to that normalized folio under the v1.18 key, leaving any raw v1.17 key untouched and never reused for another folio

#### Scenario: Cancelled or closed order

- **WHEN** a valid access points to a cancelled order
- **THEN** the page shows «Pedido cancelado» without showing how far the order had advanced
- **AND WHEN** the order is expired, turned off, deleted, anonymized, or past the retention period
- **THEN** the server and page answer with the same not-found result used for an unknown folio or wrong code

#### Scenario: Folio without a bound access code

- **WHEN** someone submits a folio that has no access code bound to it in the tab or fragment
- **THEN** the page stops locally before any tracking request, announces the concrete action of opening the workshop link, keeps the code lookup out of the public attempt limit, and does not guess another folio's code
- **AND** the server keeps the same uniform not-found response for attempted lookups that do arrive with a missing, wrong, or unknown code

### Requirement: Consulta pública v1.18 shows photos only for active opted-in orders and uses a local preview

The public folio page and the local «Ver como cliente» preview SHALL show a photo only when the order is active (`confirmado`, `en_produccion`, `listo`, or `en_camino` for delivery), the order's tracking opt-in is active, a photo key is explicitly chosen, and its source is still allowed (a shared quote photo with sharing active or the bouquet photo) and is not a reference or private photo. They SHALL NEVER show a photo for a pending order, including `pendiente_anticipo` («Aceptada · Falta apartar»), a cancelled order, a delivered/closed order, an expired or retention-closed order, an anonymized or deleted order, tracking off, no chosen key, a withdrawn or private source, or a reference photo. The same shared guard SHALL govern the photo boolean and photo response of both existing public endpoints and the local preview. The local preview SHALL be built locally with the same public projection and SHALL NOT call the public tracking or photo endpoints. Neither the public page nor the preview SHALL receive or render money, balance, address, contacts, client or recipient names, card message, notes, internal ids, capture instants, or reference photos.

#### Scenario: Active order with active opt-in and an allowed photo

- **WHEN** tracking is on for an active order and the chosen photo key is still an allowed non-reference source
- **THEN** the public answer marks that a photo exists, the photo endpoint serves only that photo, and the page shows it
- **AND** the local preview uses the locally available thumbnail without calling the public endpoints

#### Scenario: Non-active, pending, cancelled, closed, or expired order never shows a photo

- **WHEN** the order is pending (`pendiente_anticipo`, shown as «Aceptada · Falta apartar»), cancelled, delivered/closed, expired, anonymized, or deleted, even with a current access code and a chosen key from an allowed source
- **THEN** the public tracking answer reports no photo, the photo endpoint answers the same not-found response, and both the public page and the local preview show the foliage fallback

#### Scenario: Tracking off, no chosen photo, or disallowed private source

- **WHEN** tracking is off, no photo was chosen, the source sharing was turned off, the model is deleted, or the key is a reference or private photo
- **THEN** no photo is served or shown and the public page and local preview show the foliage fallback

#### Scenario: Private fields never reach the public surface

- **WHEN** the order contains fictional total, payments, address, recipient, phone, card message, notes, internal ids, or reference photos
- **THEN** none of those values appears in the public response, the public page, or the local preview

### Requirement: Landing entry reaches the public folio page without duplicating the app or weakening the code contract

The landing SHALL expose at least two entry links to `/seguimiento` (Cómo pedir and footer) without `.html`, token, or query. A Pages Function SHALL redirect `/seguimiento` in the same tab to the `/seguimiento` route already served by the Workshop Worker using the existing `PAGINA_API` configuration, keeping the URL fragment untouched so a shared `#acceso=` link keeps working and a generic entry performs no tracking API request until a code exists. If `PAGINA_API` is missing or invalid, SHALL serve an accessible static fallback (`landing/seguimiento.html`) that explains the need for both the folio and the workshop access link, with the existing return to «Cómo pedir» and WhatsApp contact, without a `meta` refresh or inline script that breaks CSP. The public screen SHALL show that same folio-plus-workshop-link requirement when opened without saved access or fragment code, with return/contact links, and SHALL never promise lookup by folio alone. A direct shared link carrying a valid fragment code SHALL open directly without extra steps or landing detour. #653 SHALL NOT modify `seguimiento.html`.

#### Scenario: Generic landing entry opens the public page

- **WHEN** someone uses the «Cómo pedir» or footer link on the landing without an access fragment
- **THEN** the browser follows the same-tab redirect to the Worker `/seguimiento` page with no token or query
- **AND** the page shows the folio-plus-workshop-link notice and sends no tracking API request, with no session required

#### Scenario: Shared link keeps the code contract

- **WHEN** the workshop link with `#acceso=` is opened directly
- **THEN** the public page uses the existing fragment/body contract without detour or extra steps, and the landing redirect preserves that fragment when it is used on `/seguimiento`

#### Scenario: Fallback without landing API configuration

- **WHEN** `PAGINA_API` is absent or invalid
- **THEN** the landing serves the accessible `seguimiento.html` fallback with folio-plus-link wording, «Volver a Cómo pedir» and WhatsApp, without inline scripts or meta refresh

### Requirement: Pagos por revisar and consulta pública v1.18 meet accessibility, themes, and reflow minimums

Both surfaces SHALL meet the minimums of the v1.18 design protocol: 48 px targets, visible focus, contrast per real background in Día and Noche, full labels and amounts at 200 % text/zoom in 360, 390, and 1280 px widths with 0 px horizontal overflow, and focus returning to the control that opened any sheet or dialog. Dialogs and sheets SHALL have accessible names. Reduced motion or the stored reduced-motion preference SHALL disable movement and transforms while preserving static state, confirmation, and undo; sound and vibration SHALL remain independent, off by default, and reuse the #651 preference and effect layer without creating another engine.

#### Scenario: Keyboard, zoom, and theme review

- **WHEN** the surfaces are used with keyboard only at 200 % in Día and Noche at 360, 390, and 1280 px
- **THEN** every action is reachable, labels and amounts are not clipped, horizontal overflow is 0 px, and focus returns to the opener after closing a sheet or dialog

#### Scenario: Reduced motion and disabled effects

- **WHEN** reduced motion is active by system or stored preference, or sound/vibration are off or unavailable
- **THEN** no motion, transform, sound, or vibration is required to understand or complete the action
- **AND** confirmation and «Deshacer» remain available

### Requirement: Agenda de pared semanal v1.18 y barra única de escritorio

La Web v1.18 SHALL usar una sola barra superior de escritorio desde 851 px, sin riel lateral ni barra inferior duplicada, y SHALL conservar la composición móvil por debajo de 851 px; Clientes SHALL reutilizar la lista y ficha lado a lado desde 1100 px ya entregada por #645. La Agenda SHALL mostrar la pared semanal cuando el ancho sea de al menos 1180 px y no haya búsqueda ni filtro activos; SHALL mostrar la lista ancha v1.18 de #648 entre 851 y 1179 px y siempre que haya búsqueda o filtro activos; y por debajo de 851 px SHALL conservar la Agenda de teléfono de #648 con el estilo derivado de #651. La pared SHALL disponer siete columnas de día consecutivas desde hoy o desde el día ancla, una columna `Atrasados` a la izquierda cuando el ancla sea hoy, el resumen de estados y `Por cobrar` de cada día, el estado de cada pedido con palabra y color, y controles visibles para `Semana anterior`, `Semana siguiente`, `Volver a hoy`, buscar, mostrar/filtrar, ir a una fecha y ayuda `?`. Cada post-it SHALL mostrar cliente, ramo y modalidad, hora o turno, estado, avance y saldo o `Pagado`, con foto o archivo cuando corresponda, sin mostrar cancelados, archivados ni pedidos en Papelera. Cambiar de semana SHALL avanzar o retroceder de siete en siete días sin escribir datos y sin ofrecer fechas anteriores a hoy; cambiar de semana, ancho, día o filtro SHALL conservar ancla, selección y foco válidos. La semana vacía SHALL conservar la pared y decir `Nada esta semana`; carga, error, reintento, sin permiso, bloqueado y sin red SHALL explicar el estado sin pintar filas optimistas falsas.

#### Scenario: Anchos de barra, lista, pared y Clientes

- **WHEN** la florista abre la Web del taller a 850, 851, 1099, 1100, 1179, 1180 y 1280 px
- **THEN** a 850 px ve el marco móvil; desde 851 px ve una sola barra superior sin navegación duplicada
- **AND** la Agenda muestra lista ancha entre 851 y 1179 px y pared semanal desde 1180 px sin búsqueda ni filtro
- **AND** Clientes muestra una columna por debajo de 1100 px y lista y ficha lado a lado desde 1100 px

#### Scenario: Búsqueda o filtro devuelve la lista y limpiar recupera la pared

- **WHEN** con ancho de 1280 px la florista escribe una búsqueda o activa un filtro de estado o fecha en la pared
- **THEN** la Agenda muestra la lista ancha de #648 que cruza todas las fechas
- **AND** al limpiar la búsqueda y el filtro vuelve la pared conservando el ancla, la selección y el foco válidos

#### Scenario: Navegar semanas sin escribir ni retroceder de hoy

- **WHEN** la florista usa `Semana siguiente`, `Semana anterior`, `Volver a hoy` o el gesto de borde o de hueco
- **THEN** la pared avanza o retrocede siete días sin escribir datos y el ancla queda en la nueva fecha
- **AND** nunca se muestra una semana anterior a hoy y `Volver a hoy` restaura el ancla y el foco
- **AND** al cruzar 1179/1180 px, cambiar de semana o cambiar la hora se conservan ancla, selección y foco válidos

#### Scenario: Pared vacía y estados de la pared

- **WHEN** la semana no tiene pedidos visibles o la lectura falla o no hay red
- **THEN** la pared vacía permanece con `Nada esta semana`, leyenda visible y ayuda disponible
- **AND** un error o falta de red conserva el último estado confirmado, explica qué pasó y ofrece reintento sin fila optimista falsa

### Requirement: Seis estilos de Agenda v1.18, cambio de post-it y movimiento reducido

La pared y la Agenda Web SHALL consumir la única fuente de preferencias de #651 (`workshopStyle118` sobre `PREFERENCES_KEY`/`prefs117` y sus atributos de estilo), sin crear un segundo almacén, clave o selector paralelo. Los estilos SHALL ser exactamente **Corcho, Pizarra, Kraft, Libreta, Casillas y Foto**, con Corcho por omisión cuando no hay elección o es inválida y conservando una elección válida guardada; la variante de teléfono SHALL derivarse del mismo estilo elegido según el mapeo de #651. El cambio de estado del post-it SHALL ser una preferencia separada de exactamente **Se arranca, Se colorea y Otro encima**; en **Pizarra** el cambio SHALL borrarse y reescribirse con gis, y en los demás estilos SHALL aplicarse la mecánica visual de su papel sin inventar animaciones ajenas al canon. Tema, estilo y cambio de post-it SHALL aplicarse al momento y conservarse al recargar o abrir otra pestaña. Con movimiento reducido por sistema o preferencia guardada, la pared SHALL conservar señales estáticas, texto, foco, Deshacer y confirmación, sin transformaciones, rotaciones, escalas ni animaciones de post-it. Todos los estilos SHALL cumplir contraste, 48 px y texto al 200 % sin cortes ni desborde horizontal en Día y Noche.

#### Scenario: Estilos y persistencia en la pared

- **WHEN** la florista elige Corcho, Pizarra, Kraft, Libreta, Casillas o Foto en Ajustes y recarga la Agenda a 1280 px
- **THEN** la pared usa el estilo elegido con sus tokens Día/Noche, sin píldoras y con el mismo contenido, estados y acciones
- **AND** Corcho se aplica por omisión o con valor inválido, una elección válida se conserva y el teléfono deriva su variante del mismo estilo

#### Scenario: Cambio de post-it y Pizarra con gis

- **WHEN** un post-it cambia de estado con la preferencia Se arranca, Se colorea u Otro encima, o en el estilo Pizarra
- **THEN** en Corcho/Kraft/Libreta/Casillas/Foto se aplica la mecánica visual de su papel y en Pizarra se borra y reescribe con gis
- **AND** la preferencia no cambia transiciones de tema ni de navegación y se conserva tras recargar o en otra pestaña

#### Scenario: Movimiento reducido en la pared

- **WHEN** el sistema pide movimiento reducido o la preferencia guardada lo activa y un pedido cambia de estado, entrega o semana
- **THEN** no se ejecutan transformaciones, rotaciones, escalas ni animaciones de post-it o desplazamiento
- **AND** el estado final, las señales estáticas, el foco, Deshacer y la confirmación siguen disponibles

### Requirement: Acciones reales de la pared, menú visible y teclado equivalente a todo gesto

La pared SHALL ofrecer por controles visibles y menú accesible `Abrir`, `Avanzar`, `Cambiar entrega`, `Cancelar` sobre pedido activo y `Archivar` sobre pedido entregado, además de los controles de navegación semanal y búsqueda/filtro. Ningún gesto SHALL ser la única vía: arrastrar, soltar en cesto o caja, desplazar la pared o cambiar de semana en el borde SHALL tener equivalente visible y operable con teclado. El cesto sobre un pedido activo SHALL abrir el flujo existente de Cancelar y nunca mandar el pedido a la Papelera; la caja sobre un entregado SHALL archivar de forma reversible y nunca borrar el pedido; toda acción de pared SHALL conservar el pedido, su folio, pagos e historial y SHALL NOT borrar ni editar movimientos de dinero. Cambiar entrega SHALL usar las guardas de reglas, estado, revisión, permiso y sesión existentes y ofrecer `Deshacer`; avanzar SHALL usar el siguiente paso real y abrir los flujos de cobro o entrega cuando correspondan, sin cobrar ni entregar automáticamente. El menú, las hojas y las ventanas SHALL abrirse desde su control, cerrarse con Escape o su acción obvia y devolver foco; los gestos SHALL cancelarse sin escritura y no SHALL disparar clic al soltar. Con teclado, foco, lector, 200 % y movimiento reducido, las acciones y los estados SHALL seguir completos y alcanzables con objetivos de 48 px y anuncios accesibles del resultado.

#### Scenario: Recorrido completo solo con teclado y menú visible

- **WHEN** la florista usa solo teclado en la pared a 1280 px
- **THEN** alcanza y activa con foco visible `Abrir`, `Avanzar`, `Cambiar entrega`, `Cancelar` o `Archivar` desde el menú visible y los controles de semana
- **AND** al cerrar el menú o una hoja el foco vuelve al control que lo abrió y el orden de tabulación es lógico

#### Scenario: Arrastre cancelado o con error no escribe ni deja estado falso

- **WHEN** la florista arrastra un post-it y cancela con Escape, `pointercancel`, sale de un destino inválido o la escritura falla por revisión, permiso, sesión o regla
- **THEN** no se escribe ni se anuncia el cambio como guardado, la tarjeta vuelve a su día y se muestra el motivo o la reconciliación correspondiente
- **AND** soltar no dispara un clic sintomático que abra el pedido

#### Scenario: Cesto activo, caja de entregado y dinero intacto

- **WHEN** la florista suelta un pedido activo en el cesto o elige Cancelar, y un pedido entregado en la caja o elige Archivar
- **THEN** el cesto abre el flujo existente de Cancelar sin mandar el pedido a la Papelera y la caja archiva de forma reversible con Deshacer o restauración
- **AND** folio, pagos, saldo e historial se conservan y ninguna acción de pared borra o edita un movimiento de dinero

#### Scenario: Reflujo, estilos y foco al 200 %

- **WHEN** la florista usa la pared a 1280 px al 200 % de texto o zoom, o cambia entre los seis estilos y Día/Noche
- **THEN** no hay desborde horizontal ni cortes, los controles mantienen al menos 48 px y una sola barra superior
- **AND** el foco y la selección válidos se conservan al redimensionar, cambiar de estilo o de semana

### Requirement: Ayuda flotante y estados de la pared sin tapar el tablero

La pared SHALL ofrecer el botón `?` con nombre accesible `Cómo se usa el tablero` que abre una nota flotante con la explicación breve de arrastrar a otro día, usar el cesto/caja y cambiar de semana; la nota no SHALL empujar el tablero ni tapar acciones y SHALL cerrarse con `Entendido`, Escape o clic fuera devolviendo foco al `?`. La leyenda de estados SHALL estar visible aun en semana vacía y SHALL poder filtrar por estado sin depender solo del color. Los avisos de `Deshacer`, error y conflicto SHALL ser alcanzables con teclado y no tapar la acción principal.

#### Scenario: Abrir y cerrar la ayuda de la pared

- **WHEN** la florista pulsa `?` o `Cómo se usa el tablero` y luego `Entendido` o Escape
- **THEN** la nota explica las acciones y el tablero no se desplaza ni queda tapado
- **AND** el foco vuelve al botón `?`

#### Scenario: Leyenda y filtro por estado

- **WHEN** la florista usa la leyenda de estados en una semana con o sin pedidos
- **THEN** cada estado se distingue por palabra y color y el filtro muestra solo los pedidos correspondientes en la lista
- **AND** cancelar el filtro devuelve la pared y el foco a un control válido

### Requirement: Workshop dates and promotions use the v1.18 almanac, lists, and short sheets

The workshop SHALL present Fechas y promociones in the v1.18 order and visual language: a twelve-month almanac strip with marks and an accessible legend for días sin envío, fechas fuertes, promociones and próximas fechas especiales; then Fechas especiales, Días sin envío, Fechas fuertes and Promociones. Fechas especiales SHALL appear as calendar sheets with a bell switch, a master switch, a summary of how many dates notify, the next six dates with an option to show all, and add/edit sheets. Fechas fuertes SHALL appear as ribbons and Promociones as kraft tags with their discount seal. New peaks and promotions SHALL offer live previews, quick date presets or 10/15/20/25 percent shortcuts, and the existing limits and date/range/percentage validations. The screen SHALL keep the existing two-phone questions placed with their section or row, loading/error/read-only states, the existing delivery warning for closed days, collection still available, and voluntary promotion use in quoting without changing budget search. All actions SHALL remain reachable by visible controls with keyboard and focus return; long press (500 ms), right click, the ContextMenu key or Shift+F10 SHALL be shortcuts that open the same action sheet or anchored popover, never the only route. The screen SHALL use the existing `Dates547` model, `saveDates547` writer, `datesChange117` guard and `offerDates117` reader without changing the canonical `dates117`/`noDeliveryDates` JSON. Factory-annual-date removal SHALL be stored in the versioned lateral `calendarMeta118/global` record described in the data-model requirement, with the same `quitaEspecial` flow: hide from lists/reminders/editing, show «Quitaste …» with `Deshacer`, and restore the exact previous slot/state when undone. Dated rules—closed days, peaks, promotions, annual dates and their removal/restoration—SHALL be non-retroactive: they affect future evaluation, reminders and offers only and SHALL NOT rewrite existing orders, promised delivery slots, past occurrences, saved quotes or discounts already applied.

#### Scenario: Almanac strip and legend show the next twelve months

- **WHEN** a florist opens Fechas y promociones with upcoming closed days, peaks, promotions and annual dates
- **THEN** the strip shows twelve months starting with the current one, marks each month with the counts and symbols of each type, highlights the current month and exposes a textual summary for assistive technology
- **AND** the legend names each mark without relying on color alone

#### Scenario: New peak and new promotion sheets show a live preview

- **WHEN** the florist opens Añadir fecha fuerte or Añadir promoción
- **THEN** the ribbon or kraft tag updates with the name, date range and discount as the florist types
- **AND** the peak sheet offers the forever-date shortcuts and the promotion sheet offers 10, 15, 20 and 25 percent shortcuts
- **AND** invalid names, reversed ranges, dates outside the calendar or a discount outside 0–100 exclusive are refused with the existing messages and no write

#### Scenario: Long press or context menu opens the same actions as visible controls

- **WHEN** the florist uses long press, right click, ContextMenu or Shift+F10 on a date, closed day, peak or promotion
- **THEN** a bottom sheet opens on a phone or an anchored popover on a fine pointer, with the same actions available through a visible focusable control
- **AND** closing it with Escape, cancel or outside click returns focus to the row that opened it

#### Scenario: Removal and repeat next year are reversible

- **WHEN** the florist confirms Quitar or Repetir el próximo año
- **THEN** the removed entry disappears or the copied peak/promotion appears with its date moved one year forward and no duplicate name/date
- **AND** Deshacer restores the exact previous list while the calendar revision is unchanged, and a changed revision explains stale data instead of overwriting it

#### Scenario: Factory annual date is removed reversibly like any special date

- **WHEN** the florist removes a factory annual date and later chooses Deshacer
- **THEN** only its stable id is added to the lateral `calendarMeta118/global.removedAnnual`; canonical `dates117` keeps all eight fixed entries unchanged
- **AND** the date disappears from lists, reminders and editing while the mark exists, and Deshacer clears the mark and restores its previous name, day, lead time and notification state
- **AND** existing orders, promised slots, past occurrences, saved quotes and applied discounts remain untouched by the removal or undo

#### Scenario: Unauthorized or invalid calendar changes write nothing

- **WHEN** a session lacks `catalogo`, a list is full, the calendar revision is stale, or the server rejects the calendar
- **THEN** the screen explains the cause, keeps the current calendar and any input, and performs no partial write
- **AND** a promotion offered in quoting remains limited to valid current promotions and is still applied only when the florist chooses it

### Requirement: Season sales use the v1.18 read-only presentation with charts and period shortcuts

The workshop SHALL show Ventas por temporada as a read-only v1.18 screen: period shortcuts for 7, 30 and 90 days plus custom Desde/Hasta dates, opening on the last 30 inclusive days; a kraft summary with Total acordado, order count, average, Cobrado, Por cobrar, percentage collected and ten drawn banknotes reflecting the collected percentage; a drawn chart of what came in per day (when the range is 10 days or fewer) or per week starting Monday, split between collected and outstanding; and a Ramos más pedidos ranking with a top-five plus Otros chart and list. The screen SHALL reuse `readSales117` and `sales117`/`salesRows117` with the current session snapshot check and SHALL NOT write any record or persist the report. Each chart SHALL include an accessible text/table alternative, use the Day/Night tokens, reflow at 200 percent without horizontal overflow and avoid motion when reduced motion is active. Loading, empty, invalid range, error and revoked-session states SHALL be distinct and SHALL never show stale results for another workshop or session.

#### Scenario: Open with thirty days and switch periods

- **WHEN** a florist opens Ventas por temporada and chooses 7, 30 or 90 days or custom dates
- **THEN** the date fields update to the inclusive range from `startSales117(today, 7|30|90)` or the chosen dates
- **AND** the summary, banknotes and charts recalculate from the same read rows without writing anything

#### Scenario: Summary shows existing figures and ten banknotes

- **WHEN** the selected range has matching non-cancelled, non-practice orders
- **THEN** Total acordado, count, average, Cobrado, Por cobrar and percentage match `sales117`
- **AND** the ten banknote illustration exposes an accessible label with the same rounded percentage and filled count, and the summary shows the same percentage in text

#### Scenario: Charts bucket by delivery date and rank bouquets separately

- **WHEN** the selected range is ten days or fewer or more than ten days
- **THEN** the first chart buckets each order by its delivery day or by the Monday of its delivery week respectively, summing current collected and outstanding amounts for those orders
- **AND** the second chart ranks bouquets by item count then amount, shows at most five and groups the rest as Otros, excluding shipping and extra details, with an accessible table for both charts

#### Scenario: Empty, invalid, failed or revoked states

- **WHEN** dates are reversed or invalid, no orders match, the read fails, or the session is revoked while loading
- **THEN** the screen shows the corresponding message, keeps no stale workshop figures and offers only a safe retry/back path
- **AND** no order, payment or report is written

### Requirement: Mi página presents five sections with synchronized local preview

Mi página SHALL use the v1.18 presentation for its five sections—Ramos y precios, Vitrina 3D, Fotos de Nosotras, Reseñas and Blog y redes—with a start summary «Así se ve hoy» showing visible bouquets, how many show a price and the bouquet that opens the page. It SHALL keep the local preview built from safe HTML in a sandboxed iframe without scripts and with no referrer. From 851 px wide, the preview SHALL remain on the right in the start and every section while the left column changes to the active section's content and scroll position; the entrance/return transition SHALL be disabled under reduced motion. On narrower screens each section SHALL show a small preview before its rows that can be collapsed, remembering that local UI choice without writing workshop data. The preview SHALL reflect unsaved drafts of text, visibility, prices, photos and reviews, and SHALL never include costs, recipes, materials, client data, private notes, private recortes/design captures, hidden review metadata or keys not in the public projection.

#### Scenario: Desktop preview stays in place across sections

- **WHEN** a florist opens Mi página and moves between the five sections at 851 px or wider
- **THEN** the phone preview stays in the right column and shows the active section and its corresponding area while the left content updates
- **AND** with reduced motion the content changes without slide or transform animation

#### Scenario: Mobile preview is collapsible per section

- **WHEN** a florist opens a section on a narrower screen
- **THEN** a small preview appears before the section rows and can be collapsed and expanded with an accessible name and 48 px target
- **AND** the collapse state is remembered only for that browser session

#### Scenario: Unsaved edits appear only in the local preview

- **WHEN** the florist edits a name, visibility, price choice, photo or review without saving
- **THEN** the local preview reflects the draft change using escaped text and local object URLs
- **AND** the saved public response and stored records remain unchanged until a successful save

#### Scenario: Existing entry and return paths continue

- **WHEN** Mi página is opened from the menu or from a bouquet record
- **THEN** the bouquet record still opens its corresponding Ramos y precios edit context and going back returns to the origin through the navigation delivered by #651/#648

### Requirement: Precios «Desde» uses three cards and reviewed cost freshness

Ramos y precios SHALL replace the v1.17 price buttons with three illustrated options: Sin precios, Todos con «desde» and Solo algunos, mapped to the existing `off`, `all` and `some` modes, with an example of a visible bouquet showing its name and «sin precio», «desde $X» or «precio por revisar», and the existing status/selection behavior. A cost SHALL count as reviewed only when `costChecked117` is valid, not in the future, not older than 72 hours and not older than a later cost change; the same 72-hour rule already shown for materials SHALL be shared. When visible bouquets selected for price have unreviewed or expired costs, the screen SHALL show a warning naming up to three and the count of the rest, with «Ya revisé los costos de hoy» and «Ver Flores e insumos». Reviewing costs SHALL update only `costChecked117` on the relevant materials through the existing material writer with permission and revision checks, so prices become eligible without inventing prices or costs. No cost value SHALL appear in the public response or local preview.

#### Scenario: Choose one of the three price modes

- **WHEN** the florist selects Sin precios, Todos con «desde» or Solo algunos
- **THEN** the existing `prices` mode and coherent `priceDecision` generation are saved through `pageStore117`
- **AND** the public response publishes only authorized prices for visible, eligible bouquets

#### Scenario: Cost review expires after seventy-two hours

- **WHEN** a material used by a visible bouquet has no review, a future review, a review older than 72 hours, or a later cost change
- **THEN** its price is paused and the warning explains it with the existing 72-hour rule
- **AND** in Todos mode any paused visible bouquet pauses all prices; in Solo algunos mode only the affected selection stays unpublished

#### Scenario: Mark today's cost review

- **WHEN** the florist taps «Ya revisé los costos de hoy»
- **THEN** only the relevant materials' `costChecked117` is set to the current instant with the real material writer and `catalogo` permission
- **AND** the price state refreshes without changing package/season prices, stock, rules or page settings
- **AND** a stale or unauthorized write changes nothing and explains why

#### Scenario: No visible bouquets or no permission

- **WHEN** no bouquet is visible or the session cannot edit catalogue
- **THEN** the three price cards and review action are disabled or read-only with an explanation and no write is attempted

### Requirement: Reviews use a featured polaroid, polaroid deck, and reversible visibility

Reseñas SHALL present the visible featured review at the top as a polaroid with its channel, quote, order context, background and accessible image description, followed by a deck of the other visible reviews and an Agregar reseña action. Below, hidden reviews SHALL be listed under «Guardadas · no se ven» with «Volver a poner». The editor SHALL capture channel (WhatsApp, Instagram or Facebook), the review quote (260 characters max), the order context/tag (40 max), the optional background and the featured switch; it SHALL keep an accessible image description and validate the existing image key and text limits. Canonical `page117.reviews` SHALL keep only `id`, `key`, `alt` and `visible`; channel, quote, tag, background and featured selection SHALL be saved only in the versioned lateral `pageMeta118/global` record tied to the canonical review `id`+`key`, as defined in the data-model requirement. A star on another visible polaroid or the editor switch SHALL choose exactly one featured review from canonical visible reviews, with first-visible fallback when it is hidden or removed; a hidden or removed review, its metadata and its featured id SHALL never appear in the public response. Quitar SHALL hide while keeping the item with restore, and Borrar reseña SHALL remove with Deshacer. Edits SHALL use `pageStore117` rebase/conflict rules and lateral coordination so another phone's canonical or lateral changes are not overwritten silently.

#### Scenario: Featured review and deck render from saved reviews

- **WHEN** the florist opens Reseñas with visible stored reviews and a featured selection
- **THEN** the chosen featured review appears above the deck and the other visible reviews appear as polaroids in their stored order
- **AND** hidden reviews are absent from the deck and listed under Guardadas · no se ven with Volver a poner

#### Scenario: Add or edit review metadata

- **WHEN** the florist adds or edits a review with a source, quote, tag, optional background and image
- **THEN** canonical `page117` keeps only the legacy `id/key/alt/visible` review fields and the lateral `pageMeta118/global` stores the optional v1.18 metadata; the accessible description remains non-empty
- **AND** quote over 260 characters, tag over 40, invalid source/background or missing/invalid image is refused with the error beside the save action and keeps the draft

#### Scenario: Change the featured review

- **WHEN** the florist taps the star on another visible review or toggles the featured switch in the editor
- **THEN** exactly that review becomes featured and the previous one moves into the deck
- **AND** if the featured review is hidden or removed, public readers ignore its metadata/featured id and use the first visible review or none without invalidating the rest

#### Scenario: Hide, restore, remove and undo

- **WHEN** the florist hides a review, later chooses Volver a poner, or removes it with Borrar reseña
- **THEN** hiding and removing exclude it from the public response while keeping it stored when applicable
- **AND** Volver a poner restores visibility and Borrar reseña offers Deshacer that restores the review and previous featured selection while the revision is unchanged

#### Scenario: Concurrent review edits are not overwritten

- **WHEN** another phone changed the same review or featured selection before this save
- **THEN** the screen shows both values or asks which to keep, preserves the draft when possible and saves only after an explicit choice

### Requirement: Mi página saves photos and visibility safely and accessibly

Saving a photo or visibility change in Mi página SHALL use the existing `privatePhotos117` staging, `keepImage` validation and `pageStore117` writer, keeping canonical `page117`/`pagePosts117` unchanged in shape and saving any review metadata only through the lateral `pageMeta118/global` contract. A chosen photo SHALL remain a local draft until Guardar cambios; cancelling, invalid type/size or a failed save SHALL leave the stored records and public response unchanged and preserve the draft for retry. A successful save SHALL store only keys that pass validation and reference-photo blocking, keep hidden models/reviews/posts stored but absent from the public response and image route, keep hidden/removed review metadata and featured ids out of public output, and preserve `Deshacer` where the existing flow offers it. Controls SHALL be at least 48 px, sheet/dialog focus SHALL return to its opener, no gesture SHALL be the only path, and 200 percent text/zoom, Day/Night and reduced motion SHALL preserve reading, flow and static state.

#### Scenario: Unsaved or failed photo save changes nothing

- **WHEN** the florist selects a photo and cancels, chooses an invalid image, or the save fails or the session is revoked
- **THEN** the stored photo, page records and public response remain unchanged and the draft, error and retry path stay available
- **AND** no unreferenced draft key is served by the public image route

#### Scenario: Hidden content stays stored but unpublished

- **WHEN** the florist hides a bouquet, review or post and saves
- **THEN** the public response omits it and its image key is not served publicly
- **AND** showing it again restores its appearance without losing its content or order

#### Scenario: Reference photo is refused on the real write path

- **WHEN** a photo key already used by a quote or order is submitted for Mi página
- **THEN** the Worker rejects the write with the existing reference-photo reason and stores no partial page change

#### Scenario: Accessibility, motion and constrained states

- **WHEN** the screen is used by keyboard at 200 percent zoom, with reduced motion, Day or Night, no permission, or during loading/error
- **THEN** every action remains reachable with 48 px targets, focus is visible and returns to the opener, layout reflows without horizontal overflow and reduced motion disables non-essential movement
- **AND** read-only and error states explain the cause without pretending a save succeeded

### Requirement: Motor único de gestos web con umbrales, scroll, sistema y zoom primero

La Web del taller SHALL usar un solo motor de gestos para las listas que lo admiten, sin un segundo motor en #656 ni manejadores duplicados por pantalla; la API mínima del motor SHALL compartirse con #656 para evitar oyentes dobles. El motor SHALL reconocer solo el puntero primario (botón 0), iniciar el deslizamiento a 9 px solo en horizontal cuando `|dx| > |dy| * 1.3`, ceder ante el desplazamiento vertical cuando `|dy| > 10` y `|dy| > |dx|`, usar `touch-action: pan-y pinch-zoom`, reservar un borde accesible del sistema (decisión de accesibilidad; sin afirmar una cifra literal de P-134) y no bloquear el zoom, el pinch ni el desplazamiento nativo. El umbral de pulsación larga SHALL ser 500 ms y se cancelará si el puntero se mueve más de 7 px antes. La bandeja izquierda SHALL revelar acciones y SHALL NOT ejecutar ninguna al soltar; su límite SHALL ser `n * 76 + 12` px, con apertura si `-x > lim * .45` o `(v < -.35 && -x > 28)`. El deslizamiento derecho SHALL existir solo en la Agenda, mostrar la acción antes de soltar y ejecutar si `x > min(110, w * .3)` o `(v > .5 && x > 48)`. Tras un gesto, el clic siguiente sobre la misma fila SHALL ignorarse durante 450 ms. Ante `pointercancel`, pérdida de captura, blur, pestaña oculta o Escape, el motor SHALL cancelar sin ejecutar, sin escribir, sin disparar clic y sin dejar transformación ni bandeja abierta; Escape durante un gesto activo SHALL NOT navegar.

#### Scenario: Umbrales exactos y prioridad al scroll y zoom

- **WHEN** un puntero primario se mueve 8 px en horizontal o más de 7 px durante la espera
- **THEN** no se inicia el deslizamiento ni se abre el menú por pulsación larga
- **AND WHEN** el movimiento vertical supera 10 px y supera al horizontal, o se hace scroll con una bandeja abierta
- **THEN** el gesto se cancela o la bandeja se cierra y el desplazamiento nativo continúa sin captura ni escritura
- **AND WHEN** un toque empieza en el borde accesible reservado del sistema o hay más de un puntero
- **THEN** el gesto del sistema, el zoom o el pinch no se interceptan.

#### Scenario: Deslizar izquierdo revela y nunca ejecuta

- **WHEN** la florista desliza a la izquierda una fila con acciones más allá de `lim * .45` o con velocidad negativa suficiente
- **THEN** se abre la bandeja con las acciones listadas y «Más» si hay menú, sin ejecutar ninguna acción ni escribir datos
- **AND** si no alcanza el umbral, la fila vuelve a su lugar sin acción.

#### Scenario: Deslizar derecho avanza solo en la Agenda

- **WHEN** la florista desliza a la derecha una fila de Agenda por encima de `min(110, w * .3)` o con velocidad `> .5` y más de 48 px
- **THEN** se ejecuta la acción de siguiente paso configurada, o se abre la hoja existente si el paso requiere cobro o receptor, y se ofrece Deshacer cuando corresponde
- **AND** en Cotizaciones, Catálogo u otras listas un deslizamiento derecho no ejecuta ninguna acción.

#### Scenario: Pérdida de puntero o Escape cancela sin escribir

- **WHEN** durante un gesto activo llega `pointercancel`, se pierde la captura, la ventana pierde foco, la pestaña se oculta o se pulsa Escape
- **THEN** la fila vuelve a su estado visual, no se ejecuta la acción, no se escribe en almacén local ni Worker y no se dispara clic
- **AND** un siguiente gesto puede iniciarse normalmente.

#### Scenario: El clic síntoma se ignora y el toque normal sigue funcionando

- **WHEN** tras deslizar o mantener presionado se emite un clic sobre la misma fila dentro de 450 ms
- **THEN** ese clic se ignora
- **AND WHEN** la florista toca la fila sin superar el umbral del gesto
- **THEN** la fila se abre como de costumbre.

### Requirement: Acciones listadas, equivalentes visibles y menú accesible

Cada gesto SHALL ser un atajo de una acción que ya existe como control visible o entrada de menú del renglón o de su hoja; el motor SHALL NOT inventar acciones, etiquetas ni permisos. Las superficies registradas serán: Agenda (bandeja `Cobrar`, `Archivar`, `Entrega`, `Más`; menú de siguiente paso, `Anotar pago`, `Cambiar la entrega`, `Ver la receta`, `Ver el comprobante`, `Copiar folio`, `Archivar`/`Sacar del archivo`, `Reactivar`/`Cancelar pedido`), Cotizaciones (bandeja `Compartir`, `Archivar`/`Sacar`, `Más`; menú de abrir, compartir, copiar mensaje, guardar como ramo nuevo, archivar/sacar, eliminar a Papelera y, si ya es pedido, ver comprobante, ver pedido y archivar/sacar), Catálogo (sin deslizar; menú `Cotizar este ramo`, añadir/quitar Favoritos) y las listas que #645/#647/#648/#651 expongan con acción visible equivalente. Mantener presionado 500 ms, clic derecho, tecla de menú o Mayús+F10 (`aria-keyshortcuts`) SHALL abrir el mismo menú del renglón; en teléfono como hoja inferior y en puntero fino desde 851 px junto al puntero. El menú SHALL tener título, elementos `role=menuitem`, recorrido con flechas/Tab, cierre con Escape/Cancelar/velo y retorno de foco al disparador; los objetivos táctiles y de menú serán de al menos 48 px. La Agenda de pared F7 de #656 SHALL conservar su propiedad y consumir este contrato para su menú y gestos locales, sin crear otro motor.

#### Scenario: Menú por pulsación, clic derecho y teclado

- **WHEN** la florista mantiene presionada una fila 500 ms, usa clic derecho, pulsa la tecla de menú o Mayús+F10 sobre la fila enfocada
- **THEN** se abre el mismo menú con las acciones listadas para esa fila y estado, y no se ejecuta ninguna acción por abrirse
- **AND** Escape, Cancelar o el velo cierran el menú y devuelven el foco a la fila de origen.

#### Scenario: Acción sin equivalente visible no se registra

- **WHEN** una lista o fila no tiene todavía un control visible o menú accesible con la acción que se pretende gestualizar
- **THEN** el motor no registra esa acción ni la inventa en la bandeja o el menú.

### Requirement: Foco alternativo, teclado, lector y movimiento reducido

Toda acción gestual SHALL tener camino equivalente visible y operable con teclado, con foco visible y orden lógico. Al abrir una hoja o ventana, el foco SHALL ir a su título o primer control y volver al control de origen al cerrarla; al cerrar menú/bandeja o cancelar un gesto, el foco SHALL volver al disparador. Si una acción elimina, reemplaza o deshabilita la fila de origen, el foco SHALL pasar a un control vecino o al título de la sección y un anuncio vivo SHALL explicar el resultado. Con `prefers-reduced-motion: reduce` o la preferencia `reduceMotion`/`still` de #651, el motor SHALL NOT ejecutar arrastre visual, rebote, escala, animación de hoja/popover ni fantasma; SHALL conservar señales estáticas, texto, foco, Deshacer y confirmación. Los mínimos de 08 (margen 20, objetivos 48, contraste Día/Noche, 200 % sin cortes ni desborde) SHALL cumplirse en las nuevas superficies y en el menú.

#### Scenario: Foco alternativo al desaparecer la fila

- **WHEN** una acción de gesto o menú archiva, elimina o reemplaza la fila enfocada
- **THEN** el foco no se pierde: pasa al control equivalente vecino o al título de la sección y se anuncia el resultado
- **AND** Deshacer está disponible con teclado y devuelve el elemento cuando corresponde.

#### Scenario: Movimiento reducido y texto al 200 %

- **WHEN** el sistema o la preferencia de #651 piden movimiento reducido y la florista usa un gesto o el menú a 360/390/1280 px con texto al 200 %
- **THEN** no hay desplazamiento, rebote, escala ni animación; las acciones, el foco, Deshacer y la confirmación siguen disponibles y ningún texto se corta ni desborda horizontalmente.

### Requirement: Recorridos J1–J3 montados en Edge con Worker local y D1 real aislado según `03-journeys`

El cambio SHALL demostrar J1, J2 y J3 completos con datos ficticios en Edge sobre la app real montada, con Worker real ejecutado localmente y D1 real aislado por suite con las migraciones existentes aplicadas, `HttpTransport`/push/pull reales y verificación de registros tanto en D1 como en el almacén local/IDB de la app tras recargar. La prueba SHALL entrar por la UI montada para todas las operaciones que afirma haber transitado y SHALL NOT mezclar operaciones ficticias presembradas de pedidos, cotizaciones, pagos, archivos o Papeleras con los resultados del recorrido; solo se admite un bootstrap sintético separado de identidad/dispositivo y, si hace falta, un catálogo mínimo cargado por la vía real del Worker, registrado como bootstrap y excluido de los asserts del resultado. Las acciones auxiliares (cancelar, reactivar, archivar, correcciones, otros estados, apagar/vencer enlaces, conflictos) SHALL probarse en suites separadas para no contaminar el camino principal de cada journey.

J1 SHALL seguir `03-journeys`: solicitud con referencia de Instagram, ensayo de las tres entradas de cotización (desde un ramo, por presupuesto y ramo especial), salida compartida sin costos internos ni datos privados, anticipo verificado con forma/fecha/quién lo capturó, organización de materiales/producción, entrega o espera de recolección y cierre con historial en la ficha de la clienta y reporte de temporada. J2 SHALL seguir `03-journeys`: compradora con diseño de referencia, transferencia con fecha y recibo/comprobante con folio, enlace público sin secretos ni datos privados, espera y recolección por otra persona con nombre y folio. J3 SHALL seguir `03-journeys`: origen plataforma explícito, domicilio con referencias, zona, turno y dedicatoria, saldo liquidado antes de que salga el envío cuando la regla lo exige, recepción con nombre, parentesco, fecha y hora, sin fotos ni firmas, confirmación pública de entregado y privacidad de datos. Las suites SHALL incluir red caída, timeout, reintento, conflicto, dos sesiones/contextos, permiso insuficiente, enlace apagado/vencido, móvil, escritorio, Día/Noche, 200 %, teclado, lector y movimiento reducido.

#### Scenario: J1 montado con gestos y escrituras verificadas

- **WHEN** la suite J1 parte de una referencia de Instagram ficticia, ensaya las tres entradas de cotización, comparte sin costos internos, confirma el anticipo y organiza producción en Edge contra el Worker local y D1 aislado
- **THEN** cada escritura confirmada existe en D1 e IDB/almacén local tras recargar, con folio, historial y pagos correctos, y el cierre muestra el historial de la clienta y el reporte de temporada
- **AND** los gestos de Agenda/Cotizaciones solo ejecutan acciones existentes, el saldo se solicita solo donde la comanda vigente/canon lo exige, y ninguna operación de bootstrap se cuenta como resultado transitado.

#### Scenario: J2 montado con transferencia, recibo y enlace público

- **WHEN** la suite J2 cotiza con referencia privada, comparte, acepta, aparta para una fecha, registra transferencia con fecha y recibo, activa el seguimiento y abre el enlace público con folio en un contexto anónimo
- **THEN** el recibo conserva folio, método, fecha y saldo, y el contexto anónimo solo ve datos públicos sin secretos, dinero, costos, teléfonos ni foto privada
- **AND** la recolección por otra persona registra nombre y folio; los cambios de estado se reflejan al refrescar y las operaciones quedan verificadas en D1 e IDB.

#### Scenario: J3 montado con origen plataforma, domicilio y confirmación pública

- **WHEN** la suite J3 captura un pedido con origen `plataforma` explícito, domicilio con referencias, zona, turno y dedicatoria, liquida el saldo antes de salir cuando la regla lo exige, avanza y registra la recepción con nombre, parentesco, fecha y hora
- **THEN** el pedido queda entregado con folio, historial y pagos correctos en D1 e IDB, y la confirmación pública muestra `Entregado` sin datos privados ni fotos o firmas de recepción
- **AND** los fallos de red, reintentos, conflicto y sesión cruzada se prueban en suites auxiliares separadas sin contaminar el camino principal.

#### Scenario: Cierre condicionado a todos los ports

- **WHEN** #648, #651, #653, #654, #655 o #656 no están integrados o sus contratos difieren de los consumidos por #657
- **THEN** los adaptadores dependientes permanecen pendientes con causa visible y J1–J3 no se declaran PASS de cierre
- **AND** las suites tempranas del motor y de contratos pueden ejecutarse en paralelo sin sustituir la cadena montada.
