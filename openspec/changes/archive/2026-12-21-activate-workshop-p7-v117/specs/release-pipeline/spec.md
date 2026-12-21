## ADDED Requirements

### Requirement: Prepare and activate the compatible workshop p7 reader

El taller SHALL verificar la versión y el SHA exactos del lector p7 antes de activar escrituras nuevas. El corte SHALL conservar Pedidos y Presentaciones activos y la capacidad de revertir a un lector que entienda los registros ya publicados.

#### Scenario: Upgrade a valid p6 queue

- **WHEN** se actualiza un dispositivo p6, conserva su cola y negocia un sobre p7
- **THEN** mantiene identidad, época y revisión de operaciones válidas y recupera sus acuses sin duplicar su efecto

#### Scenario: Pause new workshop writers

- **WHEN** se publica la fase preparatoria p7 del taller
- **THEN** el lector entiende los registros de las capacidades acordadas, las escrituras nuevas quedan pausadas y Pedidos y Presentaciones siguen activos

#### Scenario: Activate only the exact compatible reader

- **WHEN** se activa un contrato tras verificar que la versión y el SHA del lector p7 preparado coinciden
- **THEN** se publica el escritor previsto con sondas de Worker y web exactas y se conserva reversión compatible

#### Scenario: Recover after the first new records

- **WHEN** falla la sonda de una publicación con registros p7 ya escritos
- **THEN** se recupera solo un lector verificado que los entienda y conserve el estado vigente de los contratos activos

