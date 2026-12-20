## ADDED Requirements

### Requirement: Activación compatible y reversión de presentaciones

La entrega SHALL publicar la app y el Worker compatibles con el contrato de presentaciones. El mecanismo de reversión SHALL conservar un lector que entienda todas las presentaciones persistidas.

#### Scenario: Prueba previa

- **WHEN** se prepara la publicación de presentaciones
- **THEN** se comprueban el cliente anterior, el actual, la cola pendiente, la copia y restauración de ensayo, y los recorridos Edge PC y WebKit móvil.
