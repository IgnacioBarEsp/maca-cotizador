## MODIFIED Requirements
### Requirement: Luz de tarde

La landing SHALL ofrecer tres luces, Día, Atardecer y Noche, con Madrugada dentro de Noche. Un control de luz con cuatro radios (Día, Atardecer, Noche y Madrugada) SHALL estar en el encabezado y, en pantallas de menos de 560 px, dentro de Ajustes. La página SHALL abrir en la luz de la hora de Zamora. La elección manual SHALL prevalecer sobre la hora solo durante la parte del día en que se hizo, y el enlace con `?ambiente=` SHALL prevalecer sobre las dos. La música no SHALL cambiar la luz.

#### Scenario: Primera visita según el sol
- **WHEN** la persona abre la página sin una luz elegida antes y sin `?ambiente=`
- **THEN** la página abre en la luz de la hora de Zamora, según la salida y la puesta del sol (19,98 N, 102,28 O; hora de `America/Mexico_City`, UTC−6, sin horario de verano), sin importar la zona horaria del aparato:
  - Noche desde 30 minutos después de la puesta hasta la salida, vista como Madrugada entre las 00:00 y la salida;
  - Atardecer desde 90 minutos antes de la puesta;
  - Día en el resto del día.

#### Scenario: Primera música según la hora
- **WHEN** la persona activa Música por primera vez
- **THEN** la luz no cambia: sigue la de la hora de Zamora, la del enlace o la que eligió a mano.

#### Scenario: Hora solar en diciembre
- **WHEN** la persona abre la página por primera vez el 5 de diciembre
- **THEN** la página abre en Atardecer a las 17:00, en Noche a las 18:45 y en Día a las 12:00.

#### Scenario: El enlace manda
- **WHEN** la página abre con `?ambiente=dia`, `?ambiente=atardecer` o `?ambiente=noche`
- **THEN** abre en esa luz aunque haya otra guardada, y `?ambiente=noche` abre en Noche aunque haya una Madrugada guardada.

#### Scenario: Cambio manual
- **WHEN** la persona elige otra luz en el control
- **THEN** la página cambia de luz con su sonido de transición, salvo que Efectos esté apagado, y conserva la elección al recargar o cambiar de apartado durante esa misma parte del día.

#### Scenario: Noche
- **WHEN** la luz es Noche
- **THEN** el astro se vuelve luna blanca a la derecha, debajo del encabezado y sin dorado solar.
- **AND** el texto de Catálogo, Cómo pedir, Reseñas, Redes y Nosotras conserva un contraste legible sobre azul.

#### Scenario: Cómo pedir sigue la luz
- **WHEN** la persona está en Cómo pedir con la luz en Noche o en Atardecer, con o sin movimiento reducido
- **THEN** las bandas claras de pasos, políticas, preguntas frecuentes y pie pasan a azul noche con texto marfil en Noche, y a un papel más cálido y oscuro en Atardecer.
- **AND** el texto conserva un contraste de al menos 4,5:1.

#### Scenario: Luz en el engrane del celular
- **WHEN** la pantalla mide menos de 560 px y la persona abre Ajustes (el engrane)
- **THEN** la fila Luz muestra la línea de luz con sus cuatro radios y la luna como control, con las mismas funciones que el control del encabezado.

#### Scenario: Movimiento reducido en Luz de tarde
- **WHEN** la persona usa movimiento reducido
- **THEN** la luz cambia de una vez, sin viaje del astro ni del cielo y sin capas de transición.
- **AND** no hay rayos animados, caída de pétalos, brisa, toques ni ramas que crezcan; las ramas aparecen ya crecidas.

#### Scenario: Volver en otra parte del día
- **WHEN** la persona eligió una luz y abre la página otro día o en otra parte del día
- **THEN** la página abre en la luz de la hora desde el primer cuadro y olvida la elección anterior, también la que guardó una versión sin parte del día.

#### Scenario: Pestaña que quedó abierta
- **WHEN** la persona vuelve a una pestaña abierta y ya es otra parte del día
- **THEN** la luz viaja a la de la hora, o a la que la persona ya eligió en otra pestaña durante esa parte del día; si es la misma parte del día, no cambia.
