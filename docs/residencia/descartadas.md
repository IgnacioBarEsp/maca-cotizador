# Descartadas de v1.17 · para revisar después del prototipo

Ignacio eligió el HTML final v1.18 como referencia visual y de comportamiento de la Web el 21 de diciembre de 2026 (D-064); manda sobre lo desplegado, v1.17, las guías y las alternativas en alcance WEB. El HTML v1.17 queda como línea base y las piezas en tránsito no son canon. Esta lista guarda ideas y diferencias de v1.17 para decidir después. Nada de aquí queda aprobado para entrega a MACA. Se conservan los datos y el historial de decisiones.

## Ideas aplazadas de [#176](https://github.com/IgnacioBarEsp/maca-cotizador/issues/176)

| Idea | Qué hacía | Qué usa v1.17 | Cuándo podría servir |
| --- | --- | --- | --- |
| A · Editar varias compras | Abría un editor justo debajo de la compra elegida. Permitía distinguir varias presentaciones del mismo insumo sin salir de la ficha. | En «Costo por paquete» se indican unidades y costo del paquete. «Usar este costo por unidad» aplica el resultado. | Si el taller compra el mismo insumo en varios formatos y necesita conservar los precios de todos. Comprobar si evita recalcular y si cabe bien en móvil. |
| B · Comparar compras en la receta | Mostraba filas con tamaño, presentación y costo por unidad para elegir de qué compra sale un ingrediente. | En la receta se ajusta la cantidad y se muestra el precio unitario. El costo se edita en la ficha del insumo. No se añade una lista de compras. | Si elegir otro paquete cambia el costo del ramo con frecuencia. Medir si evita errores sin añadir pasos a las recetas habituales. |

A cambia la ficha de compra. B cambia la elección en la receta. Se pueden evaluar por separado. La capacidad de guardar una referencia y calcular un costo en [el dominio](../../product/shared/src/domain/material-presentations.ts) es independiente de esas pantallas.

## Diferencias encontradas en la aplicación anterior

| Diferencia | Para qué servía | Qué debe reproducir la versión aprobada |
| --- | --- | --- |
| Campos de paquete siempre visibles en la ficha del insumo | Agilizaban capturar paquetes cuando todas las compras se hacían así. También ocupaban espacio al registrar una sola unidad. | Precio habitual por unidad y cálculo por paquete desplegable. Conservar el precio de temporada y su último día según el HTML. |
| Separación entre Ramos y Flores e insumos | Daba acceso directo a dos listas del catálogo. | Respetar «Administrar ramos», «Mi página», «Nuevo ramo», «Tus recetas», búsqueda y filtros según el recorrido del HTML. |
| «Cargar desde Excel» y «Elegir archivo del catálogo completo» | La [pantalla anterior](../../product/app/src/ui/ImportScreen.tsx) permite elegir archivos. La opción de catálogo completo solo aparece en web. Podría ayudar si se reciben listas largas. El paquete anterior identifica insumos por nombre y puede duplicarlos si se renombran. | v1.17 ofrece «Pegar desde Excel» y «Revisar Excel». Se aplaza decidir sobre el selector de archivos. La [carga inicial](evidence/E-177-carga-recuperable.md) es interna y queda fuera del menú. |

Fuente de comparación local del [flujo F-11](ux/10-flujos.md) con las vistas del HTML v1.17 de administración, ficha del insumo y receta. Estas diferencias de la app anterior siguen pendientes de corrección y comprobación visual. La lista no certifica paridad del resto de la aplicación.

## Entrada conectada · #463

- Se aplaza la decisión anterior de trasladar o borrar lo hecho sin cuenta al entrar. Permitía incorporar trabajo previo a una cuenta. La referencia v1.17 mantiene la invitada aparte. El traslado voluntario se evaluará después del prototipo.
- La cuenta conectada describe la aprobación por su función. Evita atribuirla a personas concretas si cambian las administradoras del taller. Las cuentas de muestra quedan fuera de la distribución.
- La entrada real admite el gestor de contraseñas, usa la regla vigente para altas y conserva las claves antiguas al entrar. Las limitaciones de 90 y 64 caracteres corresponden al ensayo del HTML. Recortar una clave durante el acceso puede impedir que entre su propietaria.
- El paquete de laboratorio sin medios privados omite la foto y el adorno de bienvenida. Es una diferencia pendiente que impide autorizar el aspecto final. La publicación requiere comprobar los medios autorizados.

## Encuadre y navegación · #467

- En la entrada conectada se recuperan la foto y la flor exactas de la referencia cuando se selecciona la instalación privada. La variante sin imágenes sigue disponible para comprobar el respaldo. No está elegida como diseño final. Queda una diferencia menor de suavizado, muestreo y sombra entre el renderizado del HTML y el de la aplicación.
- Las pestañas anteriores Hoy, Pedidos, Catálogo y Clientas ofrecían acceso directo a la actividad diaria y al catálogo. La referencia abre Cotizar, Agenda, Clientes y Más. Conservar la posibilidad de revisar la utilidad de los atajos de Hoy después del prototipo. Catálogo pasa a los destinos del menú Más. Este punto sigue pendiente de programación y prueba.

## Menú Más · #471

- El menú de laboratorio conserva los textos elegidos, incluso «Más» y «Recuperar registros y pedidos cancelados». La antigua restricción de vocabulario evitaba términos del sistema. Queda disponible para revisar la claridad de Papelera después del prototipo.
- Al duplicar el texto se oculta la flor ornamental para dar espacio al contenido. La altura medida en la primera fila difiere hasta 0,016 px por redondeo. El fondo del cuerpo aislado parte de arriba sin la cabecera. Falta contrastar el conjunto en #472.

## Navegación · #472

- La versión distribuida conserva las pantallas actuales mientras se completan los destinos. La composición de v1.17 corrige la medición anterior de Más. A 851 y 911 px hay una columna. Desde 912 px efectivos hay dos.
- En escritorio, con las fuentes instaladas, la anchura del conjunto de pestañas difiere hasta 1,86 px de la referencia. El ornamento difiere hasta 1,01 px en horizontal. Pendiente de la comparación tipográfica final.
- Con texto ampliado se reserva más espacio para «9+» cuando hay pedidos vencidos. Sin ese espacio tapaba la campana. El icono de cuenta queda por encima del fondo y no se cargan fotos remotas arbitrarias.

## Filtros y tamaños · #474

- Se conserva el nombre visible de la familia. Al agrupar y buscar se ignoran los espacios repetidos como en el catálogo existente. El HTML eliminaba solo espacios exteriores y podía clasificar como Mixtos dos escrituras de una misma flor.
- Un costo cero sigue admitido en los datos de compra. La tarjeta para cotizar pide revisar cualquier costo no positivo según v1.17. Una presentación desactivada conserva su importe en recetas existentes si el costo es válido. No se ofrece para nuevas líneas.

## Cotizar · #476

- El inicio anterior en Hoy queda disponible en el canal vigente. El ensayo recupera la fecha, accesos, seguimiento y catálogo de Cotizar v1.17. Los destinos son solicitudes al anfitrión hasta completar el editor. La nube abre el estado de guardado. No se lleva el simulador a producción.
- En el HTML la nube lleva una marca de éxito incluso cuando el texto dice «Sin guardar», «Sin conexión» o «Revisar copia». En la aplicación queda el texto de esos tres estados sin marca de éxito. En pantallas estrechas con texto al doble se abrevia la pista del buscador y se mantiene el nombre accesible completo. El foco de Desde cero usa un borde claro sobre azul.
- Las fotos y los datos del taller no se instalan en el ensayo. El control de opciones depende del permiso del anfitrión. Las diferencias de rasterización y el remate de los arcos en Android quedan para la comparación final y la prueba física aplazada.

## Presupuesto · #478

- El orden anterior daba prioridad a la cercanía del precio base al presupuesto. v1.17 ordena los importes sugeridos de mayor a menor y, si ninguno cabe, muestra tres alternativas según su mínimo.
- El último precio se busca en las ventas aceptadas del mismo taller, ramo y tamaño. Se excluyen regalos, anulaciones y opciones sin aceptar. Queda aplazado mostrar en la lista la ganancia calculada por la versión anterior.

## Por presupuesto · #479

- P-92 conserva los encabezados del HTML incluso al mostrar un único resultado o menos de tres cercanos. Queda para revisión posterior la concordancia «1 opción» y adaptar el título a la cantidad real. Cambiarlos ahora se apartaría del texto elegido.
- Con texto al doble en 320 px el importe se coloca debajo de los datos para evitar superposición. El saldo y la referencia siguen visibles. En los campos de importe React Native usa teclado decimal sin las flechas de incremento del navegador.
- Un importe inválido borra las sugerencias y bloquea el inicio con ese valor. Se conserva el texto del estado vacío. Se aplaza un mensaje específico de formato y la devolución explícita del foco al atajo al regresar.
- La pantalla emite la petición de apertura de receta. La escritura, la conexión a los datos y la distribución quedan para el recorrido completo.

## Precio al cambiar la receta · #482

- El HTML recuerda la posición de la regla elegida. El cálculo real conserva su identidad al ordenar las reglas y pide revisar si desaparece o resulta ambigua. Evita cobrar según otra regla.
- Se conserva la exigencia vigente de motivo si el cobro queda por debajo del costo exacto de los adicionales o de la referencia mínima. El cálculo distingue el costo fraccionario de lo que se muestra redondeado. El comportamiento visible sigue pendiente de integración en el editor.

## Cantidades de receta · #484

- Se conservan las fracciones de las líneas que no se editaron. El HTML agrupa por insumo. La aplicación separa las presentaciones, colores y medidas y detecta compras incompatibles para no mezclar costos.
- El cero retira una línea. Al escribir se rechazan cantidades negativas en lugar de interpretarlas como una retirada. El botón de restar sí retira al llegar a cero o por debajo, con opción de deshacer sobre la misma revisión.

## Editor de cotización · #486

- Elegido P-93 de v1.17. El editor anterior P-50 y su hoja de tarifas siguen en la ruta anterior durante el ensayo. Las dos opciones de la cotización forman parte del diseño aprobado. No son las propuestas A y B aplazadas.
- El menú de canal usa el control accesible de la aplicación. En la web cambian el indicador nativo del número y los bordes de campo para legibilidad. Con letra grande las acciones finales se desplazan con el contenido.
- Pendientes de conexión el guardado, los selectores, las fotos y la revisión real del mensaje. Los botones del ensayo solo emiten eventos. Sin cambios en producción.

## Dos opciones del presupuesto · #488

- Se conservan ambas opciones. La selección durante la edición no decide qué acepta la clienta. El precio escrito tampoco se sustituye al cambiar el presupuesto.
- Deshacer depende del estado de la última retirada, sin persistir copias de datos privados. La versión de revisión no confirma un envío, una reserva ni un cobro.

## Motivo del ajuste y tamaños disponibles · #490

- El prototipo y D-013 y D-044 permiten dejar el motivo vacío. Las especificaciones de #482 y #488 todavía lo exigen para ciertos precios. El adaptador aislado explica ese bloqueo. Antes de activar P-93 hay que retirar la obligación y su aviso, mantener la advertencia de costo y comprobar el recorrido con el motivo en blanco.
- Se excluyen de la selección los tamaños cuya receta no puede calcularse. El nombre de cada línea distingue color y presentación cuando el catálogo los proporciona. Los cambios siguen en laboratorio.

## Borradores de dos opciones · #492

- Se descarta guardar una cotización independiente por cada opción. Un fallo a mitad de operación podría dejar una sola. El formato privado conserva ambas o rechaza todo el conjunto.
- El formato no conserva la sesión ni la posibilidad de deshacer de una edición anterior. Sigue pendiente enlazarlo al almacenamiento protegido y comprobar el registro completo.

## Motivo de ajuste opcional · #494

- En #494 se retiró el bloqueo temporal de #482, #488, #490 y #492. El recálculo y el guardado aceptan un motivo vacío. La interpretación de #494 para el gesto explícito y la revisión se corrigió en #514 más abajo.
- Se conserva el aviso de costo, también cuando una fracción queda oculta por el redondeo. El motivo escrito sigue en la opción privada. La versión para compartir lo excluye.

## Origen del catálogo · #496

- Se descarta usar tarifas de ejemplo ante la ausencia de ajustes del taller. En ese caso no se abre la cotización con un importe inventado.
- Al presentar el catálogo, el anfitrión conserva esa instancia en la acción. Si cambian el taller, la sesión, el catálogo o los precios, debe reemplazarla. La interfaz todavía no se activa.

## Recuperación de opciones · #498

El borrador privado de laboratorio guarda una o dos opciones completas sin fotos. La versión anterior no lo puede enviar ni sustituir. Falta vincular adjuntos, eliminación explícita con Deshacer y envío antes de habilitar la ruta. Ninguna pantalla nueva se activa. [Evidencia](evidence/E-498-borrador-protegido.md).

## Flores e insumos · #500

- El HTML identifica una flor por su clave. Cuando una receta antigua contiene dos líneas de la misma flor, otro color o una presentación distinta, el selector no suma a ciegas. Se mantiene el contenido hasta resolver la selección. La comparación de paquetes sigue aplazada.
- Al elegir otra unidad se conserva la fracción de la receta original. Escribir una cantidad o pulsar los botones de cantidad conserva las reglas de edición ya aprobadas.

## Selector de insumos · #502

- La ventana permite pedir el alta de una flor o insumo. El ensayo no la guarda ni finge haberla creado. Falta conectar la ficha de alta y aportar la fecha real de fin de temporada al mostrar cada insumo cuando corresponda.
- Al intentar sumar por encima de 9,999 se conserva la búsqueda y la receta. Se mantiene «Escribe una cantidad menor que 10,000.» del HTML. Para revisión posterior queda «Máximo 9,999. Ajusta la cantidad en la receta», que indicaría dónde corregirla.

## Elige otra opción · #504

- En el tema oscuro de v1.17 la flor decorativa sobre una miniatura sin foto apenas se distingue. Se conserva el diseño elegido. Para revisar después queda reforzar ese dibujo sin cambiar las fotos. El nombre y el precio del ramo identifican la acción.
- Se ocultan los modelos en los que no es posible calcular todas las tarifas de cada tamaño. No se presenta una opción que el propio editor rechazaría al abrirla. La miniatura de catálogo no adjunta una foto a la propuesta.

## De Cotizar a la receta · #506

- A 360 × 800 el taller sintético deja sin flor decorativa la cabecera de Cotizar y no aporta favoritos ni las acciones extra de cada ramo. Quedan por conectar el recurso aprobado, los permisos y las preferencias reales. El campo de precio no tiene las flechas nativas de un campo numérico del navegador. El foco de teclado se mantiene visible.
- El catálogo anterior calcula las cantidades de otro tamaño con un multiplicador. La prueba de Aurora Grande produce el mismo costo con seis rosas que la referencia con tres rosas y dos lirios. Falta admitir recetas propias por tamaño y verificar también la vigencia de temporada por insumo y fecha. El interruptor global previo no basta.
- El HTML sustituye la receta al cambiar el tamaño y ofrece Deshacer. La especificación anterior conserva las líneas ajustadas al escalar. Para v1.17 se sigue el comportamiento del HTML. Volver, Guardar y salir y Revisar mensaje entregan la propuesta al anfitrión. Aún faltan el guardado conectado, las fotos y las acciones externas.

### Guardar y retomar · #512

- El gesto Guardar y salir de P-97 confirma la escritura local antes de salir. Si falla, mantiene abierto el editor. El HTML conserva los cambios en memoria en la pestaña y permite ir a la lista incluso al fallar. La aplicación evita presentar un borrador no escrito como recuperable.
- En este tramo solo se proyectan propuestas privadas completas. Los borradores incompletos, el autoguardado, la actualización de precios, la identificación del cliente, los folios, las fotos y los estados posteriores siguen pendientes. No se simulan esas filas ni se activa la ruta en producción.

### Corrección de la lectura del motivo · #514

- El contraste de #494 fue incompleto. El precio escrito a mano admite dejar vacío «Motivo del ajuste (opcional)». La hoja «Aplicar descuento» del HTML v1.17 sí exige un motivo y una cantidad positiva menor que el precio actual. Una promoción vigente calcula desde el precio normal y anota su nombre.
- Se conserva el motivo opcional del contrato de almacenamiento para leer borradores anteriores. La comprobación adicional corresponde al gesto explícito y a la revisión de las opciones rebajadas antes de compartir. El motivo queda privado. No se extiende al precio libre ni a excepciones de pago.
- El contrato anterior de promociones y las decisiones D-013 y D-044 no distinguen todos estos gestos. Ignacio fijó el HTML v1.17 como única referencia. Se aplaza cualquier variante que exija el motivo de un precio libre o permita aplicar un descuento explícito sin él.

### Descuento · #516

- Se conserva «Motivo del ajuste (opcional)» del HTML para escribir libremente. Al aplicar un descuento o revisar uno sin motivo se muestra el aviso específico. El campo de la hoja respeta el máximo de 500 unidades UTF-16 del escritor.
- En Día el HTML usa el borde inferior #778778 y otros lados más claros. Se usa el mismo tono inferior en el contorno completo para mantener el mínimo de contraste. La indicación de foco se conserva para teclado.
- La prueba usa promociones sintéticas. Para una sesión real solo se ofrecen las que aporte su taller. La gestión de campañas y la activación siguen pendientes.

### #520 · Cotización web con sesión

La invitada del HTML puede conservar trabajo en su navegador. El escritor conectado exige una cuenta vinculada. Se reserva el recorrido integrado para cuentas autorizadas. No se atribuyen los borradores de invitada a una cuenta. Falta decidir su almacenamiento independiente y su recuperación.

Los accesos sin destino en este corte muestran un aviso. Quedan pendientes las fotos privadas, las ofertas del taller, la actividad completa de Inicio, las preferencias de apariencia y el paso de borrador a propuesta compartida. La ficha sigue indicando guardado local hasta probar una sincronización completa. El editor mantiene el catálogo con que se inició la edición para conservar los cambios. WebKit ignora la indicación de teclado de Chromium. La prueba en teléfono sigue aplazada.

### Referencias de las opciones · #518

Guardar la referencia de trabajo no autoriza adjuntarla a una tarjeta ni publicarla. La copia mensual excluye las referencias y la cola de limpieza. La imagen del catálogo y la elegida para el cliente siguen siendo decisiones separadas. El selector web se conecta en #522.

### #522 · Foto del ramo en la web

El panel conserva el texto y los controles del HTML. La aplicación necesita contemplar el caso en que la referencia existe y su imagen aún no llegó a este equipo. Si falla su lectura muestra aviso y permite reintentar. La foto privada sigue excluida por defecto de la tarjeta para clientes. La selección pública se aborda en #524. La carga nativa y la prueba en un teléfono quedan aplazadas.

### #524 · Compartir cotización

Se conserva la tarjeta de v1.17. Se aplaza el atajo «Simular envío por WhatsApp». En la aplicación conectada el navegador abre las opciones del equipo. Descargar o cancelar deja el borrador intacto. «Ya la envié» confirma y «Deshacer» revierte el estado interno, sin retirar mensajes externos. La vigencia sigue los ajustes reales de 1 a 60 días del taller. El HTML proponía 7 días y admitía el día en curso. Imprimir aísla la tarjeta pública. [Motivo y evidencia](evidence/E-524-compartir-cotizacion-web.md).

### #527 · Respuesta antes de apartar

Al cambiar de ramo se anuncia el importe nuevo. El HTML decía que se conservarían los datos del apartado incluso cuando aún no existían. Esa frase queda reservada para el paso con un apartado en curso. La respuesta y la preparación del pedido se validan por separado. [Ficha de la respuesta](evidence/E-527-respuesta-web.md).

### #529 · Apartado

- El HTML toma el anticipo sugerido de las reglas actuales. En la versión conectada se conserva el porcentaje ya enviado al cliente para que un cambio posterior no altere lo acordado. Revisar esta decisión al cerrar ajustes.
- La lista de personas que pueden recibir un pago se limita a los nombres disponibles de la sesión del taller. Se registra por separado quién lo anotó. No se reutiliza la lista de muestra.
- Quedan para los recorridos siguientes vincular una ficha de cliente, agregar ramos y detalles al pedido, abrir el comprobante completo, agendar y editar la entrega. El resumen intermedio permite revisar los importes y revertir el ingreso.

### #531 · Agenda, cobro y entrega

- La versión anterior agrupaba del lunes al domingo y permitía cobrar de más tras confirmar el saldo a favor. El HTML v1.17 toma hoy y seis días más y rechaza un pago mayor a la deuda. Conservar las opciones anteriores para valorar tras el prototipo. Un excedente de sincronización debe verse como saldo a favor.
- Privacidad. En la fila de Agenda se conserva la zona. El domicilio completo se consulta en la ficha. En el comprobante se usa «Arreglo» para evitar compartir nombres o notas internas del encargo.
- La versión web atribuye el cobro posterior a la cuenta activa. El registro conserva la fecha efectiva y la hora de captura. No simular otra cuenta ni una hora histórica que el contrato no almacena.

### #533 · Clientes

- Se conservan Facebook, Plataforma y Otro si la ficha antigua ya usaba ese canal. Al dar de alta se ofrecen los cuatro canales de v1.17. Teléfono se guarda como un canal propio.
- Contactar reproduce el diálogo de simulación del HTML. Queda fuera abrir WhatsApp con el teléfono de la ficha, llamar o enviar datos a otra aplicación.
- Retrato, Club, unión de fichas y recuperación de la papelera siguen pendientes de su recorrido propio. Se conserva el historial por identificador, incluso con nombres repetidos.

### #535 · Más y Flores e insumos

Se conserva «Pegar desde Excel» para el siguiente recorrido. «Compras» y las opciones de Más aún sin conexión avisan al tocarlas. La ficha de insumo usa «Volver» y mantiene el precio del paquete en centavos aunque el unitario se muestre redondeado. La protección contra una edición antigua compara la versión local. Los cambios simultáneos de equipos desconectados siguen la conciliación del taller.

### #537 · Pegar desde Excel

El pegado reproduce las ocho unidades de v1.17. «Manojo» permanece disponible en la ficha individual. El lector de archivos de la interfaz anterior queda fuera del recorrido web aprobado. La revisión pendiente se conserva en este dispositivo por cuenta y taller. Al deshacer, los insumos nuevos se retiran de la lista activa para no borrar referencias. El precio por paquete conserva sus centavos si se pega el mismo valor unitario redondeado.

### #539 · Administrar ramos

«Mi página» en la ficha se aplaza hasta conectar la página pública. El enlace provisional abría las cotizaciones. Una receta antigua que exige más de tres decimales sigue disponible para consulta y no se convierte en una ficha vacía al editar. Los tamaños que usan las cotizaciones guardadas se conservan. Al copiar al catálogo, la cotización abierta mantiene su receta y su referencia originales, con el nombre elegido para la nueva receta. La referencia privada solo se usa como foto de la nueva ficha si se marca la casilla.

### #541 · Compras

El recuento expresa existencias físicas, incluidas las apartadas. Las casillas indican qué va en la bolsa y no cambian las cantidades. Las unidades por paquete se convierten con los datos del pedido. Las compras y el modo se guardan en el taller con permiso de catálogo. La lista conserva las últimas 180 marcas y el registro ocupa como máximo 16 KiB. Al alcanzar el límite, se rechaza el guardado en lugar de eliminar movimientos en silencio. El producto web conserva las tres modalidades del HTML. Compras a proveedores externos quedan fuera del flujo.

### #543 · Ventas por temporada

La consulta web conserva el intervalo inicial y los atajos de 7, 30 y 90 días del HTML. F-19 clásico mantiene su consulta por festividad fuera de la interfaz v1.17. El pedido actual representa un ramo con su tamaño y envío. La lista adicional de ramos y los detalles extra de `allOps` siguen pendientes de captura y sincronización. Al añadirlos, el pedido debe contar una vez y la clasificación debe sumar cada ramo por separado. Tampoco se simula un origen de plataforma que el taller aún no haya registrado. No se descartan estas funciones.

### #545 · Ramos y detalles

Apartar admite varios ramos y detalles al crear el pedido. El ramo acordado queda intacto. Un detalle de regalo cuesta cero, sin canjear puntos de Club. El precio y los materiales se congelan al guardar. Límite conectado de 80 partidas adicionales y 16 KiB para el desglose. El recibo sigue siendo privado. Quedan pendientes la revisión de pedidos ya confirmados y los canjes.

### #547 · Fechas y promociones

Se conserva el calendario del HTML. La campana recoge fechas anuales y periodos de alta demanda dentro de la web. Los avisos generales de pedidos y los recordatorios fuera de la web quedan pendientes. El límite por taller es de 30 fechas propias, 60 días sin envío, 60 periodos de alta demanda y 60 promociones, sujetos al tamaño del registro. A 360 px y 200 % «promociones» puede partirse en dos líneas.

### #548 · Preferencias

- «Probar movimientos y sonidos» (herramienta de la demo) no se incluye; «Probar entrega» reproduce el sonido y la vibración de entrega con las preferencias actuales y no tiene animación propia; «Olvidé mi PIN» ya está.
- «Olvidé mi PIN» pide confirmar en un diálogo modal; cerrar sesión solo quita el PIN y desbloquea si el cierre terminó bien. Si falla, el PIN sigue activo. Los cambios sin enviar quedan apartados en este dispositivo para cuando vuelva a entrar; los datos del taller no se borran.
- El PIN local usa su propia clave `maca-device-pin-v1` porque el almacén de preferencias reescribe la suya con otra forma. Solo guarda sal y prueba PBKDF2-SHA256; no cifra los datos del navegador.
- Tras 5 intentos incorrectos se espera 30 s, duplicando la espera en cada tanda hasta 15 min, en localStorage (`maca-device-pin-lockout-v1`). Es un bloqueo de comodidad sobre datos locales sin cifrar; quien tenga el equipo y devtools puede saltarlo; no sustituye cifrar los datos ni «Máxima seguridad».
- [Global] v1.17 usa cápsulas 999px y diálogos de 18 px; se conservan por ser el diseño aprobado.

### #566 · Club Florece

La pantalla «Arreglo sorpresa» de la web dice «El regalo queda guardado en el taller» en vez de «El regalo se guarda en este teléfono» de v1.17 desde que el canje y su pedido de regalo se guardan en el servidor (tareas 2.1 a 2.4 y 2.6, #566). La ficha web también dice «El canje queda guardado en el taller». La web usa «sellos», como v1.17 («Canje · 8 sellos»), y la app nativa conserva «d'tallitos»; falta elegir una sola palabra. El orquestador aprobó las dos diferencias el 18 de diciembre de 2026.

El día para recoger el regalo sigue `giftDate()` de v1.17: empieza dos días después de hoy y salta el domingo, los días sin envío y los días dentro de una temporada alta de #547. Una fecha anual por sí sola no bloquea nada. La web salta además los días de descanso del taller (días de la semana sin turno de entrega), que v1.17 no tiene: generalizan su domingo para un taller que no entrega otro día y evitan ofrecer un día en que nadie atiende. Sin `dates117` legible, las tres semanas de #199 hacen de temporadas altas. El orquestador aprobó esta diferencia el 18 de diciembre de 2026.

Pantalla web (P-118), diferencias decididas por delegación el 18 de diciembre de 2026; Ignacio puede cambiarlas:

- «Confirmar canje» guarda el canje y su pedido de regalo a $0 en una sola escritura en el taller y vuelve a la ficha con «Canje guardado · Nuevo jardín». El pedido de regalo queda en la agenda; no suena ni celebra como v1.17. Los canjes activos que quedaron en la meta del navegador o del teléfono se suben una vez, cada uno con su regalo a $0 para recoger el primer día disponible a las 12:00, porque el taller no guarda un canje sin su regalo; un canje deshecho no se sube. La meta se borra tras la confirmación del servidor.
- Cancelar o borrar el pedido de regalo en Pedidos deshace su canje en la misma escritura y devuelve los sellos, con las reglas de «Deshacer canje» (solo la última tarjeta). Borrar un regalo ya entregado no devuelve los sellos. Se eligió esto sobre bloquear la cancelación y pedir «Deshacer canje», porque Pedidos ya pide confirmar al cancelar y así la tarjeta nunca queda trabada.
- Sin el permiso de pedidos, la ficha no muestra «Canjear arreglo sorpresa» ni «Deshacer canje», como el detalle del pedido oculta sus acciones.
- Al entregarse el regalo, la ficha deja de mostrar «Regalo · tarjeta N · Por recoger».
- Si falta la hora, el aviso dice «Elige la hora de recolección.»; no menciona el cobro del envío, porque el regalo se recoge a $0. El HTML v1.17 no está en el repositorio para confirmar su texto exacto.
- La app nativa canjea con el primer día disponible y las 12:00, sin elegir día ni hora y sin los avisos de alta demanda; elegirlos queda para el rediseño nativo.
- El servidor une las fichas con `client_alias`, que escribe `accept_merge`. La app aún no tiene unión de fichas ni recibe esos alias, así que cuenta el jardín de una sola ficha; el servidor decide con el grupo completo.
- El regalo se recoge en tienda: no se ofrece «A domicilio» (fuera de alcance de #566), así que tampoco hay turno, dirección ni cobro de envío. «Por cobrar» siempre es $0.
- «Volver» va al pie junto a «Confirmar canje», porque la web no tiene la barra de regreso de v1.17.
- «Deshacer canje» está en la ficha, junto a «Regalo · tarjeta N», y no en el pedido de regalo. Su confirmación dice «Se retirará el regalo y se devolverán los sellos válidos.», sin «de la agenda»; deshacer marca el canje y cancela el pedido de regalo en la misma escritura.
- «Primer día disponible para recoger» usa la regla completa (también salta temporadas altas, descansos y días sin envío); v1.17 solo saltaba el domingo en ese texto. Un día de descanso o sin envío dice «Ese día el taller no entrega. Elige otro día.». No se avisa «Elige un día dentro de la vigencia del Club.», porque el día puede caer después del cierre (regla 5).
- Los avisos de alta demanda son los que caen en el próximo año, no todas las temporadas guardadas.
- «Cómo suma cada pedido» dice «Pedidos del … al …» en vez de «Entregas del … al …», porque #199 cuenta por la fecha de compra, y usa «sellos» en todos los textos.
- Con 8 de 8 y el Club cerrado, la ficha dice «¡Jardín completo! El Club ya cerró.» sin botón de canje.

### #549 · Reglas y precios

El orden, los campos y los textos siguen el HTML v1.17; turnos y zonas son filas con su id en lugar de texto separado por comas, cambio estructural decidido para que dos teléfonos no se pisen y registrado en la galería (P-114). El aviso de retiro dice «Cada día se borran los datos de entrega que hayan cumplido ese plazo. No se pueden recuperar.» en lugar de «Al abrir la app se borran…»: la retención real corre una vez al día en el servidor (D-019, #268), así que abrir la app no borra nada y el aviso no debe prometerlo. Se conserva la confirmación al acortar el plazo; subirlo no pide confirmar y la confirmación dice de cuánto a cuánto. Los nombres de los precios de referencia se muestran siempre como porcentaje sobre el costo (+160 % para ×2.6), aunque el nombre sea personalizado. Cada turno y cada zona son una fila con su id, como en Envíos y Zonas nativas: al guardar se generan operaciones de fila por id (agregar, renombrar, quitar o apagar) con `saveDeliveryOps` y `DELIVERY_OPS_META`, en una segunda escritura tras los escalares, para que una revisión obsoleta pase por `rebaseDeliveryConflicts` y las preguntas de entrega; si la primera escritura entra y la segunda choca, el estado intermedio es válido y la pregunta queda solo para la segunda. Quitar una zona ofrece «Deshacer» y devuelve la fila completa con su costo sugerido. Un turno con pedidos se apaga conservando horas y días y una zona con pedidos se quita conservando el costo y la dirección de cada pedido; quitar y agregar nunca se toma como renombre. Las etiquetas repetidas se validan igual que `delivery.ts` (no vacías y hasta 120 caracteres) y no se parten por comas porque son filas. Anticipo, días, hora límite, liquidación, precios y plazo siguen guardándose como campos del `setting` con `baseRevision`. No hay migración ni campos nuevos de primer nivel: se reutilizan `setting`, `delivery.ts` y `workshop-pricing.ts`. Las cotizaciones enviadas conservan su factor efectivo y su precio final, y los precios de referencia adicionales, sus identificadores, la fila base y las promociones se conservan al guardar. Editan quien tiene el permiso de catálogo («Editar catálogo, precios y reglas»): una administradora o una colaboradora con ese permiso; sin permiso, la pantalla queda en solo lectura con la causa escrita, y una sesión revocada no escribe ni pierde lo editado; al releer otra revisión se conserva el borrador local y solo el campo que choca queda con la pregunta «Conservar la otra / Usar la mía» y «El tuyo: …».

### #550 · Pagos por revisar

v1.17 anulaba sin confirmar y no tenía «Deshacer»; aquí se confirma y se agrega «Deshacer» durante 8 s antes de encolar la operación, por la regla 9 y el §1 de ux/08. Los pagos siguen siendo solo de agregar: el motivo y el resultado de la revisión se guardan en el pedido (`paymentChecks117`) y no en el pago. Anular conserva la reversa y el original en el historial; corregir la fecha es un solo pago nuevo con `replaces`, atómico en el servidor, y sin cobro doble. La app vieja recibe el aviso de actualizar por la versión de protocolo.

### #557 · Ajustes del taller y Personas

El HTML v1.17 ofrece en Ajustes del taller «Restablecer registros iniciales», que vuelve a cargar los datos de ejemplo de la demo. Se descarta en la aplicación conectada porque mezclaría datos ficticios con los del taller. Vaciar y recuperar listas se hace por lote sobre la Papelera ([#555](https://github.com/IgnacioBarEsp/maca-cotizador/issues/555)), que todavía no existe: la sección de borrado en lote de «Datos del taller» queda oculta tras `BATCH_BIN_ENABLED117 = false` («se enciende en #555») y «Borrar todos» no se ofrece; el resto de la pantalla sigue igual. El servidor conserva el veto de `binBatch117` no nulo a quien no es administradora, y la copia de la regla de `binnedAt117` en `product/server/src/sync.ts` queda marcada como pendiente de #555. «Seguimiento de pedidos» sale a su propio SDD.

En Personas del taller, el HTML confirma «Rechazar solicitud» con «Podrás devolverle el acceso.». La aplicación conectada sigue olvidando una solicitud rechazada, así que esa frase no se muestra al rechazar. Solo una cuenta quitada pasa a «Sin acceso», y se olvida a los 90 días. Personas web v1.17 gestiona solo colaboradoras: no hay selector de rol ni acciones sobre una administradora activa, así que `last_admin` no se alcanza desde esa pantalla; queda cubierto por las pruebas de servidor de `product/server/test/accounts.test.ts` (rechazo sobre la propia cuenta y carrera de dos bajas en taller estricto).

En producción, la primera publicación conserva Quitar acceso desactivado con `preparar_reversion_personas=true`. La segunda exige que el Worker guardado para reversión reconozca las cuentas retiradas. Con texto al 200 %, la hoja de confirmación se desplaza y conserva el foco en Cancelar.

### #560 · Seguimiento público de pedidos

El small de Ajustes del taller dice «Quien tenga el enlace y el folio verá el avance y la foto elegida.» en vez de «Quien tenga el folio…» de v1.17. El folio es consecutivo y D-016 pide un token no adivinable, así que la consulta abre con el código del enlace y el folio; prometer acceso solo con el folio sería falso. El placeholder es «Ej. D3-0142», con el formato real del folio, en vez de «Ej. MA-103». No se muestra la hora de entrega, como en v1.17.

- El límite de 20 intentos fallidos por folio y hora solo frena códigos incorrectos: el código se compara primero en tiempo constante y el código correcto abre siempre, aunque el folio haya agotado intentos. Motivo: los folios son consecutivos y el código tiene 49 bits, así que bloquear también el código correcto permitiría a pocas IP apagar el seguimiento de todos. El límite por IP (10 por minuto) se conserva. Las consultas sin código («Abrir consulta de folio», «Consultar otro folio») no gastan intentos: solo cuenta un código incorrecto.

Pantalla (P-116, F-24):

- El bloque del pedido dice «Quien tenga el enlace y el folio verá el avance y la foto que elijas.», por la misma razón que el small de Ajustes.
- Apagar el seguimiento de un pedido pide confirmar con «Desactivar seguimiento» y «Cancelar». En v1.17 basta el switch. El enlace compartido deja de abrir y volver a encender genera un código nuevo, así que no hay «Deshacer» que lo recupere.
- «Foto que verá tu cliente» ofrece «Foto del ramo» y «Sin foto». No ofrece «Foto adjunta»: aquí las fotos adjuntas son de referencia y quedan privadas (D-022), y el Worker las rechaza.
- Mientras el Worker no devuelve el código, un pedido encendido dice «El enlace estará listo cuando el pedido llegue al taller.» en lugar de «Copiar enlace» y «Ver seguimiento de …».
- El folio de una cotización sin pedido no abre «Ver cotización» ni «Ver seguimiento»: dice «Escribe el folio completo tal como aparece en Agenda.». Las cotizaciones sueltas quedan para su propio SDD.
- «Ver como cliente» muestra la misma tarjeta en un diálogo, armada en el dispositivo y sin compartir nada. En v1.17 abría una vista privada en otra pestaña. «Ver seguimiento de …» y «Abrir consulta de folio» sí abren la página pública en otra pestaña, sin `opener` ni `Referer`.
- La página pública usa los textos literales del design y los colores de v1.17. El archivo aparte `seguimiento-maca-v1.17.html` no está en la copia de trabajo, así que su composición se contrasta en la tarea 3.2. El aviso de límite, «Demasiados intentos. Espera un momento e intenta de nuevo.», no existe en v1.17.
- Hasta #557, «Ajustes del taller» muestra solo la sección «Seguimiento de pedidos». Tema, listas, Compras y los accesos a Reglas y Preferencias llegan con ese SDD.
- Sin el permiso, el switch no cambia y explica qué permiso falta.

### #565 · Mi página del taller

- «Probar publicación» no se programa: la publicación es real por la ruta pública de solo lectura del Worker, con caché de 5 minutos; al guardar, los cambios se ven en la página pública en minutos.
- «Restablecer página» y «Restablecer apartado» no se programan: restablecer va con #555 o la Papelera, no con la demo.
- La nota del inicio de v1.17 «Solo tú ves los cambios en este navegador.» no se replica; se cambia por «Los cambios se ven en tu página en unos minutos.», porque los cambios se publican en la página pública.
- La regla «sin precios» de la landing pasa a ser el valor inicial: los precios empiezan apagados hasta que la florista pulse «Mostrar precios». «Subir modelo 3D» enlaza un modelo ya preparado en la PC por la vía v2 de la landing y no sube ni genera archivos. El diseño, el orden, los títulos, las políticas, los contactos y las luces de la landing siguen fuera de Mi página.
- Diferencias aceptadas de la landing (QA de la tarea 4.2): el precio de la tarjeta dice «Desde $650», sin «MXN» ni «Envío aparte», y Reseñas conserva su navegación «Ver día a día en Redes» y «Volver a los ramos», que la vista previa de v1.17 no tiene. Motivo: son de la landing cerrada el 9 de diciembre (PR #220), no de Mi página; Mi página solo cambia los datos que esa landing pinta.
- Sin entradas de redes en Mi página, Redes sigue con `publicaciones.json` y sus filtros «Todo», «Fotos» y «Videos», y las entradas del blog van en «Blog de MACA». Con redes y sin blog, el blog de `blog.json` sigue debajo y el filtro «Blog del taller» dice «Pronto compartiremos más del taller.», como el vacío de v1.17. Motivo: M3 de la revisión v1, para que una entrada de un tipo no vacíe ni duplique la otra sección.

## Decisión posterior

Una vez verificado el prototipo programado, revisar cada fila con Ignacio. Elegir si se descarta definitivamente, se conserva como idea o se prueba por separado. Cualquier incorporación visible necesita nueva aprobación.

### #562 · Pruebas de Ayuda del prototipo

La web del taller exige cuenta. «Probar avisos y errores», «Alcance de la demo» y el vaciado de un espacio de invitada pertenecen al HTML de ensayo. Ayuda conecta los recorridos, los valores del taller y la versión instalada.

## Pedido de plataforma v1.17 · #94

- Queda descartado aceptar el folio de plataforma vacío. El HTML v1.17 lo pide e identifica el pedido existente por ese valor. En la web el campo recibe foco si está vacío.
- Queda descartado ofrecer «Crear otro» cuando coincide el folio de un pedido activo. La coincidencia general por fecha, comprador e importe sigue admitiendo la confirmación de otro folio. La escritura conserva esta distinción con dos dispositivos.
- Queda descartado reunir la captura y la entrega en una sola pantalla. La referencia aprobada usa «Captura manual» y «Agendar plataforma». Se conservan sus dos pasos.

### #96 · Avisos simulados del teléfono

El HTML simula un resumen de las 8:00 y un recordatorio en la pantalla bloqueada. La web del taller conserva la campana, los avisos reales dentro de la aplicación y la recuperación de los avisos descartados.


## Editar ramos o detalles después de apartar · #545 y #622

El HTML v1.17 muestra ramos y detalles adicionales al apartar. «Editar entrega» de un pedido confirmado permite cambiar los datos de entrega y conserva el total. Se descarta editar la receta después del apartado en este corte. El recorrido publicado de #622 sigue ese alcance.

## Retrato privado y Contactar en ficha · #636

El HTML pierde foco al cerrar el selector de foto y abandona una ficha editada sin aviso. Se conserva el recorrido y se recupera el foco en la foto, además de usar el aviso de cambios pendiente ya acordado en F-10. Los destinos de muestra pasan a los canales reales cuando están confirmados.

El retrato conectado se guarda como miniatura personal acotada dentro de la ficha. Se descarta una referencia de KV separada para que el respaldo diario pueda recuperar los mismos bytes con el registro.

## Descartar borrador desde Opciones de cotización · #635

El aviso Deshacer del HTML caduca a siete segundos y requiere diez Tab. Se conserva su diseño y se cambia el foco y la persistencia del aviso. La confirmación y el acuse cuidan la misma ficha.

## Reunir y separar fichas · #629

El HTML mueve cotizaciones y pedidos, elimina la ficha secundaria de la lista interna y hace caducar Deshacer a siete segundos. La web reúne el historial al leer, conserva los registros que lo originaron y hace que Deshacer reciba foco tras el acuse. Cuando el Club no puede atribuir los sellos usados, la separación queda pendiente y se explica junto al recibo. [E-629](evidence/E-629-reunir-separar-fichas-v117.md).
