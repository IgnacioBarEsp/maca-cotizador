# product-experience Delta

## ADDED Requirements

### Requirement: Agenda de pared semanal v1.18 y barra única de escritorio

La Web v1.18 SHALL usar una sola barra superior de escritorio desde 851 px, sin riel lateral ni barra inferior duplicada, y SHALL conservar la composición móvil por debajo de 851 px; Clientes SHALL reutilizar la lista y ficha lado a lado desde 1100 px ya entregada por #645. La Agenda SHALL mostrar la pared semanal cuando el ancho sea de al menos 1180 px y no haya búsqueda ni filtro activos; SHALL mostrar la lista ancha v1.18 de #648 entre 851 y 1179 px y siempre que haya búsqueda o filtro activos; y por debajo de 851 px SHALL conservar la Agenda de teléfono de #648 con el estilo derivado de #651. La pared SHALL disponer siete columnas de día consecutivas desde hoy o desde el día ancla, una columna `Atrasados` a la izquierda cuando el ancla sea hoy, el resumen de estados y `Por cobrar` de cada día, el estado de cada pedido con palabra y color, y controles visibles para `Semana anterior`, `Semana siguiente`, `Volver a hoy`, buscar, mostrar/filtrar, ir a una fecha y ayuda `?`. Cada post-it SHALL mostrar cliente, ramo y modalidad, hora o turno, estado, avance y saldo o `Pagado`, con foto o archivo cuando corresponda, sin mostrar cancelados, archivados ni pedidos en Papelera. Cambiar de semana SHALL avanzar o retroceder de siete en siete días sin escribir datos y sin ofrecer fechas anteriores a hoy; cambiar de semana, ancho, día o filtro SHALL conservar ancla, selección y foco válidos. La semana vacía SHALL conservar la pared y decir `Nada esta semana`; carga, error, reintento, sin permiso, bloqueado y sin red SHALL explicar el estado sin pintar filas optimistas falsas.

#### Scenario: Anchos de barra, lista, pared y Clientes

- **WHEN** la florista abre la Web del taller a 850, 851, 1099, 1100, 1179, 1180 y 1280 px
- **THEN** a 850 px ve el marco móvil; desde 851 px ve una sola barra superior sin navegación duplicada
- **AND** la Agenda muestra lista ancha entre 851 y 1179 px y pared semanal desde 1180 px sin búsqueda ni filtro
- **AND** Clientes muestra una columna por debajo de 1100 px y lista y ficha lado a lado desde 1100 px

#### Scenario: Búsqueda o filtro devuelve la lista y limpiar recupera la pared

- **WHEN** con ancho de 1280 px la florista escribe una búsqueda o activa un filtro de estado o fecha en la pared
- **THEN** la Agenda muestra la lista ancha de #648 que cruza todas las fechas
- **AND** al limpiar la búsqueda y el filtro vuelve la pared conservando el ancla, la selección y el foco válidos

#### Scenario: Navegar semanas sin escribir ni retroceder de hoy

- **WHEN** la florista usa `Semana siguiente`, `Semana anterior`, `Volver a hoy` o el gesto de borde o de hueco
- **THEN** la pared avanza o retrocede siete días sin escribir datos y el ancla queda en la nueva fecha
- **AND** nunca se muestra una semana anterior a hoy y `Volver a hoy` restaura el ancla y el foco
- **AND** al cruzar 1179/1180 px, cambiar de semana o cambiar la hora se conservan ancla, selección y foco válidos

#### Scenario: Pared vacía y estados de la pared

- **WHEN** la semana no tiene pedidos visibles o la lectura falla o no hay red
- **THEN** la pared vacía permanece con `Nada esta semana`, leyenda visible y ayuda disponible
- **AND** un error o falta de red conserva el último estado confirmado, explica qué pasó y ofrece reintento sin fila optimista falsa

### Requirement: Seis estilos de Agenda v1.18, cambio de post-it y movimiento reducido

La pared y la Agenda Web SHALL consumir la única fuente de preferencias de #651 (`workshopStyle118` sobre `PREFERENCES_KEY`/`prefs117` y sus atributos de estilo), sin crear un segundo almacén, clave o selector paralelo. Los estilos SHALL ser exactamente **Corcho, Pizarra, Kraft, Libreta, Casillas y Foto**, con Corcho por omisión cuando no hay elección o es inválida y conservando una elección válida guardada; la variante de teléfono SHALL derivarse del mismo estilo elegido según el mapeo de #651. El cambio de estado del post-it SHALL ser una preferencia separada de exactamente **Se arranca, Se colorea y Otro encima**; en **Pizarra** el cambio SHALL borrarse y reescribirse con gis, y en los demás estilos SHALL aplicarse la mecánica visual de su papel sin inventar animaciones ajenas al canon. Tema, estilo y cambio de post-it SHALL aplicarse al momento y conservarse al recargar o abrir otra pestaña. Con movimiento reducido por sistema o preferencia guardada, la pared SHALL conservar señales estáticas, texto, foco, Deshacer y confirmación, sin transformaciones, rotaciones, escalas ni animaciones de post-it. Todos los estilos SHALL cumplir contraste, 48 px y texto al 200 % sin cortes ni desborde horizontal en Día y Noche.

#### Scenario: Estilos y persistencia en la pared

- **WHEN** la florista elige Corcho, Pizarra, Kraft, Libreta, Casillas o Foto en Ajustes y recarga la Agenda a 1280 px
- **THEN** la pared usa el estilo elegido con sus tokens Día/Noche, sin píldoras y con el mismo contenido, estados y acciones
- **AND** Corcho se aplica por omisión o con valor inválido, una elección válida se conserva y el teléfono deriva su variante del mismo estilo

#### Scenario: Cambio de post-it y Pizarra con gis

- **WHEN** un post-it cambia de estado con la preferencia Se arranca, Se colorea u Otro encima, o en el estilo Pizarra
- **THEN** en Corcho/Kraft/Libreta/Casillas/Foto se aplica la mecánica visual de su papel y en Pizarra se borra y reescribe con gis
- **AND** la preferencia no cambia transiciones de tema ni de navegación y se conserva tras recargar o en otra pestaña

#### Scenario: Movimiento reducido en la pared

- **WHEN** el sistema pide movimiento reducido o la preferencia guardada lo activa y un pedido cambia de estado, entrega o semana
- **THEN** no se ejecutan transformaciones, rotaciones, escalas ni animaciones de post-it o desplazamiento
- **AND** el estado final, las señales estáticas, el foco, Deshacer y la confirmación siguen disponibles

### Requirement: Acciones reales de la pared, menú visible y teclado equivalente a todo gesto

La pared SHALL ofrecer por controles visibles y menú accesible `Abrir`, `Avanzar`, `Cambiar entrega`, `Cancelar` sobre pedido activo y `Archivar` sobre pedido entregado, además de los controles de navegación semanal y búsqueda/filtro. Ningún gesto SHALL ser la única vía: arrastrar, soltar en cesto o caja, desplazar la pared o cambiar de semana en el borde SHALL tener equivalente visible y operable con teclado. El cesto sobre un pedido activo SHALL abrir el flujo existente de Cancelar y nunca mandar el pedido a la Papelera; la caja sobre un entregado SHALL archivar de forma reversible y nunca borrar el pedido; toda acción de pared SHALL conservar el pedido, su folio, pagos e historial y SHALL NOT borrar ni editar movimientos de dinero. Cambiar entrega SHALL usar las guardas de reglas, estado, revisión, permiso y sesión existentes y ofrecer `Deshacer`; avanzar SHALL usar el siguiente paso real y abrir los flujos de cobro o entrega cuando correspondan, sin cobrar ni entregar automáticamente. El menú, las hojas y las ventanas SHALL abrirse desde su control, cerrarse con Escape o su acción obvia y devolver foco; los gestos SHALL cancelarse sin escritura y no SHALL disparar clic al soltar. Con teclado, foco, lector, 200 % y movimiento reducido, las acciones y los estados SHALL seguir completos y alcanzables con objetivos de 48 px y anuncios accesibles del resultado.

#### Scenario: Recorrido completo solo con teclado y menú visible

- **WHEN** la florista usa solo teclado en la pared a 1280 px
- **THEN** alcanza y activa con foco visible `Abrir`, `Avanzar`, `Cambiar entrega`, `Cancelar` o `Archivar` desde el menú visible y los controles de semana
- **AND** al cerrar el menú o una hoja el foco vuelve al control que lo abrió y el orden de tabulación es lógico

#### Scenario: Arrastre cancelado o con error no escribe ni deja estado falso

- **WHEN** la florista arrastra un post-it y cancela con Escape, `pointercancel`, sale de un destino inválido o la escritura falla por revisión, permiso, sesión o regla
- **THEN** no se escribe ni se anuncia el cambio como guardado, la tarjeta vuelve a su día y se muestra el motivo o la reconciliación correspondiente
- **AND** soltar no dispara un clic sintomático que abra el pedido

#### Scenario: Cesto activo, caja de entregado y dinero intacto

- **WHEN** la florista suelta un pedido activo en el cesto o elige Cancelar, y un pedido entregado en la caja o elige Archivar
- **THEN** el cesto abre el flujo existente de Cancelar sin mandar el pedido a la Papelera y la caja archiva de forma reversible con Deshacer o restauración
- **AND** folio, pagos, saldo e historial se conservan y ninguna acción de pared borra o edita un movimiento de dinero

#### Scenario: Reflujo, estilos y foco al 200 %

- **WHEN** la florista usa la pared a 1280 px al 200 % de texto o zoom, o cambia entre los seis estilos y Día/Noche
- **THEN** no hay desborde horizontal ni cortes, los controles mantienen al menos 48 px y una sola barra superior
- **AND** el foco y la selección válidos se conservan al redimensionar, cambiar de estilo o de semana

### Requirement: Ayuda flotante y estados de la pared sin tapar el tablero

La pared SHALL ofrecer el botón `?` con nombre accesible `Cómo se usa el tablero` que abre una nota flotante con la explicación breve de arrastrar a otro día, usar el cesto/caja y cambiar de semana; la nota no SHALL empujar el tablero ni tapar acciones y SHALL cerrarse con `Entendido`, Escape o clic fuera devolviendo foco al `?`. La leyenda de estados SHALL estar visible aun en semana vacía y SHALL poder filtrar por estado sin depender solo del color. Los avisos de `Deshacer`, error y conflicto SHALL ser alcanzables con teclado y no tapar la acción principal.

#### Scenario: Abrir y cerrar la ayuda de la pared

- **WHEN** la florista pulsa `?` o `Cómo se usa el tablero` y luego `Entendido` o Escape
- **THEN** la nota explica las acciones y el tablero no se desplaza ni queda tapado
- **AND** el foco vuelve al botón `?`

#### Scenario: Leyenda y filtro por estado

- **WHEN** la florista usa la leyenda de estados en una semana con o sin pedidos
- **THEN** cada estado se distingue por palabra y color y el filtro muestra solo los pedidos correspondientes en la lista
- **AND** cancelar el filtro devuelve la pared y el foco a un control válido

## MODIFIED Requirements

### Requirement: Escritorio, medidas y temas v1.18

La Web v1.18 SHALL usar barra superior única de escritorio desde 851 px. Clientes SHALL mostrar lista y ficha lado a lado desde 1100 px; a 1024 px SHALL componerse dentro del ancho como composición, no como nuevo breakpoint de navegación. El efecto visual SHALL ser el mismo en escritorio. La Agenda SHALL mostrar pared semanal desde 1180 px cuando no haya búsqueda ni filtro activos y lista ancha v1.18 entre 851 y 1179 px o con búsqueda/filtro, conservando la Agenda de teléfono por debajo de 851 px. La rejilla de espaciado SHALL usar 8 pasos exactos de 4, 8, 12, 16, 20, 24, 32 y 40 px (`--s1` a `--s8`); la escala tipográfica SHALL usar 9 pasos exactos de 32, 28, 22, 20, 17, 16, 15, 13 y 12 px (`--fs-title` a `--fs-cap`). Los radios efectivos del kit v1.18 SHALL ser control 10, botón 14, tarjeta/superficie 18 y hoja 24 px; los 4 px pertenecen a la rejilla y el radio de control de 4 px es legado v1.17, no un radio del kit v1.18. Los temas SHALL ser Día y Noche, y los mínimos accesibles de 08 SHALL preservarse.

#### Scenario: Se abre la web en escritorio

- **WHEN** la web se muestra desde 851 px de ancho
- **THEN** usa la composición de escritorio con barra superior única y el mismo efecto visual que en móvil
- **AND** conserva margen, objetivo táctil de 48 px, contraste y texto al 200 % sin cortes

#### Scenario: Se abre Clientes desde 1100 px

- **WHEN** Clientes se muestra desde 1100 px de ancho
- **THEN** la lista y la ficha se ven lado a lado

#### Scenario: Se compone Clientes a 1024 px

- **WHEN** Clientes se muestra a 1024 px
- **THEN** la pantalla se compone dentro del ancho sin desbordamiento horizontal
- **AND** 1024 px no actúa como nuevo breakpoint de navegación

#### Scenario: Se elige pared o lista de Agenda según ancho y filtros

- **WHEN** la Agenda se muestra a 850, 851, 1100, 1179, 1180 y 1280 px, con o sin búsqueda o filtro
- **THEN** a 850 px se conserva la Agenda de teléfono, entre 851 y 1179 px se muestra la lista ancha v1.18 y desde 1180 px sin búsqueda ni filtro se muestra la pared semanal
- **AND** con búsqueda o filtro activos se muestra la lista ancha de #648 y una sola barra superior desde 851 px

#### Scenario: Se cambia de tema

- **WHEN** la florista usa Día o Noche
- **THEN** cada rol mantiene su contraste medido en el tema correspondiente

#### Scenario: Se revisan medidas y tipografía

- **WHEN** se revisa la composición de una pantalla web v1.18
- **THEN** el espaciado usa los 8 pasos exactos de 4 a 40 px y la escala tipográfica tiene los 9 pasos exactos de 32 a 12 px
- **AND** los radios efectivos del kit son 10/14/18/24 px
- **AND** los 4 px se tratan como rejilla y el radio de control de 4 px como legado v1.17, no como radio del kit v1.18
