## ADDED Requirements

### Requirement: Revisar actualizaciones de presentaciones de un insumo existente

El cliente y el Worker SHALL proteger cambios a la lista de presentaciones con revisión vigente, tanto en ficha como en Excel, dejando el estado del servidor intacto ante una revisión obsoleta.

#### Scenario: Dos dispositivos editan la misma lista

- **WHEN** dos usuarios con permiso cambian presentaciones a partir de la misma revisión
- **THEN** el segundo cambio obsoleto se rechaza y conserva intacta la edición aplicada

#### Scenario: Dos operaciones encadenadas desde el mismo dispositivo

- **WHEN** el insumo recibe dos cambios locales de presentaciones antes de sincronizar
- **THEN** el motor conserva la cadena correcta y repetir el envío no pierde ni duplica presentaciones

#### Scenario: Rechazar una actualización sin revisión

- **WHEN** un cambio a presentaciones existentes llega sin revisión o antecedente válido
- **THEN** se rechaza el cambio sin modificar la lista almacenada
