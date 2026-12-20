## ADDED Requirements

### Requirement: Preferencia local de vista de insumos y ramos

La web v1.17 SHALL ofrecer una preferencia reversible para agrupar variantes bajo su ficha o mostrar una fila por presentación o tamaño. SHALL usar Agrupadas si el navegador todavía no eligió.

#### Scenario: Cambiar y recargar

- **WHEN** una florista elige Por separado, abre el catálogo o la receta y vuelve a cargar la web
- **THEN** el navegador conserva su elección. Cambiar a Agrupadas restaura la vista agrupada sin modificar registros

#### Scenario: Dos navegadores

- **WHEN** se cambia la vista en un navegador y otra persona usa otro navegador del mismo taller
- **THEN** se conserva la elección de cada navegador.
