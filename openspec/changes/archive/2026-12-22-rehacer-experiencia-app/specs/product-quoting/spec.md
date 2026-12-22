## ADDED Requirements

### Requirement: Save a typed client without inferring a contact channel

The client creation logic SHALL preserve a valid new name and an optional normalized phone. Without an explicit channel it SHALL use the generic channel supported by the existing dictionary and SHALL NOT attribute a specific contact method.

#### Scenario: Name from the quote
- **WHEN** the florist saves a new name from the quote without a phone or contact method
- **THEN** the record is retrievable by name and the result supplies its identifier without claiming WhatsApp.

#### Scenario: Known contact details
- **WHEN** the florist supplies a phone and explicitly chooses a channel
- **THEN** the saved client retains the normalized phone and the selected channel.

#### Scenario: A phone that is already saved
- **WHEN** the phone she writes belongs to another saved client
- **THEN** the app names that client and does not write a duplicate.

## MODIFIED Requirements

### Requirement: Reference prices and the final price

The editor SHALL keep the final price in its footer, and «Cambiar precio» SHALL open the sheet «Precio» with one reference price for each configured price, a field to write another price, and the cost with the gain or the loss, using the workshop's independent multipliers when the quote takes its price snapshot. The reference prices SHALL be a single-choice group, and the reference the final price stands on SHALL be the only one marked; choosing another reference SHALL take one tap and SHALL set the final price to it. A reference she chose, or the one the quote started with, SHALL keep the final price linked to its rule, so that later quantity, line, size or season changes recalculate the final price with that same reference; only a final price the florist writes SHALL stay fixed and offer the new reference price; when the written price equals a reference, that reference SHALL be marked and touching it SHALL change nothing. The final price SHALL be prefilled with the complete price at 100 %, and the florist SHALL be able to edit it. When the final price matches no reference, no reference SHALL be checked and the quote SHALL store the effective factor with four decimals, without showing it. When the final price is below the lowest reference price or the cost of the lines charged at their own price, the price sheet SHALL offer «Motivo del precio (opcional)» with «Cliente recurrente», «Ramo sencillo», «Flor de temporada barata» and «Otro» with text. The product SHALL allow the florist to close the price sheet, continue, save and send with the reason empty, and SHALL retain a provided reason, which SHALL stay private. When no line carries the factor, the effective factor SHALL NOT be stored.

#### Scenario: References and the effective factor
- **WHEN** a quote costs 100.00, every line carries the factor, and the prices in «Como en tu Excel» are ×2.6, ×1.8 and ×1.75
- **THEN** the reference prices are 260.00, 180.00 and 175.00
- **AND WHEN** the florist writes a final price of 210.00
- **THEN** the quote stores `2.1000`, checks no reference, and the reason stays optional.

#### Scenario: Choosing a reference price in one tap
- **WHEN** the florist opens «Precio» in a quote at its price at 100 %
- **THEN** the reference prices and the cost are visible, with the check on the price at 100 %
- **AND WHEN** the florist taps another reference price
- **THEN** the final price becomes that reference, the check moves to it and the gain is recomputed.

#### Scenario: A chosen reference follows the recipe
- **WHEN** the florist taps the checked price at 100 % or another reference price of a quote with one stem, and then adds a stem with +
- **THEN** the final price becomes the same reference recomputed for two stems, the check stays on it, and no reason or suggestion appears
- **AND WHEN** she writes that same amount instead and then adds a stem
- **THEN** the written price stays fixed and the editor offers the new price at 100 %.

#### Scenario: A discount below the lowest reference
- **WHEN** the final price of that quote is 170.00, below the lowest reference price of 175.00
- **THEN** the price sheet offers an optional reason and the florist can save and send it with the reason empty.

#### Scenario: Only lines charged at their own price
- **WHEN** every line of a quote is charged at its own price
- **THEN** no effective factor is stored.

#### Scenario: Below the cost of the lines charged at their own price
- **WHEN** the final price is below the cost of the lines charged at their own price
- **THEN** the product shows the loss near the price and permits saving with the reason empty.

#### Scenario: Independent references in a new quote
- **WHEN** a florist starts a quote for a bouquet costing $200 entirely subject to the factor, with base × 2.6 and the legacy «80 %» price at × 1.8
- **THEN** the «80 %» reference is $360 and its initial final price is $520.

### Requirement: Minimal client file

A client file SHALL hold the name, the phone normalized to E.164 (a 10-digit number gets +52), the contact channel and short notes. The florist SHALL find a client by name, ignoring case and accents, or by phone, in any format. A sent quote (or non-counter accepted quote) SHALL need a client. A phone that another file already has, in any format, SHALL NOT create a second file: the product SHALL name that client and offer her file.

The «Clientas» list SHALL show each person's name and one relationship datum: delivered-order count when there is one, otherwise sent-quote count when there is one, otherwise «Nueva». The file SHALL be its own screen with the name, the relationship level, the phone, «Llamar» and «Escribir», the note, one line for Club Florece, her orders, her quotes and «Nueva cotización» as its only filled button. Neither screen SHALL show prices, balances, folios, quote states or order states.

Without a complete phone, «Llamar» and «Escribir» SHALL be off and one line SHALL say why and offer to fix it. «Escribir» SHALL open WhatsApp directly only when the florist recorded that channel; otherwise it SHALL ask between WhatsApp and a text message. A file without an explicit channel SHALL NOT name one. No message SHALL be prefilled or sent and no call SHALL be completed by the app.

«Agregar clienta», and the row that offers what was searched, SHALL open a screen with name, optional phone, contact channel and note; «Editar» SHALL open the same screen with her data. Nothing SHALL be written until «Guardar». Leaving with something written SHALL offer to save, discard or keep editing. A phone SHALL be complete when it has ten Mexican digits, alone or after 52, 521, +52 or +521, or when it carries another country's «+» code and 8 to 15 digits; an incomplete phone SHALL NOT be offered, saved, matched to a client or dialled. An equal name, or a phone that without its «+» is another client's, SHALL only warn and offer that file. From another client's file the screen SHALL show only the name; the sheet of a quote SHALL also show her phone, to tell equal names apart, and never her note. If someone else changed the same datum meanwhile, the product SHALL say it and SHALL write only after «Guardar» is tapped again.

Orders SHALL count only when readable, non-practice and in state `entregado`, including those pending synchronization. The levels SHALL be «Nueva» with zero or one delivered order, «Frecuente» with two to five, and «Clienta de casa» with six or more. A quote with a readable associated order SHALL appear once, as that order. When an unreadable quote or order may belong to a client, the product SHALL say that some may be missing.

#### Scenario: Searching by phone
- **WHEN** the florist types «555 000 0001» and a fictitious client has the phone +525550000001
- **THEN** that client appears.

#### Scenario: Sending without a client
- **WHEN** the florist shares a draft that has no client
- **THEN** the product first asks for the client and sends the quote only after she picks or creates one.

#### Scenario: A repeated phone
- **WHEN** the florist types for a new client the phone of an existing one, in any format
- **THEN** the screen says whose phone it is and its only filled button opens that file
- **AND** no second file is created, also when that client reaches this phone just before saving.

#### Scenario: The list shows only people
- **WHEN** the florist opens «Clientas» with fictitious clients who have quotes and orders with different prices and states
- **THEN** every row contains only the name and one relationship datum.

#### Scenario: The relationship datum has one priority
- **WHEN** one fictitious client has two delivered orders, another has one sent quote and another has neither
- **THEN** their rows say «2 pedidos», «1 cotización» and «Nueva».

#### Scenario: Level boundaries
- **WHEN** fictitious clients have zero, one, two, five and six delivered non-practice orders respectively
- **THEN** their levels are «Nueva», «Nueva», «Frecuente», «Frecuente» and «Clienta de casa».

#### Scenario: A file without a phone
- **WHEN** the florist opens the file of a client without a phone
- **THEN** «Llamar» and «Escribir» are off and one line says the phone is missing and offers to add it.

#### Scenario: Contact actions never act by themselves
- **WHEN** a fictitious client has phone +525550000001 and no explicit channel, and the florist taps «Escribir»
- **THEN** the product asks between WhatsApp and a text message and only opens the chosen app
- **AND WHEN** her channel is WhatsApp
- **THEN** «Escribir» opens it directly.

#### Scenario: Leaving a new client without saving
- **WHEN** the florist writes a name or a phone and goes back
- **THEN** the product offers «Guardar», «Descartar» and «Seguir editando», and discarding writes nothing.

#### Scenario: An incomplete phone
- **WHEN** the florist writes a Mexican phone with 8, 9 or 11 digits
- **THEN** it is not saved and the screen says to complete it or leave it empty.

#### Scenario: A phone with a stray plus sign
- **WHEN** a fictitious client has the phone 55 5000 0001 and the florist writes «+55 5000 0001» for a new one
- **THEN** the screen names that client and offers her file, and still lets her save the number as another country's.

#### Scenario: An equal name
- **WHEN** the florist writes a name that a fictitious client already has, ignoring case and accents
- **THEN** the screen says so and offers her file, and «Guardar» stays available.

#### Scenario: A client's orders
- **WHEN** the florist opens a file with converted orders
- **THEN** each one shows what it was and its date, without folio, total, balance or state, and opens the order.

#### Scenario: A new quote for this client
- **WHEN** the florist taps «Nueva cotización» on a file and chooses a bouquet
- **THEN** the quote opens with that client already assigned.

#### Scenario: The account is disconnected with something written
- **WHEN** the florist has a name and a phone written for a new client, or an amount and a note in an order's sheet, and the account is disconnected or replaced
- **THEN** nothing of what was written appears under the other account, and opening the sheet or the screen again starts it blank.

#### Scenario: The app locks with a sheet open
- **WHEN** the app locks with a sheet open
- **THEN** only the lock shows, and no key or touch reaches the sheet
- **AND WHEN** the app is unlocked
- **THEN** the sheet opens again with what was written and nothing was saved meanwhile.
