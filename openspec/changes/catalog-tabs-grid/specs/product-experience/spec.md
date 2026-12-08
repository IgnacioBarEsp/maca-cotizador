## MODIFIED Requirements

### Requirement: One place per destination

Each destination of the app SHALL live in exactly one place:
- clients SHALL be the «Clientes» tab;
- loading the Excel list of flowers and supplies SHALL be «Cargar desde Excel» at the end of the «Catálogo» grid;
- «Ajustes» SHALL hold only how the shop works and how this phone behaves, and SHALL NOT repeat an entry of «Catálogo», «Clientes» or «Pedidos».

#### Scenario: Looking for the Excel import
- **WHEN** the florist scrolls to the end of «Catálogo»
- **THEN** it offers «Cargar desde Excel»
- **AND** «Ajustes» does not offer loading the Excel.

#### Scenario: Opening clients
- **WHEN** the florist taps the «Clientes» tab
- **THEN** the client list opens with its search and «Nueva ficha»
- **AND** a quote opened from a client file returns to «Clientes».

### Requirement: Reorganized screens avoid generic AI patterns

The reorganized screens SHALL follow `07-contrato-visual.md` and the anti-slop rules Ignacio approved for this redesign:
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

## ADDED Requirements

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
