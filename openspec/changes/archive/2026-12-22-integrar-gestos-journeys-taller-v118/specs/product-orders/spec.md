# product-orders Delta

## ADDED Requirements

### Requirement: Gestos de Agenda y avance mediante escritores autorizados con Deshacer

Las acciones de gesto y menú de Agenda SHALL llamar a los escritores y guardas existentes de #648 (`applyOrder117`/`useOrders117`, `editDelivery`/`Editar entrega`, `prepare`, `ready`, `route`, `deliver`, `cancel`, `correct`/`moveOrder` con motivo, `orderMarks118` y archivo reversible) y SHALL NOT escribir directamente en registros `order`, marcas, pagos, proyecciones locales ni un almacén paralelo. `Cobrar`/`Anotar pago` y `Entrega`/`Cambiar la entrega` SHALL abrir las hojas existentes; `Avanzar` SHALL seguir el siguiente paso real y, si la comanda vigente o el canon exige saldo pendiente, cobro, receptor o ruta, SHALL abrir el flujo u hoja existente en vez de cobrar, entregar o avanzar automáticamente; con saldo cero no solicita cobro innecesario. Tras un avance guardado con ACK, SHALL ofrecer Deshacer, que aplica la operación inversa autorizada con el mismo escritor y añade historial sin borrar ni reescribir el anterior. `Archivar`/`Sacar del archivo` SHALL usar el escritor reversible de #648 y ofrecer Deshacer; `Cancelar pedido` SHALL abrir el flujo existente de cancelación con nota y resultado y nunca enviar el pedido a la Papelera; `Reactivar pedido` SHALL conservar la guarda de administración. Revisión obsoleta, permiso `pedidos` ausente, sesión/taller cambiado, pedido bloqueado, fallo o escritura pendiente SHALL conservar el estado canónico sin anunciar un guardado falso. Ninguna acción de gesto SHALL borrar, editar ni mover a Papelera pagos, reversas, folios o historial; con reembolso se usa la reversa atómica append-only existente y con crédito los pagos quedan intactos.

#### Scenario: Avanzar con gesto y deshacer autorizado

- **WHEN** la florista desliza a la derecha un pedido activo sin saldo pendiente ni requisito de hoja y el Worker confirma el siguiente paso
- **THEN** el estado y el historial nuevos quedan en D1 e IDB y se ofrece Deshacer
- **AND WHEN** elige Deshacer, se usa el mismo escritor autorizado con motivo de reversión, se añade una nueva entrada de historial y no se muta el estado en memoria ni se borra historial.

#### Scenario: Avanzar con saldo o domicilio abre la hoja existente

- **WHEN** el siguiente paso de un pedido tiene saldo pendiente o requiere cobro, receptor o ruta
- **THEN** el gesto o menú abre la hoja/flujo existente correspondiente y no registra cobro, entrega ni cambio de estado automático
- **AND** si la florista cierra la hoja sin confirmar, el pedido conserva su estado, pagos y saldo canónicos.

#### Scenario: Archivar y cancelar desde gesto son reversibles y no tocan dinero

- **WHEN** la florista archiva un entregado o abre Cancelar en un activo desde bandeja o menú
- **THEN** archivar usa el contrato reversible de #648 con Deshacer o restauración, y Cancelar abre su flujo existente sin mandar el pedido a la Papelera
- **AND** los pagos originales, reversas, folios e historial permanecen idénticos; cancelar con reembolso solo añade la reversa atómica y con crédito no modifica pagos.

#### Scenario: Conflicto, permiso o fallo no escriben de forma parcial

- **WHEN** la revisión cambió, falta permiso `pedidos`, cambió la sesión o el taller, el pedido está bloqueado o el Worker falla o pierde el ACK
- **THEN** no se anuncia guardado, se conserva el estado confirmado, no se duplica la operación al reintentar y el motivo queda visible y anunciado
- **AND** una fila que desaparece o cambia deja el foco en un control alternativo y ofrece Deshacer cuando la operación lo permite.
