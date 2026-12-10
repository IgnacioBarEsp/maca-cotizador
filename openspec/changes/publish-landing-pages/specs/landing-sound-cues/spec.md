## ADDED Requirements

### Requirement: Distribución recuperable de medios

La distribución de la landing SHALL servir solicitudes de rango válidas de audio y modelos GLB con respuesta parcial correcta, para permitir la recuperación de medios sin descargar el archivo completo.

#### Scenario: Solicitud parcial válida
- **WHEN** el cliente solicita bytes 0 a 99 de un audio o GLB existente
- **THEN** recibe 206, Content-Range correcto y exactamente esos bytes.

#### Scenario: Recuperación de audio
- **WHEN** la visitante vuelve a una posición previa de una pista disponible
- **THEN** el audio puede reanudarse en esa posición.

#### Scenario: Solicitud fuera del archivo
- **WHEN** el cliente solicita un rango no satisfacible
- **THEN** recibe una respuesta que indique el rango no satisfacible sin fingir una respuesta parcial válida.
