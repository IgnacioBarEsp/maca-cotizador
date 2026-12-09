## MODIFIED Requirements

### Requirement: Luz de tarde

La landing SHALL ofrecer tres luces, Día, Atardecer y Noche, ligadas a la música, con Madrugada dentro de Noche. Un control de tres estados SHALL estar en el encabezado y dentro del engrane en celular. La elección manual SHALL prevalecer sobre la hora local.

#### Scenario: Primera música según el sol
- **WHEN** la persona activa Música por primera vez y no ha elegido una luz a mano
- **THEN** la landing elige la luz según la salida y la puesta del sol en Zamora (19,98 N, 102,28 O; UTC−6, sin horario de verano):
  - Noche desde 30 minutos después de la puesta hasta la salida;
  - Atardecer desde 90 minutos antes de la puesta;
  - Día en el resto del día.

#### Scenario: Hora solar en diciembre
- **WHEN** la persona activa Música por primera vez el 5 de diciembre
- **THEN** la landing enciende Atardecer a las 17:00, Noche a las 18:45 y Día a las 12:00.

#### Scenario: Cambio manual
- **WHEN** la persona elige otra luz en el control
- **THEN** la página cambia de luz con su sonido de transición, salvo que Efectos esté apagado, y conserva la elección al recargar.

#### Scenario: Noche
- **WHEN** la luz es Noche
- **THEN** el astro se vuelve luna blanca a la derecha, debajo del encabezado y sin dorado solar.
- **AND** el texto de Catálogo, Cómo pedir, Reseñas, Redes y Nosotras conserva un contraste legible sobre azul.

#### Scenario: Cómo pedir sigue la luz
- **WHEN** la persona está en Cómo pedir con la luz en Noche o en Atardecer, con o sin movimiento reducido
- **THEN** las bandas claras de pasos, políticas, preguntas frecuentes y pie pasan a azul noche con texto marfil en Noche, y a un papel más cálido y oscuro en Atardecer.
- **AND** el texto conserva un contraste de al menos 4,5:1.

#### Scenario: Luz en el engrane del celular
- **WHEN** la pantalla mide menos de 520 px y la persona abre el engrane
- **THEN** la fila Luz muestra un solo interruptor de 48 px de alto que pasa a la luz siguiente y anuncia la luz actual y la siguiente.

#### Scenario: Movimiento reducido en Luz de tarde
- **WHEN** la persona usa movimiento reducido
- **THEN** la luz cambia de una vez, sin viaje del astro ni del cielo y sin capas de transición.
- **AND** no hay rayos animados, caída de pétalos, brisa, toques ni lianas que crezcan.

## ADDED Requirements

### Requirement: Cada luz en toda la página

Cada luz SHALL mostrar su motivo en Catálogo, Cómo pedir, Reseñas, Redes y Nosotras, detrás del contenido y sin recibir clics:
- Día: pétalos;
- Atardecer: ramas, o lianas en Cómo pedir;
- Noche: estrellas;
- Madrugada: montañas y estrellas.

Los pétalos SHALL ser exclusivos de Día.

#### Scenario: Pétalos de Día
- **WHEN** la luz es Día y el movimiento está permitido
- **THEN** caen pétalos de cinco formas con color y vaivén de brisa, a lo más 8 en escritorio y 5 en celular, con una ráfaga cada 20 s.
- **AND** ningún pétalo pasa sobre los botones.

#### Scenario: Regreso a Día después de navegar
- **WHEN** la persona cambia de sublanding, pista, luz o fase y después vuelve a Día
- **THEN** los pétalos vuelven a caer sin recargar la página y sin duplicar nodos ni temporizadores.
- **AND** fuera de Día esas mismas animaciones quedan pausadas y ocultas.

#### Scenario: Sin pétalos fuera de Día
- **WHEN** la luz es Atardecer, Noche o Madrugada
- **THEN** no aparece ningún pétalo de Día en ninguna sublanding.
- **AND** la ráfaga de la primera música usa hojas al atardecer y estrellas de noche.

#### Scenario: Lianas de Cómo pedir
- **WHEN** la persona recorre Cómo pedir en Atardecer
- **THEN** una liana en cada borde crece con el recorrido y abre una flor cuando cambia el paso del pedido.
- **AND** al final, las lianas se enredan sobre el borde del pie sin tapar texto.

#### Scenario: Paleta propia de Atardecer
- **WHEN** la luz es Atardecer
- **THEN** el logo, las píldoras activas y la barra de páginas usan el rosa de la casa, con al menos 4,5:1 en el texto de las píldoras.
- **AND** al bajar por la página, el tono avanza a lo más hasta la mitad del camino hacia Durazno.

### Requirement: Viaje de la luz

Al cambiar de luz, un solo astro SHALL recorrer su arco: Día a la izquierda, Atardecer al centro, y en Noche se vuelve luna a la derecha. El cielo SHALL pasar por las horas intermedias con colores de la paleta de la casa. La tinta del texto SHALL cambiar cuando el cielo cruza cada límite entre claro y oscuro. Las sombras, el arco de la portada y las superficies SHALL seguir al cielo.

#### Scenario: Contraste durante el viaje
- **WHEN** la luz cambia entre cualesquiera dos luces a 390 × 844
- **THEN** el título pasa a lo más 0,1 s por debajo de 3:1.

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

En Noche, la landing SHALL ofrecer un botón Zzz junto a los controles de sonido que alterna entre Noche y Madrugada. El botón SHALL anunciar su estado con `aria-pressed`. La píldora SHALL mostrar el cielo de Madrugada mientras dure. Entre las 00:00 y la salida del sol, la Noche elegida por la hora SHALL verse como Madrugada.

#### Scenario: Zzz solo de noche
- **WHEN** la luz es Día o Atardecer
- **THEN** el botón Zzz no se ve ni recibe foco.

#### Scenario: Alternar Madrugada
- **WHEN** la persona activa el Zzz en Noche con clic, Enter o Espacio
- **THEN** la página pasa a Madrugada y la píldora y el botón anuncian Madrugada.
- **AND** si la persona lo activa otra vez, la página vuelve a Noche.

#### Scenario: Un solo radio marcado
- **WHEN** la luz cambia por la píldora, por la fila Luz o por el Zzz
- **THEN** en todo momento hay exactamente un radio de luz marcado.

#### Scenario: Guiño de Madrugada
- **WHEN** la página llega a Madrugada por primera vez en la visita
- **THEN** sale «Shhh… las flores siguen dormidas. Tú elige con calma.» anclado al grupo del Zzz, con fundido y sin tapar el título ni los controles.
- **AND** el guiño se va solo en unos 3 segundos, al interactuar o al salir de Madrugada, y los lectores de pantalla no lo anuncian.

#### Scenario: Descubrimiento lunar sin espera excesiva
- **WHEN** la persona arrastra la luna más allá del borde de Noche y la sostiene
- **THEN** el anillo completa su avance y activa Madrugada a los 600 ms.
- **AND** un gesto rápido de menos de 350 ms no activa Madrugada por accidente.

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
- **AND** las estrellas, la neblina y las lianas quedan quietas y no caen pétalos.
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

La versión cantada y sus letras SHALL existir solo en pantallas de más de 679 px; en el celular Madrugada SHALL sonar con la instrumental de Afternoon Bloom sin descargar la voz, las letras ni su código. Cada frase SHALL desaparecer al terminar su propia ventana cantada o, como máximo, 6 segundos después de entrar, sin esperar la siguiente frase. Al detener el easter egg, todas las letras SHALL retirarse tras el fundido de salida. Las letras SHALL evitar controles y medios físicos, pero el texto y los contenedores transparentes no SHALL consumir sus márgenes vacíos como obstáculos.

#### Scenario: Silencio instrumental largo
- **WHEN** hay un silencio instrumental de más de 6 segundos después de una frase
- **THEN** la frase sale con fundido a más tardar 6 segundos después de entrar y no permanece hasta la siguiente frase.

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
- **WHEN** la página se abre en Noche a 360 × 800 y aparece el Zzz
- **THEN** el logo cede ancho con el gesto del hueco y queda a 8 px del primer círculo, sin cambiar la altura del encabezado.

#### Scenario: Un solo WhatsApp por cuadro
- **WHEN** un botón de WhatsApp de la página está visible al 60 % o más
- **THEN** el botón verde flotante se aparta con el gesto de diálogo abierto y vuelve cuando ese botón sale de la vista o su zona queda inerte.
- **AND** el inicio de Cómo pedir dice «Aparta tu fecha por WhatsApp.» como lead y debajo ofrece los enlaces «Ver los cuatro pasos ↓» e «Ir a políticas ↓», sin el botón verde flotante en ese cuadro; el botón verde vuelve al bajar a los pasos.

#### Scenario: Superficies flotantes
- **WHEN** la persona abre y cierra el panel «Sonido y ambiente» o el visor de reseñas
- **THEN** el panel entra desde el engrane en 180 ms y sale en 120 ms, y el visor sale en 180 ms; con movimiento reducido solo cambia la opacidad.

### Requirement: Detalle fino de la tanda 2

Cada pieza de la landing SHALL seguir la familia de la casa que le corresponde en las cuatro luces. Ningún riel SHALL saltar al soltar un arrastre. Ninguna capa de luz SHALL cambiar más de 0.08 de opacidad en 100 ms durante un viaje del cielo. La luz SHALL mostrarse y cambiarse en un arco con un sol o una luna que también es el control. El catálogo y el resumen «¿Cómo pedir?» del inicio SHALL mostrarse sin cajas.

#### Scenario: Filtros en una fila en el teléfono
- **WHEN** se abre el catálogo a 360 o 390 px
- **THEN** los filtros dicen Todos, Redondo y Abierto, sin conteo, y caben en una sola fila de 48 px.

#### Scenario: Control de luz en arco
- **WHEN** la persona toca el orbe del arco
- **THEN** la página pasa a la luz siguiente y el orbe recorre el arco con el cielo, sin saltos.
- **AND** si sostiene la luna 1.5 s en Noche llega la Madrugada, y si la suelta antes la luz no cambia.

#### Scenario: Ramas sin microsalto
- **WHEN** se entra a Atardecer arriba o a media página
- **THEN** las ramas terminan de crecer en su pose final, sin saltos de más de 1.2 px por cuadro.

#### Scenario: Catálogo y resumen sin cajas
- **WHEN** se ve el inicio en cualquier luz
- **THEN** cada ramo se para sobre una línea fina, sin borde ni sombra de tarjeta, y el resumen «¿Cómo pedir?» no repite los enlaces del pie.
- **AND** si la configuración de la landing dice `catalogo: libre`, los ramos se muestran sin la línea.

### Requirement: Pasada de producción para el celular

La landing SHALL conservar su diseño y sus animaciones y, en pantallas de 679 px o menos, SHALL cargar copias ligeras de los ramos 3D y de las canciones, cambiar la luz con una sola transición de página, mantener quietas y sin sombra las ramas de las orillas de Atardecer y acortar la cortina entre secciones a 1075 ms. Las ramas de Atardecer SHALL quedar fuera del recálculo de estilos mientras están apagadas.

#### Scenario: Cambio de luz en el celular
- **WHEN** la persona cambia de luz en una pantalla de 679 px o menos
- **THEN** ningún elemento arranca una transición de color propia y la luz anterior se funde con la nueva en `--sync-ms`.

#### Scenario: Copias ligeras
- **WHEN** se abre un ramo en 3D o suena una canción en el celular
- **THEN** se descargan `assets/3d-web-v2/movil/<id>.glb` y `assets/sonidos/movil/<id>.m4a`; tableta y computadora usan los originales.

#### Scenario: Ramas apagadas
- **WHEN** la página está en Día o Noche
- **THEN** las ramas de Atardecer están en `display: none` o todavía no se construyen, y vuelven a crecer igual al llegar a Atardecer.
