## MODIFIED Requirements

### Requirement: Quoting first

The app SHALL open on the quoting tab. The tab SHALL ask «¿Qué vamos a cotizar hoy?», show the three ways to quote of the deck, list «Borradores» and, under «Por responder», the sent quotes without an answer, and offer «Tus cotizaciones» to open the quote history with search and state filters. The bottom navigation SHALL show an icon with a text label for each of these four active tabs, in order: Cotizar, Pedidos, Catálogo and Más. «Pedidos» SHALL replace «Cotizaciones» in the bottom navigation. A way to quote whose function does not exist yet SHALL be marked «Muy pronto», and no path from it SHALL edit the catalog.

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
- **WHEN** the app shows its bottom navigation once orders exist
- **THEN** it shows Cotizar, Pedidos, Catálogo and Más, each with an icon and its text, and no placeholder tab.

#### Scenario: Opening the quote history from Cotizar
- **WHEN** the florist taps «Tus cotizaciones»
- **THEN** the quote history opens with search and filters by state
- **AND** «Borradores» and «Por responder» remain available below the three quoting paths on «Cotizar».

## ADDED Requirements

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
