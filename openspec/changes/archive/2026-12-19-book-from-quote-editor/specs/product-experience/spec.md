## ADDED Requirements

### Requirement: Book from the workshop web quote draft

The workshop web draft editor SHALL offer «Apartar pedido», named «Apartar opción N» when the draft has two options, to accounts that can write orders, and one tap SHALL save the draft, record it as sent by other means without a folio and then accepted in the visible option, in the two ordered writes the server accepts, and open Apartar naming that option, without showing «Esta función aún no está disponible.».

#### Scenario: Book the visible option

- **WHEN** the florist with permission to write orders taps «Apartar pedido» in a draft that saves
- **THEN** the draft is saved, recorded as sent without a folio and then accepted in the visible option, and Apartar opens on that quote with focus on its title

#### Scenario: Draft with two options

- **WHEN** the draft has two options
- **THEN** the button says «Apartar opción N» for the visible option, only that option is accepted and Apartar shows «Opción N · ramo · tamaño»

#### Scenario: No permission to write orders

- **WHEN** the account cannot write orders
- **THEN** the draft footer shows «Revisar mensaje» without «Apartar pedido», and nothing is saved or recorded if the booking reaches the desk anyway

#### Scenario: Recording fails

- **WHEN** recording the send or the acceptance fails
- **THEN** any send already recorded is removed, the draft reopens from what was saved and says «No se pudo apartar. Vuelve a intentarlo.», and if the send cannot be removed Mis cotizaciones opens in «Por responder» with «No se pudo apartar. Quedó en Por responder.»

#### Scenario: Back from Apartar opened from the draft

- **WHEN** the florist taps «Volver» in Apartar opened from the draft and the quote has no order
- **THEN** the acceptance and then the send are removed, Apartar stays busy until the draft reopens with focus on its booking button, and if they cannot be removed Mis cotizaciones opens where the quote stayed, «Falta apartar» or «Por responder», saying so

#### Scenario: Tab from Apartar opened from the draft

- **WHEN** the florist taps a tab in Apartar opened from the draft and the quote has no order
- **THEN** the acceptance and the send are removed before going where tapped with «Borrador guardado en Mis cotizaciones», and if they cannot be removed the notice says where the quote stayed; the account button does not leave Apartar

#### Scenario: Book the same option again

- **WHEN** the florist goes back from Apartar and books the same option of the same draft again
- **THEN** Apartar opens with what was typed in it before

### Requirement: Leave the workshop web quote draft by saving it

«Volver» and the tab bar in the workshop web draft editor SHALL save the draft like «Guardar y salir» and go where the florist tapped with «Borrador guardado en Mis cotizaciones», «Volver» SHALL return to where the draft was opened, and when what was typed cannot be saved the florist SHALL confirm before losing it.

#### Scenario: Back from the draft

- **WHEN** the florist taps «Volver» in the draft and it saves
- **THEN** the screen the draft was opened from opens with «Borrador guardado en Mis cotizaciones»: Mis cotizaciones in the tab the florist picked, Clientes or the start of Cotizar

#### Scenario: Tab from the draft

- **WHEN** the florist taps Cotizar, Agenda, Clientes, Más or Avisos with the draft open and it saves
- **THEN** the destination opens with «Borrador guardado en Mis cotizaciones»

#### Scenario: Save fails on leaving

- **WHEN** the save fails on leaving and the draft has something typed
- **THEN** the house window «No se pudo guardar» opens with focus on «Seguir editando», which keeps everything, and «Salir sin guardar» goes where tapped without the saved notice

#### Scenario: Leave an empty new draft

- **WHEN** a new draft the florist has not touched (one option with no bouquet, flowers, description, photo, price, name, budget, job or client) cannot be saved on leaving
- **THEN** the editor closes without asking and without a notice

#### Scenario: Undo pending on leaving

- **WHEN** «Deshacer» is still pending
- **THEN** nothing is saved, nothing navigates and «Espera a que termine Deshacer.» appears
