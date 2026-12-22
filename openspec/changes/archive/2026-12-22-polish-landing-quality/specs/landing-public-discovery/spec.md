## ADDED Requirements
### Requirement: Precio en los datos del negocio
Los datos para buscadores SHALL describir el precio con un texto cierto y no publicar cifras que MACA no haya confirmado.

#### Scenario: MACA no ha confirmado un rango
- **WHEN** un buscador lee los datos del negocio
- **THEN** encuentra «Precio según el ramo» y ninguna cifra
