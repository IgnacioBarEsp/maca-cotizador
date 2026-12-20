## ADDED Requirements

### Requirement: Versión de sincronización para catálogo con presentaciones

El Worker SHALL exigir un lector compatible antes de entregar o actualizar registros con presentaciones. La app SHALL conservar la cola local al actualizar. Una operación persistida con su versión anterior SHALL conservar su revisión y ser validada con las reglas actuales.

#### Scenario: Pestaña abierta con versión anterior

- **WHEN** una app versión 4 solicita sincronizar un taller con el contrato activado
- **THEN** el Worker responde actualización requerida antes de entregar registros o aplicar operaciones.

#### Scenario: Cola anterior desde lector actualizado

- **WHEN** una app versión 5 vuelve a enviar una operación válida creada en 4
- **THEN** el Worker aplica las validaciones y revisiones, conserva la idempotencia y ofrece para revisión las operaciones incompatibles sin perder sus datos.
