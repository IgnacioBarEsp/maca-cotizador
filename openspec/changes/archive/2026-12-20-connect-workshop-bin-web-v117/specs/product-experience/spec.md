## ADDED Requirements

### Requirement: Browse the workshop bin on the web

The workshop SHALL let a florist open Papelera from Más and list the clients, cancelled orders, bouquets and supplies of the active workshop that are in the bin, with the filters Todo, Clientes, Pedidos, Ramos e Insumos and the search «Nombre o folio».

#### Scenario: Open the bin

- **WHEN** a florist chooses Papelera in Más
- **THEN** the screen shows the filters, the search and the records in the bin of the active workshop

#### Scenario: Show the empty states

- **WHEN** the bin has no records, the chosen filter has none, or the search finds none
- **THEN** the screen shows «La papelera está vacía.», «No hay registros de este tipo.» or «Sin resultados para esa búsqueda.» respectively

#### Scenario: Search by name or folio

- **WHEN** the florist types part of a name or an order folio, with or without accents or capitals
- **THEN** the list keeps only the matching records

### Requirement: Move records to the bin with undo

Removing a client, bouquet or supply SHALL move it to the bin through the sheet «Mover a la papelera» instead of deleting it, remove it from active lists and pickers, keep its historical references and offer Deshacer.

#### Scenario: Read the sheet

- **WHEN** a florist chooses to remove a client, bouquet or supply
- **THEN** the sheet shows «Conservar ficha» or «Conservar <tipo>», the red link «Mover a la papelera» and the note «Se conservan pedidos, pagos y cotizaciones. Puedes recuperar este cliente en Más → Papelera.» (or «este ramo», «este insumo» by type)

#### Scenario: Move and undo

- **WHEN** the florist confirms Mover a la papelera and then chooses Deshacer in the notice «En Más → Papelera.»
- **THEN** the record leaves the active lists, and Deshacer returns it when no other write happened in between

#### Scenario: Deshacer after 15 minutes

- **WHEN** an account that is not an administrator chooses Deshacer 15 minutes or more after the move, by the server's clock of that write
- **THEN** the server rejects it with `forbidden`, the notice says «Pasaron 15 minutos. Pide a una administradora que lo recupere.» and the record stays in the bin

#### Scenario: Keep historical references

- **WHEN** a client, bouquet or supply is in the bin
- **THEN** its orders, payments and quotes still show it, the server rejects a new quote for a client in the bin, and an order of a quote already accepted is still booked

### Requirement: Only an administrator recovers

The server SHALL accept recovering a record from the bin or reactivating a cancelled order only from an administrator account, except Deshacer by the same account on the revision that moved it and less than 15 minutes after that move.

#### Scenario: An administrator recovers

- **WHEN** an administrator chooses Recuperar on a record without an active duplicate
- **THEN** the record returns to its active list with all its fields

#### Scenario: A collaborator tries to recover

- **WHEN** an account that is not an administrator tries to recover a record or reactivate an order
- **THEN** the server rejects the write, nothing changes and the screen shows «Pide a una administradora que recupere el registro.»

#### Scenario: The session is revoked

- **WHEN** the session is revoked or lacks membership of the workshop while recovering
- **THEN** nothing is written and the record stays in the bin

### Requirement: Prevent duplicates on recovery

Recovering SHALL be refused when an active client has the same phone or, without phone, the same name, or an active bouquet or supply has the same name.

#### Scenario: An active duplicate exists

- **WHEN** an administrator recovers a client whose phone matches an active client
- **THEN** the screen shows «Ya existe … La copia sigue en la papelera.» and the record stays in the bin

#### Scenario: Two sessions recover at once

- **WHEN** two sessions recover copies of the same client phone
- **THEN** the server accepts at most one and the other copy stays in the bin

### Requirement: Reactivate a cancelled order while it keeps its delivery data

A cancelled order SHALL return to its previous state and to Agenda with its date only while its delivery data has not been retired by the retention period of Reglas y precios.

#### Scenario: Reactivate in time

- **WHEN** an administrator reactivates a cancelled order without retired delivery data
- **THEN** the order returns to its state before cancelling, appears in Agenda on its date and keeps its payments

#### Scenario: The cancellation refunded the money

- **WHEN** an administrator reactivates an order whose cancellation recorded a refund
- **THEN** the order returns to «Falta anticipo», the confirmation says the advance is charged again and which amount it writes down as given back, the same confirmation appends the reversal of each positive payment still counted, with the note «Reembolso al cancelar», in one atomic write with the order, «Recibido» reads 0, and confirming it later asks for a payment or a reason

#### Scenario: A refund without its reversals

- **WHEN** a reactivation of an order cancelled with a refund reaches the server without the exact confirmed set of effective payments and their reversals
- **THEN** the server rejects it with `refund_reversal_required` and the order stays cancelled

#### Scenario: Delivery data already retired

- **WHEN** a cancelled order already had its delivery data retired
- **THEN** its row shows «Se retiraron los datos de entrega por privacidad.» and offers no reactivation

#### Scenario: The cancellation recorded a refund or credit

- **WHEN** an administrator reactivates an order whose cancellation recorded a refund or a credit
- **THEN** the confirmation names it before writing and the order shows its balance from its payments
