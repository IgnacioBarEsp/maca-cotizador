# landing-loading-states Specification

## Purpose
Define qué muestra la landing mientras espera las publicaciones de Redes y los ramos del catálogo, y qué dice cuando no llegan, sin mover la página ni tapar un error.
## Requirements
### Requirement: Publicaciones con esqueleto mientras Meta responde
Cada tarjeta de Redes SHALL mostrar un esqueleto con la forma de la publicación, y no texto de respaldo, mientras la vista previa de Instagram o Facebook carga, y SHALL mostrar la vista previa cuando esta avise que está lista.

#### Scenario: Meta tarda unos segundos
- **WHEN** la visitante abre Redes y la vista previa tarda más de 300 ms
- **THEN** ve el esqueleto en el lugar de la vista previa, sin el enlace de respaldo encimado, y la vista previa aparece con un fundido al estar lista

#### Scenario: Meta falla o no responde
- **WHEN** `embed.js` no carga o la tarjeta lleva 12 s en pantalla, con la pestaña a la vista, sin respuesta
- **THEN** el esqueleto se quita y la tarjeta dice que la vista previa no cargó, en el mismo espacio reservado

#### Scenario: Una sola salida por tarjeta
- **WHEN** la tarjeta carga, muestra la vista previa (aunque esté vacía) o falla
- **THEN** su única salida, el botón «Abrir en Instagram» o «Abrir en Facebook» que lleva a esa publicación, sigue visible, el aviso de error remite a él sin repetirlo y la altura reservada no cambia

#### Scenario: Tarjetas que la visitante no ha alcanzado
- **WHEN** las tarjetas a la vista ya cargaron o fallaron y una de abajo todavía no se ve
- **THEN** la cuadrícula deja de estar ocupada y el lector oye una vez cuántas publicaciones hay, o que las vistas previas no cargaron si todas fallaron

#### Scenario: Teclado mientras espera
- **WHEN** la vista previa todavía no está lista o falló
- **THEN** su iframe queda fuera del recorrido del teclado

### Requirement: Catálogo con esqueleto hasta pintar los ramos
La cuadrícula del catálogo SHALL mostrar tarjetas de esqueleto, marcadas como ocupadas para el lector, hasta que se pintan los ramos, y SHALL ocultarlas cuando no hay JavaScript.

#### Scenario: Los ramos tardan
- **WHEN** `ramos.json` tarda más de 300 ms
- **THEN** la visitante ve tarjetas vacías con la forma de las del catálogo y después los ramos en su lugar

#### Scenario: Los modelos 3D tardan o no responden
- **WHEN** `ramos.json` llega y `modelos3d.json` tarda o no responde en 8 s
- **THEN** los ramos se pintan sin esperarlo, y el catálogo usa el respaldo si `ramos.json` no responde en 8 s

### Requirement: Esqueletos sin destello y con menos movimiento
Los esqueletos de la landing SHALL aparecer solo después de 300 ms de espera y SHALL quedar quietos cuando la visitante pidió menos movimiento.

#### Scenario: Menos movimiento
- **WHEN** el sistema pide `prefers-reduced-motion: reduce`
- **THEN** el esqueleto aparece sin pulso ni fundido

### Requirement: Primera pintura sin esperar hojas de estilo
La página publicada SHALL llevar dentro de `index.html` las reglas que usa en reposo y SHALL funcionar con ellas hasta que llegue la hoja completa. La preparación del paquete SHALL comprobarlo con los valores finales de cada estilo, no con los de una transición a medias.

#### Scenario: Red lenta
- **WHEN** la hoja de estilos completa todavía no llega
- **THEN** la portada ya se ve con su forma, sus colores y su acomodo definitivos.

#### Scenario: Regla crítica ausente
- **WHEN** al preparar el paquete el estilo de algún elemento de la página en reposo cambia al llegar la hoja completa, aunque el elemento espere fuera de la pantalla o cambie con una transición
- **THEN** `landing/empaquetar.mjs` termina con error.

#### Scenario: Tarjetas que esperan fuera de la pantalla
- **WHEN** una tarjeta espera su entrada en una sección que el navegador todavía no dibuja y su estilo es el mismo antes y después de la hoja completa
- **THEN** la revisión del paquete pasa, sin importar en qué momento lee la tarjeta.

### Requirement: Una segunda visita reutiliza lo descargado
El paquete publicado SHALL nombrar sus scripts, estilos y datos con la huella de su contenido y SHALL servirlos con caché de un año.

#### Scenario: Volver a la página
- **WHEN** la persona vuelve a abrir la landing sin que haya una versión nueva
- **THEN** el navegador no vuelve a pedir los scripts, los estilos ni los datos del catálogo.

#### Scenario: Versión nueva
- **WHEN** cambia el contenido de un script
- **THEN** su nombre cambia y la página pide el archivo nuevo sin borrar la caché.

### Requirement: Lo que la portada no usa llega después
La portada SHALL pintarse con los estilos que usa en reposo y pedir la hoja completa con el primer gesto y los apartados después de cargar, sin que nada cambie de aspecto.

#### Scenario: Llega la hoja completa
- **WHEN** la persona toca, desliza, mueve el ratón o usa el teclado por primera vez
- **THEN** la hoja completa se aplica y ningún elemento visible cambia de estilo

#### Scenario: Toque antes de tiempo
- **WHEN** la persona elige un apartado que todavía se está descargando
- **THEN** el toque se conserva y el apartado abre al llegar

#### Scenario: Apartado sin conexión
- **WHEN** el apartado no se puede descargar
- **THEN** la página se queda donde estaba, lo avisa y permite intentarlo otra vez

