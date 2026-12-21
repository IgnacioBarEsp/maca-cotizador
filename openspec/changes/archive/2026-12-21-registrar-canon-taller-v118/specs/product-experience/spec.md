## ADDED Requirements

### Requirement: Canon web v1.18 y alcance del protocolo

El HTML final v1.18, elegido por Ignacio el 21 de diciembre de 2026, SHALL ser la referencia visual y de comportamiento de la Web y SHALL mandar sobre lo desplegado, v1.17, las guías y las alternativas en alcance WEB. D-046 SHALL quedar sustituida para WEB, no como mera precisión. El HTML v1.17 SHALL conservarse como línea base y las piezas en tránsito entre v1.17 y v1.18 SHALL quedar acotadas como no canon. El protocolo 08 SHALL declarar este alcance sin duplicar el canon completo ni adjuntar entregables privados.

#### Scenario: Un cambio visible posterior a la elección de v1.18

- **WHEN** un change visible de producto se prepara después del 21 de diciembre de 2026
- **THEN** su referencia de diseño y comportamiento web es el HTML final v1.18
- **AND** conserva su revisión de diseño de 08 en cada cambio visible

#### Scenario: Se consulta la fuente privada

- **WHEN** la galería o la decisión nombran la fuente del HTML final v1.18
- **THEN** la nombran como fuente privada sin enlaces ni rutas privadas versionadas
- **AND** no se adjunta el entregable privado ni se copia el canon completo al repositorio

#### Scenario: Una pieza queda en tránsito

- **WHEN** una pieza ya construida en v1.17 todavía no alcanza el HTML final v1.18
- **THEN** v1.17 se trata como línea base de lo existente
- **AND** la pieza no se presenta como canon nuevo de v1.18

#### Scenario: Se consulta el canon de folio

- **WHEN** una pantalla de consulta pública muestra el folio
- **THEN** aplica el canon de folio de la landing
- **AND** ese canon no rige el talón ni el folio interno

### Requirement: Selección, estados y piezas del taller v1.18

En la Web v1.18 la selección SHALL marcarse con trazo dorado; en listas, el círculo SHALL convertirse en estrella solo al elegir, como señal de selección independiente del indicador visual de estado. La web del taller SHALL evitar píldoras, con excepción explícita de la consulta pública temática de la landing. En el legado P-53 el estado es un círculo de 16 que se llena por cuartos con palabra en tinta; en v1.18 los estados SHALL usar amarillo para apartado, azul para armando, verde para listo, lila para en camino y crema para entregado, siempre acompañados de texto o leyenda. Las hojas SHALL nacer del control que las abre y SHALL restaurar el foco a ese control al cerrarse. Los vacíos SHALL estar dibujados. Los detalles iconográficos SHALL tener nombre accesible.

#### Scenario: Se elige una fila o un control

- **WHEN** la florista elige una fila o un control en la Web v1.18
- **THEN** la selección muestra trazo dorado y, en listas, el círculo se convierte en estrella solo al elegir
- **AND** la señal de selección es independiente del indicador visual de estado
- **AND** no se usan píldoras en la web del taller salvo la consulta pública temática de la landing

#### Scenario: Se muestra un estado del pedido v1.18

- **WHEN** una pantalla muestra un pedido apartado, armando, listo, en camino o entregado
- **THEN** usa amarillo, azul, verde, lila o crema respectivamente
- **AND** acompaña el color con texto o leyenda comprensible sin depender solo del color
- **AND** no confunde el círculo→estrella de selección con el indicador visual de estado

#### Scenario: Se muestra el estado legado P-53

- **WHEN** una pantalla conserva el legado P-53
- **THEN** el estado usa el glifo de círculo de 16 que se llena por cuartos y la palabra en tinta

#### Scenario: Se abre y se cierra una hoja

- **WHEN** la florista abre una hoja desde un control y después la cierra
- **THEN** la hoja nace de ese control y al cerrarse devuelve el foco al control de origen

#### Scenario: Un vacío o un detalle iconográfico

- **WHEN** una pantalla muestra un vacío o un detalle iconográfico
- **THEN** el vacío está dibujado además de explicar qué va ahí y cómo empezar
- **AND** el detalle iconográfico tiene nombre accesible cuando comunica algo, o se oculta al lector de pantalla si es decorativo

### Requirement: Escritorio, medidas y temas v1.18

La Web v1.18 SHALL usar barra superior única de escritorio desde 851 px. Clientes SHALL mostrar lista y ficha lado a lado desde 1100 px; a 1024 px SHALL componerse dentro del ancho como composición, no como nuevo breakpoint de navegación. El efecto visual SHALL ser el mismo en escritorio. La rejilla de espaciado SHALL usar múltiplos de 4 px; la escala tipográfica SHALL tener 9 pasos; el radio de control SHALL ser de 4 px como propiedad distinta de la rejilla y la tipografía. Los temas SHALL ser Día y Noche, y los mínimos accesibles de 08 SHALL preservarse.

#### Scenario: Se abre la web en escritorio

- **WHEN** la web se muestra desde 851 px de ancho
- **THEN** usa la composición de escritorio con barra superior única y el mismo efecto visual que en móvil
- **AND** conserva margen, objetivo táctil de 48 px, contraste y texto al 200 % sin cortes

#### Scenario: Se abre Clientes desde 1100 px

- **WHEN** Clientes se muestra desde 1100 px de ancho
- **THEN** la lista y la ficha se ven lado a lado

#### Scenario: Clientes se compone a 1024 px

- **WHEN** Clientes se muestra a 1024 px
- **THEN** la pantalla se compone dentro del ancho sin desbordamiento horizontal
- **AND** 1024 px no actúa como nuevo breakpoint de navegación

#### Scenario: Se cambia de tema

- **WHEN** la florista usa Día o Noche
- **THEN** cada rol mantiene su contraste medido en el tema correspondiente

#### Scenario: Se revisan medidas y tipografía

- **WHEN** se revisa la composición de una pantalla web v1.18
- **THEN** el espaciado usa múltiplos de 4 px y la escala tipográfica tiene 9 pasos
- **AND** el radio de control de 4 px se trata como propiedad distinta

### Requirement: Movimiento y salvaguardas v1.18

El movimiento de la Web v1.18 SHALL usar los tiempos de 120, 180, 220, 260, 400 y 800 ms. Con movimiento reducido SHALL mantener señales estáticas y limitar los efectos. Los borrados y las acciones que mueven dinero SHALL ofrecer Deshacer, y lo irreversible SHALL pedir confirmación antes de ejecutarse, según la regla 9; Deshacer y confirmación no son sustitutos intercambiables. Los mínimos accesibles de 08 SHALL preservarse en todos los casos.

#### Scenario: Se activa movimiento reducido

- **WHEN** el sistema o la preferencia piden movimiento reducido
- **THEN** la interfaz conserva señales estáticas para cada cambio de estado
- **AND** limita los efectos de movimiento sin ocultar información

#### Scenario: Una acción mueve dinero o borra

- **WHEN** una acción que mueve dinero o un borrado se ejecuta con movimiento normal o reducido
- **THEN** ofrece Deshacer
- **AND** el movimiento reducido no elimina esa salvaguarda

#### Scenario: Una acción es irreversible

- **WHEN** una acción irreversible está por ejecutarse
- **THEN** pide confirmación antes de ejecutarse
- **AND** no sustituye la confirmación por Deshacer ni Deshacer por confirmación

#### Scenario: Se usa un tiempo de movimiento

- **WHEN** la Web v1.18 anima una respuesta visual
- **THEN** usa uno de los tiempos de 120, 180, 220, 260, 400 o 800 ms
- **AND** no usa el movimiento para adornar
