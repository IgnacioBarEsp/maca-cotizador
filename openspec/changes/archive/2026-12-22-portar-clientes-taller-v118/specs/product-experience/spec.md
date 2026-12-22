## ADDED Requirements

### Requirement: Client directory groups active work and keeps search fixed

The v1.18 web client directory SHALL show `Clientes`, `Nuevo cliente` and `Buscar nombre o teléfono` in a fixed top area while only the list scrolls. Without an active search it SHALL group clients under `Con pedido en curso` and `Las demás` (or `Todas` when no client has an active order) with counts, sorting active-order clients by next live delivery date and then name, and the rest by name. Each row SHALL show portrait or initials with the drawn ring, name, phone and channel, the next delivery in house form, `Resta $X` in gold when money is owed, otherwise the state word in its semantic color, and `Regalo listo` when the Club card has 8 stamps. The accessible name SHALL include the client, next delivery and amount due when present. Search SHALL match name or phone, show a flat name-sorted list, and when empty offer `Borrar búsqueda` and `Nuevo cliente`.

#### Scenario: Grouped directory with active and idle clients

- **WHEN** a florist opens Clientes with clients who have live orders and clients without them
- **THEN** the list shows `Con pedido en curso` and `Las demás` with their counts
- **AND** active-order clients appear by nearest delivery date then name and the rest by name

#### Scenario: Fixed search and empty search result

- **WHEN** the florist scrolls the client list and then searches for a name or phone with no match
- **THEN** the title, `Nuevo cliente` and search remain fixed while only the results move
- **AND** the empty result offers `Borrar búsqueda`, which clears and focuses the search, and `Nuevo cliente`

#### Scenario: Row shows nearest delivery and gold balance

- **WHEN** a client has a live order with a delivery date and an outstanding balance
- **THEN** the row shows the nearest delivery in house form and `Resta` with the amount in gold
- **AND** when the order is paid the row shows its state word in the corresponding semantic color
- **AND** a client with 8 Club stamps also shows `Regalo listo`

### Requirement: Client profile keeps one primary action and complete history

The client profile SHALL show the client face or initials, name, phone and channel, `Editar`, a summary of orders, amount paid and start date, a favor balance only when a cancelled order chose to keep the paid amount as credit, the internal note when present, and one primary action `Cotizar para <first name>` plus `Contactar`. `Cotizar para` SHALL open the quote flow with that client preselected and returning SHALL land back on the client context without losing the recipe. The profile SHALL show current and previous orders with bouquet, delivery, state and `Resta` or `Pagado`, quotes with their state and price, and the `Fichas reunidas` slot. Empty lists SHALL explain that there are still no orders or quotes.

#### Scenario: Start a quote for the client and return

- **WHEN** the florist taps `Cotizar para Ana` on Ana's profile
- **THEN** the quote flow opens with Ana preselected as the client
- **AND** going back returns to the client context without losing the quote recipe

#### Scenario: Favor balance and history

- **WHEN** a client has a cancelled order whose paid amount was kept as favor balance and also has orders and quotes
- **THEN** the profile shows `Saldo a favor` with the exact amount and explanation, and lists orders and quotes without duplicating them

#### Scenario: Client action sheet keeps context

- **WHEN** the florist opens the client action sheet
- **THEN** it shows the face, phone, next delivery with balance or `Sin pedidos en curso`, and Club count when present
- **AND** `Mover a la papelera` appears apart from the ordinary actions and keeps the existing confirmation and recovery behavior

### Requirement: Club Florece lists only stamp-earning orders and explains its rule through a question button

The `Club Florece` row SHALL show 8 dots, the current count of 8 or `Regalo listo`, and a `?` button named `Cómo suma un sello en Club Florece`. The `?` SHALL open a small dialog with the rules: delivered and settled order, $500 or more in flowers and details, shipping, cuts and the gift do not count, the configured date window, and 8 stamps for a surprise arrangement; closing SHALL return focus to `?`. The card detail SHALL be labelled `Ver sus sellos` and SHALL list only orders that added a stamp plus the gift when present, never orders that did not count.

#### Scenario: Non-counting orders are absent from the Club detail

- **WHEN** a client has delivered and paid orders, one order under the minimum and one gift order
- **THEN** `Ver sus sellos` lists only the orders that added a stamp and the count equals the existing Club domain count
- **AND** the non-counting and gift orders do not appear in that detail

#### Scenario: Rules dialog opens from the question button

- **WHEN** the florist presses `?` next to `Club Florece` and then closes the dialog with its button or Escape
- **THEN** the small dialog shows the Club rule and configured date window when present
- **AND** focus returns to the `?` button

#### Scenario: No stamp-earning orders yet

- **WHEN** no order of the client has added a stamp
- **THEN** the detail shows `Todavía ningún pedido suma sello.` and no false counting rows

### Requirement: Redeem eight stamps with delivery and dedication and undo before delivery

With 8 stamps available, the client SHALL be able to open the surprise-arrangement redemption, see `Canje · 8 sellos`, choose an allowed delivery day and time under the existing Club calendar rules, write the card dedication, and confirm. Confirming SHALL use the existing redemption and gift-order contract in one write, leave the garden at 0 of 8, and keep the garden full if the write fails. `Deshacer canje` SHALL be offered only for the latest active redemption whose gift has not been delivered, SHALL ask confirmation, and SHALL restore the 8 stamps; it SHALL not be offered while writes are pending. The server SHALL reject forbidden pickup dates and racing or repeated redemptions without duplicating a gift or stamp.

#### Scenario: Confirm redemption and undo before delivery

- **WHEN** the florist chooses a valid delivery day and time, writes a dedication and confirms the redemption
- **THEN** one redemption and its gift order are saved with that delivery and dedication and the next card starts at 0 of 8
- **AND** `Deshacer canje` restores the 8 stamps and cancels the gift only after confirmation and before delivery

#### Scenario: Invalid pickup or failed write

- **WHEN** the florist submits a forbidden pickup day or the server rejects the write
- **THEN** the write is rejected with the existing error and neither redemption nor gift is saved
- **AND** an invalid pickup sent directly to the server is rejected with `bad_pickup_date`

#### Scenario: Gift delivered or another phone redeems first

- **WHEN** the gift is delivered or another phone has already redeemed the same card
- **THEN** `Deshacer canje` is not offered after delivery and the other phone adopts the single existing redemption without creating a second gift

### Requirement: Desktop split layout and 200 percent reflow without horizontal overflow

From 1100 px wide, Clientes SHALL show the list and the profile side by side, with the list in its own sticky scroll column and the selected row marked with `aria-current` and the selection mark. Selecting another client SHALL replace the profile in place while preserving the list scroll position. With no selected client the right side SHALL show `Elige una clienta` and `Su ficha abre aquí, sin perder la lista.`. Below 1100 px the layout SHALL remain a single screen with its back control. Crossing the 1100 px threshold and using 200 percent text or zoom at 360, 390 and 1280 px in day and night SHALL keep all labels, amounts and controls readable with zero horizontal overflow, including not reproducing the 2 px overflow of the prototype, and without hiding the undo or confirmation paths.

#### Scenario: Select another client beside the list

- **WHEN** the viewport is at least 1100 px wide and the florist selects another client in the list
- **THEN** the profile changes in place, the selected row shows the current selection mark and the list keeps its scroll position

#### Scenario: Breakpoint and 200 percent reflow

- **WHEN** the viewport crosses 1100 px or text is enlarged to 200 percent at 360, 390 or 1280 px in day and night
- **THEN** the layout switches without losing the current screen state
- **AND** measured horizontal overflow is 0 px, no label or amount is clipped, and targets remain at least 48 px

### Requirement: Client form offers four channels, preserves legacy channels on read, and validates conditional phone

The client form SHALL offer `WhatsApp`, `Instagram`, `Mostrador` and `Teléfono` for new and edited clients. Records stored with legacy `facebook`, `plataforma`, `otro` or another existing channel value SHALL stay readable, displayed with their stored label, and preserved when an edit does not change the channel. Phone SHALL be required for `WhatsApp` and `Teléfono` with a valid normalized phone, and optional for the other channels. A duplicate normalized phone SHALL offer the existing profile and SHALL NOT create a second profile or merge automatically. The six-channel `Apartar` form SHALL remain unchanged in this change.

#### Scenario: Four-channel form and legacy preservation

- **WHEN** a florist creates a client or edits a client whose stored channel is `plataforma` or another legacy value
- **THEN** a new client can choose only `WhatsApp`, `Instagram`, `Mostrador` or `Teléfono`
- **AND** the legacy value remains visible and is saved unchanged when the florist edits another field

#### Scenario: Conditional phone requirement

- **WHEN** the florist saves `WhatsApp` or `Teléfono` without a complete valid phone
- **THEN** the form explains the missing or invalid phone and does not write
- **AND** `Instagram`, `Mostrador` and legacy non-phone channels can be saved without a phone

#### Scenario: Duplicate phone offers the existing profile

- **WHEN** the entered phone normalizes to another active profile in the same workshop
- **THEN** the form offers to open that existing profile
- **AND** no new profile is created and no automatic merge happens

### Requirement: Reunification and separation reuse the existing writer and undo

Duplicate suggestions and the actions reunir, mantener separadas, separar and deshacer SHALL reuse the existing authenticated #629 profile writer, projection, receipts, journal and undo contract. No new route, table, field or flag SHALL be added for reunification. Operations SHALL require explicit confirmation, SHALL preserve original histories, orders, quotes, stamps and Club attribution, and SHALL acknowledge the exact operation before showing it as saved. Stale revisions, session or workshop changes, missing permissions, Club attribution uncertainty and retries SHALL preserve data and explain the refusal or pending state.

#### Scenario: Join and undo through the existing writer

- **WHEN** the florist confirms reunification of a duplicate pair with valid permissions and retries the same operation
- **THEN** the existing #629 writer records one reversible operation and the existing projection shows each history once
- **AND** `Deshacer` restores the original separate profiles and receives focus after the acknowledgement

#### Scenario: Keep separate, split and unsafe operations

- **WHEN** the florist keeps two profiles separate, later separates a joined profile, or an operation is blocked by uncertain Club attribution or stale data
- **THEN** allowed operations use the existing undo receipts and preserve histories and stamps
- **AND** blocked or stale operations leave profiles, stamps and histories unchanged and explain why

### Requirement: Gestures are shortcuts, focus is preserved, and effects follow reduced motion and preferences

Any gesture in Clientes SHALL be only a shortcut: an equivalent visible button or menu action with at least a 48 px target SHALL remain available and focus SHALL be manageable without the gesture. Dialogs, sheets and action controls SHALL return focus to their opener when closed. The interface SHALL reuse `themeStyle117` and `kitWeb`; sound and vibration SHALL stay independently off by default and respect stored preferences, and system reduced motion or stored `motion: reducido` SHALL disable movement, transforms and animations, allowing only opacity of 150 ms or less when needed for a state change. Missing or rejected sound or vibration APIs SHALL stay silent, undo and confirmation SHALL remain available, and effects SHALL not duplicate.

#### Scenario: Alternative path without gestures

- **WHEN** a florist uses only keyboard or buttons for a client row, sheet or dialog action
- **THEN** every action is reachable through the visible control and focus returns to the control that opened the surface

#### Scenario: Reduced motion and effect switches

- **WHEN** reduced motion is active by system or saved preference, or sound and vibration switches are off or unavailable
- **THEN** no motion animation runs, static state and undo/confirmation remain, and no sound or vibration is required to understand or complete the action

### Requirement: Client data stays private, scoped and verified on the real shell

Client data SHALL remain scoped to the current session, account and workshop. External or public views and monthly backups SHALL NOT expose private client data or portraits, and tests SHALL use only fictional data and fictional photos. The change SHALL preserve privacy assertions for external views, Club and retry behavior while adapting the Edge fixtures to the current shell, and SHALL prove the real flows end to end: client→quote, create/dedupe/join/split, stamps→redeem→undo, negative cases and 200 percent text.

#### Scenario: External views and fixtures keep private data out

- **WHEN** private client fixtures are rendered or an external view is opened
- **THEN** no private client values or real photos appear in external output and the privacy assertions pass

#### Scenario: Real end-to-end flows pass

- **WHEN** the end-to-end run uses the current shell, store and Worker validation path with fictional data
- **THEN** it covers client to quote, create/dedupe/join/split, stamps to redeem and undo, negative cases and 200 percent text without weakening existing coverage
