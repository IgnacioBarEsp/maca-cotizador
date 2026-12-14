## MODIFIED Requirements

### Requirement: Confirmations, secondary actions and warnings keep the house look

Outside «Catálogo», the app SHALL NOT show white boxed buttons or boxed warnings. Ignacio chose this design in round 1 of #201 on 8 Dec 2026:
- in the bouquet file, leaving with unsaved changes SHALL veil the screen and open the house window from «‹ Catálogo», with «Descartar cambios» in red and «Seguir editando»;
- in the bouquet file, the ⋮ at the top right SHALL open the house window with «Dejar de ofrecerlo en Cotizar» (or «Ofrecerlo otra vez en Cotizar») and «Borrar ramo» in red; «Borrar ramo» SHALL open the house window from the ⋮ with «Sí, borrar «name»» in red and «Dejar de ofrecerlo» or «Ofrecerlo otra vez» (P-33);
- the house window SHALL close on a choice, a tap outside, going back or Escape, and SHALL give the focus back to the control that opened it;
- every other secondary or destructive action outside «Catálogo» SHALL be a row of at least 48 px, in ink, red for what deletes or cancels, or blue for the option that keeps or goes back. A row SHALL keep its icon. Lines between rows SHALL follow rule 2 of `docs/residencia/ux/08-protocolo-de-diseno.md`;
- every warning SHALL be a line of text with no background or border, contrasting at least 4.5:1 with the cream.

In round 2 (8 Dec 2026) Ignacio chose that «Tu cuenta y este teléfono» SHALL sit on the cream without a card, and that its only action, «Entrar con mi cuenta», SHALL be an ink outline button with no fill. Other buttons SHALL be weighed by rule 4 of `08-protocolo-de-diseno.md` when their screen is redesigned (#127). An automated contract test SHALL fail when a white boxed button or a boxed warning comes back.

#### Scenario: Leaving the bouquet file with changes
- **WHEN** the florist goes back or changes tab with unsaved changes in a bouquet
- **THEN** the screen is veiled and the house window grows from «‹ Catálogo» with «Descartar cambios» and «Seguir editando»
- **AND WHEN** she taps outside the window or goes back
- **THEN** the window closes, the bouquet keeps its changes and the focus returns to «‹ Catálogo».

#### Scenario: Deleting a bouquet
- **WHEN** the florist taps the ⋮ of the bouquet file and then the red «Borrar ramo»
- **THEN** the house window opens under the ⋮ with «Sí, borrar «Ramo Aurora»» and «Dejar de ofrecerlo»
- **AND WHEN** she presses Escape or taps outside the window
- **THEN** nothing is deleted and the focus returns to the ⋮.

#### Scenario: Cancelling an order
- **WHEN** the florist chooses what she agreed with the client on «Cancelar pedido»
- **THEN** «Confirmar cancelación» is a red row and «Conservar pedido» a blue row, each at least 48 px.

#### Scenario: A warning on an order
- **WHEN** an order shows «Confirma el folio con tu cliente»
- **THEN** the warning is a line of text with no background, contrasting at least 4.5:1 with the cream.

#### Scenario: A white box comes back
- **WHEN** a change brings back a secondary or destructive boxed button outside «Catálogo», a background on the warning, or a boxed button in the house window
- **THEN** `designContract.test.ts` fails before the change can close.
