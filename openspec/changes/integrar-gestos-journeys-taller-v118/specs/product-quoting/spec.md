# product-quoting Delta

## ADDED Requirements

### Requirement: Acciones de fila de Cotizaciones por escritores existentes con Deshacer

Las acciones gestuales y de menú de Cotizaciones SHALL usar los flujos, escritores, guardas, marcas y Papelera existentes de #647/#635/#648 y SHALL NOT escribir directamente en registros `quote` ni en un almacén paralelo. `Compartir` y `Compartir por WhatsApp` SHALL usar el flujo existente de envío/compartir y su transición con guardas y Deshacer (`No la mandé`/Deshacer); `Archivar` y `Sacar` SHALL usar las marcas de cotización de #647; `Guardar como ramo nuevo` SHALL abrir la hoja existente; `Eliminar` SHALL mover a la Papelera única con Deshacer y nunca borrar definitivamente; `Ver el pedido` y `Ver el comprobante` SHALL navegar o abrir lectura sin escribir. Las filas ya convertidas en pedido SHALL mostrar solo las acciones que su estado permite y conservar el folio canónico. Un fallo, conflicto, permiso insuficiente o sesión/taller cambiado SHALL conservar la cotización canónica sin anunciar un guardado falso.

#### Scenario: Compartir, archivar y eliminar desde gesto o menú

- **WHEN** la florista usa la bandeja o el menú de una cotización para compartir, archivar o eliminar
- **THEN** la operación se guarda por el escritor existente con sus guardas, la lista refleja el estado confirmado y se ofrece Deshacer cuando corresponde
- **AND** eliminar deja la cotización en la Papelera única recuperable y no la borra definitivamente
- **AND** recargar conserva el estado en D1 e IDB.

#### Scenario: Cotización convertida muestra solo acciones válidas

- **WHEN** una cotización ya tiene un pedido canónico
- **THEN** su menú muestra `Ver el pedido`, `Ver el comprobante` si hay pagos y `Archivar`/`Sacar del archivo`, sin ofrecer compartir o eliminar como si siguiera pendiente
- **AND** las acciones no crean un segundo pedido ni alteran el folio o los pagos.
