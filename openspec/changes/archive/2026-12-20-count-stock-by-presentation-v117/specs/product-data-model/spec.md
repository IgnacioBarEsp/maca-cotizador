## ADDED Requirements

### Requirement: Identidad de existencia por presentación

El dominio de existencias SHALL distinguir material, unidad y presentación cuando se conoce su ID, conservando las claves antiguas para importes sin identificación.

#### Scenario: Leer un saldo guardado con formato anterior

- **WHEN** se lee una existencia con clave de material y unidad sin ID de presentación
- **THEN** se conserva la cantidad bajo la identidad anterior sin asignarla simultáneamente a otras presentaciones
