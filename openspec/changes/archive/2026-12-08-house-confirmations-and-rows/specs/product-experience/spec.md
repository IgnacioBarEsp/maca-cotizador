## ADDED Requirements

### Requirement: Confirmations, secondary actions and warnings keep the house look

Outside «Catálogo», the app SHALL NOT show white boxed buttons or boxed warnings. Ignacio chose this design in round 1 of #201 on 8 Dec 2026:
- in the bouquet file, leaving with unsaved changes SHALL veil the screen and open the house window from «‹ Catálogo», with «Descartar cambios» in red and «Seguir editando»;
- in the bouquet file, «Borrar este ramo» SHALL be red text and SHALL open the house window above it, with «Sí, borrar «name»» in red and «Dejar de ofrecerlo» or «Ofrecerlo otra vez»;
- the house window SHALL close on a choice, a tap outside, going back or Escape, and SHALL give the focus back to the control that opened it;
- every other secondary or destructive action outside «Catálogo» SHALL be a row of at least 48 px with a thin line above it, in ink, red for what deletes or cancels, or blue for the way back. A row SHALL keep its icon, and each group of rows SHALL close with a thin line below;
- every warning SHALL be a line of dark gold text with no background or border.

The outline buttons of the quote preview, the primary buttons and the lone text buttons SHALL stay as they are. In round 2 (8 Dec 2026) Ignacio chose that «Tu cuenta y este teléfono» SHALL sit on the cream without a card, and that its only action, «Entrar con mi cuenta», SHALL be an ink outline button with no fill. An automated contract test SHALL fail when a white boxed button or a boxed warning comes back.

#### Scenario: Leaving the bouquet file with changes
- **WHEN** the florist goes back or changes tab with unsaved changes in a bouquet
- **THEN** the screen is veiled and the house window grows from «‹ Catálogo» with «Descartar cambios» and «Seguir editando»
- **AND WHEN** she taps outside the window or goes back
- **THEN** the window closes, the bouquet keeps its changes and the focus returns to «‹ Catálogo».

#### Scenario: Deleting a bouquet
- **WHEN** the florist taps the red text «Borrar este ramo» under «Otras opciones»
- **THEN** the house window opens above it with «Sí, borrar «Ramo Aurora»» and «Dejar de ofrecerlo»
- **AND WHEN** she taps outside the window
- **THEN** nothing is deleted and the focus returns to «Borrar este ramo».

#### Scenario: Cancelling an order
- **WHEN** the florist chooses what she agreed with the client on «Cancelar pedido»
- **THEN** «Confirmar cancelación» is a red row and «Conservar pedido» a blue row, each at least 48 px with a thin line above, and the group closes with a thin line below.

#### Scenario: A warning on an order
- **WHEN** an order shows «Confirma el folio con tu cliente»
- **THEN** the warning is a line of dark gold text with no background, contrasting at least 4.5:1 with the cream.

#### Scenario: A white box comes back
- **WHEN** a change brings back a secondary or destructive boxed button outside «Catálogo», a background on the warning, or a boxed button in the house window
- **THEN** `designContract.test.ts` fails before the change can close.
