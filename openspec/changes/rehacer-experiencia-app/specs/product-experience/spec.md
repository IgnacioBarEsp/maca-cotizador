## ADDED Requirements

### Requirement: Quote in ordered steps

A new quote SHALL advance through choosing a bouquet, adjusting its recipe and price, choosing the client, and reviewing and sending. Going back SHALL keep what was written in every step. The bouquet step SHALL show the active bouquets as photo cards with search, SHALL filter the same grid by budget, and SHALL offer to build one from scratch.

#### Scenario: Budget filters the same grid
- **WHEN** the florist turns on «Por presupuesto» and writes an amount
- **THEN** the grid shows only the bouquets that fit, or the closest ones with their floor when none fits.

#### Scenario: New client from the quote
- **WHEN** the florist writes a name and a phone and taps «Listo»
- **THEN** the client is saved and linked to the quote before the sheet closes, and a failed save keeps the written text in the open sheet.

#### Scenario: Leave the client for later
- **WHEN** the florist taps «Después»
- **THEN** the quote stays saved without a client and its card asks to choose one before sending.

### Requirement: Private client photos in the quote

The client step SHALL let the florist add up to 3 photos from the camera or the gallery and remove them with «Deshacer». The photos SHALL be stored with the quote, SHALL pass to its order and to another version, and SHALL NOT appear in anything shared.

#### Scenario: Add a photo
- **WHEN** the florist picks a photo in «¿Para quién?»
- **THEN** it is saved with the quote and survives later edits of the recipe.

### Requirement: Reserved confirmation

After an order is reserved, the app SHALL show «Apartado» with its delivery day, its shift or hour and what is still owed, and SHALL offer «Mandar comprobante» as its single filled action and «Ver pedido». The check SHALL be drawn once in 500 ms, or appear already drawn with «Reducir movimiento». Going back SHALL return to the tab where the florist started, never to the form.

#### Scenario: Reserved for delivery
- **WHEN** an order is reserved for Saturday the 19th in the first shift
- **THEN** the screen says «Sábado 19 de diciembre · Turno 1» and «Mandar comprobante» opens the receipt.

## MODIFIED Requirements

### Requirement: Quote editor on the base system with a counter view

The quote editor SHALL show the bouquet photo and name, its size when there are several, the full recipe with a − and + stepper around a typed quantity, and an action footer with the price and «Continuar». Cost, gain and tariffs SHALL only appear in the sheet that the footer opens with «Cambiar precio», so there is no separate counter mode. The sheet SHALL offer the tariffs with the names the florists use, a typed price, the cost and gain (a loss SHALL say «pierdes»), season prices when they exist, and the reason only when the rule requires it. The − of a line at one step SHALL remove the line with a 5 s «Deshacer». The editor SHALL render in Day; Night SHALL only be reachable with `?tema=noche` in a development or QA build. The editor SHALL NOT write colors, radii or fonts by hand.

#### Scenario: Cost stays out of the screen
- **WHEN** the editor is open with the price sheet closed
- **THEN** the screen shows no cost, gain or tariff.

#### Scenario: Tariff names
- **WHEN** the rule keeps the seed tariffs ×2.60, ×1.80 and ×1.75
- **THEN** the sheet reads «100 %», «80 %» and «75 %» with their prices, and a typed price marks none.

#### Scenario: Remove a flower with undo
- **WHEN** the florist taps − on a line at its last step
- **THEN** the line leaves the recipe and a notice offers «Deshacer» for 5 s.

#### Scenario: Day until lote 7
- **WHEN** a production build opens the editor with `?tema=noche`
- **THEN** the editor renders in Day.

#### Scenario: Large text
- **WHEN** the editor is captured at 360 × 800 with text at 200 %
- **THEN** no word is split, no box leaves the screen, every control measures at least 48 and no text sits under a control of its own line.

### Requirement: Quote card on the base system

The quote card SHALL show a «⋮» button named «Acciones de la cotización» when the florist has actions, the quote's state as the title, the client's document, and an action footer with the price, «Anticipo $X» and a single filled button. The document SHALL show the bouquet photo at 4:5 when there is one and SHALL reserve no space and give no instruction when there is none, followed by the bouquet name, its description, «Para: …», the price, «Anticipo para apartar (N %): $X», «Válida hasta el …» and the shop's name with the bow. The document SHALL always render on Day paper. Sharing SHALL leave the quote waiting for the client's answer with a 5 s «Deshacer», and only the florist's own «Ya la mandé» SHALL make the app say that it was sent. Cancelling SHALL ask for confirmation. The card SHALL NOT write colors, radii or fonts by hand.

#### Scenario: Ready to send
- **WHEN** a draft with a client and a price opens its card
- **THEN** the title says «Revisa y envía», the document shows the price, deposit and validity, and the footer shows the price, «Anticipo $X» and «Enviar».

#### Scenario: Shared
- **WHEN** the florist shares the card or marks it sent from «⋮»
- **THEN** the title says «Esperando respuesta de» and the client's first name, the footer offers «Ya aceptó», and «No le interesó», «No la mandé» and «Cancelar cotización» wait in «⋮».

#### Scenario: Without a photo
- **WHEN** the bouquet has no photo
- **THEN** the document starts with the bouquet name, with no empty box and no «Agrega una foto».

#### Scenario: Day paper in Night
- **WHEN** a QA build opens the card with `?tema=noche`
- **THEN** the screen renders in Night, the document renders in Day and a band says the image is always exported on light paper.

#### Scenario: Large text
- **WHEN** the card is captured at 360 × 800 with text at 200 %
- **THEN** no word is split, no box leaves the screen, every control measures at least 48 and «⋮» stays at least 8 px from the title.

### Requirement: Reserve an order on the base system

Reserving an order from an accepted quote SHALL take three screens with one question each, built from the base design system: the delivery day, how it is delivered, and the deposit. Going back, or leaving to the quote, SHALL keep every choice until the order is saved. The day SHALL be picked in a month calendar that shows how many orders each day already has and dims the days without delivery; a day less than 48 hours away SHALL warn and let the florist continue. «Recoge en tienda» SHALL ask for an optional hour and who picks it up; «A domicilio» SHALL ask for the shift, the street, references, the delivery cost and who receives it. The deposit screen SHALL name the promised amount, which the delivery cost SHALL NOT change, and SHALL ask whether it was already received with nothing chosen in advance. «Todavía no» SHALL save the order without a payment and without a reason. «Ya lo recibí» SHALL ask for the method and the day, «Hoy», «Ayer» or «Otro día», without typing. An amount above the total SHALL ask «Sí, anotar de más» before it can be saved. The footer SHALL show «Falta $X» or «Pagado $total» and a single filled action, «Apartar», which SHALL say why while it is off. The screens SHALL NOT write colors, radii or fonts by hand.

#### Scenario: With the promised deposit
- **WHEN** the florist reserves a $1,080.00 quote with a 50 % deposit and an $80.00 delivery, and says that she received the deposit
- **THEN** the title asks for $540.00, and the footer shows «Falta $620.00».

#### Scenario: Without a date
- **WHEN** the calendar opens
- **THEN** no day is chosen and «Continuar» is off with «Elige el día».

#### Scenario: Without a deposit
- **WHEN** the florist chooses «Todavía no»
- **THEN** «Apartar» saves the order waiting for its deposit, with no payment and no reason.

#### Scenario: Less than 48 hours
- **WHEN** the florist picks tomorrow
- **THEN** a notice says «Faltan menos de 48 horas para la entrega.» and «Continuar» stays on.

#### Scenario: A day without delivery
- **WHEN** the florist picks a day without delivery and then «A domicilio»
- **THEN** the screen says «Ese día no hay envíos» and offers «Cambiar el día».

#### Scenario: Large text
- **WHEN** the screens are captured at 360 × 800 with text at 200 %
- **THEN** no word is split, no box leaves the screen, every choice wraps into rows and every control measures at least 48.

### Requirement: A saved payment says how much and what is left

The payment sheet SHALL offer «Todo» with the current amount due when the order has a balance. After saving, the detail SHALL report the amount recorded and the result from a fresh balance: «Falta $Y», «Ya está pagado» or «Pagado de más $Z». Every money figure, including in an editable field once it loses focus, SHALL use a format such as `$1,040.00`. An overpayment SHALL require confirmation of the excess for that amount and that balance. When the order could not be read again after a write, the app SHALL show neither the stale balance nor cached payment or history amounts, keep a fixed notice with a way to read again, and refrain from confirming outcomes based on those stale figures.

#### Scenario: Settling the balance
- **WHEN** the florist uses «Todo» and saves $480.00 on an order with $40.00 paid of $520.00
- **THEN** the detail says «Pago de $480.00 anotado · Ya está pagado» and offers no direct further charge.

#### Scenario: Paying more than what is left
- **WHEN** the florist types $700.00 on an order with $520.00 left
- **THEN** the sheet says that $180.00 stay in the client's favour and «Guardar pago» stays off until she taps «Sí, anotar de más»; if another payment arrives meanwhile, she confirms again.

#### Scenario: A view not read again
- **WHEN** a payment is saved and reading the order again fails
- **THEN** the detail may confirm only the recorded payment amount; the detail, delivery and cancellation views, receipt, history and agenda hide the stale figures, and the notice «Tu cambio se guardó, pero esta pantalla puede mostrar datos anteriores.» stays with a way to read again until a read works.
