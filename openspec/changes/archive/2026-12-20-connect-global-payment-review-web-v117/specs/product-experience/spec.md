## ADDED Requirements

### Requirement: Bandeja de pagos por revisar desde Más web v1.17

La web conectada SHALL abrir desde Más la bandeja de pagos por revisar de su taller únicamente con el permiso de pedidos, manteniendo las reglas de revisión y el origen de retorno de quien la abre.

#### Scenario: Abrir la bandeja global con permiso

- **WHEN** una cuenta con permiso de pedidos pulsa «Pagos por revisar» desde Más
- **THEN** abre la bandeja con los movimientos pendientes del taller
- **AND** al pulsar Volver desde esa entrada regresa a Más

#### Scenario: Denegar la consulta cuando no hay permiso

- **WHEN** una cuenta sin permiso de pedidos pulsa la fila
- **THEN** la app explica el requisito y no abre la bandeja ni ofrece resolución

#### Scenario: Volver al detalle desde la revisión de un pedido

- **WHEN** se abre la revisión desde un pedido y se pulsa Volver
- **THEN** se conserva el regreso al detalle de ese pedido
