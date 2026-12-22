# product-orders Delta

## ADDED Requirements

### Requirement: Wall Agenda actions reuse existing order writers and preserve money history

La Agenda de pared SHALL ejecutar sus acciones con los contratos y escritores existentes de pedidos de #648 (`applyOrder117`, `editDelivery`/`Editar entrega`, cancelación y `orderMarks118`/archivo reversible) y SHALL NOT escribir directamente sobre los registros `order`, `orderMarks118`, pagos, proyecciones locales ni un almacén paralelo. Abrir SHALL limitarse a navegar al detalle existente. Cambiar entrega SHALL validar que el pedido no esté cancelado, entregado, bloqueado o pendiente de relectura, que el día destino no sea pasado, que la sesión, el taller y el permiso `pedidos` sigan vigentes, que la revisión de la orden sea la leída y que se cumplan las reglas de entrega vigentes de #648 (turnos, días sin envío, zona/domicilio, anticipación y cierres); una excepción autorizada SHALL resolverse en el flujo existente `Editar entrega` con motivo, sin saltarse la guarda. El guardado SHALL usar la misma operación de edición de entrega con revisión exacta y ACK por `opId`, cambiar solo la fecha de entrega y conservar cotización, receta, cargos acordados, pagos, saldo e historial. El éxito SHALL ofrecer `Deshacer`, que restaura la fecha anterior mediante el mismo escritor y añade la entrada de historial correspondiente sin borrar ni reescribir el historial anterior. Revisión obsoleta, conflicto, permiso insuficiente, sesión/taller cambiado, pedido bloqueado, fallo o escritura pendiente SHALL conservar la fecha canónica y el estado confirmado sin anunciar un guardado falso.

El avance SHALL seguir el siguiente paso real de #648 con sus guardas y permisos: con saldo positivo SHALL abrir el flujo existente de cobro en vez de avanzar; cuando el siguiente paso requiera confirmación de entrega, receptor o ruta SHALL abrir el flujo u hoja existente; SHALL NOT marcar entregado ni registrar cobros automáticamente. El cesto sobre un pedido activo SHALL abrir el flujo existente de Cancelar con nota, resultado `credito`, `reembolso` o `ninguno` y confirmación, y SHALL NOT enviar el pedido a la Papelera ni cancelarlo por el gesto. Un reembolso SHALL usar la reversa atómica append-only existente y con crédito los pagos SHALL permanecer intactos. La caja sobre un pedido entregado SHALL usar el escritor de archivo reversible de #648 y ofrecer su restauración/Deshacer; archivar SHALL conservar folio, pagos, saldo e historial. Ninguna acción de pared SHALL borrar, editar, ocultar por borrado ni eliminar movimientos de dinero, pagos, reversas, folios o historial; los contratos y guardas del Worker existentes SHALL seguir siendo la autoridad y rechazar escrituras inválidas, obsoletas o sin permiso sin efectos parciales.

#### Scenario: Mover entrega y deshacer conserva historial y pagos

- **WHEN** una florista con permiso `pedidos` mueve una tarjeta activa a un día válido y luego elige `Deshacer`
- **THEN** el cambio se guarda mediante la misma operación de edición de entrega con revisión exacta, una sola escritura confirmada por `opId` y la nueva fecha visible en la pared
- **AND** `Deshacer` restaura la fecha anterior mediante el mismo escritor, conserva el historial anterior y añade el cambio de vuelta
- **AND** cotización, receta, total, pagos y saldo permanecen intactos

#### Scenario: Destino inválido, revisión obsoleta o permiso/sesión rechazados

- **WHEN** el destino es anterior a hoy, cae en día sin envío o fuera de reglas sin excepción, la revisión cambió, falta permiso `pedidos`, cambió la sesión o el taller, el pedido está bloqueado o la escritura falla
- **THEN** no se escribe nada y la tarjeta vuelve a su fecha canónica con el motivo visible y anunciado
- **AND** una excepción permitida se resuelve en `Editar entrega` con su motivo y las mismas guardas, sin una segunda ruta de escritura

#### Scenario: Avanzar con saldo o entrega usa el flujo existente sin cobrar ni entregar solo

- **WHEN** la florista elige `Avanzar` en un pedido con saldo positivo o cuyo siguiente paso requiere entrega, receptor o ruta
- **THEN** se abre el flujo existente de cobro, entrega o detalle correspondiente y no se registra ningún cobro, entrega ni cambio de estado automático
- **AND** si el siguiente paso se puede guardar directamente, se usa la acción existente de #648 con sus guardas, permiso `pedidos`, revisión y reconciliación, conservando el estado confirmado ante conflicto o fallo

#### Scenario: Cesto activo abre Cancelar y caja de entregado archiva reversible

- **WHEN** la florista usa el cesto sobre un pedido activo o la caja sobre un entregado
- **THEN** el cesto abre el flujo existente de Cancelar sin mover el pedido a la Papelera y la caja archiva el entregado mediante el contrato reversible de #648 con Deshacer o restauración
- **AND** el pedido cancelado conserva su historial y pagos; con reembolso se añade la reversa atómica sin borrar el pago original y con crédito no se modifica ningún pago
- **AND** el pedido archivado conserva folio, pagos, saldo e historial y puede volver a la Agenda al deshacer o sacarlo del archivo

#### Scenario: Ninguna acción de pared borra o edita un movimiento de dinero

- **WHEN** se ejecutan, cancelan o fallan mover entrega, deshacer, avanzar, abrir Cancelar y archivar/desarchivar con pagos centinela existentes
- **THEN** los movimientos de dinero originales, sus importes, fechas, autores y reversas permanecen idénticos y no se borra ni edita ninguno
- **AND** no existe una acción, ruta o atajo de pared para eliminar pagos, mover dinero a la Papelera o vaciar registros
