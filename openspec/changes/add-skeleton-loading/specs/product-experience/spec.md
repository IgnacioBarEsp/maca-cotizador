## ADDED Requirements

### Requirement: Foto en espera con esqueleto
Una foto de ramo o de insumo que todavía se está leyendo SHALL mostrar el marco vacío durante los primeros 300 ms y después un bloque de esqueleto, y SHALL mostrar el dibujo de respaldo solo cuando no hay foto.

#### Scenario: Foto que baja del servidor
- **WHEN** la florista abre el catálogo y una foto tarda más de 300 ms
- **THEN** su tarjeta muestra el bloque de esqueleto y después la foto, sin pasar por el dibujo de respaldo

#### Scenario: Ramo sin foto
- **WHEN** el ramo no tiene foto
- **THEN** su tarjeta muestra el dibujo de respaldo de siempre

#### Scenario: Espera larga
- **WHEN** la foto tarda más de 1 s
- **THEN** el bloque, que entró quieto, empieza a pulsar

#### Scenario: Descarga que se queda a medias
- **WHEN** el cuerpo de una foto deja de llegar
- **THEN** la descarga se corta a los 30 s desde que empezó y la foto queda pendiente

#### Scenario: Menos movimiento
- **WHEN** el teléfono o Preferencias piden menos movimiento
- **THEN** el bloque de esqueleto queda quieto, sin pulso

#### Scenario: Lector de pantalla
- **WHEN** el lector recorre una tarjeta cuya foto está en espera
- **THEN** lee solo el nombre de la tarjeta; el bloque no se anuncia
