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
- **THEN** sale «Shhh… las flores siguen dormidas. Tú elige con calma.» debajo del encabezado.
- **AND** el guiño se va solo, al tocarlo o al salir de Madrugada, y los lectores de pantalla no lo anuncian.

### Requirement: Toques en el cielo

Al tocar un espacio vacío de la página, la landing SHALL soltar una ráfaga pequeña con el motivo de la luz actual. No SHALL responder sobre botones, enlaces, fotos, tarjetas ni texto.

#### Scenario: Toque en espacio vacío
- **WHEN** la persona toca un espacio vacío con el movimiento permitido
- **THEN** salen a lo más 6 motivos desde el punto tocado y se borran al terminar.
- **AND** pasan al menos 0,28 s entre dos ráfagas.

#### Scenario: Toque sobre contenido
- **WHEN** la persona toca un botón, un enlace, una foto, una tarjeta o una línea de texto
- **THEN** no aparece ninguna ráfaga.

### Requirement: Primera pintura y modo ligero

La landing SHALL pintar la luz correcta desde el primer cuadro. En teléfonos modestos o con ahorro de datos, SHALL reducir el trabajo del viaje sin perder la luz.

#### Scenario: Abrir de noche
- **WHEN** la página abre con Noche, por la elección guardada o por `?ambiente=noche`
- **THEN** el primer cuadro ya es Noche, sin destello de Día.

#### Scenario: Modo ligero
- **WHEN** el navegador indica ahorro de datos o un equipo modesto
- **THEN** el cielo del viaje es de un solo color y usa menos cuadros.
- **AND** las estrellas, la neblina y las lianas quedan quietas y no caen pétalos.

#### Scenario: Rendimiento del viaje
- **WHEN** se mide el viaje de Día a Noche con la CPU cuatro veces más lenta
- **THEN** hay menos cuadros de más de 25 ms que en la landing de #142, que tiene 39.
