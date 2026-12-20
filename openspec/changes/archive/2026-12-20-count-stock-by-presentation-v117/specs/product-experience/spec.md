## ADDED Requirements

### Requirement: Faltantes, apartados y existencias por presentación

La web v1.17 SHALL separar la demanda y las existencias de las presentaciones identificadas en los ingredientes y conservar la forma de consulta anterior.

#### Scenario: Dos presentaciones con la misma unidad en pedidos

- **WHEN** se consultan dos presentaciones del mismo insumo con unidad idéntica y paquetes distintos
- **THEN** Compras y En el taller muestran cantidades, existencias, apartados y paquetes por presentación sin mezclar ambas

#### Scenario: Extras y compra anterior

- **WHEN** se consulta un pedido anterior sin ID de presentación y otro cuyos extras guardan el ID
- **THEN** el primero sigue en su clave de legado y el segundo conserva los extras en la presentación correspondiente
