## MODIFIED Requirements

### Requirement: Notices, sections, states and unsaved exits keep the house look

Outside «Catálogo», the app SHALL NOT show boxed notices, paper cards or pills. Ignacio chose this design in round 1 of #204 on 8 Dec 2026:
- in the supply file, leaving with unsaved changes, by «‹ Catálogo» or by touching another tab (#264), SHALL open the house window from «‹ Catálogo», with «Descartar cambios» in red and «Seguir editando», and «Borrar» SHALL open it above itself with «Sí, borrar «name»» in red and, when the supply is offered, «Dejar de ofrecer»;
- in the load from Excel, leaving with rows ready to load or with a list being pasted, by «‹ Catálogo» or by touching another tab, SHALL open the house window from «‹ Catálogo» with «¿Salir sin cargar la lista?», «Descartar la carga» in red and «Seguir con la carga»; with nothing to lose, including a failed load, «Corrige el archivo en Excel» or a rejected catalog, the tab SHALL change and «‹ Catálogo» SHALL leave without asking (#264);
- in the order conversion, leaving without saving SHALL open the house window from the way back, with «Descartar el pedido» in red and «Seguir aquí»;
- every information, success and error notice SHALL be a semibold line with no background or border, in ink, sage green or red, placed right under what it answers, and an error SHALL still be announced as an alert;
- the sections «Cambios que no se pudieron guardar», «Cambios al mismo tiempo», «Pagos por revisar» and the «Olvidé mi clave» confirmation SHALL sit on the cream without a card, and the order recipe SHALL be rows with a thin line, without a card, closed by the first row of the order footer;
- the order footer SHALL show «Comprobante del pedido», «Volver a un estado anterior» and «Cancelar pedido» as house rows aligned to the margin, in ink, with «Cancelar pedido» in red; Ignacio chose this footer (C) in the footer round of #204 on 9 Dec 2026;
- a state SHALL be a word of its line joined with « · »: «Práctica» SHALL join the client and folio line of the order, and «Desde un ramo» SHALL show the photo card of «Catálogo» with its price or «Revisa la receta» in its line; it lists only the bouquets that are offered.

An automated contract test SHALL fail when a boxed notice, a paper card, a pill or the old exit bars come back.

#### Scenario: Leaving the supply file with changes
- **WHEN** the florist goes back with unsaved changes in a supply
- **THEN** the screen is veiled and the house window grows from «‹ Catálogo» with «Descartar cambios» and «Seguir editando»
- **AND WHEN** she presses Escape
- **THEN** the window closes, the supply keeps its changes and the focus returns to «‹ Catálogo».

#### Scenario: Touching another tab with changes in a supply
- **WHEN** the florist touches «Pedidos» with unsaved changes in a supply
- **THEN** the tab does not change and the house window grows from «‹ Catálogo» with «Descartar cambios» and «Seguir editando»
- **AND WHEN** she presses «Descartar cambios»
- **THEN** the supply file closes without saving and «Pedidos» opens.

#### Scenario: Leaving the load from Excel with a list ready
- **WHEN** the florist touches another tab or «‹ Catálogo» with a reviewed list ready to load
- **THEN** the house window grows from «‹ Catálogo» with «¿Salir sin cargar la lista?», «Descartar la carga» and «Seguir con la carga»
- **AND WHEN** she presses «Seguir con la carga»
- **THEN** the window closes, the list stays ready and the focus returns to «‹ Catálogo».

#### Scenario: Leaving the load from Excel with nothing to lose
- **WHEN** the florist touches another tab or «‹ Catálogo» on the empty load screen, after a failed load or on «Corrige el archivo en Excel»
- **THEN** the app leaves without asking.

#### Scenario: Leaving a counter sale without saving
- **WHEN** the florist goes back from a counter sale with unsaved data
- **THEN** the house window grows from «‹ Pedidos» with «Descartar el pedido» and «Seguir aquí».

#### Scenario: A payment cannot be saved
- **WHEN** saving a payment fails
- **THEN** «No pude anotar ese pago.» shows as a red line right under «Guardar pago» and is announced as an alert.

#### Scenario: The order footer
- **WHEN** the florist opens the recipe of an order
- **THEN** the recipe rows close with the line of «Comprobante del pedido», and «Volver a un estado anterior» and «Cancelar pedido» follow as house rows, the last one in red.

#### Scenario: A payment is saved
- **WHEN** the florist saves a payment on an order
- **THEN** «Pago anotado» shows as a sage green line with no background.

#### Scenario: Picking a bouquet to quote
- **WHEN** the florist opens «Desde un ramo»
- **THEN** each bouquet shows the photo card of «Catálogo», without paper or shadow, with its price and recipe in one line, or «Revisa la receta» in red.

#### Scenario: A practice order
- **WHEN** the florist opens a practice order
- **THEN** «Práctica» reads at the end of the client and folio line, without a pill.

#### Scenario: A card or pill comes back
- **WHEN** a screen mounts a card or a tag, or a notice gets a background again
- **THEN** the design contract test fails.
