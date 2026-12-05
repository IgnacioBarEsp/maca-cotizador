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

La landing SHALL ofrecer tres luces, Día, Atardecer y Noche, ligadas a la música. Un control de tres estados SHALL estar en el encabezado y dentro del engrane en celular, y la elección manual SHALL prevalecer sobre la hora local.

#### Scenario: Primera música según la hora
- **WHEN** la persona activa Música por primera vez
- **THEN** la landing pasa a Atardecer, o a Noche si la hora local está entre 19:30 y 05:59, con un fundido de unos tres segundos.

#### Scenario: Cambio manual
- **WHEN** la persona elige otra luz en el control
- **THEN** la página cambia de luz con su sonido de transición, salvo que Efectos esté apagado, y conserva la elección al recargar.

#### Scenario: Noche
- **WHEN** la luz es Noche
- **THEN** la página muestra luz de luna blanca que entra desde la esquina superior derecha, sin dorado solar, y el texto de Catálogo, Cómo pedir, Reseñas y Nosotras conserva contraste legible sobre azul.

#### Scenario: Cómo pedir sigue la luz
- **WHEN** la persona está en Cómo pedir con la luz en Noche o en Atardecer, con o sin movimiento reducido
- **THEN** las bandas claras de pasos, políticas, preguntas frecuentes y pie pasan a azul noche con texto marfil en Noche, y a un papel más cálido y oscuro en Atardecer, con contraste de al menos 4,5:1 en el texto.

#### Scenario: Luz en el engrane del celular
- **WHEN** la pantalla mide menos de 520 px y la persona abre el engrane
- **THEN** la fila Luz muestra un solo interruptor de 48 px de alto que pasa a la luz siguiente y anuncia la luz actual y la siguiente.

#### Scenario: Movimiento reducido en Luz de tarde
- **WHEN** la persona usa movimiento reducido
- **THEN** la luz cambia sin capas de transición, rayos animados ni caída de pétalos.

### Requirement: Música ambiental de MACA

La landing SHALL integrar «The Quiet Bloom» dentro del encabezado vigente con tres controles de icono: efectos, música y ajustes de volumen. Cada canal SHALL admitir volumen independiente.

#### Scenario: Activación voluntaria
- **WHEN** se carga la página
- **THEN** la música comienza apagada y se invita a activarla después de la entrada de la landing, también al recargar. Una diagonal ascendente cruza la nota exclusivamente en estado apagado.

#### Scenario: Primera reproducción y navegación
- **WHEN** se activa Música por primera vez
- **THEN** la pista se funde en aproximadamente dos segundos, entra en bucle y sigue entre sublandings. Los pétalos caen una vez si está habilitado el movimiento.

#### Scenario: Publicación de Redes
- **WHEN** la música suena y la persona entra a un Reel o a una publicación incrustada de Redes
- **THEN** la música baja a cero y lo anuncia, y vuelve con su volumen cuando la tarjeta sale de la pantalla o la persona cambia de página. Volver a tocar la página con la tarjeta visible no la regresa.

#### Scenario: Ajuste independiente
- **WHEN** se abre el engrane y se ajusta un canal
- **THEN** el panel aparece a la derecha o debajo del engrane sin cambiar el tamaño ni la posición del encabezado. Cambia el nivel solicitado sin iniciar un canal apagado ni afectar el otro.

### Requirement: Primer vistazo en celular

La portada SHALL mostrar en celular el título, la frase y la foto de los ramos antes de los botones, y SHALL dejar dos botones: pedir por WhatsApp y ver ramos.

#### Scenario: Portada a menos de 960 px
- **WHEN** la persona abre la portada en una pantalla de menos de 960 px
- **THEN** ve el título, la frase y la foto de los ramos antes de los botones, sin el botón de la guía de pedido, y sin desborde horizontal.

