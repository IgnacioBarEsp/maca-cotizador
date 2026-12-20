## ADDED Requirements

### Requirement: Keep queued workshop orders across the compatible reader change

El taller SHALL requerir un lector actualizado antes de enviar o descargar registros del contrato p6. SHALL conservar datos y acuses existentes, ejecutar las operaciones legadas válidas y retener el trabajo no confirmado.

#### Scenario: An older device reaches the new reader

- **WHEN** una pestaña p5 intenta enviar o descargar cambios en un taller p6
- **THEN** recibe Actualizar antes de acceder a datos incompatibles y conserva el trabajo no enviado

#### Scenario: The updated device resumes its existing queue

- **WHEN** la app p6 enlaza la cola previa del taller con operaciones p5 válidas
- **THEN** envía su misma identidad y revisión, aplica lo pendiente y recupera los acuses sin duplicar pedidos ni cobros

#### Scenario: New writes are paused

- **WHEN** el lector p6 pausado recibe una nueva edición, activación de seguimiento, captura de plataforma o venta de mostrador
- **THEN** bloquea la escritura nueva y conserva el lector, los acuses previos y las operaciones legadas compatibles

#### Scenario: The workshop restores during an order write

- **WHEN** cambia la época durante una escritura de pedidos de este corte
- **THEN** rechaza la operación con el estado de restauración vigente y conserva el registro nuevo sin efectos de la petición anterior
