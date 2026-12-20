## ADDED Requirements

### Requirement: Turn on order tracking from workshop settings

Ajustes del taller SHALL show the section «Seguimiento de pedidos» of v1.17 with the switch «Activar en pedidos nuevos», its small text, the field «Folio de un pedido anterior» and the link «Abrir consulta de folio», and SHALL let an account with the right permission turn tracking on for new orders or for one earlier order.

#### Scenario: Turn on for new orders

- **WHEN** an account allowed to edit the catalog, prices and rules turns on «Activar en pedidos nuevos»
- **THEN** the workshop setting is written on the read revision and every order created afterwards starts with tracking on

#### Scenario: Turn on an earlier order by folio

- **WHEN** an account allowed to manage orders types the folio of an order of the active workshop and turns on «Activar para <folio>»
- **THEN** that order is written with tracking on and the section offers «Ver seguimiento de <folio>» and «Ver pedido y elegir foto»

#### Scenario: Copy the link

- **WHEN** a florist chooses «Copiar enlace» on an order with tracking on
- **THEN** the link with its code is copied and the notice «Enlace copiado · Comparte también el folio» appears

#### Scenario: Unknown folio

- **WHEN** the typed folio matches no order of the active workshop
- **THEN** the section says it found no order and writes nothing

#### Scenario: Account without permission

- **WHEN** an account without the required permission tries to change either switch
- **THEN** the server rejects the write and nothing changes

### Requirement: Generate the tracking code on the server

The server SHALL generate an unguessable tracking code when an order's tracking is turned on, a new code each time it is turned on again, and SHALL refuse any device write that sets the code.

#### Scenario: First activation

- **WHEN** an order's tracking is turned on for the first time
- **THEN** the server stores a random code of about 50 bits and the instant of activation in the same write

#### Scenario: Turn off and on again

- **WHEN** an order's tracking is turned off and later turned on again
- **THEN** the server stores a new code and the earlier link no longer opens the order

#### Scenario: A device sets the code

- **WHEN** a device operation writes the tracking code or its instant
- **THEN** the server rejects the operation

### Requirement: Open public tracking only with folio and code

The public tracking page SHALL open an order only with its folio and its current code, without a session, and SHALL answer every other case with the same not-found response under a request limit.

#### Scenario: Open a shared link

- **WHEN** someone opens a shared tracking link that carries the current code in the fragment and types the order's folio
- **THEN** the page sends both in the request body, shows «Buscando tu pedido…» and then the order's tracking

#### Scenario: Folio alone or wrong code

- **WHEN** a request carries an unknown folio, a folio without code, a wrong code, an order with tracking off or an expired tracking
- **THEN** the server answers the same not-found response without saying which case it was, and the page shows «No pudimos consultar este folio. Revisa el número o pide al taller que active este pedido.»

#### Scenario: Network failure

- **WHEN** the page cannot reach the server
- **THEN** it shows «No pudimos conectar con el taller. Intenta de nuevo.»

#### Scenario: Too many attempts

- **WHEN** an address passes the per-minute limit or a folio passes the hourly limit of failed attempts
- **THEN** the address limit stops the lookup. The folio limit rejects further wrong codes, and a matching current code still opens that order

### Requirement: Show only minimal public data

The public tracking response SHALL hold only the brand, folio, description, the v1.17 stage, modality, delivery date, shift and the chosen photo, and SHALL never hold the delivery time, money, personal fields, notes or reference photos.

#### Scenario: Read the tracking

- **WHEN** a valid request opens an order in preparation with a chosen photo
- **THEN** the page shows «¿Cómo va tu ramo?», the folio, the description, the stage «En preparación», the modality, the date, the shift and the photo, without the delivery time

#### Scenario: Stage by modality

- **WHEN** an order is ready or delivered
- **THEN** the stage reads «Listo» or «Entregado» for a home delivery and «Listo para recoger» or «Recogido» for a pickup

#### Scenario: Order without deposit

- **WHEN** the order still waits for its deposit
- **THEN** the stage reads «Aceptada · Falta apartar», and no stage of a quote without an order is shown

#### Scenario: Keep private data out

- **WHEN** the order has a total, payments, a cancellation agreement, client or recipient names and phones, an address, a card message, notes or reference photos
- **THEN** none of them appears in the response or the page

#### Scenario: Choose a reference photo

- **WHEN** a device sets as tracking photo a key held in the reference photos of the order or its quote
- **THEN** the server rejects the write

### Requirement: Expire public tracking

Public tracking SHALL stop answering when the order's tracking is turned off, once its delivery or cancellation is older than the workshop's delivery-data retention days, or once the retention removes its delivery data.

#### Scenario: After the retention period

- **WHEN** the order's delivery or cancellation is older than the workshop's delivery-data retention days
- **THEN** a request with the right folio and code gets the not-found response

#### Scenario: Delivery data removed

- **WHEN** the retention has removed the order's delivery data
- **THEN** a request with the right folio and code gets the not-found response

#### Scenario: Turned off

- **WHEN** a florist turns off the order's tracking
- **THEN** the next request with the earlier folio and code gets the not-found response
