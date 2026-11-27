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

The app SHALL open on the quoting tab, which shows the three ways to quote of the deck. The bottom navigation SHALL show an icon with a text label for every tab, and SHALL only show tabs whose function exists. Until the quoter exists, the quoting tab SHALL mark its three ways as coming soon.

#### Scenario: The app opens
- **WHEN** an unlocked user opens the app
- **THEN** the first screen asks «¿Qué vamos a cotizar hoy?» and offers starting from a bouquet, by budget or a special bouquet.

### Requirement: Brand identity

The interface SHALL use MACA's logo, colors and the serif and sans of direction B on every main tab. The fonts SHALL be bundled so they work offline, and the app icon SHALL be MACA's logo.

#### Scenario: The phone has no internet
- **WHEN** the app starts without a connection after its first installation
- **THEN** the logo, the colors and the brand fonts still show.

### Requirement: Accessible and calm interaction

Every control SHALL have an accessible name and a target of at least 48 px; primary buttons SHALL be 56 px high. Frequent actions such as − and + SHALL answer without animation. Other motion SHALL use the named duration and curve tokens and SHALL stop when the phone asks for reduced motion.

#### Scenario: Reduced motion is on
- **WHEN** the phone's accessibility setting asks for reduced motion
- **THEN** no press or transition animation runs and every screen reaches the same final state.

#### Scenario: Saving state in plain words
- **WHEN** there are changes waiting for internet
- **THEN** the brand bar says how many are waiting, in plain words and without technical terms.

#### Scenario: Something needs the florist
- **WHEN** the session expired, the app needs an update, or a change was refused or overtaken by the other account
- **THEN** the brand bar never says «Todo guardado»
- **AND** it says what is needed, and tapping it opens «Este teléfono y tu cuenta».

#### Scenario: A feature that does not exist yet
- **WHEN** a way to quote is shown before the quoter exists
- **THEN** it is marked «Muy pronto»
- **AND** no path from it edits the catalog.

