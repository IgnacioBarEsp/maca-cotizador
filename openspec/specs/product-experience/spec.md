# product-experience Specification

## Purpose
Define how the MACA app looks, speaks and responds for the florists: the deck and direction B as visual ground truth, florist language enforced by a test, the quoting tab first, the brand identity working offline, and accessible, calm interaction with an honest saving state.
## Requirements
### Requirement: Visual ground truth

Every product screen SHALL follow the visual ground truth: the deck given to MACA, the alpha prototype and the chosen direction B (D-045, D-046). Each change with screens SHALL include captures of its screens next to their reference, and SHALL justify every difference.

#### Scenario: A change adds a screen
- **WHEN** a change with product screens reaches its archive gate
- **THEN** its evidence holds a capture of each new or changed screen with its reference slide or mockup
- **AND** lists the differences with their reason.

### Requirement: Florist language

Every text the user can see SHALL use the florist's words of the glossary. An automated test over the interface sources SHALL fail when a visible text uses a banned system word.

#### Scenario: A screen uses a system word
- **WHEN** a visible text in the interface sources contains a banned word such as «material», «factor», «multiplicador», «sincronizar», «vincular», «dispositivo» or «registro»
- **THEN** the vocabulary test fails and names the text and the word to use instead.

#### Scenario: A code token looks like a banned word
- **WHEN** a string is a code token such as the entity name `material`, or an interpolation such as `${factor.label}`
- **THEN** the vocabulary test ignores it.

### Requirement: Quoting first

The app SHALL open on the quoting tab. The tab SHALL ask «¿Qué vamos a cotizar hoy?», show the three ways to quote of the deck, list «Borradores» and, under «Por responder», the sent quotes without an answer, and offer «Tus cotizaciones» to open the quote history with search and state filters. The bottom navigation SHALL show an icon with a text label for each of these five active tabs, in order: Cotizar, Pedidos, Clientes, Catálogo and Ajustes. «Ajustes» SHALL replace «Más», and the word «Más» SHALL NOT name any tab, title or back label. A way to quote whose function does not exist yet SHALL be marked «Muy pronto», and no path from it SHALL edit the catalog.

#### Scenario: The app opens
- **WHEN** an unlocked user opens the app
- **THEN** the first screen asks «¿Qué vamos a cotizar hoy?»
- **AND** it offers starting from a bouquet, by budget or with a special bouquet
- **AND** starting from a bouquet works.

#### Scenario: A way that does not exist yet
- **WHEN** the florist taps «Por presupuesto» or «Ramo especial» before their change exists
- **THEN** the way is marked «Muy pronto» and explains it
- **AND** no path from it edits the catalog.

#### Scenario: No empty tabs
- **WHEN** the app shows its bottom navigation
- **THEN** it shows Cotizar, Pedidos, Clientes, Catálogo and Ajustes, each with an icon and its text, and no placeholder tab
- **AND** no screen shows the word «Más» as a tab, title or back label.

#### Scenario: Opening the quote history from Cotizar
- **WHEN** the florist taps «Tus cotizaciones»
- **THEN** the quote history opens with search and filters by state
- **AND** «Borradores» and «Por responder» remain available below the three quoting paths on «Cotizar».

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
- when the phone asks for reduced motion, or the florist chooses «Reducido» in «Preferencias», no scale or movement SHALL run, only opacity changes of 150 ms or less that explain a state.

Haptics SHALL happen at most once per action that the florist completes, on the same frame as its visual change, and never as the only feedback. When the florist turns vibration off in «Preferencias», no haptic SHALL fire.

#### Scenario: Reduced motion is on
- **WHEN** the phone's accessibility setting asks for reduced motion, or «Movimiento» is «Reducido» in «Preferencias»
- **THEN** no press scale, movement or screen transition runs
- **AND** every screen reaches the same final state.

#### Scenario: Pressing while the app is busy
- **WHEN** the florist presses a button while a quote is being saved
- **THEN** the press feedback plays without stutter, because it runs on the UI thread.

#### Scenario: Haptics are off or silent
- **WHEN** the phone has haptics off, the florist turned vibration off in «Preferencias», or the app runs on the web
- **THEN** every action still shows its visual change
- **AND** no action depends on the haptic to be understood.

#### Scenario: Saving state in plain words
- **WHEN** there are changes waiting for internet
- **THEN** the brand bar says how many are waiting, in plain words and without technical terms.

#### Scenario: Something needs the florist
- **WHEN** the session expired, the app needs an update, or a change was refused or overtaken by the other account
- **THEN** the brand bar never says «Todo guardado»
- **AND** it says what is needed, and tapping it opens «Tu cuenta y este teléfono» in «Ajustes».

#### Scenario: A feature that does not exist yet
- **WHEN** a way to quote that does not exist yet is shown, such as «Por presupuesto» or «Ramo especial»
- **THEN** it is marked «Muy pronto»
- **AND** no path from it edits the catalog.

### Requirement: Screens follow the client card

The card the client receives in «Lista para enviar» SHALL be the style norm of every screen (docs/residencia/ux/07-contrato-visual.md):
- a recipe SHALL be a list of compact rows with the flower and its price on the left and the − and + on the right, shared by the quote and «Ramo»;
- a leading price SHALL be written in the cream-gold panel with the amount in the serif, never in a bordered form field;
- bouquets with photos SHALL sit in even, measured columns;
- an automated contract test SHALL fail when a screen rebuilds these from generic pieces.

#### Scenario: Opening a bouquet to quote it
- **WHEN** the florist opens a bouquet from «Desde un ramo» on the S21
- **THEN** the final price shows in the cream-gold panel with the references beside it
- **AND** each flower of the recipe takes one row with its − and +.

#### Scenario: A screen drifts back to generic pieces
- **WHEN** a change stacks the − and + under a flower's name, puts the final price in a form field or lays bouquets in a fixed-width wrap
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

Order screens SHALL use the shared `RecipeRow`, `Stepper` and cream-gold price panel patterns where applicable, with paper cards, editorial serif for bouquet names/amounts and one primary action per screen as defined by `docs/residencia/ux/07-contrato-visual.md`. The design-contract test SHALL cover the order wizard, agenda, payments and receipt, and screenshots SHALL be compared with Direction B on a Galaxy S21. The first pilot SHALL include own-quote conversion, counter sale, folio, named order states, payments and balance, receipt, `Hoy`/`Mañana` agenda and generic local alerts. Platform capture, expanded supplies summary, full configurable rules, daily summary and web-alert parity SHALL NOT be represented as pilot-ready without explicit dated scope approval.

#### Scenario: Order screens match the visual contract
- **WHEN** the order wizard, agenda, payment view or receipt is implemented
- **THEN** the shared visual-contract test covers it and the S21 evidence compares it with the applicable Direction B reference
- **AND** no generic form replaces the shared cream-gold amount panel or recipe-row patterns.

#### Scenario: Pilot scope gate
- **WHEN** release readiness is assessed for the pilot
- **THEN** counter sale, local generic alerts and the other minimum daily-loop capabilities are present
- **AND** post-pilot features remain clearly marked as gated until approval, owner and due date are recorded.

### Requirement: One place per destination

Each destination of the app SHALL live in exactly one place:
- clients SHALL be the «Clientes» tab;
- loading the Excel list of flowers and supplies SHALL be «Cargar desde Excel» in the «⋯» menu of «Catálogo»;
- «Ajustes» SHALL hold only how the shop works and how this phone behaves, and SHALL NOT repeat an entry of «Catálogo», «Clientes» or «Pedidos».

#### Scenario: Looking for the Excel import
- **WHEN** the florist opens the «⋯» menu of «Catálogo»
- **THEN** it offers «Cargar desde Excel»
- **AND** «Ajustes» does not offer loading the Excel.

#### Scenario: Opening clients
- **WHEN** the florist taps the «Clientes» tab
- **THEN** the client list opens with its search and «Nueva ficha»
- **AND** a quote opened from a client file returns to «Clientes».

### Requirement: Ajustes explains itself with real data

The «Ajustes» home SHALL list «Precios y descuentos», «Reglas de tus cotizaciones», «Preferencias», «Tu cuenta y este teléfono» and «Ayuda». Each entry except «Ayuda» SHALL show a real datum of the shop or the phone that explains what it controls, not a generic description; «Ayuda» SHALL show only its name, as in the approved prototype:
- «Precios y descuentos» SHALL show the base «tu costo ×» and, for a sample bouquet of the catalog, its cost and its full price;
- «Reglas de tus cotizaciones» SHALL show the validity days and the deposit percent.

Validity days and deposit percent SHALL be edited in «Reglas de tus cotizaciones» and no longer in «Precios y descuentos».

#### Scenario: Reading what prices do
- **WHEN** the catalog has a bouquet whose price can be computed and the base price is «tu costo × 2.5»
- **THEN** the «Precios y descuentos» entry shows «× 2.5» and that bouquet's cost followed by its full price, such as «$200 de costo → $500».

#### Scenario: Catalog without a priced bouquet
- **WHEN** no bouquet of the catalog has a computable price
- **THEN** the «Precios y descuentos» entry shows the base «tu costo ×» without a sample amount.

#### Scenario: Changing the deposit
- **WHEN** the florist changes the deposit percent in «Reglas de tus cotizaciones» and saves
- **THEN** new quotes use the new percent, exactly as when it was edited in the prices screen
- **AND** the «Reglas de tus cotizaciones» entry shows the new percent.

### Requirement: Preferences stay on this phone

«Preferencias» SHALL let the florist turn vibration on or off and choose motion «Igual que el teléfono» or «Reducido». The order reminders switch SHALL be available only in a supported mobile app with a linked account. Otherwise it SHALL be disabled and explain why. The Ajustes summary SHALL reflect whether reminders can actually be delivered. Preferences SHALL be stored only on this phone, SHALL never be synced or sent to the server, SHALL apply across the app at once, and SHALL be kept after the app restarts.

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

The reorganized screens SHALL follow `07-contrato-visual.md` and the anti-slop rules Ignacio approved for this redesign:
- they SHALL have at most one gold moment;
- they SHALL use no pills, chips, badges or eyebrows;
- they SHALL use no tracked capital labels;
- titles SHALL NOT end in a period;
- they SHALL use no negative letter spacing;
- they SHALL use no `rgba` shade of a brand color;
- dividers SHALL appear only in lists of four or more equal rows;
- no text SHALL be cut with «…».

The reorganized screens are the Ajustes home, «Preferencias», «Reglas de tus cotizaciones», «Ayuda», the Catálogo menu and the import wizard. An automated contract test SHALL fail when one of them breaks a checkable rule.

#### Scenario: A reorganized screen drifts back to generic patterns
- **WHEN** a change adds `textTransform: 'uppercase'`, an eyebrow style, an `rgba(` literal or a negative `letterSpacing` to a reorganized screen
- **THEN** `designContract.test.ts` fails before the change can close.

#### Scenario: Comparing with the approved prototype
- **WHEN** the reorganized screens are captured on the Galaxy S21 with fictitious data
- **THEN** each one matches its approved prototype v4 screen in order, hierarchy and text, and the comparison is recorded in E-019.

