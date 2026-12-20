## ADDED Requirements

### Requirement: Existencias y faltantes desde Ajustes web v1.17

La web conectada SHALL abrir Compras cuando se pulse «Ver existencias y faltantes» desde Ajustes del taller y regresar al origen al pulsar Volver en Compras.

#### Scenario: Consultar existencias desde Ajustes

- **WHEN** una cuenta con acceso al taller pulsa «Ver existencias y faltantes» desde Ajustes
- **THEN** ve Compras con las existencias y faltantes sujetos a sus permisos actuales
- **AND** al pulsar Volver, regresa a Ajustes del taller, con foco en el botón que abrió Compras

#### Scenario: Volver a Más al entrar por el menú

- **WHEN** se abre Compras desde Más y se pulsa Volver
- **THEN** regresa a Más
