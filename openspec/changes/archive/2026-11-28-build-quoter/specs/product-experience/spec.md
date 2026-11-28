## MODIFIED Requirements

### Requirement: Quoting first

The app SHALL open on the quoting tab. The tab SHALL ask «¿Qué vamos a cotizar hoy?», show the three ways to quote of the deck, and list the drafts and, under «Por responder», the sent quotes without an answer. The bottom navigation SHALL show an icon with a text label for every tab, and SHALL only show tabs whose function exists: Cotizar, Cotizaciones, Catálogo and Más until orders exist. A way to quote whose function does not exist yet SHALL be marked «Muy pronto», and no path from it SHALL edit the catalog.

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
- **WHEN** the app shows its bottom navigation before orders exist
- **THEN** it shows Cotizar, Cotizaciones, Catálogo and Más, each with an icon and its text, and no «Pedidos» tab.

### Requirement: Accessible and calm interaction

Every control SHALL have an accessible name and a target of at least 48 px; primary buttons SHALL be 56 px high.

Motion SHALL follow decision D-047:
- frequent actions such as − and +, tab changes and changes of screen SHALL answer without animation;
- press feedback SHALL run on the UI thread, with a scale of 0.97 in 120 ms and an ease-out curve;
- other motion SHALL use the named duration and curve tokens, and SHALL never use an ease-in curve;
- when the phone asks for reduced motion, no scale or movement SHALL run, only opacity changes of 150 ms or less that explain a state.

Haptics SHALL happen at most once per action that the florist completes, on the same frame as its visual change, and never as the only feedback.

#### Scenario: Reduced motion is on
- **WHEN** the phone's accessibility setting asks for reduced motion
- **THEN** no press scale, movement or screen transition runs
- **AND** every screen reaches the same final state.

#### Scenario: Pressing while the app is busy
- **WHEN** the florist presses a button while a quote is being saved
- **THEN** the press feedback plays without stutter, because it runs on the UI thread.

#### Scenario: Haptics are off or silent
- **WHEN** the phone has haptics off, or the app runs on the web
- **THEN** every action still shows its visual change
- **AND** no action depends on the haptic to be understood.

#### Scenario: Saving state in plain words
- **WHEN** there are changes waiting for internet
- **THEN** the brand bar says how many are waiting, in plain words and without technical terms.

#### Scenario: Something needs the florist
- **WHEN** the session expired, the app needs an update, or a change was refused or overtaken by the other account
- **THEN** the brand bar never says «Todo guardado»
- **AND** it says what is needed, and tapping it opens «Este teléfono y tu cuenta».

#### Scenario: A feature that does not exist yet
- **WHEN** a way to quote that does not exist yet is shown, such as «Por presupuesto» or «Ramo especial»
- **THEN** it is marked «Muy pronto»
- **AND** no path from it edits the catalog.

## ADDED Requirements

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
