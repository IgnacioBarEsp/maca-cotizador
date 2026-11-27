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

## ADDED Requirements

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
