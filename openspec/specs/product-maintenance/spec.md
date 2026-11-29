# product-maintenance Specification

## Purpose
Mantener el producto confiable para las floristas: avisar en los borradores cuando cambian «Mis precios», conservar la animación de los avisos al cambiar su texto y avisar cuando el servidor rechaza una foto que queda solo en el teléfono, con pruebas que fallen si alguno de esos avisos se pierde.
## Requirements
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

