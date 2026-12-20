## ADDED Requirements

### Requirement: Planificar una unión de insumos sin mutar el catálogo

El dominio SHALL calcular un plan verificable de unión de dos fichas sin aplicar escrituras ni modificar el historial público o privado de pedidos y cotizaciones.

#### Scenario: Unir compras de dos fichas con identificadores repetidos

- **WHEN** se previsualiza unir dos insumos compatibles con compras de identificación igual bajo insumos distintos
- **THEN** cada compra tiene su destino no ambiguo, conserva unidad y costo y las recetas y tamaños mantienen cantidad y medida con las nuevas referencias

#### Scenario: Detectar una referencia que no puede preservarse

- **WHEN** un factor, costo de temporada, color o referencia no puede conservarse inequívocamente
- **THEN** el plan identifica qué requiere revisión y no cambia el catálogo original
