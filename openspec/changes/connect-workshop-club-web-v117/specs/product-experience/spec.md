## ADDED Requirements

### Requirement: Show the Club Florece progress in the web client profile

The web client profile SHALL show the row «Club Florece» with how many stamps of 8 the client's garden has, counted with the existing Club domain, and SHALL open the screen «Arreglo sorpresa» from that row when the garden is full.

#### Scenario: A garden in progress

- **WHEN** a florist opens the web profile of a client with three counting orders
- **THEN** the row «Club Florece» shows 3 of 8 and does not open the redemption screen

#### Scenario: A full garden

- **WHEN** the client's card in hand has 8 of 8 inside the Club dates
- **THEN** the row opens «Arreglo sorpresa» with the label «Canje · 8 sellos»

### Requirement: Redeem a full garden for a surprise arrangement on the web

The screen «Arreglo sorpresa» SHALL show the client's garden of 8 stamps, the text «Al confirmar, inicia un jardín nuevo. El regalo queda guardado en el taller y puedes deshacer el canje antes de entregarlo.», the section «Elige la entrega» and a confirmation that writes the redemption and its gift order in one write.

#### Scenario: Confirm the redemption

- **WHEN** the florist chooses an available pickup day and confirms
- **THEN** one redemption and one gift order at $0 to pick up on that day are saved together, and the client's next card starts at 0 of 8

#### Scenario: The write fails

- **WHEN** the server rejects the write or the session is revoked
- **THEN** neither the redemption nor the gift order is saved and the garden stays full

### Requirement: Choose an allowed pickup day

«Elige la entrega» SHALL say «De lunes a sábado, con dos días de anticipación. Primer día disponible para recoger, <fecha>.» and SHALL offer only days at least two calendar days after today in the workshop's time, from Monday to Saturday, outside the workshop's rest days and no-delivery days and outside the high-demand days of the strong dates; blocked days SHALL NOT be selectable and the high-demand notices SHALL only explain why.

#### Scenario: The first available day

- **WHEN** today is a Thursday with no rest day or strong date near
- **THEN** the first available day to pick up is the following Saturday

#### Scenario: High-demand days

- **WHEN** the next days are high-demand days of a strong date
- **THEN** those days cannot be chosen, the notice names the strong date and the first available day is the next allowed one

#### Scenario: A no-delivery day

- **WHEN** the workshop marked a day as a no-delivery day
- **THEN** that day cannot be chosen to pick up the gift

#### Scenario: A stale phone sends a forbidden day

- **WHEN** a phone sends a pickup day that is too soon, a Sunday, a rest day, a no-delivery day or a high-demand day
- **THEN** the server rejects the write with `bad_pickup_date` and nothing is saved

### Requirement: Redeem each card once across phones

The server SHALL keep at most one active redemption and one gift order per card of a group of merged clients, recount the garden from its own records before accepting a redemption, store a redemption only with its gift order in the same write and answer a second redemption of the same card with `id_in_use` and the stored record.

#### Scenario: Two phones redeem the same card

- **WHEN** two phones offline redeem the same full card and then sync
- **THEN** the server keeps the first redemption and its gift, the second phone adopts it, and the workshop has one gift

#### Scenario: A redemption without its gift

- **WHEN** a phone sends a redemption record without its gift order
- **THEN** the server rejects it with `bad_gift`, stores nothing and the 8 stamps stay available

#### Scenario: A phone with an old count redeems

- **WHEN** a phone redeems a card that the server counts as not full, because an order was cancelled or another card was already redeemed
- **THEN** the server rejects it with `jardin_incompleto` or `tarjeta_equivocada` and nothing is saved

### Requirement: Undo the redemption before the gift is delivered

Undoing SHALL apply only to the latest active card of the group, cancel its gift order and return the 8 stamps in one write, and the server SHALL reject it when the gift was delivered or any revision changed. Cancelling or deleting a gift order that was not delivered SHALL undo its redemption in the same write, with the same rules.

#### Scenario: Undo in time

- **WHEN** the florist undoes the latest redemption whose gift was not delivered
- **THEN** the redemption is marked undone, its gift order is cancelled and the garden shows 8 of 8 again

#### Scenario: Deliver and undo at once

- **WHEN** one phone delivers the gift while another undoes the redemption
- **THEN** the server accepts only the write that arrives first, and the other phone sees the gift delivered or the redemption undone

#### Scenario: The gift is cancelled in Pedidos

- **WHEN** a florist cancels the gift order of the latest card from Pedidos
- **THEN** its redemption is undone in the same write, the garden shows 8 of 8 again and the card can be redeemed again without `id_in_use`

#### Scenario: Undo with unsent writes

- **WHEN** the phone has writes waiting to be sent
- **THEN** the screen does not offer to undo until they are sent

### Requirement: Show the state without a full garden

When the screen opens or returns without a full garden available, it SHALL show «Ya no hay un jardín completo disponible.» with «Abrir la ficha».

#### Scenario: Another phone redeemed first

- **WHEN** the server answers `id_in_use` because another phone redeemed the card
- **THEN** the screen shows «Ya no hay un jardín completo disponible.» and «Abrir la ficha» returns to the client's profile

### Requirement: Keep the redemptions saved on a phone

The app SHALL upload once each active redemption kept in the phone's meta with its $0 gift order in the same write, adopt any that the server already has and clear the meta only after the server confirmed all of them.

#### Scenario: A phone with earlier redemptions

- **WHEN** a phone that redeemed cards before the entity existed starts with the entity
- **THEN** each of its redemptions is on the server once, and the notice «El canje se guarda solo en este teléfono» no longer shows
