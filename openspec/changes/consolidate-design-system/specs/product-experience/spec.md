## MODIFIED Requirements

### Requirement: Screens follow the client card

The card the client receives in «Lista para enviar» SHALL be the style norm of every screen (`docs/residencia/ux/08-protocolo-de-diseno.md`, the design system since #216):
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

### Requirement: Order screens follow the visual contract and the pilot boundary

Order screens SHALL use the shared `RecipeRow` and `Stepper` patterns where applicable, SHALL keep amounts and balances directly on the cream background without a filled panel or paper card, SHALL use the editorial serif for bouquet names and amounts, and SHALL keep one primary action per screen, as defined by `docs/residencia/ux/08-protocolo-de-diseno.md`. The design-contract test SHALL cover the order wizard, agenda, payments and receipt, and screenshots SHALL be compared with Direction B on a Galaxy S21. The first pilot SHALL include own-quote conversion, counter sale, folio, named order states, payments and balance, receipt, `Hoy`/`Mañana` agenda and generic local alerts. Platform capture, expanded supplies summary, full configurable rules, daily summary and web-alert parity SHALL NOT be represented as pilot-ready without explicit dated scope approval.

#### Scenario: Order screens match the visual contract
- **WHEN** the order wizard, agenda, payment view or receipt is implemented
- **THEN** the shared visual-contract test covers it and the S21 evidence compares it with the applicable Direction B reference
- **AND** no generic form replaces the recipe-row pattern, and no `AmountPanel`, paper card or `color.softGold` panel comes back.

#### Scenario: Pilot scope gate
- **WHEN** release readiness is assessed for the pilot
- **THEN** counter sale, local generic alerts and the other minimum daily-loop capabilities are present
- **AND** post-pilot features remain clearly marked as gated until approval, owner and due date are recorded.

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

The reorganized screens are the Ajustes home, «Preferencias», «Reglas de tus cotizaciones», «Ayuda», the Catálogo screen, the Catálogo menu, the import wizard, the Clientes list and the client file. The Catálogo screen, Clientes list and client file SHALL be understandable without helper text, and their approved fictitious fixtures SHALL contain at most 12 visible content elements at 360 × 800 and zero helper-text lines. In Clientes, the name, phone, note and channel SHALL show the thin editing underline and a small ink pencil, and the bow in «Clienta de casa» SHALL be the file's only gold moment. In Catálogo, there SHALL be zero gold accents and the photos SHALL carry the visual identity directly on the cream background without white cards, tags, chips, segmented controls or eyebrows. An automated contract test SHALL fail when one of these screens breaks a checkable rule.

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
- **WHEN** the Ajustes home, «Preferencias», «Reglas de tus cotizaciones», «Ayuda», the Catálogo screen or the import wizard is captured with fictitious data
- **THEN** it matches its approved prototype in order, hierarchy and text, and the comparison is recorded in its evidence note.

#### Scenario: Comparing Clientes with its approved design
- **WHEN** the Clientes list and client file are captured on the Galaxy S21 and in Edge at 360 × 800 with fictitious data
- **THEN** the file matches the order, hierarchy and text approved for 134-A and updated by D12
- **AND** the list matches approved alternative A: only the serif name and one relationship datum, with the client file's bow next to the datum of a «Clienta de casa»
- **AND** E-021 records the comparison and the 12-element, zero-helper-text, contrast and 48 px-target audit.

#### Scenario: A newcomer reads the client file
- **WHEN** a person who did not participate in the implementation looks at the fictitious client file for five seconds without prior instructions
- **THEN** she can identify what the name and note controls do and what Escribir, Llamar and Cotizar do
- **AND** the observed result is recorded in E-021 without substituting an implementer's self-assessment for the test.
