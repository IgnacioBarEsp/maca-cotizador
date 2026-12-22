## ADDED Requirements

### Requirement: La autoridad de cuentas y permisos permanece en el servidor

Las operaciones de Personas del taller SHALL seguir pasando por los endpoints existentes de cuentas y el servidor SHALL validar rol, permisos, cuenta propia, última administradora y estado de la solicitud. La interfaz SHALL ocultar o deshabilitar acciones no permitidas y mostrar la causa, pero SHALL NOT considerarse autoridad suficiente. Los errores de autorización SHALL explicarse sin exponer datos de otras cuentas y sin cambiar el estado.

#### Scenario: Operación sin privilegios
- **WHEN** una colaboradora o una sesión no autenticada solicita la lista o una acción de administración
- **THEN** el servidor rechaza la solicitud, no devuelve datos de otras cuentas y no se modifica nada.

#### Scenario: Última administradora
- **WHEN** una administradora intenta quitarse acceso, borrar su cuenta o dejar el taller sin otra administradora activa
- **THEN** el servidor rechaza la operación y la administradora conserva su acceso.

#### Scenario: Conflicto de decisión simultánea
- **WHEN** dos administradoras deciden la misma solicitud y la segunda llega tarde
- **THEN** el servidor responde que la solicitud ya no existe y la interfaz recarga la lista sin reaplicar permisos viejos.

### Requirement: La sesión y el trabajo guardado conservan sus fronteras

El port SHALL preservar la separación entre sesión vinculada, espacio invitada, trabajo apartado, avisos de conflicto y lo perdido al restaurar. Cambiar de cuenta SHALL apartar el trabajo de la cuenta anterior y no mostrarlo a la siguiente; volver a la cuenta anterior o restaurar el estado tras recargar SHALL recuperar su trabajo y sus avisos sin pérdida silenciosa. La revocación SHALL limpiar el ámbito correcto y conservar el espacio invitada apartado. No se cambia el esquema ni el formato de almacenamiento.

#### Scenario: Dos cuentas ficticias en el mismo navegador
- **WHEN** la cuenta A tiene cambios sin enviar y entra la cuenta B
- **THEN** B solo ve lo suyo, lo de A queda apartado y al volver a A su trabajo y sus avisos siguen disponibles.

#### Scenario: Invitada vinculada y restaurada
- **WHEN** una invitada con trabajo local entra con una cuenta y después cierra sesión
- **THEN** el trabajo elegido se lleva o se aparta según su decisión y el espacio invitada se restaura al volver a estar disponible.

#### Scenario: Restauración y recarga
- **WHEN** la cuenta se restaura o la página se recarga con cambios pendientes o conflictos
- **THEN** los avisos y el estado se reconstruyen desde el almacén actual, sin borrar datos y con reintento disponible.

#### Scenario: Revocación de dispositivo o cuenta
- **WHEN** el servidor revoca el dispositivo o la cuenta
- **THEN** se limpia el ámbito de esa cuenta, cesa el acceso y el trabajo invitada apartado no se ve afectado.

#### Scenario: Cierre de sesión con trabajo pendiente
- **WHEN** una cuenta con cambios sin enviar elige cerrar sesión, cambiar de cuenta o borrar la cuenta
- **THEN** la interfaz explica y confirma el efecto, y cancelar conserva el trabajo intacto.
