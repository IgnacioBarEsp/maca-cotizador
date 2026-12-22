## ADDED Requirements

### Requirement: Marco móvil, navegación, cabeceras y pie común v1.18

La Web del taller SHALL usar un solo marco común de P-134 para F15–F18 y el resto del shell: cabecera con título, volver, campana y cuenta según corresponda; navegación inferior en teléfono con los destinos vigentes Cotizar, Agenda, Clientes y Más; barra superior única desde el ancho de escritorio del canon; y pie de acción solo cuando la pantalla declare una acción principal o guardado. La navegación y el pie SHALL respetar `safe-area`, teclado abierto y texto o zoom al 200 %, sin cortar rótulos ni tapar contenido, con objetivo mínimo de 48 px, iconos, foco visible, destino seleccionado marcado una sola vez y alternativa de teclado a cualquier arrastre. A 200 % el dock SHALL refluir conservando siempre los cuatro destinos, sus iconos y el foco, sin ocultar destinos por ancho ni partir rótulos como Agenda o Clientes letra por letra: en 360 y 390 px pasa a rejilla 2×2 con el icono encima del rótulo y en escritorio mantiene los cuatro destinos en una fila si caben, sin desborde horizontal ni solapamientos. Cambiar de pantalla o pestaña SHALL conservar la guarda vigente de borrador y la dirección/retorno real; no SHALL existir una pestaña, ruta o control muerto. El shell y la navegación SHALL seguir disponibles en carga, vacío, error, sin red, sin permiso y sesión cambiada.

#### Scenario: Navegar en teléfono y escritorio

- **WHEN** la florista abre el taller a 360, 390 y 1280 px en Día y Noche
- **THEN** ve la cabecera, el destino actual marcado una sola vez y el pie o dock común según el ancho, con todos los rótulos completos y objetivos de al menos 48 px
- **AND** puede recorrer y activar los mismos destinos con teclado y lector de pantalla

#### Scenario: Texto al 200 % y movimiento reducido

- **WHEN** el texto o zoom llega al 200 % o el sistema/preferencia pide movimiento reducido
- **THEN** cabecera, contenido, pie y navegación refluyen sin desborde horizontal, sin palabras cortadas y sin animación de indicador o arrastre
- **AND** las acciones, el foco y la guarda de borrador siguen disponibles

#### Scenario: Dock al 200 % desde 360, 390 y escritorio

- **WHEN** la florista abre el taller al 200 % en 360, 390, 1024 o 1280 px en Día o Noche
- **THEN** el dock conserva Cotizar, Agenda, Clientes y Más con sus iconos, objetivos de al menos 48 px, foco visible y activación con teclado, y Agenda y Clientes no se parten en varias líneas
- **AND** en 360 y 390 px refluye a 2×2 con icono encima y `safe-area` inferior, y en escritorio mantiene los cuatro destinos en una fila sin desborde ni ocultar ninguno por ancho

#### Scenario: Error o pérdida de red dentro del marco

- **WHEN** una pantalla de F15–F18 no puede leer o guardar por error, falta de red o permiso
- **THEN** conserva el marco, la navegación y el retorno, explica el problema junto al dato y ofrece reintento o salida cuando aplica
- **AND** no deja una pantalla vacía ni un control que aparente éxito

### Requirement: Más en cuatro grupos con destinos reales y sin repetición

Más SHALL mostrar cuatro grupos en el orden y con los textos de P-134: Pedidos y cotizaciones (Mis cotizaciones, Mis pedidos cuando exista, Pagos por revisar, Avisos), El taller (Compras, Flores e insumos, Administrar ramos), Tu tienda y tus ventas (Mi página, Fechas y promociones, Ventas por temporada, Reglas y precios) y Tú y la app (Ajustes, Personas del taller solo para administración, Papelera cuando haya tipos recuperables y Ayuda y recorrido). Mi cuenta SHALL ser el gafete o acceso de cabecera y NO SHALL repetirse como fila. Preferencias, Reglas, Ayuda y Precios NO SHALL repetirse fuera de sus destinos únicos; Ajustes SHALL absorber Preferencias. Cada fila SHALL mostrar el dato o subtítulo real del canon, ocultar o explicar con causa lo que no tiene permiso o destino, y abrir exactamente ese destino. En teléfono SHALL verse en una columna de tarjetas de papel y desde escritorio en cuatro tarjetas en dos columnas.

#### Scenario: Abrir Más con permisos de administración

- **WHEN** una administradora abre Más con datos ficticios de cotizaciones, pedidos, personal y Papelera
- **THEN** ve los cuatro grupos en orden, Mi cuenta arriba y cada fila una sola vez
- **AND** Mis pedidos, Personas del taller y Papelera aparecen solo cuando existen datos o permiso, y cada fila abre su destino real

#### Scenario: Colaboradora sin permiso de catálogo o administración

- **WHEN** una colaboradora sin administración abre Más
- **THEN** no ve Personas del taller ni acciones reservadas, y una fila sin permiso explica la causa sin abrir una pantalla falsa
- **AND** ningún contador de solicitudes o Papelera se muestra fuera de su permiso

#### Scenario: Teléfono y escritorio

- **WHEN** Más se abre a 360, 390 y 1280 px en ambos temas y al 200 %
- **THEN** en teléfono los grupos se apilan en una columna y en escritorio forman cuatro tarjetas de papel en dos columnas
- **AND** todos los textos, datos y acciones caben sin cortes ni desborde

### Requirement: Ajustes único con personalización, temas, seis estilos de Agenda y cambio de post-it

Ajustes SHALL ser una sola pantalla con las secciones del canon para Cómo se ve, La Agenda, Sonido y movimiento, Compras, Seguimiento de pedidos, En este teléfono, Datos del taller solo administración, Limpieza del taller solo administración y Créditos de sonido plegados. Preferencias NO SHALL ser una pantalla o fila separada. La apariencia SHALL ofrecer exactamente tres opciones: Día, Noche y Sistema; Sistema SHALL seguir en vivo a `prefers-color-scheme` sin reescribir la elección guardada. La Agenda SHALL ofrecer exactamente seis estilos en una sola fila, con los nombres y dibujos exactos de P-134: **Corcho, Pizarra, Kraft, Libreta, Casillas y Foto**; **Corcho** SHALL ser el estilo por omisión aprobado cuando no hay elección o es inválida y una elección válida guardada SHALL conservarse. Cada opción SHALL mostrar su variante de teléfono en la misma muestra, con el mapeo **Corcho→Corcho, Pizarra→Pizarra, Kraft→Kraft, Libreta→Libreta, Casillas→Libreta y Foto→Libreta con foto grande**; el teléfono deriva su variante del mismo estilo guardado, sin segunda preferencia ni filas separadas de teléfono/escritorio. El cambio de estado del post-it SHALL ser una preferencia aparte de exactamente tres opciones: **Se arranca, Se colorea y Otro encima**; en **Pizarra** el cambio SHALL borrarse y reescribirse con gis. Esta preferencia NO SHALL ser una transición general de tema, navegación o pantalla y NO SHALL exponerse como selector de animación global. Tema, estilo, cambio de post-it, letra Normal/Grande y vista de insumos/ramos SHALL aplicarse al momento y conservarse al recargar, abrir otra pestaña y reabrir el taller, usando la API compatible de una sola fuente local de preferencias y su escritor real sin duplicar estado.

#### Scenario: Cambiar tema y estilo

- **WHEN** la florista elige Noche, después Sistema, después un estilo de Agenda distinto de Corcho y recarga la página
- **THEN** el tema efectivo cambia al momento, Sistema sigue al dispositivo, el estilo elegido se aplica a la presentación de la Agenda con su variante de teléfono derivada, y ambos se conservan tras recargar y en otra pestaña

#### Scenario: Seis estilos exactos en una fila, con Corcho por omisión

- **WHEN** la florista abre Ajustes › La Agenda sin preferencia de estilo, con valor inválido o con un estilo válido guardado
- **THEN** ve exactamente Corcho, Pizarra, Kraft, Libreta, Casillas y Foto en una sola fila, y sin valor válido la Agenda abre en Corcho mientras que un valor válido guardado se conserva
- **AND** Casillas y Foto se muestran en teléfono como Libreta, con foto grande en Foto, sin crear un séptimo estilo ni renombrar ninguno

#### Scenario: Cambio de post-it y pizarra con gis

- **WHEN** la florista elige Se arranca, Se colorea u Otro encima, o usa el estilo Pizarra cuando un post-it cambia de estado
- **THEN** la preferencia se guarda y se aplica solo al cambio de estado del post-it; en Pizarra se borra y reescribe con gis
- **AND** no cambia la transición del tema ni la navegación, y con movimiento reducido no hay animación de post-it

#### Scenario: Sistema cambia mientras la app está abierta

- **WHEN** la apariencia elegida es Sistema y el dispositivo cambia entre claro y oscuro
- **THEN** el tema efectivo cambia en vivo sin modificar la opción guardada
- **AND** los pares de contraste cumplen en ambos temas y al 200 % sin cortes

### Requirement: Sonido, vibración, movimiento reducido y PIN/sesión

Sonidos de florería y Vibración al tocar SHALL ser controles separados, apagados por omisión en Web y elegibles de forma independiente, conservando elecciones previas y alias. Cada efecto SHALL consultar ambos por separado y no activar el otro; sin soporte de vibración SHALL mostrarse la causa y no un control engañoso. «Probar una entrega» y «Escuchar los sonidos» SHALL ser vistas previas explícitas que solo reproducen al toque, sin modificar pedidos ni activar preferencias, con créditos existentes y sin dependencias nuevas. Movimiento reducido SHALL ser efectivo si lo pide el sistema o la preferencia guardada, aplicarse a todo el módulo y conservar señales estáticas, foco, Deshacer y confirmación. El PIN local y la sesión SHALL conservar las guardas existentes: PIN de 4 dígitos con confirmación al crear, confirmación al quitar, «Bloquear ahora» solo con PIN activo, bloqueo tras 15 minutos y «Olvidé mi PIN» que solo cierra sesión y quita el PIN si el cierre termina bien, conserva cambios sin enviar y no borra datos del taller. El PIN SHALL ser local del dispositivo y no heredarse al cambiar de cuenta o taller.

#### Scenario: Activar solo sonido o solo vibración

- **WHEN** la florista enciende Sonidos con Vibración apagada y completa una acción con sonido, o al contrario
- **THEN** solo se reproduce el efecto elegido; el otro permanece apagado y desactivarlo no cambia al primero
- **AND** recargar conserva ambas elecciones por separado

#### Scenario: Vista previa sin tocar datos

- **WHEN** la florista abre Probar una entrega o Escuchar los sonidos y toca una muestra
- **THEN** la muestra se reproduce o muestra su escena estática según movimiento reducido, sin crear ni cambiar pedidos y sin activar el ajuste de sonido o vibración
- **AND** al cerrar vuelve el foco al control que abrió

#### Scenario: PIN, bloqueo y PIN olvidado

- **WHEN** la florista activa el PIN, pulsa «Bloquear ahora» o pulsa «Olvidé mi PIN» y confirma
- **THEN** crear o quitar PIN pide confirmación; bloquear cubre el taller sin desmontarlo; y olvidar cierra sesión y quita el PIN solo si el cierre termina bien, conservando cambios sin enviar y sin borrar datos del taller
- **AND** el PIN no se sincroniza ni se reutiliza en otra cuenta o taller

### Requirement: Reglas y precios en libreta con guardas existentes

La pantalla Reglas y precios SHALL presentarse como libreta con las hojas Para apartar, Entregas, Precios de referencia y Datos de entrega, mostrando anticipo, días de anticipación, cuándo liquidan, turnos de entrega, zonas de envío, hora límite para cambiar turno, formas de nombrar y probar referencias/márgenes, y días para borrar domicilios. Los controles −/+ y los campos SHALL operar sobre los mismos valores, mínimos, máximos, pasos, validaciones, revisión protegida y permisos del formulario existente, actualizando el ejemplo y el dibujo sin crear reglas, fórmulas ni almacenes nuevos. Guardar SHALL conservar precios, fechas y campos que la libreta no edita; un error SHALL explicarse junto al dato y enfocar el primero sin perder el borrador; salir con cambios, descartar, acortar el plazo de retiro, conflicto de revisión, permiso insuficiente o cambio de sesión/taller SHALL conservar las guardas existentes y nunca aplicar cambios a otro taller. Los cambios SHALL aplicar a la siguiente operación y NO SHALL recalcular cotizaciones, pedidos ni documentos congelados.

#### Scenario: Editar y guardar reglas

- **WHEN** una administradora cambia anticipo, días, hora límite o referencias con −/+ y pulsa Guardar reglas con revisión vigente
- **THEN** se guardan los mismos campos existentes con sus validaciones y el ejemplo refleja los valores; precios y fechas no editados permanecen intactos
- **AND** un documento ya guardado mantiene sus importes y reglas congeladas

#### Scenario: Error, salida con cambios y revisión obsoleta

- **WHEN** un valor sale del rango, la florista intenta salir con cambios, o el servidor rechaza por revisión obsoleta o permiso
- **THEN** el error se muestra junto al campo o bajo la pantalla, se enfoca el primero inválido y el borrador se conserva
- **AND** no se escribe nada en otro taller ni se pisa el cambio vigente

#### Scenario: Plazo más corto y modo solo lectura

- **WHEN** se acorta el plazo de retiro de domicilios o una colaboradora sin permiso abre Reglas
- **THEN** acortar pide la confirmación existente con el plazo anterior y el nuevo; sin permiso se muestra lectura con la causa escrita y sin guardar

### Requirement: Avisos navegables con campana, grupos y retorno

Avisos SHALL mostrar la campana con conteo real y una animación/sonido único al entrar solo si hay avisos y el movimiento no es reducido; el pizarrón SHALL resumir solo grupos reales: Pedidos y apartados, Cobros, Cotizaciones, Fechas y recordatorios y Personas del taller. Cada fila SHALL mostrar imagen o dibujo, cuándo/estado, nombre, detalle, saldo cuando exista y descarte con nombre accesible; los filtros o grupos visibles SHALL operar sobre avisos reales sin conteos inventados. Tocar una fila SHALL abrir el destino real correspondiente conservando el origen, y volver SHALL regresar a Avisos con foco en la fila de origen; si el dato desaparece SHALL mostrarse estado vacío o error recuperable. El descarte y «Recuperar avisos descartados» SHALL conservar la guarda existente. La opción de avisos fuera de la app SHALL habilitarse solo con soporte y cuenta y, si no, explicar la causa. La bandeja SHALL seguir operativa en carga, vacío, error, sin red, sin permiso y cambios concurrentes.

#### Scenario: Abrir un aviso y volver

- **WHEN** la florista toca la campana o Más › Avisos y elige un aviso de pedido, cotización, cobro, fecha o persona
- **THEN** abre el dato real correspondiente una sola vez y volver la regresa a Avisos con el foco en esa fila de origen

#### Scenario: Aviso cuyo dato ya no existe o falla la lectura

- **WHEN** el pedido o registro del aviso fue eliminado, o la lectura falla sin red
- **THEN** Avisos explica qué pasó, conserva la navegación y ofrece volver o reintentar sin pantalla en blanco

#### Scenario: Descartar y recuperar

- **WHEN** la florista descarta un aviso y después elige recuperar avisos descartados
- **THEN** el descarte y la recuperación siguen la guarda existente y los conteos del pizarrón y la campana reflejan solo avisos vigentes

#### Scenario: Avisos fuera de la app no disponibles

- **WHEN** el taller está en Web o sin cuenta compatible
- **THEN** «Sí, avísame / Solo aquí» explica que no está disponible y no simula permiso, suscripción ni aviso push

### Requirement: Limpieza del taller con controles de administración y acciones manuales reversibles de la Papelera

Ajustes › Limpieza del taller SHALL mostrar el estado real y, con #648 integrado, habilitar controles únicamente a administración con sesión en línea; la purga automática de 30 días SHALL estar apagada por omisión y solo activarse tras confirmación explícita en línea, sin activación preseleccionada, presión ni cuenta regresiva, y el archivo automático de 7 días SHALL explicarse como reversible. Por la revisión de alcance P-134/#596, las acciones manuales «Vaciar» y «Borrar definitivo» de la Papelera única de #648 pertenecen al mismo contrato de limpieza y auditoría de #651 (no a una segunda Papelera): SHALL ofrecerse solo a administración en línea con confirmación explícita, selección efectiva visible y revalidada por el servidor, y «Deshacer» real con CAS antes de aplicar la baja irreversible; al vencer la ventana o confirmarse el cierre, la baja usa tombstones estándar. La pausa de despliegue, la incompatibilidad del contrato, la falta de red o la falta de permiso SHALL dejar la limpieza en lectura con causa visible y fallo cerrado, sin ejecutar archivo, purga ni baja manual ni mostrar controles destructivos engañosos. Offline o colaboradora NO SHALL ejecutar esas acciones. La limpieza NO SHALL confundirse con la retención de privacidad por `retentionRecipientDays` ni mostrar nombres, teléfonos, notas o importes en su auditoría visible.

#### Scenario: Limpieza con #648 integrado y administración en línea

- **WHEN** administración abre Ajustes › Limpieza del taller o la Papelera única con #648 integrado, sin pausa y con conexión
- **THEN** ve el estado real, la purga de 30 días apagada por omisión hasta confirmar en línea y el archivo de 7 días explicado como reversible, sin cuenta regresiva ni presión
- **AND** «Vaciar» y «Borrar definitivo» solo aparecen con permiso de administración en línea, confirmación explícita y selección efectiva; la Papelera, Reglas, Avisos y el resto de Ajustes siguen operativos

#### Scenario: Pausa, incompatibilidad o falta de permiso dejan lectura

- **WHEN** la limpieza está en pausa por despliegue, el contrato no está disponible o es incompatible, no hay red o quien mira no es administración
- **THEN** la pantalla muestra la causa en lectura, mantiene el fallo cerrado sin archivo, purga ni cierre irreversible y no ofrece controles destructivos engañosos
- **AND** la pausa no impide «Deshacer» pendiente, desactivar la política, consultar la proyección ni respaldar

#### Scenario: Acción manual con deshacer real

- **WHEN** una administradora en línea confirma «Borrar definitivo» o «Vaciar» y pulsa «Deshacer» antes de que venza la ventana
- **THEN** la operación pendiente se cancela con CAS y los elementos vuelven intactos a la Papelera; solo al vencer la ventana o confirmarse el cierre se aplica la baja irreversible con tombstone
- **AND** colaboradora, offline o selección obsoleta no pueden ejecutarla y la causa queda visible

### Requirement: Pantallas operativas en carga, vacío, error, sin red y sesión cambiada

Más, Ajustes, Reglas, Avisos y Limpieza del taller SHALL conservar su estructura y permitir navegación, lectura o reintento en carga, vacío, error, sin red, sin permiso y sesión o taller cambiados. La carga SHALL reservar el espacio sin saltos ni desplazar controles; el error SHALL ir junto al dato o bajo la acción y conservar el borrador; el estado sin permiso SHALL explicar la causa; y una mutación en curso SHALL bloquear solo su control sin inmovilizar la pantalla. Ninguna pantalla SHALL quedar en blanco o congelada, salvo la cubierta local de PIN.

#### Scenario: Abrir Ajustes o Reglas sin conexión

- **WHEN** la florista abre Ajustes, Reglas o Limpieza sin red o con error del servidor
- **THEN** la pantalla y la navegación siguen visibles, muestra el último estado conocido o el error, y deshabilita solo lo que necesita servidor con su causa y reintento
- **AND** el borrador de Reglas y las preferencias locales legibles no se pierden

#### Scenario: Sesión o taller cambian durante una edición

- **WHEN** cambia la cuenta o el taller mientras hay un borrador de Reglas o una confirmación de limpieza abierta
- **THEN** el borrador o confirmación se invalida para el nuevo ámbito, no se aplica ni se envía a otro taller, y la pantalla vuelve a un estado operativo explicando el cambio
