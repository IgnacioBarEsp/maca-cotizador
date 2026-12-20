## ADDED Requirements

### Requirement: Unidad de la presentación y decoración del insumo

El catálogo SHALL admitir una unidad propia opcional por presentación de compra y metadatos opcionales `icon` y `color` por insumo. Las presentaciones antiguas heredan la unidad base. Los metadatos ausentes se leen como null.

#### Scenario: Usar una presentación con unidad específica

- **WHEN** una receta de ramo o cotización usa una presentación activa que declara unidad propia
- **THEN** el renglón usa esa unidad y el costo exacto de su paquete y conserva el ID de presentación

#### Scenario: Leer una receta y una ficha anteriores

- **WHEN** se carga un material sin metadatos y la receta usa la compra base o una presentación antigua sin unidad
- **THEN** se conservan unidad, precios e historial anteriores y los metadatos ausentes se leen como null

#### Scenario: Conservar decoración al editar otro campo

- **WHEN** se edita un insumo que guarda `icon`, `color` y una o más presentaciones
- **THEN** su guardado preserva esos campos y las referencias vigentes cuando no se cambian

#### Scenario: Rechazar una unidad inválida

- **WHEN** el diccionario recibe una unidad de presentación fuera de las unidades del catálogo
- **THEN** rechaza el cambio sin modificar el material
