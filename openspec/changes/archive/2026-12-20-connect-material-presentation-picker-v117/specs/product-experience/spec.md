## ADDED Requirements

### Requirement: Seleccionar presentaciones debajo del insumo en v1.17

En la vista agrupada, el selector de receta de ramo y cotización SHALL mostrar un resultado por insumo y permitir elegir su presentación bajo ese resultado.

#### Scenario: Añadir la única presentación válida

- **WHEN** se elige un insumo con una sola presentación activa y con costo
- **THEN** la misma receta recibe el insumo con dicha presentación sin otro paso

#### Scenario: Elegir entre varias presentaciones

- **WHEN** se elige un insumo con varias presentaciones activas
- **THEN** se expanden debajo de la fila con nombre y costo, manteniendo la búsqueda
- **AND** al elegir una con costo, la receta muestra su nombre junto al costo por unidad

#### Scenario: Presentación sin costo

- **WHEN** la presentación activa carece de costo
- **THEN** la hoja la identifica como pendiente y no la añade con costo cero

#### Scenario: Cerrar la selección

- **WHEN** se cierra la hoja antes de elegir
- **THEN** la receta queda igual y se devuelve el foco al disparador
