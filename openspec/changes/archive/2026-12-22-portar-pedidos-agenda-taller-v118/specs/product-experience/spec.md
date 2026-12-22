## ADDED Requirements

### Requirement: Apartar v1.18 con seis canales, calendario kraft y validación

El taller SHALL portar Apartar al canon v1.18 con clienta existente o nueva, seis canales visibles, calendario kraft, hora escrita en 24 horas, entrega en tienda o domicilio con zona y costo, receptor, dedicatoria/tarjeta, anticipo y validación completa. El calendario SHALL mostrar días bloqueados y conteo, conservar seis renglones estables y ofrecer una alternativa sin animación cuando el movimiento esté reducido. La hora SHALL ser opcional, aceptar formato de 24 horas dentro de 7:00–21:00 y avisar si ya hay entregas a esa hora. El costo de envío por zona SHALL sumarse al total y el anticipo SHALL calcularse sobre el total con envío. La clienta nueva SHALL usar el contrato de canales y teléfono de #645: teléfono obligatorio solo en WhatsApp o Teléfono y opcional en los demás canales; un número existente SHALL ofrecer su ficha sin fusionar automáticamente. Ante error, regreso, recarga o reintento SHALL conservarse lo escrito y mostrarse el error junto al dato, enfocando el primer campo inválido.

#### Scenario: Apartar con clienta existente o nueva

- **WHEN** la florista elige una clienta existente o crea una nueva con uno de los seis canales y completa día, hora, entrega, receptor, tarjeta y anticipo
- **THEN** Apartar conserva la identidad de la clienta, valida el teléfono según su canal y muestra el total con envío y el anticipo calculado
- **AND** un teléfono ya registrado ofrece abrir su ficha sin fusionar ni sobrescribir datos

#### Scenario: Calendario y hora inválidos

- **WHEN** la florista elige un día bloqueado, escribe una hora fuera de 7:00–21:00 o deja datos de domicilio incompletos
- **THEN** Apartar explica el problema junto al dato, enfoca el primer campo inválido y no crea el pedido
- **AND** lo ya escrito se conserva si vuelve, recarga o reintenta

#### Scenario: Anticipo y reglas reales

- **WHEN** la florista elige anticipo por porcentaje, pago total, otro importe o sin pago inicial
- **THEN** Apartar valida que el importe no sea negativo, no supere el total y no use una fecha futura
- **AND** si alguna regla de compra se sale, avisa y exige o registra el motivo según la regla existente sin impedir el apartado cuando corresponde

#### Scenario: Movimiento reducido

- **WHEN** el sistema o la preferencia guardada piden movimiento reducido
- **THEN** el calendario, la hora y las hojas conservan su información y funcionamiento sin animaciones dependientes de movimiento

### Requirement: Confirmación única de pedido y anticipo ante reintentos y fallos

Apartar SHALL confirmar un único pedido y, si corresponde, un único anticipo a través del Worker usando la operación idempotente existente. Un fallo de red, una respuesta perdida, un reintento, una recarga o dos sesiones SHALL conservar lo escrito y devolver el mismo pedido y folio canónicos sin duplicar pedido ni pago. La Agenda y el detalle SHALL mostrar un cambio solo después de la confirmación local y SHALL reconciliar fallos, rechazos y conflictos con un aviso accionable sin dejar una fila optimista falsa.

#### Scenario: Respuesta perdida y reintento

- **WHEN** la confirmación de Apartar llega al Worker pero la respuesta se pierde y la florista reintenta
- **THEN** se muestra el mismo pedido, folio y pago sin crear un segundo pedido ni duplicar el anticipo

#### Scenario: Fallo o rechazo del Worker

- **WHEN** el Worker rechaza la reserva por sesión, permiso, revisión o regla
- **THEN** Apartar conserva lo escrito, explica el motivo y permite corregir o reintentar sin mostrar el pedido como guardado

#### Scenario: Dos sesiones reservan la misma cotización

- **WHEN** dos dispositivos intentan convertir la misma cotización aceptada
- **THEN** solo uno crea el pedido y el otro muestra el pedido canónico con su folio, sin duplicar pagos

#### Scenario: Cambio en la Agenda tras confirmación

- **WHEN** una acción del pedido se guarda localmente o falla
- **THEN** la Agenda refleja el cambio solo tras la confirmación local y, si falla o hay conflicto, conserva el estado confirmado y muestra el aviso correspondiente

### Requirement: Agenda Corcho y estados v1.18 con atajos compatibles

La Agenda SHALL usar el estilo Corcho por omisión en teléfono y lista en ancho grande, con estados legibles por palabra y color/leyenda, calendario con conteo de pedidos, búsqueda, filtros y un menú accesible. Cada estado SHALL distinguirse sin depender solo del color: Apartado, Armando, Listo, En camino, Entregado y Cancelado. Los atajos actuales compatibles SHALL conservarse hasta la fase de gestos. La Agenda de pared, los gestos nuevos globales y el motor de gestos de F7 NO SHALL implementarse en este cambio.

#### Scenario: Abrir Agenda en teléfono y en ancho grande

- **WHEN** la florista abre Agenda a 360, 390 o 1280 px
- **THEN** en teléfono ve el estilo Corcho por omisión y en ancho grande la lista, con estados, hora, cliente, ramo y saldo legibles
- **AND** el calendario y el menú son accesibles por teclado y lector de pantalla

#### Scenario: Estados y filtros

- **WHEN** la florista revisa pedidos en distintos estados o busca por clienta, ramo, folio o fecha
- **THEN** cada estado muestra su palabra y su señal visual o leyenda, y la búsqueda y los filtros compatibles siguen funcionando

#### Scenario: Atajos compatibles y límite de F7

- **WHEN** la florista usa los atajos actuales compatibles de la Agenda
- **THEN** funcionan como antes
- **AND** no aparece una Agenda de pared ni gestos nuevos globales en este cambio

### Requirement: Comanda v1.18 con folio, cotización de lectura y cobro primero

El detalle del pedido SHALL presentarse como comanda v1.18 y conservar folio visible y copiable, estados, entrega editable, pagos append-only, movimientos, notas y receptor. «Ver cotización» SHALL abrir una copia de solo lectura que no permita editar, cobrar ni cambiar el pedido. Con saldo pendiente mayor que cero, la acción principal SHALL ser cobrar primero; entregar con saldo SHALL ser una acción secundaria explícita que avise el saldo y no se ejecute por omisión. Sin saldo, la acción principal SHALL ser el siguiente paso de preparación, ruta o entrega. Los pagos SHALL conservar su contrato de anulación y reversa con confirmación y auditoría.

#### Scenario: Abrir la comanda con saldo

- **WHEN** la florista abre un pedido activo con saldo pendiente
- **THEN** la comanda muestra folio copiable, estado, entrega, pagos, movimientos y saldo
- **AND** la acción principal es cobrar y entregar con saldo solo aparece como acción explícita con aviso

#### Scenario: Ver cotización en solo lectura

- **WHEN** la florista elige «Ver cotización» en la comanda
- **THEN** se muestra la cotización de origen en modo lectura sin acciones de edición, cobro ni cambio de estado

#### Scenario: Pedido pagado o cancelado

- **WHEN** el pedido ya no tiene saldo o está cancelado
- **THEN** la comanda no ofrece cobrar ni entregar según corresponda y conserva el historial y los movimientos visibles

### Requirement: Entrega con saldo explícita y receptor a domicilio

La entrega SHALL registrar la fecha y hora efectivas y quién recibe, sin fotos ni firmas. En un pedido a domicilio SHALL exigirse nombre y relación de quien recibe; en recolección por otra persona SHALL exigirse al menos el nombre. Entregar con saldo pendiente SHALL requerir una elección explícita de la florista, avisar el saldo y conservar el pago posterior como saldo pendiente; el sistema NO SHALL cobrar automáticamente ni marcar entregado por omisión. Si la entrega se registra por error, corregir el estado SHALL pedir motivo y conservar el historial append-only.

#### Scenario: Entrega a domicilio con receptor

- **WHEN** la florista marca entregado un pedido a domicilio
- **THEN** la aplicación exige fecha/hora válida, nombre y relación de quien recibe y guarda el evento de entrega
- **AND** no pide fotos ni firmas

#### Scenario: Entregar con saldo

- **WHEN** la florista elige entregar un pedido que aún tiene saldo
- **THEN** la aplicación muestra el saldo, pide confirmación explícita y, si confirma, registra la entrega dejando el saldo pendiente visible
- **AND** no registra ningún pago de forma automática

#### Scenario: Falta el receptor

- **WHEN** falta el nombre o la relación requerida para la entrega
- **THEN** la aplicación explica el dato faltante, enfoca el campo y no marca el pedido como entregado

### Requirement: Cancelación con crédito y reapertura reversible

Cancelar un pedido SHALL requerir elegir qué pasa con el anticipo (`credito`, `reembolso` o `ninguno`) y una nota, y SHALL conservar el pedido en Mis pedidos › Cancelados. Con crédito, el monto pagado SHALL quedar visible como saldo a favor de la clienta y reabrir NO SHALL cambiar los pagos. Con reembolso, reabrir SHALL reutilizar la reversa atómica y las guardas de #555, avisar el monto y devolver el pedido a «Falta anticipo» cuando corresponda. Reabrir SHALL estar reservado a administración, conservar el estado anterior y el historial, y rechazarse si los datos de entrega ya fueron retirados por privacidad o si el pedido es un reverso de mostrador no reabrible.

#### Scenario: Cancelar con crédito

- **WHEN** la florista cancela un pedido con pagos y elige crédito
- **THEN** el pedido sale de la Agenda activa y aparece en Mis pedidos › Cancelados con el monto a favor visible
- **AND** no se mueve dinero ni se borra el historial

#### Scenario: Reabrir un cancelado con crédito

- **WHEN** una administradora reabre un pedido cancelado con crédito
- **THEN** el pedido vuelve a su estado anterior y a la Agenda con sus pagos intactos y el saldo visible
- **AND** la confirmación nombra el crédito antes de escribir

#### Scenario: Reabrir un cancelado con reembolso

- **WHEN** una administradora reabre un pedido cancelado con reembolso
- **THEN** la confirmación nombra el monto devuelto y escribe la reversa de cada pago vigente en la misma operación atómica
- **AND** el pedido vuelve a «Falta anticipo» y pide un pago o motivo al confirmar después

#### Scenario: Sin permiso o sin datos de entrega

- **WHEN** una colaboradora intenta reabrir o el pedido ya no conserva datos de entrega por privacidad
- **THEN** no se reabre y la pantalla explica la causa

### Requirement: Mis pedidos v1.18 con archivo y cesto reversibles

Mis pedidos SHALL abrir en Entregados y ofrecer Archivados y Cancelados, con búsqueda por clienta, ramo o folio cuando haga falta, fila con foto o dibujo, sello, total y resta pendiente. Desde Mis pedidos SHALL poder archivarse un entregado, sacarse del archivo, reactivarse un cancelado y mandarse un pedido a la Papelera con «Deshacer». En la Agenda, el cesto sobre un pedido activo SHALL abrir Cancelar y no mandarlo a la Papelera; la caja sobre un entregado SHALL archivarlo. Archivar, sacar del archivo, mandar a la Papelera y recuperar SHALL conservar el original, folio, pagos e historial, y ofrecer reversión visible.

#### Scenario: Mis pedidos con sus tres listas

- **WHEN** la florista abre Mis pedidos
- **THEN** ve Entregados por omisión y puede cambiar a Archivados o Cancelados, con conteo, búsqueda y fila con foto, sello, total y resta cuando aplica

#### Scenario: Archivar y sacar del archivo

- **WHEN** la florista archiva un pedido entregado o lo saca del archivo
- **THEN** el pedido sale o vuelve a la lista correspondiente y la Agenda deja de mostrarlo o lo vuelve a mostrar
- **AND** la acción ofrece «Deshacer» y conserva folio, pagos e historial

#### Scenario: Cesto activo y caja de entregado

- **WHEN** la florista usa el cesto sobre un pedido activo o la caja sobre un pedido entregado
- **THEN** el cesto activo abre el flujo de Cancelar sin enviar el pedido a la Papelera
- **AND** la caja de entregado archiva el pedido de forma reversible

#### Scenario: Mandar a la Papelera con Deshacer

- **WHEN** la florista manda un pedido a la Papelera desde Mis pedidos
- **THEN** el pedido aparece en la Papelera y «Deshacer» lo devuelve a su lista original conservando todos sus datos

### Requirement: Una sola Papelera en Más sobre Bin555 y descarte #635

El taller SHALL tener una sola Papelera canónica en Más para pedidos, cotizaciones, clientas, ramos e insumos, construida sobre Bin555 y el escritor de descarte #635. La vista SHALL ofrecer filtros por tipo, búsqueda por nombre o folio, foto o dibujo y «Recuperar» o «Restaurar» según el tipo, con «Deshacer» cuando corresponda y guardas de administración. Los pedidos cancelados NO SHALL caer solos en la Papelera: viven en Mis pedidos › Cancelados, aunque los cancelados antiguos sigan siendo legibles y recuperables por compatibilidad. #647 es dueño del lado cotización/archivo y de su contrato compatible; #648 es dueño de la vista global y del lado de pedidos. NO SHALL existir una Papelera alternativa de cotizaciones ni una ruta paralela.

#### Scenario: Abrir la Papelera única

- **WHEN** la florista abre Papelera desde Más
- **THEN** ve una sola vista con los registros recuperables de pedidos, cotizaciones, clientas, ramos e insumos, sus filtros, búsqueda y acciones de recuperar o restaurar

#### Scenario: Cotizaciones y descarte #635

- **WHEN** una cotización descartada o archivada aparece en la Papelera
- **THEN** se muestra y recupera mediante el contrato compatible y el escritor de descarte #635 definidos por #647
- **AND** no se crea una segunda papelera ni se añaden campos nuevos incompatibles al registro `quote`

#### Scenario: Pedidos cancelados y antiguos

- **WHEN** la florista revisa un pedido cancelado nuevo o un cancelado antiguo
- **THEN** el cancelado nuevo vive en Mis pedidos › Cancelados y el antiguo sigue siendo legible y recuperable sin purga retroactiva

#### Scenario: Permisos de recuperación

- **WHEN** una colaboradora intenta recuperar un registro que no puede restaurar
- **THEN** la acción se rechaza con la explicación correspondiente y el registro permanece en la Papelera

### Requirement: Contrato compatible con lector v1.17 y aislamiento de #645/#647

El cambio SHALL conservar compatibilidad real con lectores y escritores v1.17: los registros existentes de `quote` y `order` SHALL seguir siendo legibles sin claves desconocidas y las marcas de archivo/Papelera de pedidos SHALL vivir en el contrato compatible acordado con #647, no en campos nuevos que rompan la lectura anterior. La implementación de archivo/Papelera de #648 SHALL esperar el contrato compatible de #647; la conexión de clienta nueva en Apartar SHALL reutilizar el contrato de canales/teléfono de #645. #648 NO SHALL cambiar el alcance, pantallas ni datos de Clientes/Club (#645) o Cotizar/Mis cotizaciones (#647), y SHALL prever un ensayo de integración conjunto antes de cerrar.

#### Scenario: Lector v1.17 lee registros después del cambio

- **WHEN** una versión v1.17 lee una cotización o un pedido guardado por la versión nueva
- **THEN** el registro sigue siendo válido y conserva folio, pagos, movimientos e historial
- **AND** no aparece un rechazo por clave desconocida

#### Scenario: Dependencia de integración con #647 y #645

- **WHEN** comienza la implementación de archivo/Papelera o de la clienta nueva de Apartar
- **THEN** existe el contrato compatible de #647 para cotizaciones/archivo y el contrato de canales/teléfono de #645
- **AND** las pruebas de integración cubren ambos cambios sin editarlos ni duplicar rutas

#### Scenario: Rollback conserva datos

- **WHEN** se revierte la UI y el contrato/guardas de esta fase
- **THEN** pedidos, pagos, folios, historial y registros guardados permanecen legibles en la versión anterior

### Requirement: Sin purga ni automatismos en este cambio

Este cambio NO SHALL añadir ni activar vaciado del cesto, borrado definitivo, archivo automático, limpieza periódica, retención nueva ni purga retroactiva. La retención de privacidad existente conserva su contrato sin ejecutar purgas nuevas por este cambio.

#### Scenario: No hay acciones de purga nuevas

- **WHEN** la florista revisa Mis pedidos, la Papelera y Ajustes
- **THEN** no encuentra vaciar cesto, borrar para siempre, limpieza automática ni programación de purga nuevas en este cambio
- **AND** ninguna acción de archivo, cesto o cancelación borra datos de forma automática

## MODIFIED Requirements

### Requirement: Browse the workshop bin on the web

The workshop SHALL let a florist open the single Papelera from Más and list the orders, quotes, clients, bouquets and supplies of the active workshop that are recoverable through Bin555 and the #635 discard contract, with filters by type and the search «Nombre o folio». Cancelled orders SHALL live in Mis pedidos › Cancelados and SHALL NOT fall into the bin automatically, while legacy cancelled rows remain readable and recoverable.

#### Scenario: Open the bin

- **WHEN** a florist chooses Papelera in Más
- **THEN** the screen shows one canonical bin with its filters, search and the recoverable records of the active workshop

#### Scenario: Show the empty states

- **WHEN** the bin has no records, the chosen filter has none, or the search finds none
- **THEN** the screen shows an empty state for the bin, the filter or the search without offering a parallel bin

#### Scenario: Search by name or folio

- **WHEN** the florist types part of a name or an order folio, with or without accents or capitals
- **THEN** the list keeps only the matching records

### Requirement: Move records to the bin with undo

Removing a client, bouquet, supply, quote or order SHALL move it to the single bin through its reversible writer instead of deleting it, use the sheet «Mover a la papelera» for clients, bouquets and supplies, remove it from active lists and pickers where applicable, keep its historical references and offer Deshacer. Moving an active order through the Agenda basket SHALL open Cancelar instead of sending it to the bin; archiving a delivered order through the box SHALL be reversible and SHALL NOT delete it.

#### Scenario: Read the sheet

- **WHEN** a florist chooses to remove a client, bouquet or supply
- **THEN** the sheet shows «Conservar ficha» or «Conservar <tipo>», the red link «Mover a la papelera» and the note «Se conservan pedidos, pagos y cotizaciones. Puedes recuperar este cliente en Más → Papelera.» (or «este ramo», «este insumo» by type)

#### Scenario: Move and undo

- **WHEN** the florist moves a recoverable record to the bin and then chooses Deshacer
- **THEN** the record leaves the active list and Deshacer returns it when no other write happened in between
- **AND** its original fields, history and references are preserved

#### Scenario: Deshacer after 15 minutes

- **WHEN** an account that is not an administrator chooses Deshacer 15 minutes or more after the move, by the server's clock of that write
- **THEN** the server rejects it with `forbidden`, the notice says «Pasaron 15 minutos. Pide a una administradora que lo recupere.» and the record stays in the bin

#### Scenario: Active order basket and delivered box

- **WHEN** the florist uses the basket on an active order or the box on a delivered order
- **THEN** the basket opens Cancelar without moving the order to the bin
- **AND** the box archives the delivered order reversibly without deleting it

#### Scenario: Keep historical references

- **WHEN** a record is in the bin
- **THEN** its historical orders, payments, quotes and history remain readable, the server rejects new incompatible references, and recovery restores the original data
- **AND** the server rejects a new quote for a client in the bin, and an order of a quote already accepted is still booked

### Requirement: Manage web workshop orders from the agenda

The workshop SHALL present the v1.18 Agenda and order detail with the signed-in workshop's orders, protect balances through handover and preserve the existing balance invariants. In the v1.18 Web workshop the Agenda SHALL open in Corcho style on phones and as a list on wide screens, with states readable by word and color/legend, calendar counts, search, filters and an accessible menu; compatible current shortcuts SHALL remain until the gesture phase. With a positive balance the primary action SHALL be collecting first; delivering with a balance SHALL be an explicit secondary action. A new payment SHALL NOT exceed the reviewed amount due, and an excess received during synchronization SHALL remain visible as credit. Cancelling SHALL preserve the chosen outcome (`credito`, `reembolso` or `ninguno`) and reopen SHALL reuse the #555 guards and history.

#### Scenario: Find a booking

- **WHEN** a florist selects a date or searches for a folio
- **THEN** the Agenda opens the matching order with its agreed bouquet, delivery, state and balance in Corcho or wide-list presentation

#### Scenario: Collect and reverse money

- **WHEN** the florist records a payment and confirms its reversal
- **THEN** the balance accounts for the original and inverse movements without double collection
- **AND** the order detail shows collecting first while a balance remains

#### Scenario: Prepare and hand over

- **WHEN** a florist prepares an order and completes pickup or delivery
- **THEN** the application validates the current state, required delivery details, receiver and explicit settlement choice before recording completion

#### Scenario: Cancel and reopen

- **WHEN** a florist cancels an order with credit, refund or none and an administrator later reopens it
- **THEN** the cancellation outcome and history are preserved, credit keeps payments unchanged, refund uses the atomic reversal guard, and retired delivery data cannot be reopened

#### Scenario: Check the customer receipt

- **WHEN** a florist requests a receipt
- **THEN** the receipt shows the correct order and financial summary without internal costs or unrelated private information
