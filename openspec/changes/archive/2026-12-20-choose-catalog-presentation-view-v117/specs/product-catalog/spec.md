## ADDED Requirements

### Requirement: Igualdad de identidades entre las vistas de catálogo

Por separado SHALL proyectar opciones de los mismos registros que Agrupadas. El nombre de ficha y opción SHALL ser buscable en ambos modos. Cada presentación sin costo SHALL identificar esa condición y no se puede añadir con costo inventado.

#### Scenario: Elegir presentación o tamaño

- **WHEN** se elige la fila separada de un insumo o tamaño de ramo
- **THEN** se usa la misma identidad y costo que al elegir la opción dentro de su ficha. Compras, existencias e historial conservan los datos

#### Scenario: Búsqueda compuesta

- **WHEN** se busca por nombre de ficha y opción en ambos modos
- **THEN** se obtienen las mismas coincidencias representadas según el modo.
