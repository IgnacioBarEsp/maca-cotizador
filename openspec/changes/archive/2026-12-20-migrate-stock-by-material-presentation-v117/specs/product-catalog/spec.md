## ADDED Requirements

### Requirement: Unión reversible de insumos

El taller SHALL previsualizar y confirmar una unión de dos fichas indicando nombres de presentación y recetas que cambiarán. SHALL conservar compras, variantes y costos congelados.

#### Scenario: Confirmar unión

- **WHEN** una administradora confirma un plan vigente dentro de su taller
- **THEN** la ficha resultante contiene las presentaciones y las recetas de ramos apuntan a la compra correcta. Los pedidos y las cotizaciones emitidas conservan su historial exacto.

#### Scenario: Deshacer sin pisar cambios

- **WHEN** se deshace sobre las revisiones esperadas
- **THEN** se recuperan fichas, recetas y existencias anteriores. Si hubo cambios posteriores, se solicita revisión antes de aplicar.
