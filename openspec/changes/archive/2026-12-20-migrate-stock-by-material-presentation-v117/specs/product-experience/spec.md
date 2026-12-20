## ADDED Requirements

### Requirement: Retirar y recuperar una presentación

La ficha SHALL permitir retirar una presentación de nuevas elecciones y recuperar la acción desde Deshacer y Papelera, con una identidad estable.

#### Scenario: Recuperar una presentación retirada

- **WHEN** se recupera con permisos y revisión vigentes
- **THEN** vuelve a las elecciones activas con su compra anterior. No se altera un pedido ya acordado.
