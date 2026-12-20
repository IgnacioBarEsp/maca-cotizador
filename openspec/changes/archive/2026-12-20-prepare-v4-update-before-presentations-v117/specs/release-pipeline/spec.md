## ADDED Requirements

### Requirement: Publicar la recuperación antes de elevar el transporte

El flujo de producción SHALL publicar primero Actualizar con transporte 4 y las escrituras de presentaciones temporalmente detenidas.

#### Scenario: Aplicar la pausa durante la recuperación

- **WHEN** el taller usa la publicación previa al corte y llega un intento de guardar una presentación nueva
- **THEN** el servidor mantiene la operación recuperable y deja pasar las escrituras legadas. La publicación conserva una versión anterior de transporte 4 como destino de reversión.
