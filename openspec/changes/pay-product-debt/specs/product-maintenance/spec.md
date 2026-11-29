## ADDED Requirements

### Requirement: Avisos de mantenimiento

El producto SHALL avisar cuando cambien los precios que usa un borrador o cuando una foto guardada en el dispositivo sea rechazada para sincronización.

#### Scenario: Cambian las referencias

- **WHEN** la florista abre o usa un borrador con referencias distintas de «Mis precios»
- **THEN** ve un aviso y puede aplicar los precios actuales conservando un precio escrito a mano

#### Scenario: Se reemplaza el contenido de un aviso

- **WHEN** el texto cambia mientras entra el mismo aviso
- **THEN** la entrada conserva la opacidad en curso y respeta la preferencia de movimiento reducido

#### Scenario: Se quita un aviso durante la entrada

- **WHEN** una acción retira un aviso mientras está entrando en el teléfono
- **THEN** la salida comienza con la misma opacidad y baja a cero en 150 ms

#### Scenario: Una foto queda solo en el dispositivo

- **WHEN** el servidor rechaza una foto de forma definitiva
- **THEN** el ramo conserva la copia local y muestra un aviso con acceso a las acciones para cambiarla

### Requirement: Retiro seguro de fotos huérfanas

El Worker SHALL retirar solo llaves de fotos sin referencias tras siete días de gracia observada.

#### Scenario: Candidata referenciada de nuevo

- **WHEN** una llave candidata vuelve a tener una referencia antes del retiro
- **THEN** el Worker conserva la foto y reinicia el seguimiento de la gracia

#### Scenario: Retiro y reintento

- **WHEN** una llave sigue huérfana tras la gracia y D1 confirma su retiro
- **THEN** el Worker puede borrarla de KV sin permitir referencias nuevas a la llave retirada y reintenta el borrado si KV falla
