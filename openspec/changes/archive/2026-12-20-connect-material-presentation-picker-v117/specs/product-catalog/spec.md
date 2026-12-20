## ADDED Requirements

### Requirement: Gestionar presentaciones en ficha web y Excel

La ficha y el pegado desde Excel SHALL permitir guardar presentaciones de la misma flor o insumo, con identidad diferenciada y preservación de los datos anteriores.

#### Scenario: Revisar una ficha con varias presentaciones

- **WHEN** se edita una ficha con presentaciones o metadata decorativa
- **THEN** se preservan los IDs y los campos fuera de la edición, y los costos pendientes se señalan por presentación

#### Scenario: Pegar varias filas para el mismo insumo

- **WHEN** varias filas válidas en Excel comparten su agrupador Insumo
- **THEN** la revisión previa agrupa las filas bajo el mismo insumo y muestra una presentación por fila
- **AND** el formato anterior de una fila por insumo todavía se puede importar
