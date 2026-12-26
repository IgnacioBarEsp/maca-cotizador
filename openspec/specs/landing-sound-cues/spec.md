# landing-sound-cues Specification

## Purpose
La landing de MACA suena y se ilumina como un taller: efectos breves y variados al abrir ramos, la cortina y las firmas, música opcional con dos niveles, y tres luces, Día, Atardecer y Noche, con transiciones que respetan el silencio y el movimiento reducido. Nada suena ni se descarga hasta que la visitante lo pide.
## Requirements
### Requirement: Alternancia de sonidos del taller

La landing SHALL usar cinco tomas compartidas para el detalle de Ramos y las polaroids de Reseñas, cinco para la cortina y cuatro para el cierre de Nosotras. Las tomas de cada familia SHALL respetar el timbre y la mezcla de sus referencias.

#### Scenario: Aperturas de ramo y reseña
- **WHEN** se abre un ramo o una polaroid con el sonido habilitado
- **THEN** el efecto proviene del mismo banco de cinco tomas y no repite la toma inmediatamente anterior.

#### Scenario: Cortina y firma
- **WHEN** se cambia de sublanding usando la cortina o se llega al cierre de Nosotras
- **THEN** la landing reproduce una toma de su familia y evita repetir la toma inmediatamente anterior.

### Requirement: Señales propias de Cómo pedir

La landing SHALL conservar el sonido de la caja, el moño inicial y la brisa en la apertura. Desde «El viaje del ramo» SHALL usar foley dedicado para el viaje, la zona de entrega, el pago y las políticas.

#### Scenario: Recorrido
- **WHEN** una persona recorre o usa los controles de las escenas posteriores a la caja
- **THEN** oye las tomas de esa escena con el ritmo de disparo existente.

#### Scenario: Movimiento reducido
- **WHEN** la persona usa movimiento reducido
- **THEN** las escenas reproducen solo las señales puntuales correspondientes, sin brisa continua.

### Requirement: Consentimiento del visitante

La landing SHALL conservar el control voluntario, la carga bajo demanda y los límites de frecuencia vigentes.

#### Scenario: Primera visita y silencio
- **WHEN** se visita la landing por primera vez o con los efectos silenciados
- **THEN** la página no carga audio antes de una interacción deliberada. Los efectos se ofrecen habilitados al entrar y se respeta una preferencia de silencio guardada.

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

### Requirement: Música ambiental de MACA

La landing SHALL ofrecer música ambiental mediante el engrane de ajustes. El panel SHALL permitir controlar por separado la música y los efectos.

#### Scenario: Activación voluntaria
- **WHEN** se carga la página
- **THEN** la música comienza apagada. Al terminar la entrada, el engrane SHALL mostrar el halo dorado durante unos segundos. En la primera visita, la frase SHALL señalarlo durante cerca de dos segundos, incluida su salida. Con movimiento reducido el halo se muestra fijo.

#### Scenario: Primera reproducción y navegación
- **WHEN** la persona toca el aviso o activa el engrane por primera vez durante la visita
- **THEN** la música empieza si sigue apagada. El engrane abre sus ajustes aunque el aviso ya haya desaparecido. La reproducción entra con fundido y sigue entre sublandings. Las siguientes aperturas del panel conservan el estado de reproducción.

#### Scenario: Publicación de Redes
- **WHEN** la música suena y la persona entra a un Reel o a una publicación incrustada de Redes
- **THEN** la música baja a cero y lo anuncia, y vuelve con su volumen cuando la tarjeta sale de la pantalla o la persona cambia de página. Volver a tocar la página con la tarjeta visible no la regresa.

#### Scenario: Ajuste independiente
- **WHEN** con el panel de ajustes abierto se cambia el volumen de un canal
- **THEN** el panel aparece a la derecha o debajo del engrane sin cambiar el tamaño ni la posición del encabezado. Cambia el nivel solicitado sin iniciar un canal apagado ni afectar el otro.

### Requirement: Primer vistazo en celular

La portada SHALL mostrar en celular el título, la frase y la foto de los ramos antes de los botones, y SHALL dejar dos botones: pedir por WhatsApp y ver ramos.

#### Scenario: Portada a menos de 960 px
- **WHEN** la persona abre la portada en una pantalla de menos de 960 px
- **THEN** ve el título, la frase y la foto de los ramos antes de los botones, sin el botón de la guía de pedido, y sin desborde horizontal.

### Requirement: Cada luz en toda la página

Cada luz SHALL mostrar su motivo en Catálogo, Cómo pedir, Reseñas, Redes y Nosotras, detrás del contenido y sin recibir clics:
- Día: pétalos, salvo en Nosotras, que va sin pétalos;
- Atardecer: ramas;
- Noche: estrellas;
- Madrugada: montañas y estrellas.

Los pétalos SHALL ser exclusivos de Día.

#### Scenario: Pétalos de Día
- **WHEN** la luz es Día y el movimiento está permitido
- **THEN** caen pétalos con color y vaivén de brisa, a lo más 8 en escritorio y 5 en celular, con una ráfaga cada 20 s.
- **AND** ningún pétalo pasa sobre los botones.

#### Scenario: Regreso a Día después de navegar
- **WHEN** la persona cambia de sublanding, pista, luz o fase y después vuelve a Día
- **THEN** los pétalos vuelven a caer sin recargar la página y sin duplicar nodos ni temporizadores.
- **AND** fuera de Día esas mismas animaciones quedan pausadas y ocultas.

#### Scenario: Sin pétalos fuera de Día
- **WHEN** la luz es Atardecer, Noche o Madrugada
- **THEN** no aparece ningún pétalo de Día en ninguna sublanding.
- **AND** la ráfaga de la primera música usa hojas al atardecer y estrellas de noche.

#### Scenario: Nosotras sin pétalos
- **WHEN** la persona abre Nosotras en Día
- **THEN** no cae ningún pétalo ni pasa la brisa de pétalos.

#### Scenario: Ramas de Atardecer en Cómo pedir
- **WHEN** la persona recorre Cómo pedir en Atardecer
- **THEN** las ramas crecen en las orillas detrás del contenido y no crece ninguna liana.
- **AND** ninguna rama tapa texto ni botones.

#### Scenario: Paleta propia de Atardecer
- **WHEN** la luz es Atardecer
- **THEN** el logo, las píldoras activas y la barra de páginas usan el rosa de la casa, con al menos 4,5:1 en el texto de las píldoras.
- **AND** al bajar por la página, el tono avanza a lo más hasta la mitad del camino hacia Durazno.

### Requirement: Viaje de la luz

Al cambiar de luz, un solo astro SHALL recorrer su arco: Día a la izquierda, Atardecer al centro, y en Noche se vuelve luna a la derecha. El cielo SHALL pasar por las horas intermedias con colores de la paleta de la casa. La tinta del texto SHALL cambiar cuando el cielo cruza cada límite entre claro y oscuro. Las sombras, el arco de la portada y las superficies SHALL seguir al cielo.

#### Scenario: Contraste durante el viaje
- **WHEN** la luz cambia entre cualesquiera dos luces a 390 × 844 o a 1280 × 800
- **THEN** el título pasa a lo más 0,35 s por debajo de 3:1, solo mientras la tinta cruza el límite entre claro y oscuro.

#### Scenario: Contraste en reposo
- **WHEN** termina el viaje
- **THEN** el texto queda con al menos 4,5:1 y los controles con al menos 3:1.

#### Scenario: Regreso de la luna
- **WHEN** la persona pasa de Noche o de Madrugada a Atardecer
- **THEN** el astro regresa hacia la izquierda y se vuelve sol, sin dar la vuelta completa.

#### Scenario: Interrupción a medio viaje
- **WHEN** la persona elige otra luz, activa o desactiva Madrugada, o cambia de sublanding a medio viaje
- **THEN** el viaje sale desde donde va y termina en la última luz elegida.
- **AND** no quedan animaciones ni temporizadores pendientes y la consola no muestra errores.

#### Scenario: Pestaña oculta
- **WHEN** la pestaña está oculta durante un viaje
- **THEN** el astro y el cielo llegan a su lugar sin animar.

### Requirement: Madrugada en Noche

El control de luz SHALL ofrecer Madrugada como su cuarto radio, sobre el nido al final de la línea; no hay otro botón para Madrugada. El control SHALL mostrar el cielo de Madrugada mientras dure. Entre las 00:00 y la salida del sol, la Noche elegida por la hora SHALL verse como Madrugada.

#### Scenario: Llegar a Madrugada
- **WHEN** la persona elige el radio Madrugada, llega a él con → desde Noche, o jala la luna hacia el nido
- **THEN** la página pasa a Madrugada y el control marca Madrugada.
- **AND** con ← o eligiendo Noche, la página vuelve a Noche.

#### Scenario: Un solo radio marcado
- **WHEN** la luz cambia por el control del encabezado, por el de Ajustes o por la hora
- **THEN** en todo momento cada control tiene exactamente un radio de luz marcado.
- **AND** los lectores de pantalla oyen el radio marcado, no las luces por las que pasa el cielo.

#### Scenario: Guiño de Madrugada
- **WHEN** la página llega a Madrugada por primera vez en la visita
- **THEN** sale «Shhh… las flores duermen hasta las 10:30. Elige con calma.» junto al control de luz que se ve, o sobre el dock en el celular, con fundido y sin tapar el título ni los controles.
- **AND** el guiño se va solo en unos 3 segundos o al salir de Madrugada; un toque, la rueda o una tecla no lo quitan, y los lectores de pantalla no lo anuncian.

#### Scenario: Descubrimiento lunar sin espera excesiva
- **WHEN** la persona sostiene la luna en Noche
- **THEN** el anillo completa su avance y activa Madrugada a los 1,5 s.
- **AND** un toque corto no activa Madrugada por accidente.

### Requirement: Toques en el cielo

Al tocar un espacio vacío de la página, la landing SHALL soltar una ráfaga pequeña con el motivo de la luz actual. La decisión SHALL depender del punto tocado y no de la caja completa de un elemento cercano. No SHALL responder sobre controles, enlaces, medios físicos ni superficies de chrome. El texto y los contenedores transparentes no SHALL bloquear la ráfaga en sus márgenes vacíos.

#### Scenario: Toque en espacio vacío
- **WHEN** la persona toca un espacio vacío con el movimiento permitido
- **THEN** salen a lo más 6 motivos desde el punto tocado y se borran al terminar.
- **AND** pasan al menos 0,28 s entre dos ráfagas.

#### Scenario: Aire junto a texto o dentro de una superficie transparente
- **WHEN** el punto tocado está en el margen vacío junto a un título, un texto o una píldora transparente, pero no sobre un control o medio físico
- **THEN** la ráfaga aparece desde ese punto aunque la caja completa del elemento cercano ocupe más espacio.

#### Scenario: Toque sobre un control o medio físico
- **WHEN** la persona toca un botón, un enlace, una foto, un modelo 3D o una superficie de chrome
- **THEN** no aparece ninguna ráfaga y la acción propia del control se conserva.

### Requirement: Primera pintura y modo ligero

La landing SHALL pintar la luz correcta desde el primer cuadro. En teléfonos modestos o con ahorro de datos, SHALL reducir el trabajo del viaje sin perder la luz.

#### Scenario: Abrir de noche
- **WHEN** la página abre con Noche, por la elección guardada o por `?ambiente=noche`
- **THEN** el primer cuadro ya es Noche, sin destello de Día.

#### Scenario: Modo ligero
- **WHEN** el navegador indica ahorro de datos o un equipo modesto
- **THEN** el cielo del viaje usa menos cuadros sin destellos blancos ni saltos bruscos entre Atardecer y Noche.
- **AND** las estrellas, la neblina y las ramas quedan quietas y no caen pétalos.
- **AND** la cortina de Madrugada conserva sus destellos champán, durazno y lila, aunque se muestren estáticos.

#### Scenario: Rendimiento del viaje
- **WHEN** se mide el viaje de Día a Noche con la CPU cuatro veces más lenta
- **THEN** hay menos cuadros de más de 25 ms que en la landing de #142, que tiene 39.

### Requirement: Interacciones móviles sin ocultar el pedido

Con puntero grueso, los controles 3D SHALL limitarse a «Pausar/Girar» en la vitrina y a «Pausar/Girar» y «Ver foto» en el diálogo del catálogo. El CTA de WhatsApp SHALL quedar visible en el primer encuadre útil del diálogo a 360 × 800 y 390 × 844. Los rieles táctiles SHALL conservar desplazamiento vertical de la página y objetivos de al menos 48 px.

#### Scenario: Controles 3D móviles
- **WHEN** la persona abre un ramo en 3D con puntero grueso
- **THEN** no aparecen «Frente» ni «Desde arriba»; solo conserva los controles autorizados según el contexto.
- **AND** «Pedir este ramo por WhatsApp» se ve sin desplazar el contenido del diálogo.

#### Scenario: Visor de reseñas móvil
- **WHEN** la persona amplía una reseña a 360 × 800 o 390 × 844
- **THEN** la imagen, el contexto, la navegación y el CTA caben dentro del viewport dinámico sin tarjeta blanca gigante ni desplazamiento horizontal.
- **AND** si el contenido textual excede la altura disponible, solo el cuerpo textual se desplaza y la navegación permanece disponible.

### Requirement: Letras de Madrugada acotadas

La versión cantada y sus letras SHALL existir solo en pantallas de más de 679 px; en el celular Madrugada SHALL sonar con la instrumental de Afternoon Bloom sin descargar la voz, las letras ni su código. Cada frase SHALL desaparecer al terminar su propia ventana cantada o, como máximo, 8 segundos después de entrar, sin esperar la siguiente frase, y SHALL verse una sola frase a la vez. Al detener el easter egg, todas las letras SHALL retirarse tras el fundido de salida. Las letras SHALL evitar controles y medios físicos, pero el texto y los contenedores transparentes no SHALL consumir sus márgenes vacíos como obstáculos.

#### Scenario: Silencio instrumental largo
- **WHEN** hay un silencio instrumental de más de 8 segundos después de una frase
- **THEN** la frase sale con fundido a más tardar 8 segundos después de entrar y no permanece hasta la siguiente frase.

#### Scenario: Salida y regreso rápidos
- **WHEN** la persona sale y vuelve a entrar en Madrugada durante el fundido de las letras
- **THEN** no quedan frases duplicadas ni texto residual y el temporizador anterior no puede borrar la nueva entrada.

#### Scenario: Madrugada en el celular
- **WHEN** suena Afternoon Bloom en Madrugada en una pantalla de 679 px o menos
- **THEN** suena la instrumental y no se descargan `afternoon-bloom-cantada.m4a`, `letras-madrugada.css` ni `letras-madrugada.js`.

#### Scenario: Huecos útiles
- **WHEN** una frase cabe en el aire junto a texto o sobre una superficie transparente sin tapar controles ni medios físicos
- **THEN** el buscador puede colocarla ahí; si no existe un hueco legible, la omite en lugar de tapar el contenido.

### Requirement: Pulido de craft en las cuatro luces

Con movimiento reducido, cada vista SHALL conservar la superficie de su luz y un contraste de al menos 4.5:1 en texto normal y 3:1 en texto grande. El encabezado SHALL dejar al menos 8 px entre el logo y el grupo de sonido a 360, 375 y 390 px en las cuatro luces, y ninguna luz SHALL desbordar horizontalmente en 360 a 1440 px. Cada cuadro SHALL mostrar como máximo un botón de WhatsApp destacado.

#### Scenario: Cómo pedir con movimiento reducido
- **WHEN** la persona prefiere menos movimiento y abre Cómo pedir en Día o Atardecer
- **THEN** los textos del inicio, los pasos y horarios cumplen el contraste mínimo y el encabezado no tiene banda.

#### Scenario: Noche en el teléfono de referencia
- **WHEN** la página se abre en Noche a 360 × 800
- **THEN** el logo queda al menos a 8 px del primer círculo de sonido, sin cambiar la altura del encabezado.

#### Scenario: Un solo WhatsApp por cuadro
- **WHEN** un botón de WhatsApp de la página está visible al 60 % o más
- **THEN** el botón verde flotante se aparta con el gesto de diálogo abierto y vuelve cuando ese botón sale de la vista o su zona queda inerte.
- **AND** el inicio de Cómo pedir dice «Aparta tu fecha por WhatsApp.» como lead y debajo ofrece los enlaces «Ver los cuatro pasos ↓» e «Ir a políticas ↓», sin el botón verde flotante en ese cuadro; el botón verde vuelve al bajar a los pasos.

#### Scenario: Superficies flotantes
- **WHEN** la persona abre y cierra el panel «Sonido y ambiente» o el visor de reseñas
- **THEN** el panel entra desde el engrane en 180 ms y sale en 120 ms, y el visor sale en 180 ms; con movimiento reducido solo cambia la opacidad.

### Requirement: Detalle fino de la tanda 2

Cada pieza de la landing SHALL seguir la familia de la casa que le corresponde en las cuatro luces. Ningún riel SHALL saltar al soltar un arrastre. Ninguna capa de luz SHALL cambiar más de 0.08 de opacidad en 100 ms durante un viaje del cielo. La luz SHALL mostrarse y cambiarse en una línea con un sol o una luna que también es el control. El catálogo y el resumen «¿Cómo pedir?» del inicio SHALL mostrarse sin cajas.

#### Scenario: Filtros en una fila en el teléfono
- **WHEN** se abre el catálogo a 360 o 390 px
- **THEN** los filtros dicen Todos, Redondo y Abierto, sin conteo, y caben en una sola fila de 48 px.

#### Scenario: Control de luz en línea
- **WHEN** la persona toca el orbe de la línea
- **THEN** la página pasa a la luz siguiente y el orbe recorre la línea con el cielo, sin saltos.
- **AND** si sostiene la luna 1.5 s en Noche llega la Madrugada, y si la suelta antes la luz no cambia.

#### Scenario: Ramas sin microsalto
- **WHEN** se entra a Atardecer arriba o a media página
- **THEN** las ramas terminan de crecer en su pose final, sin saltos de más de 1.2 px por cuadro.

#### Scenario: Catálogo y resumen sin cajas
- **WHEN** se ve el inicio en cualquier luz
- **THEN** cada ramo se para sobre una línea fina, sin borde ni sombra de tarjeta, y el resumen «¿Cómo pedir?» no repite los enlaces del pie.
- **AND** si la configuración de la landing dice `catalogo: libre`, los ramos se muestran sin la línea.

### Requirement: Pasada de producción para el celular

La landing SHALL conservar su diseño y sus animaciones y, en pantallas de 679 px o menos, SHALL cargar copias ligeras de los ramos 3D y de las canciones, cambiar la luz con una sola transición de página, mantener quietas y sin sombra las ramas de las orillas de Atardecer y acortar la cortina entre secciones a 1075 ms. Las ramas de Atardecer SHALL dibujarse en lienzo y SHALL NOT pedir cuadros mientras están apagadas o quietas.

#### Scenario: Cambio de luz en el celular
- **WHEN** la persona cambia de luz en una pantalla de 679 px o menos
- **THEN** ningún elemento arranca una transición de color propia y la luz anterior se funde con la nueva en `--sync-ms`.

#### Scenario: Copias ligeras
- **WHEN** se abre un ramo en 3D o suena una canción en el celular
- **THEN** se descargan `assets/3d-web-v2/movil/<id>.glb` y `assets/sonidos/movil/<id>.m4a`; tableta y computadora usan los originales.
- **AND** la copia del ramo conserva la malla del original, sin simplificarla.

#### Scenario: Ramas apagadas
- **WHEN** la página está en Día o Noche
- **THEN** las ramas de Atardecer no se construyen o no se dibujan, y vuelven a crecer igual al llegar a Atardecer.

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

### Requirement: Scripts propios y paquete sin archivos internos
La landing SHALL servir el visor 3D y su decodificador Draco desde su propio origen, con la versión exacta en la ruta. Su `script-src` SHALL NOT permitir `'unsafe-inline'` ni un CDN de scripts, y SHALL listar el hash de cada script en línea. El paquete publicado SHALL NOT llevar el README, las sondas de QA, los scripts de generación ni las carpetas de fuentes y capturas.

#### Scenario: Ramo en 3D con la CSP cerrada
- **WHEN** el visitante llega a la vitrina 3D en un celular
- **THEN** el ramo se ve con sus texturas, sin peticiones a un CDN de scripts y sin violaciones de CSP en la consola

#### Scenario: Paquete con un archivo interno
- **WHEN** se ejecuta `node landing/qa-paquete.mjs <paquete>` sobre un paquete con `README.md` o una sonda `qa-*.mjs`
- **THEN** la comprobación falla y nombra cada archivo

#### Scenario: Script en línea sin hash
- **WHEN** un script en línea de `index.html` cambia y `_headers` conserva el hash anterior
- **THEN** la comprobación falla e imprime el hash que falta

### Requirement: Animaciones que no detienen la página
La landing SHALL mover sus pétalos, la cortina entre apartados, el emblema y las marcas de luz con animaciones que el navegador lleva a la GPU, y SHALL dejar de trabajar en el hilo principal cuando nada cambia en pantalla.

#### Scenario: Página en reposo
- **WHEN** la persona deja la portada quieta en Día o Atardecer después de la entrada
- **THEN** los pétalos siguen cayendo y ningún script pide cuadros de forma continua.

#### Scenario: Cambio de apartado
- **WHEN** la persona toca otro apartado y la cortina tapa la página
- **THEN** los colores del texto cambian de una vez debajo de la cortina y la cortina se ve igual que antes.

### Requirement: Ramos 3D solo cuando se piden
La landing SHALL descargar el visor y un modelo 3D cuando la vitrina queda a la vista y la página deja de moverse, o cuando la persona abre un ramo, y SHALL NOT hacerlo porque el dedo toque una tarjeta al deslizar.

#### Scenario: Deslizar el catálogo con el dedo
- **WHEN** la persona desliza la página apoyando el dedo en una tarjeta
- **THEN** no se descarga el visor ni el modelo de esa tarjeta.

#### Scenario: Pasar de largo la vitrina
- **WHEN** la vitrina 3D cruza la pantalla sin que la página se detenga
- **THEN** el visor no se monta hasta que la página queda quieta con la vitrina a la vista.

