## MODIFIED Requirements

### Requirement: Quoting first

The app SHALL open on the quoting tab without the top brand banner on Cotizar, Pedidos, Clientes, Catálogo or Ajustes, while keeping MACA's wordmark in welcome/lock screens, the bundled fonts offline and account/saving status alerts accessible under «Ajustes → Tu cuenta y este teléfono». The quoting tab SHALL ask «¿Qué cotizamos hoy?», list the three quoting ways as flat rows with demo photos («Desde un ramo», «Por presupuesto» and «Ramo especial»), group «Pendientes», only when there is any, with its total count and at most three summary rows, and always offer «Ver todas» below them, with an accessible label naming quotes, to open the complete unfiltered history. Each «Pendientes» row SHALL show the bouquet, its price, the client, its state («Por responder», «Vencida» or «Borrador», in that order) and its date in the house form, such as «3 de diciembre». While the catalog has no active bouquet, «Desde un ramo» SHALL say «Aún no hay ramos» and the tab SHALL add «Agregar mis ramos» after «Ver todas». Every future way marked «Muy pronto» SHALL display a `48 × 48 px` thumbnail without opening a flow, while each enabled way independently SHALL match the `64 × 64 px` photo row sizing of «Desde un ramo».

The bottom navigation SHALL show an icon with a text label for each of these five active tabs, in order: Cotizar, Pedidos, Clientes, Catálogo and Ajustes. «Ajustes» SHALL replace «Más», and the word «Más» SHALL NOT name any tab, title or back label. Starting from a bouquet SHALL be functional and a way marked «Muy pronto» SHALL offer no path to edit the catalog.

#### Scenario: The app opens
- **WHEN** an unlocked user opens the app on Cotizar, Pedidos or Catálogo
- **THEN** each tab opens directly into its content without the top brand banner
- **AND** «Cotizar» asks «¿Qué cotizamos hoy?» with flat photo rows, «Pendientes» and «Ver todas»
- **AND** empty catalog, browser lock notices and actionable account/saving alerts in «Ajustes → Tu cuenta y este teléfono» remain available.

#### Scenario: More than three quotes are pending
- **WHEN** four quotes are waiting for an answer, expired or still drafts
- **THEN** «Pendientes» shows the count 4 and three rows, first «Por responder», then «Vencida» and then «Borrador»
- **AND** the fourth quote is reachable from «Ver todas».

#### Scenario: The catalog has no bouquets yet
- **WHEN** the florist opens Cotizar and the catalog has no active bouquet
- **THEN** «Desde un ramo» says «Aún no hay ramos» and «Agregar mis ramos» opens Catálogo.

#### Scenario: A way that does not exist yet
- **WHEN** «Por presupuesto» or «Ramo especial» is marked «Muy pronto»
- **THEN** its row shows a `48 × 48 px` thumbnail, title and «Muy pronto», and tapping it does not open a flow
- **AND WHEN** either modality becomes available independently
- **THEN** its row adopts the `64 × 64 px` photo and dimensions of «Desde un ramo».

#### Scenario: Opening the quote history from Cotizar
- **WHEN** the florist taps «Ver todas» (`Ver todas las cotizaciones`) below «Pendientes»
- **THEN** the complete quote history opens unfiltered so all quote states remain reachable and Back returns to Cotizar.

#### Scenario: No empty tabs
- **WHEN** the app shows its bottom navigation
- **THEN** it shows Cotizar, Pedidos, Clientes, Catálogo and Ajustes, each with an icon and its text, and no placeholder tab
- **AND** no screen shows the word «Más» as a tab, title or back label.
