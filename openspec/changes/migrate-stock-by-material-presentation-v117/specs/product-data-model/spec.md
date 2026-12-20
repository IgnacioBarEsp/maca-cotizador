## ADDED Requirements

### Requirement: Conciliar existencias por identidad de presentación

La sincronización SHALL preservar recuentos, compras y consumos resolviendo el insumo, unidad y presentación. SHALL conservar el orden de movimientos y el precio de snapshots anteriores.

#### Scenario: Compra legada comprobable

- **WHEN** se materializa una presentación equivalente a una única compra legada
- **THEN** se conserva el saldo y la identidad de sus movimientos. Compras no cuenta dos veces la compra legada.

#### Scenario: Cambio simultáneo o interrupción

- **WHEN** se confirma una unión con revisión atrasada o se interrumpe y repite su aplicación
- **THEN** el sistema conserva una sola aplicación válida, o la cancela completa antes de cambiar el catálogo.
