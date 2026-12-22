## ADDED Requirements

### Requirement: Contrato coherente de archivo y Papelera de pedidos para la retención

La retención de pedidos de este cambio SHALL consumir el contrato coherente de marcas reversibles de archivo y Papelera que defina #648 (`orderMarks118`, hoy en borrador local verificable en `product/shared/src/domain/order-marks118.ts`), basado en el mismo patrón lateral compatible con lectores v1.17 acordado para #647 (`quoteMarks118`). La identidad de entrega efectiva SHALL ser la de `effectiveDeliveryKey118(fields)` (`deliveredAt` o el último `deliveredAt` válido de `deliveryHistory`) y la excepción de no-rearchivo SHALL consultarse con `orderAutoArchiveExcluded118(marks, orderFields)` sobre el campo `autoArchiveExcludedFor118`; sacar del archivo SHALL escribir `archivedAt118: null` y `autoArchiveExcludedFor118` en la misma operación atómica de la marca. #651 NO SHALL copiar esas funciones ni duplicar la excepción en la política u otro estado. El instante de entrada a la Papelera para la purga SHALL provenir del recibo/cambio del servidor y nunca de una marca de cliente aunque sea un ISO válido. #648 SHALL conservar la propiedad de la vista única de Papelera, «Mis pedidos», archivar/sacar del archivo, mover/recuperar y reactivar, y de sus permisos y guardas; #651 SHALL aportar al mismo contrato de limpieza las acciones manuales «Vaciar»/«Borrar definitivo» que #648 excluye, con operación pendiente reversible, confirmación de administración y tombstones estándar, sin crear una segunda Papelera ni editar la propiedad de la vista. Este cambio NO SHALL añadir campos a `order`, NO SHALL crear una segunda entidad de marcas de pedidos, una segunda Papelera ni otro almacén de política por pedido, y NO SHALL duplicar la lógica de recuperación o reactivación. Si el contrato de #648 no está congelado, integrado o no pasa la prueba de lectura estricta v1.17, los controles de limpieza de pedidos SHALL quedar en lectura con causa visible, sin código destructivo activo y NO SHALL ejecutar archivo ni purga de pedidos; la presentación y las pruebas de UI/preferencias pueden avanzar sin activar ejecución.

#### Scenario: Integración con contrato de #648 disponible

- **WHEN** #648 entrega y prueba el contrato coherente de marcas de pedidos y #651 integra la política de limpieza
- **THEN** el archivo automático y la purga de pedidos leen y escriben únicamente ese contrato y los tombstones estándar
- **AND** «Sacar del archivo» y «Recuperar» de #648 revierten sus acciones conservando folio, pagos, entrega e historial

#### Scenario: Sacar del archivo conserva la excepción en la marca de #648

- **WHEN** un pedido se saca del archivo y el job automático vuelve a evaluarlo con la misma entrega efectiva
- **THEN** la marca propiedad de #648 conserva `autoArchiveExcludedFor118` igual a `effectiveDeliveryKey118` y el job no lo rearchiva ni crea un estado paralelo
- **AND** una entrega nueva registrada por #648 cambia la clave efectiva y se evalúa con su propio instante

#### Scenario: Contrato de #648 ausente, en borrador o incompatible

- **WHEN** el contrato coherente de #648 no existe, solo está en borrador local sin congelar/integrar o no supera la lectura/escritura con cliente v1.17
- **THEN** no se archiva ni purga ningún pedido desde esta política, no hay código destructivo activo, no se copia su lógica ni se crea un segundo almacén y la pantalla muestra la causa
- **AND** pedidos, pagos y Papelera siguen operativos con el comportamiento existente, mientras la presentación y las pruebas de UI/preferencias pueden seguir avanzando

#### Scenario: Purga de pedido solo desde la Papelera posterior a la activación

- **WHEN** un pedido está en Mis pedidos › Cancelados fuera de la Papelera, o estaba en la Papelera antes de activar la purga, o entró después y cumple 30 días desde su instante de servidor
- **THEN** los dos primeros nunca se purgan por esta política y el tercero solo se purga si el servidor revalida en la misma transacción opt-in, época/`eligibleFrom`, revisión, Papelera vigente, antigüedad desde el recibo/cambio de servidor y ausencia de restauración
- **AND** un ISO de marca de cliente más antiguo no adelanta la elegibilidad; el pedido purgado usa el tombstone estándar y conserva trazabilidad sin datos personales, y una restauración concurrente que gane impide la baja
