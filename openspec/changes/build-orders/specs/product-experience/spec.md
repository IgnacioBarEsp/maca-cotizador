## MODIFIED Requirements

### Requirement: Quoting first

The app SHALL open on the quoting tab. The tab SHALL ask «¿Qué vamos a cotizar hoy?», show the three ways to quote of the deck, and list the drafts and, under «Por responder», the sent quotes without an answer. The bottom navigation SHALL show an icon with a text label for every active tab: Cotizar, Cotizaciones, Pedidos, Catálogo and Más. A way to quote whose function does not exist yet SHALL be marked «Muy pronto», and no path from it SHALL edit the catalog.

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
- **THEN** it shows Cotizar, Cotizaciones, Pedidos, Catálogo and Más, each with an icon and its text, and no placeholder tab.
