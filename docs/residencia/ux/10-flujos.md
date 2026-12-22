# 10 · Flujos de la app

Issue [#219](https://github.com/IgnacioBarEsp/maca-cotizador/issues/219), 9 de diciembre de 2026. Este archivo dice qué tareas hacen las floristas en la app, por qué pantallas pasa cada una, cuántos toques cuesta y dónde ocurre cada acción. Es la versión legible de [`product/app/src/flows/registry.ts`](../../../product/app/src/flows/registry.ts). La prueba [`flowContract.test.ts`](../../../product/app/src/flows/flowContract.test.ts) falla en tres casos:
- una pantalla no pertenece a ningún flujo;
- un paso apunta a una pantalla que ya no existe;
- una acción que borra o mueve dinero no dice cómo se vuelve atrás.

Antes de diseñar una pantalla, ubícala aquí ([08](08-protocolo-de-diseno.md), paso 0). Si su flujo no existe, se escribe primero.

**Cómo se contó.** Se hizo un recorrido automatizado de la exportación web a 360 × 800, con el catálogo ficticio y una clienta ficticia, hecho en la mañana del 9 de diciembre y repetido esa noche sobre el `main` con #216 y #218. Cada toque, selección o campo llenado suma 1. «Usual» es el camino corto. «Largo» es el camino con todos sus pasos. F-14, F-16 y F-17 se contaron en el código: el recorrido no los provoca, y en F-14 se detuvo en el formulario. Los toques de cada flujo quedan en `product/app/src/flows/registry.ts`; las capturas y el guion del recorrido, en la carpeta privada ignorada.

**Lugar** (regla 9 de 08):
- **dato:** la acción ocurre sobre el dato, en su lugar;
- **hoja:** ocurre en una hoja corta;
- **pantalla:** lleva a otra pantalla.

## Mapa

| Flujo | Pestaña | Pantallas, en orden | Toques usual · largo | Termina en |
|---|---|---|---|---|
| F-01 Cotizar desde un ramo | Cotizar | Cotizar → Desde un ramo → Ajustar la cotización → Lista para enviar | 9 | Cotización aceptada |
| F-02 Ajustar la receta y fijar el precio | Cotizar | Ajustar la cotización | 8 · 16 | Precio final escrito |
| F-03 Cotizar un ramo especial | Cotizar | Cotizar → Ramo especial → Ajustar la cotización → Lista para enviar | 15 · 19 (código) | Borrador con la lista de flores en su tarjeta |
| F-03b Fotos de referencia (integración pendiente) | Cotizar | Previsto: Ajustar la cotización › Fotos de referencia → visor; consulta en Detalle del pedido | 2 · 4 (componente aislado) | Previsto: hasta 3 fotos con nota que pasan al pedido y quedan privadas (P-26 A2, #92) |
| F-04 Cotizar por presupuesto | Cotizar | Cotizar → Por presupuesto → Ajustar la cotización | 8 · 10 (código) | Borrador con su presupuesto |
| F1 Desde cero (v1.18) | Cotizar | Cotizar → Desde cero → Editor en tablitas | 2 · 8 (código) | Cotización guardada o compartida |
| F2 Desde un ramo (v1.18) | Cotizar | Cotizar → Desde un ramo → Editor | 3 · 9 (código) | Cotización con opción elegida |
| F3 Por monto (v1.18) | Cotizar | Cotizar → Por monto → Editor | 3 · 7 (código) | Borrador con presupuesto |
| F5 Mis cotizaciones (v1.18) | Cotizar | Cotizar → Ver todas → Mis cotizaciones → Más → Papelera | 2 · 6 (código) | Cotización activa, archivada o recuperada |
| F-05 Enviar y dar seguimiento | Cotizar | Tarjeta → Hoy → Pedidos › Cotizaciones → Tarjeta | 3 · 10 (seguir una pendiente: 4) | Aceptada, rechazada, cancelada o versión nueva |
| F-06 Apartar el pedido | Hoy | Cotización aceptada → ¿Cuándo? → ¿Cómo se entrega? → Anticipo → Apartado | 6 · 13 | Pedido apartado en su día |
| F-06b Venta en tienda | Pedidos | Pedidos → Ramos → Venta en tienda → Detalle | 3 · 8 | Venta pagada y entregada |
| F-07 Cobrar | Pedidos | Detalle del pedido | 3 · 6 | Saldo al día |
| F-08 Agenda y detalle | Pedidos | Pedidos → Detalle del pedido | 2 · 5 | La florista sabe qué sigue |
| F-08b Agenda de pared F7 (v1.18) | Pedidos | Agenda en pared (7 días + Atrasados) → post-it → detalle, menú/hoja o gesto | 1 · 4 (código) | Entrega movida y deshecha, archivo reversible o pedido abierto; semana sin escribir |
| F-09 Armar, entregar y avisar | Hoy | Detalle → Entregar y cobrar → Entregado | 6 · 10 | Entregado |
| F-09b Cancelar un pedido | Pedidos | Detalle → Pedidos | 3 · 5 | Cancelado |
| F-10 Clientas | Clientas | Clientas → Ficha → Datos de la clienta | 4 · 13 | Ficha al día |
| F-11 Catálogo | Catálogo | Catálogo → Cargar desde Excel, Ficha del insumo o Ficha del ramo | 3 · 9 | Lo cargado marcado «Nuevo», o ramo o insumo guardado |
| F-11b Cotizar desde la ficha del ramo | Catálogo | Catálogo → Ficha del ramo → Ajustar la cotización | 3 | Borrador de cotización |
| F-12 Precios | Ajustes | Ajustes → Precios | 5 · 6 (código) | Precios guardados |
| F-13 Primer uso y clave | Arranque | Bienvenida → Cotizar con un aviso (P-32) | 5 · 7 | Dentro de la app, en Cotizar |
| F-13b Volver a entrar y Cuenta | Arranque | Hola de nuevo → Cuenta | 1 · 5 | Dentro de la app |
| F-14 Fechas fuertes | Ajustes | Ajustes → Avisos → Tus fechas | 3 · 7 (código) | Los avisos que ella quiere |
| F-15 Reglas, Avisos y Ayuda | Ajustes | Reglas de cotización, Avisos, Ayuda | 3 · 5 (código) | Reglas y avisos guardados |
| F-16 Recuperar lo que no se guardó | Pedidos | Pedidos, Guardado (avisos y lo perdido al restaurar), aviso de pedido que ya no existe | 2 (código) | Nada queda a medias |
| F-17 Guardar una cotización como ramo nuevo | Cotizar | Lista para enviar | 2 (código) | Ramo nuevo en el Catálogo |
| F-18 Turnos, días sin envío y zonas | Ajustes | Ajustes → Envíos → Zonas y costos | 5 · 15 (código) | Cada día dice qué turnos salen |
| F-19 Ver resultados de temporada | Ajustes | Ajustes → «Resultados de temporada» | 2 · 6 (código) | Sabe cuánto vendió y cuántas cotizaciones aceptaron |
| F-22 Reglas y precios | Ajustes | Más → Reglas y precios | 2 · 4 (código) | Reglas y precios guardados |
| F-23 Pagos por revisar | Pedidos | Pedido → Pagos por revisar → Revisar pago | 3 · 5 (código) | Pago confirmado, anulado o corregido |
| F-25 Ajustes del taller y Personas | Ajustes | Más → Ajustes del taller · Más → Personas del taller | 2 · 4 (código) | Listas, apariencia y personas al día |
| F-26 Mi página del taller | Ajustes | Más → Mi página → Ramos y precios, Vitrina 3D, Fotos de Nosotras, Reseñas y Blog y redes | 2 · 7 (código) | Ramos, vitrina, fotos, reseñas y publicaciones guardados |
| F-27 Papelera | Ajustes | Ficha → Mover a la papelera; Más → Papelera → Recuperar o Reactivar | 3 · 5 (código) | Registro en la papelera, recuperado o pedido reactivado |

Falta un flujo de las historias de usuario: el pedido de la plataforma. F-04 (por presupuesto, #48) y F-03 (ramo especial, #49) entraron con P-09. F-03b (P-26 A2, #92) tiene un componente probado de forma aislada. La integración en el editor y el pedido sigue pendiente en la [tarea 2.2](../../../openspec/changes/archive/2026-12-22-add-reference-photo-rules/tasks.md): el contrato sincroniza claves de imagen y aún necesita admitir las notas.

La medición histórica de una venta completa por WhatsApp fue de **25 toques** y 1 dato escrito, sin contar la clienta nueva. Con P-01 se estiman **23 toques** hasta repetir el recorrido completo. El cálculo suma cotizar (10), apartar (6), cobrar el resto (3, antes 5) y armar y entregar (4). Con el rediseño de Cotizar y Enviar ([E-057](../evidence/E-057-quote-flow-p06-archive.md)), cotizar baja a 9 y la suma estimada a **22 toques**. El caso largo de cobro incluye anular un pago y se estima en 6 toques (antes 7). Con P-03 (#241), ajustar la cotización (F-02) se mide en 6 toques en el caso usual y 15 en el largo, antes 10. Con P-04 (#245), cargar un Excel y ver lo que entró (F-11) se mide en 3 toques y el caso largo, que suma agregar a mano la fila que quedó fuera y cotizar un ramo desde su ficha, en 9; antes 8 · 21 sin casos descritos.

## Contrato previsto para F-05 y F-06

[#437](https://github.com/IgnacioBarEsp/maca-cotizador/issues/437) especifica la opción aceptada y el folio antes de conectar pantallas. El [registro ejecutable](../../../product/app/src/flows/registry.ts) conserva los recorridos medidos de hoy. F-05 requiere 3 o 10 toques y F-06 requiere 6 o 13. Estas cifras no estiman el recorrido nuevo.

| Paso previsto | Acción y lugar | Resultado esperado |
|---|---|---|
| F-02 · Receta | Ajustar dos opciones sobre la cotización | Cada opción conserva su tamaño y precio. |
| F-02 · Flores e insumos (P-94) | En el editor, tocar Añadir flores e insumos. En la ventana, buscar por nombre y elegir la fila. | La ventana se cierra y la misma opción refleja una unidad más. Cerrar sin elegir conserva la receta. |
| F-02 · Segundo ramo (P-95) | En el editor, abrir Elige otra opción. En la ventana, elegir un modelo u Otra desde cero. En la receta, retirar una opción y usar Deshacer. | Se activa la segunda opción. Cerrar antes de elegir no agrega nada. Deshacer recupera ambas recetas y la selección anterior. |
| F-01 y F-02 · Recorrido (P-96) | En Cotizar elegir Desde cero, un ramo filtrado por flor o una oferta en Por presupuesto. En la receta añadir un insumo, ajustar cantidad y precio, comparar, retirar y deshacer. | Una sola propuesta conserva el tamaño y los importes por opción. Un toque desde cero o desde la tarjeta de un ramo. Tres desde el presupuesto rápido o al elegir la flor y el ramo. Volver, Guardar y salir y Revisar mensaje entregan el borrador actual al anfitrión sin confirmar la escritura. |
| F-01 y F-02 · Guardar y retomar (P-97) | En el editor, Guardar y salir. En Mis cotizaciones, Retomar borrador o buscar por encargo y elegir la fila. Desde Cotizar, Mis cotizaciones y Volver. | Un toque para guardar y otro para retomar. Con filtro, un toque adicional. El guardado local deja una sola fila por propuesta. Si falla se conserva la edición. No borra ni cobra. |
| F-02 · Descuento (P-98) | En la opción, abrir Ajustes y descuentos. Elegir Aplicar descuento, escribir importe y motivo y confirmar. Para una promoción, tocar su enlace. | Tres toques de acción y dos campos para el descuento. Dos toques para una promoción. Cerrar conserva el precio. Volver al precio automático o escribir otro importe sustituye el ajuste. No se cobra ni se borra. |
| F-02 · Taller en web móvil y de escritorio (P-99) | Entrar al taller. En Inicio tocar Cotizar, elegir receta o empezar de cero, ajustar en la opción, comparar y guardar. Tras reiniciar, abrir Mis cotizaciones y retomar la ficha. | Un toque para iniciar desde Inicio. El caso largo añade segunda opción y edición. Guardar no cobra ni borra. Reabrir permite corregir. |
| F-02 · Fotos de referencia (P-100) | En la opción, tocar Adjuntar foto y elegir un archivo. Cambiar foto sustituye la miniatura tras validar. Quitar foto muestra Deshacer. Guardar y retomar la ficha. | Un toque y selección para adjuntar o cambiar. Un toque para quitar y otro para deshacer. El caso largo repite en la segunda opción, guarda y reabre. |
| F-05 · Compartir | Marcar Incluir folio en la revisión de la tarjeta | La versión enviada queda fija. Reintentar la misma operación conserva el folio. |
| F-05 · Web P-101 | Desde Revisar mensaje, elegir fotos, condiciones y folio en Compartir cotización. Copiar, descargar o compartir. Confirmar con Ya la envié. | Cerrar conserva el borrador. La versión confirmada queda en Por responder. Deshacer recupera el borrador. |
| F-05 · Web P-102 | Por responder → Cotización → opción → Ya aceptó o No le interesó. Ver otro ramo mantiene el acuerdo. | Falta apartar o No le interesó. Corregir respuesta devuelve a Por responder. El cambio de ramo se confirma y ofrece deshacer. |
| F-06 · Web P-103 | Ya aceptó → Apartar el pedido → elegir recogida o envío, completar encargo, revisar anticipo y total → confirmar pedido. | Pedido y saldo del ramo acordado. Atrás conserva la aceptación. Desde el pedido se revierte el pago con un contramovimiento. |
| F-08 · Web P-104 | Agenda → fecha o folio → pedido → anotar pago (F-07) → preparar, marcar listo y confirmar recogida o entrega (F-09). | Estado y saldo del mismo pedido. El pago se anula con confirmación y se vuelve a la fecha elegida. |
| F-08 · Web P-128 | Agenda → Pedido de plataforma → Captura manual con receta e importe → Continuar con la entrega → Agendar plataforma con nombre, folio y entrega → Agregar a la agenda. | 8 acciones en recogida. Domicilio añade 5 más y las correcciones que apliquen. Una coincidencia de folio exacto abre el pedido vigente y protege la escritura. [E-094](../evidence/E-094-plataforma-web.md). |
| F-08 · Web P-127 | Agenda → pedido vigente → «Editar entrega» en el panel → cambiar fecha, modo o destino → «Guardar entrega» → mismo folio. | 3 acciones desde el detalle. 9 para domicilio con excepción, 10 al cambiar fecha. Volver conserva el borrador. Guardar cambia entrega e historial; al volver, el foco queda en «Editar entrega». [E-622](../evidence/E-622-editar-entrega-web.md). |
| F-08b · Web P-134 (#656) | Agenda en pared desde 1180 px sin búsqueda/filtro → post-it → menú visible o arrastre a otro día → guardar entrega → Deshacer; o avanzar, cesto/caja y cambiar semana. | Un toque o arrastre para abrir o cambiar entrega; 2–3 por menú/hoja; 1 para cambiar de semana; 2 para avanzar; 1 gesto o 2 por menú para cesto/caja; Deshacer cuesta 1. La lista ancha de #648 sigue entre 851 y 1179 px o con filtro; el PIN o AppLock cierran la hoja y los gestos sin escribir. [E-656](../evidence/E-656-agenda-pared-v118.md). |
| F-10 · Web P-105 | Clientes → buscar → ficha → editar y guardar. Desde el ramo → elegir cliente → guardar y reabrir | Dos toques desde el directorio para editar. Se cancela la elección sin cambiar el ramo. [Evidencia](../evidence/E-533-clientes-web.md) |
| F-11 · Web P-106 | Más → Flores e insumos → añadir o editar → confirmar → cotizar con el costo guardado | Dos toques desde Más hasta el formulario. Salir sin confirmar conserva el precio anterior. [Evidencia](../evidence/E-535-insumos-web.md) |
| F-11 · Web P-107 | Flores e insumos → Pegar desde Excel → revisar filas → revisar cambios → confirmar → lista | Cuatro acciones desde el catálogo, más pegar y elegir tipo. Seguir después conserva la revisión y Deshacer la recupera. [Evidencia](../evidence/E-537-excel-web.md) |
| F-11 · Web P-108 | Más → Administrar ramos → ficha → elegir tamaño → cotizar → guardar como ramo nuevo | Tres toques desde Administrar ramos hasta cotizar un tamaño. Editar cambia la receta futura. Descartar pide confirmación y quitar un tamaño se puede deshacer. [Evidencia](../evidence/E-539-ramos-web.md) |
| F-20 · Web P-109 | Más → Compras → periodo → faltante → pedido o anotar existencias → guardar | Dos toques para marcar desde Más. El recuento se corrige desde En el taller. La preparación y la entrega cambian lo disponible según la regla elegida. [Evidencia](../evidence/E-541-compras-web.md) |
| F-11 / F-20 · Web P-125 | Ficha de insumo → ⋮ → Unir con otra ficha → revisar cambio y confirmar → recibo | La vista previa explica qué ficha queda, qué recetas cambian y cómo se conservan saldos e historial. Deshacer está junto al resultado y en el recibo. Una revisión posterior pide volver a comparar. [E-609](../evidence/E-609-union-presentaciones-v117.md) |
| F-19 · Web P-110 | Más → Ventas por temporada → periodo o fechas → cifras y clasificación | Un toque desde Más para el resumen inicial, dos para un periodo. Sin escritura. [Evidencia](../evidence/E-543-ventas-web.md) |
| F-06 · Web P-111 | Apartar → Ramos y detalles → Otro ramo o Añadir un detalle → confirmar pedido | Dos toques para repetir el ramo. La retirada se puede deshacer. [Evidencia](../evidence/E-545-ramos-detalles-web.md) |
| F-14 · Web P-112 | Más → Fechas y promociones → actualizar calendario → elegir promoción al cotizar | Tres acciones para un día sin envío y seis para una promoción desde Más. [Evidencia](../evidence/E-547-fechas-promociones-web.md) |
| F-10 · Web P-118 | Clientes → ficha → «Club Florece» con 8 de 8 → «Canjear arreglo sorpresa» → elegir día, hora y tarjeta en «Elige la entrega» → «Confirmar canje» | Dos toques desde la ficha con el primer día disponible ya elegido. El jardín vuelve a 0 de 8 y la ficha ofrece «Deshacer canje», que pide confirmar, mientras el regalo no se entregue. El canje y su regalo a $0 se guardan en el taller en una sola escritura; cancelar o borrar el regalo en Pedidos deshace el canje. Sin el permiso de pedidos no aparecen «Canjear» ni «Deshacer canje». [Diferencias](../descartadas.md#566--club-florece) |
| F-21 · Web P-113 | Más → Preferencias → apariencia, sonido o movimiento → activar PIN → bloquear ahora → desbloquear | Un toque desde Más. El bloqueo cubre el taller sin desmontarlo; activar PIN abre la hoja Crear PIN local; «Olvidé mi PIN» pide confirmar, cierra sesión y quita el PIN sin borrar datos del taller solo si el cierre termina bien. [Evidencia](../evidence/E-548-preferencias-web.md) |
| F-21 · Web P-124 | Más → Preferencias → En este dispositivo → Cómo ver insumos y ramos → volver al catálogo o a la receta. | Elegir una vez aplica Agrupadas o Por separado al momento. La elección se conserva al recargar y se revierte con el mismo selector. [Evidencia](../evidence/E-614-vista-presentaciones.md) |
| F-22 · Web P-114 | Más → Reglas y precios → editar anticipo, turnos, zonas y referencias → Guardar reglas; Descartar cambios | Un toque desde Más; el plazo más corto pide confirmación y Descartar cambios también. [Evidencia](../evidence/E-549-reglas-precios-web.md) |
| F-23 · Web P-115 | Pedido → Revisar pago → motivo → Pagos por revisar → Revisar pago | El motivo no toca el pago. Anular pide confirmación y conserva el original; corregir fecha anota un reemplazo atómico. [Evidencia](../evidence/E-550-revisar-pagos-web.md) |
| F-24 · Web P-116 | Más → Ajustes del taller → Activar en pedidos nuevos, o folio de un pedido anterior → Activar para el folio → Ver pedido y elegir foto → Copiar enlace. Quien recibe el enlace escribe el folio en «¿Cómo va tu ramo?» | Dos toques desde Más para encender los pedidos nuevos y seis para un pedido anterior con su foto. Apagar un pedido pide confirmar: el enlace compartido deja de abrir y volver a encender da un enlace nuevo. La consulta pública muestra el folio, la descripción, la etapa, la entrega, la fecha, el turno y la foto elegida. |
| F-25 · Web P-117 | Más → Ajustes del taller → apariencia, acceso, datos del taller y compras; Más → Personas del taller → detalle → aprobar, quitar o devolver | Dos toques desde Más a Ajustes; dos toques a Personas y su detalle. El lote se enciende con #555 y entonces pedirá BORRAR o RECUPERAR; quitar pide confirmación y deja «Sin acceso» 90 días para devolver. [Evidencia](../evidence/E-557-ajustes-personas-web.md) |
| F-26 · Web P-119 | Más → Mi página → Ramos y precios, Vitrina 3D, Fotos de Nosotras, Reseñas o Blog y redes → editar, mostrar u ocultar o guardar → Vista previa local | Dos toques para abrir una sección desde Más; editar un campo y guardar suma dos. Las listas se reaplican si la revisión está obsoleta y el mismo dato escalar pregunta cuál conservar. [Evidencia](../evidence/E-565-mi-pagina-web.md) |
| F-27 · Web P-121 | Ficha del cliente, ramo o insumo → Mover a la papelera → Deshacer; Más → Papelera → filtrar o buscar → Recuperar o Reactivar | Dos toques para mover desde la ficha y uno para deshacer; uno desde Más para abrir. [Evidencia](../evidence/E-555-papelera-web.md) |
| F-05 y F-06 · Web P-122 | En el borrador, «Apartar pedido» («Apartar opción N» con dos opciones) → Apartar. «Volver» o una pestaña de la barra con el borrador abierto. | Un toque del borrador a Apartar en vez de siete: la cotización queda enviada por otro medio, como «Ya la envié», y luego aceptada en la opción a la vista, en dos escrituras en orden como las admite el servidor. Apartar dice «Opción N · ramo · tamaño». «Volver» o una pestaña en Apartar la regresan a borrador mientras no haya pedido, y el formulario se conserva si se aparta otra vez la misma opción. A diferencia de Apartar abierto desde Por responder (P-103), que conserva la aceptación, aquí lo anotado solo queda si se crea el pedido. Sin permiso de pedidos el botón no aparece. Si algo falla, se queda el borrador con un aviso, o la lista abre donde quedó la cotización («Por responder» o «Falta apartar») y lo dice. Salir guarda como «Guardar y salir», avisa «Borrador guardado en Mis cotizaciones» y «Volver» regresa a donde se abrió el borrador. Si lo escrito no se puede guardar, la ventana «No se pudo guardar» ofrece «Seguir editando» o «Salir sin guardar»; un borrador nuevo sin tocar sale sin preguntar. [Ronda](propuestas/apartar-desde-editor/ronda-1.md) |
| F-05 · Por responder | Consultar A y elegir B en la hoja de respuesta | Se acepta B de la versión enviada. La aceptación no aparta ni cobra. |
| F-06 · Apartar | Guardar sobre el pedido aceptado | El folio queda ligado una sola vez al pedido. Anular conserva su historia y no libera el número. |

Antes de activar el recorrido hay que registrar los pasos reales y medir ambos casos. La reversión de un cobro es independiente de la anulación de un folio.

## Pasos por flujo

Cada fila dice la pantalla, la acción, dónde ocurre y qué queda. Debajo de cada flujo van, en este orden:
- lo que viaja de un paso al siguiente;
- cómo se sale o se deshace;
- el estado final.

**F-01 Cotizar desde un ramo.** Empieza en Cotizar › «Desde un ramo». También empieza desde «Cotizar este ramo» en la ficha del ramo y desde «Cotizar» en la ficha de la clienta.

| Pantalla | Acción | Lugar | Queda |
|---|---|---|---|
| Cotizar | Desde un ramo | pantalla | La lista de ramos |
| Desde un ramo | Elegir el ramo | pantalla | El editor |
| Ajustar la cotización | La clienta en «Para: …» y «Ver para enviar» | dato | La tarjeta |
| Lista para enviar | «Compartir» en el pie y, al volver de la app elegida, «Ya aceptó» en el mismo lugar (P-51) | dato | Aceptada, con «Deshacer» y «Apartar pedido» |

- Viaja: el ramo y la clienta.
- Salida: ‹ Atrás en cada paso y, ya enviada, a Cotizar; el borrador se guarda solo y «Descartar» pide confirmar.

**F-02 Ajustar la receta y fijar el precio.** Todo ocurre en el editor, sobre el dato:
- − y + por flor, con la cantidad escrita entre ellos; el − desde un paso quita la flor y el aviso ofrece «Deshacer» 5 s;
- «Cambiar» al tocar el nombre de la flor, en una hoja con las alternativas del ramo primero;
- el precio de la cotización arriba, con «Te cuesta · ganas» debajo, y las tarifas de la regla en chips de un toque con su porcentaje real («Al 100 %», «Al 69 %»);
- «Precios de temporada», un interruptor que solo aparece si algún insumo tiene precio de temporada;
- el motivo, en chips, cuando el precio baja de lo habitual;
- «Mostrador» arriba a la derecha oculta costo, ganancia, tarifas y temporada para enseñar la pantalla a la clienta, y muestra el anticipo para apartar (P-50).

El recorrido de Edge (`test-price-flow.mjs`, P-50) mide 8 toques en el caso usual y 16 en el largo: quitar Eucalipto, de 3 varitas, cuesta tres «−», donde P-03 lo quitaba de un toque.

**F-03 Cotizar un ramo especial.** Empieza en Cotizar › «Ramo especial», o en «Armar uno desde cero» de Por presupuesto (#49, P-09 variante A).

| Pantalla | Acción | Lugar | Queda |
|---|---|---|---|
| Cotizar | Ramo especial | pantalla | Las flores e insumos del catálogo, con un buscador |
| Ramo especial | Buscar y poner la cantidad | dato | Lo elegido sube al entrar o al buscar, nunca bajo el dedo; el pie suma al 100 % |
| Ramo especial | «Seguir» | pantalla | El editor al 100 %, ligado a la regla |
| Ajustar la cotización | La clienta en «Para: …» y «Ver para enviar» | dato | La tarjeta con la lista de flores |

- La app no elige flores ni propone cantidades. Desde Por presupuesto, el pie dice «Quedan $…» o «Te pasas $…» y el monto viaja hasta la cotización guardada.
- La tarjeta lleva lo que la clienta ve en el ramo (flores, surtidos y follaje) con su cantidad, sin precios ni insumos. «Cambiar la lista de flores» la corrige antes de enviar, y al enviar se guarda la lista que vio la clienta (revisión nube #49, B1).
- Salida: ‹ Ramo especial conserva lo elegido; − baja hasta 0 y la flor deja de contar; + la devuelve en su lugar. Nada se guarda antes de «Seguir». Sin foto (#92) ni cargos libres.
- Toques estimados con el código: 15 en el caso usual y 19 en el largo, que suma cambiar el nombre y «Guardar como ramo nuevo». Falta medirlos con el recorrido.

**F-04 Cotizar por presupuesto.** Empieza en Cotizar › «Por presupuesto» (#48, P-09 variante A).

| Pantalla | Acción | Lugar | Queda |
|---|---|---|---|
| Cotizar | Por presupuesto | pantalla | El monto, vacío y con el teclado abierto |
| Por presupuesto | Escribir el monto | dato | Debajo, los ramos que entran, del más cercano al más lejano, con «ganas» y el último precio cobrado |
| Por presupuesto | Elegir el ramo | pantalla | El editor con el monto o el 100 %, lo que sea menor, y «Presupuesto» |
| Por presupuesto | Ninguno entra: elegir uno de los 3 más cercanos | pantalla | El editor al 100 % con «te pasas», que baja al quitar flores |
| Ajustar la cotización | La clienta en «Para: …» y «Ver para enviar» | dato | La tarjeta |

- Entra un ramo, y cada tamaño por separado, si el monto alcanza su precio más bajo de la regla **sin promociones**. Se cobra el monto o el 100 %, lo que sea menor; nunca menos que la regla.
- Viaja: el monto (`budgetCents`) hasta la cotización guardada y a «Hacer otra versión»; el ramo y su tamaño.
- Salida: ‹ Por presupuesto conserva el monto y la lista; − y + se revierten entre sí y quitar una flor ofrece «Deshacer». Nada mueve dinero ni borra.
- Toques estimados con el código: 8 en el caso usual y 10 en el largo. Falta medirlos con el recorrido.

**F-05 Enviar y dar seguimiento.** En la tarjeta, el único botón lleno está en el pie, junto al precio y el anticipo, y es siempre el siguiente paso: «Compartir», «Ya aceptó» y «Apartar pedido»; lo demás vive en «⋮» y sus hojas (P-51). Después se vuelve desde Hoy o desde Pedidos › «Cotizaciones», que las agrupa por lo que esperan: «Falta apartar», «Sin respuesta», «Vencidas» y «Borradores» (#416):
- «Compartir» pasa a «Por responder» al volver de la hoja de compartir. Android no dice si la mandó o cerró la hoja, así que la app tampoco lo afirma. El aviso dice «Quedó por responder.» con «Deshacer» de 5 s. Solo si la hoja no abrió, o si el navegador avisa que se cerró, sigue «Lista para enviar»;
- «Ya la mandé», en «⋮», la anota cuando salió por otro medio, con su sonido; justo después de «No la mandé» pregunta en una hoja y la deja como estaba, sin cambiar su fecha ni su vigencia;
- «No la mandé» la regresa a borrador mientras nadie conteste, sin temporizador: como «Deshacer» del aviso al compartir y, después, en «⋮». Si los precios cambiaron, queda «Por revisar» y el botón es «Ajustar la cotización»;
- «Ya aceptó» y «No le interesó» ofrecen «Deshacer»; la respuesta se guarda al salir, al seguir o al pasar la app a segundo plano;
- «No le interesó», «Compartir otra vez», «Hacer otra versión», «No la mandé» y «Cancelar cotización» viven en «⋮»; cancelar pide confirmar en una hoja (P-51);
- «Hacer otra versión» crea un borrador y es el botón principal cuando ya venció.

El caso usual cuenta 3 toques: «Ver para enviar», la clienta y «Compartir». El largo cuenta 10: además, volver a Cotizar, «Ver todas», filtrar, abrir la cotización, hacer otra versión y regresar. Cuando la clienta contesta, de Cotizar a «Apartar el pedido» son 3.

**F-06 Apartar el pedido.** «Apartar pedido», en la cotización aceptada, abre tres pantallas con una pregunta cada una (#416): el día en un calendario que dice cuántos pedidos hay y apaga los días sin envío; recoge en tienda o a domicilio, y solo entonces turno, calle, referencias, costo y quién recibe; y si ya se recibió el anticipo. «Todavía no» aparta sin pago y sin motivo. Con menos de 48 horas avisa y deja seguir. Regresar conserva lo elegido. Al terminar, «Apartado» dice el día y el turno y ofrece «Mandar comprobante».

El caso usual cuenta 6 toques desde la cotización aceptada: «Apartar pedido», el día, «Continuar» dos veces, «Todavía no» y «Apartar». El largo cuenta 13 a domicilio y con el anticipo recibido: además, «A domicilio», el turno, la zona, los campos de domicilio, la forma de pago y el día en que llegó.

**F-06b Venta en tienda.** Desde Pedidos, se toca «Venta en tienda», se elige el ramo y se toca «Registrar venta pagada y entregada». La pantalla muestra total, pago completo, forma de pago y «Ya entregado». El caso usual cuenta 3 toques con efectivo. El largo cuenta 8 al cambiar la forma y capturar nombre y nota de pago. Se abre el detalle con saldo cero. La venta entregada sale de los pendientes y se puede buscar por folio. Desde el detalle se corrige el estado con motivo y se puede anular el pago con confirmación.

**F-07 Cobrar.** Ocurre dentro del detalle del pedido:
1. «Anotar pago»;
2. «Todo», «Anticipo» o el importe escrito;
3. «Guardar pago».

La forma de pago se propone solo si ya hubo otro pago; en el primero se elige. Al guardar, la hoja se cierra y el saldo actualizado queda en el detalle. El recorrido largo cambia además el día y escribe una nota. Un pago se anula desde «Ver pagos», con «Confirmar anulación».

**F-08 Agenda y detalle.** Pedidos abre en «Por entregar»: primero los atrasados y después un título por día. Las otras dos pestañas son «Cotizaciones» y «Entregados», con los cancelados al final. Un buscador encuentra por clienta, ramo o folio en las tres; el calendario dice cuántos pedidos tiene cada día y enseña los del que se toca; «Por cobrar» suma lo que deben y empieza por lo ya entregado (#416, 5.1). El detalle reúne:
- la foto, el día y la hora, arriba;
- la etapa, una de cuatro (Apartado, Armando, Listo, Entregado), y el paso siguiente en el pie fijo;
- la calle con «Abrir mapa», quién recibe y la clienta, con «Llamar» y «Escribir»;
- el saldo y los pagos, con el costo del envío;
- la receta y las fotos de la clienta, sin abrir nada;
- el historial;
- el comprobante, «Corregir la etapa» y «Cancelar pedido».

**F-08b Agenda de pared F7 (#656).** En la Web v1.18, desde 1180 px y sin búsqueda ni filtro activos, Agenda cambia a la pared de siete días consecutivos desde hoy o el ancla elegida; con el ancla en hoy antepone `Atrasados` con los activos vencidos. Cada post-it muestra clienta, ramo y modalidad, hora, estado con palabra y color, avance, saldo o `Pagado`, y respeta los seis estilos de #651 con su cambio de post-it (en Pizarra, gis). Entre 851 y 1179 px, con búsqueda/filtro/fecha, o en teléfono se conserva la lista v1.18 de #648, y la barra superior es única desde 851 px. Arrastrar un post-it a un día válido o usar «Acciones del pedido» › «Cambiar entrega» reutiliza el mismo escritor `editDelivery`/`Guardar entrega` con reglas, permiso, sesión, revisión exacta y acuse por `opId`; fuera de regla se explica el motivo y se abre «Editar entrega», y «Deshacer» restaura la fecha anterior con nueva entrada de historial y CAS exacto contra otra sesión. «Avanzar» sigue el paso real y con saldo o entrega abre su flujo; el cesto o «Cancelar» abre el flujo existente de Cancelar y la caja o «Archivar» usa la marca reversible de #648 con «Deshacer». Ninguna acción de pared borra ni edita pagos. Cambiar de semana es solo navegación local; el teclado y el menú visible equivalen a todo gesto y el candado de Root o el PIN cierran la hoja y cancelan gestos sin escribir. Cuesta 1 toque o arrastre para abrir/cambiar entrega, 2–3 por menú y hoja, 1 para cambiar de semana, 2 para avanzar y 1 gesto o 2 por menú para cesto/caja; Deshacer suma 1. Al volver a la lista a 1179 sin recargar se conservan fecha, historial, marcas y pagos del mismo almacén. [E-656](../evidence/E-656-agenda-pared-v118.md).

**F-09 Armar, entregar y avisar.** El botón de abajo siempre es el paso siguiente:
1. «Empezar a armar»;
2. «Ya está listo». Cada avance ofrece «Deshacer»;
3. «Entregado» abre su pantalla. Si falta cobrar, pregunta «Ya lo recibí» o «Todavía no» y cómo pagó. Quién lo recibió es opcional. Todo se guarda junto;
4. «Avisarle a …» abre el mensaje para la clienta.

El caso usual desde el detalle son 6 toques y deja el pedido cobrado: armar, listo, entregado, «Ya lo recibí», la forma de pago y «Entregado». Si ya estaba pagado son 4. El largo (10) marca también «Ya salió», quién recibió, la hora y el aviso. Si queda a deber, el pedido sale en «Por cobrar» de Hoy. «Corregir la etapa» arregla una entrega anotada por error, con su motivo.

**F-09b Cancelar un pedido.** «Cancelar pedido» abre una hoja desde la última fila del detalle. Pide qué pasa con el anticipo y «Confirmar cancelación». El pedido sale de «Por entregar» y aparece en «Entregados» › «Cancelados».

**F-10 Clientas.** En Clientas se busca por nombre o teléfono y se abre a quien ya está. Si no está, «Crear «nombre»» con lo buscado, o «Agregar clienta», abre sus datos: nombre, teléfono, por dónde te contacta y una nota. Nada se guarda hasta «Guardar», y salir con algo escrito ofrece guardarlo, descartarlo o seguir. Si el teléfono ya está en otra ficha, la pantalla dice de quién es y su botón pasa a «Usar la ficha de …». Un nombre igual, o un teléfono que sin su «+» es de alguien, avisa y deja guardar. La ficha (#416) tiene «Llamar» y «Escribir»: sin teléfono se apagan y una línea dice por qué, y «Escribir» pregunta si por WhatsApp o por mensaje de texto, salvo que ya se anotó que contacta por WhatsApp. Siguen la nota, el Club Florece en un renglón («3 de 8»), sus pedidos y sus cotizaciones, con qué fue y cuándo. El caso usual son 4 toques (pestaña, ficha, escribir, por dónde), el largo 13 y una clienta nueva, 7 hasta cotizar. «Nueva cotización» lleva a F-01. El renglón del Club (#199, P-28) abre una hoja con la tarjeta de 8 d'tallitos y por qué cada pedido suma o no. Con 8 de 8, «Canjear d'tallito sorpresa» abre la tarjeta siguiente en 0 de 8 y ofrece «Deshacer» mientras el regalo no se entregue; el canje y su regalo se guardan en el taller, y los canjes que el teléfono guardaba antes suben una vez con su regalo. En la ficha web v1.17 (P-118, #566) el renglón es el jardín de 8 sellos; con 8 de 8, «Canjear arreglo sorpresa» abre «Arreglo sorpresa», donde «Elige la entrega» propone el primer día para recoger (de lunes a sábado, con dos días de anticipación, fuera de descansos, días sin envío y temporadas altas) y «Confirmar canje» vuelve a la ficha con el jardín nuevo. «Deshacer canje» pide confirmar y solo aparece en la última tarjeta mientras el regalo no se entregue y no haya cambios por enviar.

**F-11 Catálogo.** Tiene dos vistas, «Ramos» y «Flores e insumos», cada una con su buscador y un solo botón al pie: «Agregar ramo» o «Agregar flor o insumo» (#416). Los ramos van en cuadrícula, con foto vertical, nombre y precio; si sus tamaños cambian el precio, dice «Desde». Las flores e insumos van en renglones, con lo que cuesta cada pieza. Buscar también encuentra lo que ya no se ofrece y, si no hay nada, ofrece «Crear «…»» con lo escrito. Al final de cada lista, «Archivados» o «Ya no se ofrecen» abre una hoja con «Ofrecer». «Cargar desde Excel», al final de Flores e insumos, abre el selector del sistema y llega a una sola pantalla con el plan: cuántas flores e insumos entran, las filas por corregir con su nombre y «Así se van a cargar», con un único botón en el pie («Cargar 11 flores e insumos»). Si se cancela el selector, la misma pantalla ofrece elegir otro archivo, el catálogo completo o pegar las celdas. Al cargar, Catálogo pasa a Flores e insumos con lo nuevo primero y marcado «Nuevo», «Deshacer» arriba y «Agregar» en cada fila que quedó fuera, que abre la ficha con el nombre puesto. La ficha de una flor o un insumo pide nombre, cómo se cuenta, cuántas piezas trae el paquete y su precio; foto, tipo, precio en temporada, ganancia, otros nombres y nota van en «Más detalles». «Guardar» está siempre al pie, dice qué falta y avisa cuántos ramos cambian de precio. La ficha del ramo muestra foto, nombre, precio, receta y tamaños; cada renglón se toca y se cambia en su hoja. Con cambios, el pie dice «Guardar» y la ficha se queda abierta. El ⋮ de cada ficha guarda dejar de ofrecer y borrar, que pide confirmarlo. Al salir de una ficha con cambios, con «‹» o con «atrás» del teléfono, una hoja ofrece «Guardar», «Descartar» y «Seguir editando»; cambiar de pestaña la deja como está. La carga desde Excel a medias pregunta «Descartar la carga» o «Seguir con la carga». Un ramo nuevo sin nada escrito sale sin preguntar. En un teléfono sin cuenta y sin ramos, Ramos dice «Tu catálogo del taller está en tu cuenta», con «Entrar con mi cuenta», que abre Ajustes › Cuenta, y «Empezar uno aquí», que abre un ramo nuevo (P-31).

**F-11b Cotizar desde la ficha del ramo.** «Cotizar este ramo» es el botón fijo al pie de la ficha y abre el editor, que sigue como F-01. Con cambios sin guardar, el pie dice «Guardar» y, al guardar, vuelve «Cotizar este ramo». Sin cambios siguen siendo 3 toques.

**F-12 Precios.** El camino es Ajustes › «Precios» (#416). Es una lista con los nombres de las floristas, «100 %», «80 %» y «75 %», y cada renglón dice en cuánto se vende un ramo de su catálogo y cuánto deja. Tocar uno abre su hoja: nombre, por cuánto se multiplica el costo y el resultado con ese ramo; «Guardar» lo guarda ahí mismo. «Agregar precio» abre la misma hoja; un nombre como «85 %» ofrece el número que le toca. «Quitar precio» deja «Deshacer» en el aviso, y el primero no se quita. Si otro teléfono cambió los precios al mismo tiempo, «Revisar» muestra lo que ella había cambiado y pide «Guardar estos precios» o «Dejar los de ahora». Reemplaza a la regla de precios, a «Calcular porcentaje» y al tutorial de P-39.

**F-13 y F-15 · Descargar APK para Android (v1.17, P-84).** Rama secundaria para validar antes de montar la navegación por taller. No altera los toques ni el final del acceso o de Ayuda.

| Pantalla | Acción | Lugar | Resultado |
|---|---|---|---|
| Bienvenida, tras la nota de invitada, o Más, después de Ayuda | Tocar «Descargar APK para Android» | En el dato | Se anuncia la búsqueda y se bloquean repeticiones. |
| Misma pantalla | Esperar | Junto a la acción | Se solicita el archivo verificado y se informa la versión, o se distingue ausencia de versión y fallo. |
| Misma pantalla | Repetir la descarga o tocar de nuevo tras un error | En el dato | Nueva comprobación. Salir cancela la consulta abierta. |

Un toque habitual, dos con un reintento desde cualquiera de las acciones visibles. No hay pagos, borrados ni cambios de sesión. La instalación corresponde al sistema operativo.

**F-13 · Bienvenida (v1.17, P-85).** El anfitrión de laboratorio aporta los destinos y la política para entrar sin cuenta. De momento la ruta distribuida no usa esta pantalla.

| Pantalla | Acción | Lugar | Resultado |
|---|---|---|---|
| Bienvenida | Iniciar sesión | Acción principal | El anfitrión recibe la intención de abrir el formulario de acceso. |
| Bienvenida | Crear cuenta | Debajo del acceso | Se solicita el formulario de alta. La acción por sí sola no crea una cuenta. |
| Bienvenida | Seguir sin cuenta | Tras las acciones de cuenta, solo cuando se permite | Se solicita el espacio separado de invitada. Si está restringido, la nota indica que el taller requiere iniciar sesión. |
| Bienvenida | Descargar APK para Android | Tras la nota | Búsqueda, resultado y reintento de P-84. |
| Bienvenida abierta desde Ayuda | Volver al taller | Al final | Regreso al taller de origen. |

Un toque por salida de la pantalla inicial. Dos toques si se repite la descarga tras un fallo. Las cuentas, el tutorial y los pasos posteriores a elegir el destino se verifican por separado. Sin borrados ni pagos.

**F-13 y F-13b · Formularios de entrada (v1.17, P-86).** El ensayo empieza en Bienvenida. Las acciones sobre el formulario permanecen en la misma pantalla. La identidad y el permiso corresponden al anfitrión.

| Pantalla | Acción | Lugar | Resultado |
|---|---|---|---|
| Bienvenida | Iniciar sesión | Acción principal | Formulario de acceso. |
| Iniciar sesión | Mostrar u ocultar | Bajo la clave | Cambia la visibilidad en el formulario actual. |
| Iniciar sesión | Entrar | Tras los campos | Un intento y su respuesta en el contexto de origen. |
| Bienvenida | Crear cuenta | Bajo el acceso | Nombre, correo y clave repetida. |
| Crear cuenta | Crear cuenta y pedir acceso | Tras los campos | Se señala una diferencia entre claves o se tramita una solicitud. La solicitud por sí sola no concede acceso. |
| Iniciar sesión | Olvidé mi clave | Bajo la clave | Recuperar acceso solo pide el correo. |
| Recuperar acceso | Ver cómo recuperar | Bajo el campo | El laboratorio explica la simulación. |
| Cualquier formulario | Volver | Al final | Bienvenida sin conservar claves. |

Dos activaciones desde Bienvenida hasta enviar el acceso o el alta. Tres hasta solicitar recuperación. Mostrar y ocultar añade dos activaciones. Se excluye la escritura. El ensayo no borra registros ni mueve dinero.

**F-13 y F-13b · Entrada conectada (P-87).** Activación explícita por taller. La configuración previa sigue seleccionando su ruta habitual.

| Pantalla | Acción | Lugar | Resultado |
|---|---|---|---|
| Arranque | Abrir | Antes de Bienvenida | Se conservan carga, bloqueo, pestaña y sesión de la instalación. |
| Bienvenida | Iniciar sesión y Entrar | Pantalla de acceso | La sesión vincula una cuenta autorizada o explica el fallo. No transfiere trabajo sin decidir. |
| Bienvenida | Crear cuenta y pedir acceso | Pantalla de alta | La solicitud pendiente deja el taller cerrado. Una cuenta ya vinculada sigue el resultado de sesión. |
| Iniciar sesión | Olvidé mi clave y Enviar enlace | Pantalla de recuperación | La respuesta de recuperación no inicia sesión. |
| Bienvenida | Seguir sin cuenta | Acción de invitada si se permite | Espacio local separado. Si se exige cuenta, la marca de primera vez no permite entrar. |
| Formulario | Volver | Al final | Regresa al origen sin guardar la contraseña. |

Desde Bienvenida, sin contar la escritura, un toque de invitada, dos para entrar o solicitar alta y tres para recuperar. Sin pagos ni borrado automático. Cualquier conflicto de trabajo local conserva las protecciones de cuenta.

**F-13 y F-13b Clave y cuenta.** Desde P-30 la app abre directo; la clave existe solo si se activa «Máxima seguridad» en Avisos, y un navegador que ya tenía clave la conserva. Con ella, se entra escribiéndola. «Olvidé mi clave» pide «Borrar lo de este navegador» o «Cancelar». «Cuenta» (antes «Tu cuenta y este teléfono», P-21) vincula la cuenta; lo que falta resolver está en «Guardado». Sin cuenta, arriba elige entre «Iniciar sesión» y «Crear cuenta» (la fila de Ajustes ya dice «Sin cuenta»); crear pide nombre, correo y la contraseña dos veces, y deja la solicitud esperando a una administradora: nadie entra solo con el enlace. Mientras entra o crea cuenta, la pantalla es solo esa tarea: una línea de ayuda, y el aviso que produce el botón va debajo de él. Con cuenta, arriba van su nombre, su rol, lo que puede cambiar y, si es colaboradora, lo que cambia una administradora, y debajo sus renglones: «Guardado», «Cambiar contraseña», «Cambiar de cuenta» y «Cerrar sesión» (lo confirma; lo no enviado queda apartado como en P-13). Una administradora ve «Personas del taller» (P-22): un renglón por persona, primero quien espera, y en su hoja los permisos con «Aprobar» y «Rechazar» o «Guardar permisos» y «Quitar acceso», menos ella misma; la fila «Cuenta» de Ajustes dice cuántas esperan. «Borrar mi cuenta» va al final, en una hoja que dice qué se pierde y pide la contraseña; la última administradora no puede borrarse ni quitarse. Si entra otra cuenta y el teléfono tiene algo sin enviar, el formulario se pliega y aparece la decisión (P-13): «Volver a la cuenta anterior», que pide su contraseña ahí mismo, o «Dejar pendiente y entrar», que lo deja aparte en el teléfono; «Entrar con otro correo» la cierra sin cambiar nada. En un teléfono sin cuenta con algo hecho sin cuenta, la ayuda lo nombra («En este teléfono, sin cuenta: 1 clienta.») y entrar abre una hoja con «Llevarlo a mi cuenta» (P-43: clientas, cotizaciones, pedidos, pagos y fotos pasan como el teléfono nuevo; los precios no, y la hoja lo dice), «Seguir sin cuenta» y «Borrar de este teléfono y entrar» (P-40). Lo apartado queda en «Sigue solo en este teléfono», con cuánto espera y el correo oculto. «Entrar con esa cuenta» pide su contraseña, y también su correo si el teléfono se vinculó antes de esta versión y no lo guardó. Con eso se envía o, tras confirmarlo, se borra. Si otra cuenta está dentro con trabajo propio sin enviar, la decisión ofrece «Seguir en la cuenta que usas ahora» en lugar de volver. Lo que una restauración le quitó a una cuenta se aparta con ella y solo se ve cuando entra su dueña (D-056), sin «Borrar …» hasta que el teléfono lea su cuenta (m3); si su fila solo trae eso, dice «Entrar y verlo» y «Borrar sin verlo», porque no hay nada que enviar; lo que el servidor ya había rechazado vuelve a «por revisar» (D-055). Si el dispositivo apartado fue revocado, la cuenta entra como un dispositivo nuevo, lo apartado se borra al terminar el cambio y se le dice (D-054); si el cambio no termina, no se borra nada.

**F-13 Primer uso (P-32, #137).** La primera vez en un teléfono sin cuenta, la app abre en la bienvenida; se vuelve a ver desde Ajustes › Ayuda. La clave sigue existiendo solo con «Máxima seguridad» (P-30).

| Pantalla | Acción | Lugar | Queda |
|---|---|---|---|
| Bienvenida | «Entrar con mi cuenta» | pantalla | «Entra con tu cuenta», con correo y contraseña |
| Entra con tu cuenta | Correo, contraseña (con «Ver») y «Entrar»; si no la recuerda, «Olvidé mi contraseña» y «Enviarme el enlace», en su hoja | dato | La cuenta vinculada y Cotizar con un solo aviso, «Empieza aquí» |
| Cotizar | «Desde un ramo», junto al aviso | pantalla | La lista de ramos, la primera acción real; el aviso se va |

- Toques: usual 5; largo 7, con «Olvidé mi contraseña» y «Enviarme el enlace» antes de entrar. Contados en el recorrido de Edge `scripts/test-first-run.mjs`.
- Viaja: el correo y la contraseña de su cuenta.
- Salida: «Cancelar» cierra el formulario; «Usar sin cuenta, solo en este teléfono» entra sin cuenta (P-31); «Entendido» quita el aviso.
- Estado final: dentro de la app, en Cotizar.

**F-14 Fechas fuertes.** Un solo interruptor en Ajustes › «Avisos»: «Avisarme antes de fechas fuertes», una semana antes de cada una (#416). Encendido, debajo aparece «Tus fechas», con cuántas avisan; apagado no se ve nada más. La lista va de la más cercana a la más lejana; tocar una abre su hoja con nombre, día y «Avisarme de esta fecha», y «Agregar fecha» abre la misma hoja vacía. Solo las que ella agregó tienen «Quitar fecha», con «Deshacer» en el aviso mientras haya lugar para devolverla. Las de México no se quitan: se les apaga el aviso, y si les cambió el nombre o el día, «Volver a …» los devuelve. El recordatorio abre Precios con la promoción ya escrita, sin guardarla.

**F-01 · Inicio Cotizar (v1.17, P-91).** En laboratorio, el marco abre Cotizar. Desde cero y Por presupuesto solicitan su pantalla en un toque. Un toque en un ramo pide el editor para el primer tamaño aplicable. Para elegir por flor, dos toques abren la lista y eligen una familia en una hoja. El tercero solicita la receta. La búsqueda limita las tarjetas en la misma pantalla. Favorito solicita un cambio reversible en el propio ramo. Hoy, Mis cotizaciones y Por responder abren sus vistas. En escritorio, el resumen lateral también permite abrir una ficha. La nube solicita el detalle del guardado. La vista no borra ni cobra. La ruta actual de Hoy se conserva hasta completar el recorrido.

**F-15 y acceso a F-01 · Navegación del taller (v1.17, P-90).** La selección sigue el destino confirmado por el anfitrión.

| Pantalla | Acción | Lugar | Resultado |
|---|---|---|---|
| Taller | Tocar una pestaña o arrastrar la selección a otra | Pie móvil o cabecera ancha | Una petición de Cotizar, Agenda, Clientes o Más. Cancelar conserva la selección. |
| Taller | Tocar la marca | Cabecera | Se solicita Cotizar. |
| Taller | Tocar la campana o la cuenta | Cabecera | Se solicita Avisos o Mi cuenta según corresponda. |
| Más | Tocar una fila o descargar | Sobre el dato | Se ejecuta la acción de P-89. |

Caso habitual, un toque o arrastre. Caso largo desde otra pestaña, Más y una fila en dos toques. No modifica pedidos, cobros ni datos. La confirmación de cambios pendientes corresponde al anfitrión.

**F-15 · Más (v1.17, P-89).** El menú se comprueba por separado antes de activar las pestañas de la instalación.

| Pantalla | Acción | Lugar | Resultado |
|---|---|---|---|
| Más | Elegir una fila | Sobre la fila | La navegación recibe una solicitud para el destino elegido. |
| Más | Consultar Mi página sin permiso de catálogo | Sobre la fila | Se pide la explicación de permisos sin abrir la administración. |
| Más | Ver Personas del taller | Solo para administración | Se solicita la gestión de acceso. El contador nunca aparece a otra persona. |
| Más | Elegir Papelera | Solo cuando hay tipos recuperables | Se solicita la lista sin restaurar ni borrar nada. |
| Más | Descargar APK para Android | Tras Ayuda y recorrido | Se consulta la versión de producción mediante P-84. |

Caso habitual desde Más, un toque en la fila. Caso largo de descarga, un toque y otro para volver a intentar. Ninguna fila aplica cambios de dinero o borrado. La confirmación y la reversión pertenecen al destino.

**F-15 Reglas, Avisos y Ayuda.** Son renglones de Ajustes que llevan a su pantalla. «Reglas de cotización» guarda la vigencia y el anticipo con «Guardar», y al salir a medias pregunta. «Avisos» reúne los avisos de pedidos y de fechas, vibración, sonidos, «Reducir movimiento» y «Máxima seguridad» (P-30, apagada por defecto), que abre una hoja corta: activarla pide una clave nueva dos veces; quitarla, la actual. En el teléfono confirma con huella o PIN. Ningún cambio toca los datos. Ayuda deja volver a ver la bienvenida, dice dónde vive lo que guarda y revisa que todo guarde bien; el detalle técnico solo sale si esa revisión falla.

**F-16 Recuperar lo que no se guardó.** Un pedido que la cuenta no tomó, porque se borró o cambió su cotización o por otro rechazo, sigue completo en el teléfono, y su anticipo sale en «Pagos por revisar» para anotarlo en el nuevo. Se recupera desde Pedidos, con «Recuperar en una cotización», o se descarta con «Sí, descartar». En Ajustes › Cuenta › «Guardado», cada ficha tiene un solo aviso. Se quita con «Quitar aviso». «Borrar …» toma su lugar solo cuando la cuenta nunca tuvo ese registro, no le queda otro aviso ni cambio por enviar y nada más lo usa, como una cotización que nombra a esa clienta; entonces se borra de este teléfono. Las dos dejan «Deshacer» hasta salir de Guardado. Precios y reglas nunca se borran. Si la cuenta volvió a una copia anterior, «Se perdió al restaurar tu cuenta» lista lo que solo quedó en este teléfono, cada registro con lo que ella escribe en la app y solo tiene esa copia, para recapturarlo: de un pedido, también la tarjeta, el teléfono de quien recibe, las referencias, la zona, quién recoge y la receta; de una cotización, su estado, tamaño, receta, si usa precios de temporada, el precio, el monto de la clienta cuando vino «Por presupuesto» y el texto para la clienta; de un ramo, su receta con las opciones de cada línea; de un insumo, su precio, sus unidades y los nombres de «También le dicen»; de un pago, su nota; de un ajuste, lo que cambió. Lo que esta versión no deja escribir y lo que la app llena sola no se muestra. Su acción dice «Borrar …» con su nombre y «Solo está en este teléfono.», porque borra la única copia. Si la cuenta tiene ese registro en otra versión, la fila dice dónde compararla (un ajuste, en Precios, Reglas de cotización, Envíos, «Ajustes › Envíos › Zonas y costos» o Ajustes, según lo que cambió; con turnos, fechas sin envío o zonas, también los muestra) y su acción es «Quitar la copia de …», que borra solo la versión de este teléfono. Mientras el teléfono no haya leído la cuenta completa tras restaurar, la fila de lo que no tiene dice «Falta revisar si tu cuenta lo tiene: conéctate y toca «Guardar todo ahora».», sin acción; sin cuenta o con la contraseña vencida, dice «… escribe tu correo y contraseña y toca «Entrar con mi cuenta».». Las dos dejan «Deshacer» hasta salir de Guardado ([P-18](11-galeria.md), #262). Un pedido que ya no existe muestra un aviso y «Volver».

**F-17 Guardar como ramo nuevo.** Está en «⋮» de la tarjeta lista para enviar y, en el editor del borrador, solo en «⋮» con permiso de catálogo; nunca como acción visible dentro de la receta. Lleva la receta ajustada al Catálogo. Cuesta 3 toques: «⋮», «Guardar como ramo nuevo», que abre una hoja con el nombre ya escrito, y «Guardar» (P-51).

**F-18 Turnos, días sin envío y zonas.** P-11, [#95](https://github.com/IgnacioBarEsp/maca-cotizador/issues/95), B′ con las rondas 2 y 2b. Desde #416 tiene su renglón en Ajustes, «Envíos», y dentro, «Zonas y costos». La semana va primero y cada día nombra sus turnos o dice «Sin envío». Un día se cambia solo en su hoja: un interruptor por turno, «Agregar turno» y «Copiar a otros días», que deja los días elegidos iguales al de origen y nombra antes del toque lo que cada uno deja de tener. La hoja del turno cambia nombre y horas. Si hay pedidos apartados, las horas nuevas crean un turno nuevo y esos pedidos conservan las que se les prometieron; si una fila anterior de ese turno ya tenía esas horas, vuelve ella en lugar de crear otra. «Apagar turno» siempre se puede; «Quitar turno» solo aparece si ningún pedido lo usa. Las fechas sin envío, los turnos y las zonas se quitan con «Deshacer» en el aviso. Si el otro teléfono cambió el mismo turno o la misma zona, queda una pregunta bajo su fila: «Conservar la otra» o «Usar la mía». Cuesta 5 toques en el caso usual y 15 en el largo, contados en el código.

**F-19 Ver resultados de temporada.** [#66](https://github.com/IgnacioBarEsp/maca-cotizador/issues/66), ronda 2 (variante C2, `SeasonResultsScreen`). Desde #416 se entra por Ajustes › «Resultados de temporada»: es una consulta de pocas veces al año y no va en el camino de los pedidos. Abre en la última temporada que empezó. Arriba se elige San Valentín, Día de las Madres u «Otras fechas», que abre una hoja con sus dos días y «Ver resultados». Debajo: «Vendido», con el importe y cuántos pedidos; «Pedidos», con «Además, $X en N por apartar» y un renglón por estado; y «Cotizaciones aceptadas», con «19 de 31 enviadas» (el porcentaje solo desde 10 enviadas). «Vendido» cuenta desde Apartados; la temporada se mide por la fecha de entrega. Con 0 pedidos dice «Sin pedidos en estas fechas» y ofrece «Cotizar un ramo». Cuesta 2 toques y 6 en el caso largo con «Otras fechas». No hay tiempo de cotizar: D-052 canceló el cronometraje. Cada renglón de estado abre la lista de sus pedidos, y cada pedido, su ficha ([prototipo](propuestas/prototipo-resultados-66.html), [ronda 1](propuestas/resultados-66-ronda1.md)).

**F-22 Reglas y precios.** [#549](https://github.com/IgnacioBarEsp/maca-cotizador/issues/549), P-114. Desde Más, «Reglas y precios» abre la pantalla web v1.17 con «Cómo sale el precio», un ramo del taller como ejemplo, «Cómo comprar», los campos de reglas, «Precios de referencia» y «Días antes de borrar los datos de entrega». Turnos y zonas son filas con su id: quitar, renombrar o agregar se guarda como operaciones de fila; un turno con pedidos se apaga conservando horas y días. Editar anticipo, días, turnos, zonas, hora límite, liquidación, referencias o plazo actualiza el ejemplo; «Probar con 2.6, 1.8 y 1.75» llena las filas sin guardar y «Guardar reglas» guarda sobre la revisión leída. «Descartar cambios» pide confirmación y devuelve los campos a la revisión leída; «Volver» con cambios sin guardar también pregunta. Un plazo más corto pide confirmar diciendo de cuánto a cuánto; subirlo no. Cuesta 1 toque para abrir y 1 para guardar; el caso largo suma descartar y confirmar (2 · 4, contado en código). Editan una administradora o una colaboradora con el permiso «Editar catálogo, precios y reglas»; sin permiso, solo lectura con la causa escrita.

**F-23 Pagos por revisar.** Desde el detalle del pedido se marca un pago con un motivo; el motivo y su resultado viven en el pedido y el pago no se modifica. En «Pagos por revisar» se elige el pago para confirmarlo, corregir la fecha o anularlo. «Anular pago» pide confirmación con el saldo resultante y conserva el original en el historial; corregir la fecha anota un solo pago nuevo que sustituye al original; confirmar lo saca de la lista. En v1.18 la bandeja toma la caja verde con clip y el vacío dibujado «Todo cuadra» con su explicación, sin cambiar permisos, idempotencia ni el «Deshacer» de 8 s. Cuesta 3 toques en el caso usual y 5 en el largo, contados en el código ([P-115](11-galeria.md), [#550](https://github.com/IgnacioBarEsp/maca-cotizador/issues/550), [evidencia](../evidence/E-550-revisar-pagos-web.md)).

**F-24 Seguimiento público de pedidos.** [#560](https://github.com/IgnacioBarEsp/maca-cotizador/issues/560), P-116, con la presentación v1.18 (P-134). En Más › «Ajustes del taller», la sección «Seguimiento de pedidos» enciende el seguimiento para los pedidos nuevos o para uno anterior por su folio. El pedido muestra «Seguimiento · Activo» con la foto que verá el cliente, «Ver como cliente» y «Copiar enlace». El enlace lleva el código en el fragmento (`#acceso=`) y nunca se registra en logs, trazas ni URL de servidor. La landing enlaza a `/seguimiento` y redirige en la misma pestaña al `/seguimiento` del taller (`PAGINA_API`) sin token ni query; si no hay enlace guardado, la página indica que necesita folio y enlace enviado por el taller, con retorno a Cómo pedir y WhatsApp. Quien lo recibe escribe el folio en «¿Cómo va tu ramo?» y ve la etapa, la entrega, la fecha, el turno y la foto —solo si el pedido está activo, el opt-in sigue vigente y la fuente está autorizada—, sin dinero ni datos de nadie. Apagar un pedido pide confirmar. Volver a encender da un código nuevo, así que el enlace anterior deja de abrir. La consulta caduca con el plazo de Reglas y precios.

**F-25 Ajustes del taller y Personas.** P-117, [#557](https://github.com/IgnacioBarEsp/maca-cotizador/issues/557). Más abre «Ajustes del taller» en una pantalla y «Personas del taller» en otra, solo para administración.

| Pantalla | Acción | Lugar | Queda |
|---|---|---|---|
| Ajustes del taller | Elegir «Apariencia», «Permitir entrar sin cuenta», «Descontar flores e insumos» o abrir una lista | Pantalla | La preferencia local o el modo guardado con su versión |
| Ajustes del taller | Se enciende con #555: «Borrar todos los ramos», «Borrar todas las flores e insumos» o «Borrar todos los clientes» y escribir BORRAR | Hoja | Hoy la sección está apagada. Con #555, los activos pasarán a la Papelera por lote con el mismo `binnedAt117` y `binBatch117` y «Recuperar lista anterior» los devolverá mientras sigan allí |
| Personas del taller | Abrir una persona y elegir «Aprobar acceso», «Guardar permisos», «Quitar acceso» o «Devolver acceso» | Pantalla | La persona cambia de grupo o permisos; quitar conserva la fila en «Sin acceso» 90 días y la confirmación lo dice |

- Viaja: cuando #555 encienda «Borrar todos», el lote del último de cada lista se guardará solo en este teléfono; las personas se leen del servidor.
- Salida: «← Volver» regresa a Más; «Cancelar» cierra la confirmación sin mover la lista ni quitar el acceso; un rechazo o una cuenta ya decidida recargan la lista.
- Estado final: Ajustes y Personas al día, con la última administradora protegida.

**F-09c Mis pedidos, archivo y Papelera única (#648).** Más › «Mis pedidos» abre Entregados, Archivados y Cancelados con la foto, el sello, el total y la resta; la búsqueda por clienta, ramo o folio aparece cuando hay más de tres filas. En Entregados, «Archivar» saca el pedido de la Agenda con una marca lateral atómica; en Archivados, «Sacar» lo devuelve y excluye del rearchivo automático únicamente la entrega efectiva (`deliveredAt`), no el día programado, conservando la exclusión si se vuelve a archivar; en Cancelados, «Reactivar» solo aparece a administración y confirma nombrando crédito o reembolso. Mandar a la Papelera escribe la marca lateral reversible y ofrece «Deshacer»; los pedidos cancelados nuevos viven en Mis pedidos y los cancelados anteriores sin marca siguen recuperables en Más › «Papelera». La Papelera única lista pedidos y cotizaciones desde su marca lateral junto con clientas, ramos e insumos, con filtros, búsqueda y recuperación administrativa. Dos toques para entrar y archivar o sacar; cinco en el caso largo con búsqueda, confirmación y Deshacer, contado en código. [P-134](11-galeria.md).

**F-27 Papelera.** [#555](https://github.com/IgnacioBarEsp/maca-cotizador/issues/555), P-121. En la ficha de un cliente, un ramo o un insumo, «Mover a la papelera» abre la hoja con el foco en «Conservar ficha» (o «Conservar ramo», «Conservar insumo»), el enlace rojo «Mover a la papelera» y la nota «Se conservan pedidos, pagos y cotizaciones. Puedes recuperar este cliente en Más → Papelera.» («este ramo», «este insumo»). En un insumo, la hoja nombra los ramos activos que lo usan como propio, hasta tres: «5 ramos quedan por revisar: Luna, Sol, Mar y 2 más.». A quien no es administradora le dice «Puedes deshacerlo durante 15 minutos. Después, solo una administradora puede recuperarlo.». Mover escribe `binnedAt117` sobre la revisión leída; el registro sale de las listas activas y de los selectores y el aviso «En Más → Papelera.» ofrece «Deshacer»; pasados 15 minutos, una no administradora lee «Pasaron 15 minutos. Pide a una administradora que lo recupere.». Más › «Papelera» lista lo que está en la papelera y los pedidos cancelados, con los filtros Todo, Clientes, Pedidos, Ramos e Insumos y la búsqueda «Nombre o folio». Solo una administradora recupera (con aviso de duplicado activo) o reactiva un pedido cancelado mientras conserve sus datos de entrega. «Reactivar» abre «Reactivar pedido D3-0007»: «Vuelve a Agenda el 1 de diciembre como «Confirmado», con su turno, aunque la fecha ya haya pasado.»; con reembolso, «Al cancelar se devolvió el dinero. Reactivar anota $300.00 como devuelto y el pedido vuelve a «Falta anticipo»: se cobrará el anticipo otra vez.», y escribe la reversa de cada pago que aún contaba; con crédito, «Al cancelar quedó un crédito a favor. Reactivar no cambia los pagos: el saldo se ve en el pedido.». Sus botones son «Conservar cancelado» y «Reactivar». Cuesta 2 toques mover y 1 deshacer; abrir la papelera es 1 toque desde Más (3 · 5, contado en código).

## Acciones que borran o mueven dinero

Una acción entra aquí si su etiqueta empieza con uno de los verbos de `GUARDED_VERBS`, en `product/app/src/flows/contract.ts`: Borrar, Quitar, Eliminar, Anular, Descartar, Restaurar, Salir sin guardar, Cancelar pedido, Cancelar cotización, Liquidar, Pagó todo, Guardar pago, Guardar venta, Confirmar pedido, Olvidé mi clave, Canjear, Desactivar y Ocultar. Una acción con otro verbo se agrega a esa lista en el mismo change.

El registro declara 147. #657 añade en gestos la apertura del detalle/cobro para «Confirmar pedido», la hoja existente con confirmación para «Cancelar pedido», la vuelta con «Añadir a Favoritos» para «Quitar de Favoritos» y la confirmación + «Deshacer» de «Mover a la papelera» para «Eliminar» en Cotizaciones; en filas compartidas declara «Mover a la papelera» con hoja reversible y «Quitar de Favoritos» con vuelta a «Añadir a Favoritos»; en Inicio añade «Cancelar pedido» con confirmación en la hoja existente, «Eliminar» y «Mover a la papelera» con confirmación + «Deshacer», y «Quitar de Favoritos» con vuelta a «Añadir a Favoritos». #651 exige confirmación en línea para «Vaciar» y «Borrar definitivo» y mantiene la selección recuperable durante el aviso con «Deshacer». P-134 añade «Ocultar al cotizar» con «Deshacer» en Administrar ramos (sizes118), y las acciones de F13/F14 conservan su vuelta atrás: el conteo de «En el taller» se deshace con las cantidades previas, la marca de compra y el modo de descuento se deshacen mientras sigan siendo el último cambio, y la foto de una ficha conserva el borrador si falla. Los «Ocultar» de contraseñas, presentaciones y Mi página vuelven con el mismo botón. #647 añade «Mover a la papelera» en Mis cotizaciones con confirmación y «Deshacer» de 15 minutos para el mismo dispositivo, recuperable en la única Papelera de Más. #648 añade «Reactivar» de Mis pedidos y la confirmación con folio, y retira el antiguo «Liquidar · …» de la comanda. P-132 pide confirmar el descarte del borrador y ofrece «Deshacer» tras el acuse. P-118 permite deshacer el último canje de Club mientras cumpla las condiciones del regalo. P-131 permite deshacer la retirada del retrato y pide confirmar antes de descartar cambios de la ficha. P-130 permite descartar un aviso personal con «Deshacer». En P-127, quitar un intento de edición rechazado pide confirmación y conserva el borrador. En P-116, apagar el seguimiento en Ajustes o en el pedido pide confirmación porque el enlace deja de abrir. En P-126, borrar la propia cuenta exige confirmación y contraseña. Quitar la foto de perfil modifica el borrador hasta Guardar. En P-125, «Retirar» ofrece Deshacer, «Restaurar» repone la presentación y «Unir fichas» deja un recibo reversible. En P-122, «Salir sin guardar» del borrador que no se pudo guardar pide confirmación. En P-121, «Mover a la papelera» ofrece «Deshacer» en el aviso y «Reactivar» un pedido cancelado pide confirmación. En P-119 de Mi página se puede deshacer la retirada de una reseña o publicación con «Deshacer»; «Quitar foto» de Mi página solo cambia el borrador sin guardar hasta «Guardar cambios». En P-112 se puede deshacer la retirada de una fecha propia, un día sin envío y una fecha fuerte o promoción. En P-113, «Borrar dígito» se puede volver a escribir y quitar el PIN pide confirmación. En P-114, «Descartar cambios» pide confirmación, «Quitar turno» y «Quitar zona» ofrecen «Deshacer» en el aviso y «Liquidar antes de entregar» se vuelve a apagar con el mismo interruptor sin cobrar nada. En P-117, «Borrar todos los ramos», «Borrar todas las flores e insumos», «Borrar todos los clientes» (se encienden con #555), «Borrar» y «Quitar acceso» piden confirmación; el borrado por lote se recuperará mientras siga en la Papelera y quitar conserva «Sin acceso» 90 días para devolver. En P-111, al quitar un ramo adicional o un detalle se ofrece deshacer. En P-108, «Descartar» y «Descartar cambios» requieren confirmación. «Quitar» una línea permite deshacer. En P-107, «Descartar carga» pide confirmación y permite recuperar las filas pendientes con «Deshacer». En P-104 se puede quitar el filtro de fecha o borrar la búsqueda sin guardar. En #645, «Borrar búsqueda» de Clientes v1.18 solo limpia el buscador y devuelve el foco al campo. La anulación desde el pedido, la cancelación y «Anular pago» en «Revisar pago» piden confirmación. «Anular ahora» y «Descartar» del aviso de pago diferido confirman lo ya elegido o borran solo la intención guardada. Liquidar deja el movimiento disponible para anularlo. La recuperación de cuenta de P-86 abre un formulario y permite volver. La acción del mismo nombre en el bloqueo local mantiene la confirmación de borrado.

| Vuelta atrás | Cuántas | Ejemplos |
|---|---|---|
| Confirmar en su lugar | 67 | «Borrar domicilios (días)» de Reglas y precios al acortar el plazo, y «Quitar bloqueo con PIN»/«Quitar PIN» de Ajustes v1.18 (P-134, #651), «Descartar» al salir de la ficha (P-131), «Quitar intento fallido y revisar entrega» (P-127), «Desactivar seguimiento» y su nombre accesible en Ajustes y en el pedido (P-116), «Borrar mi cuenta» de P-126 y en Sin acceso, «Salir sin guardar» del borrador (P-122), «Reactivar» un pedido cancelado de la Papelera y su nombre accesible (P-121), «Anular pago», «Anular ahora» y «Descartar» del aviso de pago diferido (#550), «Cancelar pedido» de la pared F7 (#656) y en el detalle, «Borrar ramo», «Descartar» al salir de una ficha, «Descartar captura», «Descartar cambios» de Reglas y precios (P-114), «Borrar mi cuenta» y «Quitar acceso» (P-21, P-22), «Borrar todos los ramos», «Borrar todas las flores e insumos», «Borrar todos los clientes» (se encienden con #555), «Borrar» y «Quitar acceso» (P-117), «Borrar de este teléfono y entrar» (P-40), «Quitarla también», «Quitarlos también» y «Quitarla» de la pregunta entre teléfonos (#572); y las dos muestras destructivas de la vitrina del sistema base, que abren `ConfirmSheet` (P-45); «Confirmar pedido» del gesto de Agenda en pendiente de anticipo abre el detalle/cobro existente y «Cancelar pedido» del gesto de Agenda abre la hoja existente con confirmación (#657); en Inicio, «Cancelar pedido» abre el detalle exacto con la hoja existente de confirmación (#657) |
| «Deshacer» | 50 | «Borrar definitivo» y «Borrar definitivo…» de la Papelera única (#651, #648), «Ocultar al cotizar» en Administrar ramos (P-134), «Mover a la papelera» de Mis cotizaciones (F5, #647) y de Inicio con su confirmación (#657), «Eliminar» de Inicio que abre la misma confirmación y «Deshacer» (#657), «Descartar borrador» y «Descartar» en su confirmación (P-132), «Canjear arreglo sorpresa» de Club (P-118), «Quitar foto» de la ficha (P-131), «Descartar» un aviso en la bandeja (P-130), «Retirar» y su nombre accesible, «Restaurar» y «Unir fichas» (P-125), «Mover a la papelera» en la hoja, la ficha del cliente, la del ramo, la del insumo y el gesto/menú de filas compartidas (P-121, #657), Quitar una reseña o publicación de Mi página (P-119), quitar una fecha, día sin envío, periodo u oferta (P-112), quitar un ramo adicional o detalle de la reserva (P-111), retirar la opción, la foto o una línea del borrador de ensayo (P-93), «Quitar» una foto de referencia (P-26), «Quitar precio», «Quitar fecha», «Quitar aviso», «Borrar …» y «Quitar la copia de …» de Guardado, «Quitar turno» y «Quitar zona» (F-18 y P-114), «Quitar» de una fecha sin envío (F-18), «Quitar» una presentación nueva en ficha (P-123), y «Canjear d'tallito sorpresa» del Club Florece (P-28); «Eliminar» del menú de gestos de Cotizaciones usa la confirmación y el «Deshacer» de «Mover a la papelera» (#657) |
| Sin guardar hasta otra acción | 12 | «Quitar foto» de Cuenta (P-126) y «Quitar foto» del borrador de Mi página (P-119). «Olvidé mi clave» en el formulario de acceso de P-86. Los «Quitar» de la ficha del ramo, la × «Borrar búsqueda» del buscador del sistema base (P-45) y «Borrar búsqueda» de Clientes v1.18 (#645), que solo limpia el buscador |
| Inversa a la vista | 18 | «Quitar de Favoritos» de la tarjeta al cotizar y en Inicio vuelve con el mismo menú, corazón o «Añadir a Favoritos» (#657); los «Ocultar» de contraseña, presentaciones y Mi página vuelven con el mismo botón; − y +, también el selector − y + del sistema base (P-45), cuyo − en la receta del editor quita la flor con «Deshacer» en el aviso (P-50); «Deshacer la carga»; «Quitar la clave» de «Máxima seguridad» (P-30), que se vuelve a activar; «Guardar pago», que se anula; «Registrar venta», que se anula en el detalle, «Confirmar pedido» (P-103), con «Deshacer pago» en el pedido, y «Liquidar antes de entregar» de Reglas y precios (P-114), que se vuelve a apagar con el mismo interruptor |
| **Sin vuelta atrás** | 0 | — |

De las cuatro que quedaban sin vuelta atrás para [#141](https://github.com/IgnacioBarEsp/maca-cotizador/issues/141), tres tienen «Deshacer» desde P-07 ([#256](https://github.com/IgnacioBarEsp/maca-cotizador/issues/256)): «Quitar fecha», «Quitar aviso» y «Descartar cambios» de Precios. La cuarta, «Restaurar fechas de México», ya no existe: cada fecha de México se apaga con su interruptor. «Borrar …» de Tu cuenta es nueva en P-07 y nace con «Deshacer».

## Auditoría histórica del 9 de diciembre

Fuente: el recorrido de la fase A de alma v2 (#127), hecho en la mañana del 9 de diciembre. Repetido esa noche, dio los mismos toques.

| Flujo | Toques | Pantallas | Callejón | Dos caminos | Acción lejos de su dato | Sin vuelta atrás |
|---|---|---|---|---|---|---|
| F-01 y F-05 | 10 · 11 | 4 | — | «Compartir» y «Ya la envié» llevan las dos a «enviada» | En la tarjeta, la acción principal es «Compartir» y no el siguiente paso; el Atrás de la tarjeta cambia de destino al enviar | — |
| F-02 | 10 | 1 | — | — | Los precios de la florista viven dentro de «Precios de temporada · No»; para quitar una flor hay que bajar al final | — |
| F-06 | 6 | 2 | — | — | La fecha llega con el día de hoy y se confirma en dos toques | — |
| F-06b | 7 + 4 | 4 | La venta queda abierta y en la agenda | Usa el asistente de Apartar | — | — |
| F-07 | 3 · 6 | 1 | — | — | La hoja se cierra al guardar y muestra el saldo actualizado en el detalle | — |
| F-08 y F-09 | 2 · 5 y 6 · 10 | 2 | — | — | El pie conserva su posición y la entrega con saldo pregunta en su pantalla si ya pagó | — |
| F-09b | 3 · 5 | 2 | — | — | — | — |
| F-10 | 4 · 15 | 2 | Una ficha a medias se queda como duplicada | — | — | — |
| F-11 | 8 · 21 | 4 | — | — | Cargar el Excel son tres pasos para una decisión, y el resultado no se ve | — |
| F-12 y F-14 | 3 · 5 | 3 | — | Fechas especiales rompe la familia de Ajustes | — | «Quitar fecha», «Restaurar fechas de México» y «Descartar cambios» |
| F-13, F-13b, F-15, F-16, F-17 | 1 a 5 | 1 a 3 | — | — | — | «Quitar aviso» |

Además, en toda la cadena de la cotización al pedido, el mismo ramo cambia de dibujo de una pantalla a otra y los nombres no coinciden.

### Los 5 flujos que más cuestan

Orden: primero los que dejan a la florista perdida o con un dato mal, y luego por toques.

1. **F-08 y F-09, el detalle del pedido.** P-01 lleva la hora, quién recoge y el estado arriba y fija la acción siguiente. Lo cruzan F-06, F-06b, F-07, F-09 y F-09b.
2. **F-07, cobrar.** P-01 cierra la hoja tras guardar y deja el nuevo saldo junto a la ficha.
3. **F-06b, venta en tienda.** La auditoría midió 7 toques más 4 para cerrar. P-02 cierra la venta en 3 toques con efectivo desde Pedidos.
4. **F-06, apartar.** La auditoría encontró que se podía confirmar con el día de hoy precargado. P-02 conserva 6 toques para el caso usual y exige escribir la fecha.
5. **F-02, el precio.** Los precios de la florista se esconden en una fila con otro nombre, y quitar una flor obliga a bajar hasta el final. P-03 deja los precios de la regla a la vista bajo el precio final y «Quitar» en cada línea, con 6 toques en el caso usual y 15 en el largo.

Los siguientes por toques eran F-11 (21) y F-10 (15). P-04 (#245) lleva F-11 a 3 · 9: la carga es una pantalla con una decisión y el resultado se ve marcado en el catálogo. P-05 (#250) lleva F-10 a 4 · 13 y ya no deja una ficha a medias: buscar encuentra o crea, y la ficha nace solo con «Guardar clienta». P-06 (#253) lleva F-01 a 9 y F-05 a 3 · 10: el botón de la tarjeta es siempre el siguiente paso y nada afirma un envío que el teléfono no puede confirmar. P-07 (#256) lleva F-14 a 4 toques y da «Deshacer» a tres de las cuatro acciones de F-12, F-14 y F-16 que no tenían vuelta atrás; la cuarta, «Restaurar fechas de México», desaparece.

**Por dónde empezar el rediseño:** por el detalle del pedido (1 y 2). Tres de los cinco flujos pasan por esa pantalla, y la venta completa la cruza tres veces. Ya tiene su prueba en frío fallida en #204 (E-037). Se rediseña por delegación, con su número en la [galería](11-galeria.md) para que Ignacio lo cambie cuando quiera (#127, #141, #227).

**F-04 · Por presupuesto (v1.17, P-92).** Desde Cotizar, un toque abre el panel con Volver. Escribir un monto o elegir un atajo actualiza el resultado en el mismo lugar. El tercer toque en la ruta rápida solicita la receta de un tamaño o el inicio libre con ese presupuesto. Si ninguno cabe, se ve lo que falta para alcanzar el mínimo y el editor recibe el precio ordinario. Cuando faltan costos se ofrece ir a insumos. Volver regresa al catálogo. Sin borrado, cobro ni escritura. Laboratorio hasta conectar el editor.

**F-02 · Editor de cotización (v1.17, P-93).** Desde Cotizar se elige un ramo o se parte de un presupuesto. Dentro del borrador, tocar + junto a una línea cambia una cantidad. Tocar una referencia sigue su precio. Escribirlo lo fija y un toque recupera el automático. La segunda opción se elige aparte y puede retirarse. La foto es privada hasta una acción explícita. Al pie, Apartar pedido y Revisar mensaje abren recorridos distintos. Dos toques desde catálogo para entrar y sumar, cuatro desde presupuesto con atajo. En el ensayo el anfitrión recibe cada operación, incluido el retiro. Al conectar datos, retirar una línea, opción o foto exige deshacer. Ningún control cobra ni confirma un guardado en el ensayo.

### P-123 · Elegir la presentación del insumo en la receta

| Paso | Pantalla | Acción y lugar | Resultado |
| --- | --- | --- | --- |
| F-02 / F-11 | Receta de cotización o de ramo | Abrir «Añadir insumo» en la receta. | Aparece la hoja existente. |
| F-02 / F-11 | Resultados de insumos | Tocar la fila para expandir debajo o añadir su única presentación con costo. | Conserva búsqueda. |
| F-02 / F-11 | Fila expandida | Tocar presentación por nombre y costo. | Vuelve a la receta con el nombre y el costo por unidad. |
| F-02 / F-11 | Receta | Quitar el renglón junto al dato y pulsar Deshacer si corresponde. | Recupera la referencia completa. |

Un toque desde la búsqueda con una presentación, dos con varias. Cerrar no edita la receta. La elección A y la comparación están en [E-606](../evidence/E-606-eleccion-presentaciones-web.md).

**F-23 · Entrada desde Más (#605).** Más → «Pagos por revisar» → bandeja P-115. Volver regresa a Más. Caso largo: la fila abre el pedido y deja disponible el regreso. Sin permiso de pedidos, explica el permiso al abrir. La revisión conserva confirmación y Deshacer de P-115. Previsto un toque desde Más y tres para revisar una fila; se verificará en la app.

### F-08 · Venta en mostrador P-129

Cotización propia en borrador → ⋮ → Venta en mostrador → elegir método si cambia Efectivo → confirmar entrega inmediata o recogida posterior → abrir el pedido en Agenda. Tres acciones hasta confirmar, cuatro con otro método. Deshacer está junto al resultado, restituye cotización e inventario y vuelve al menú. [E-624](../evidence/E-624-venta-mostrador-v117.md).

**F-13b · Mi cuenta y Ayuda (#562).** Más o cabecera → Mi cuenta → Editar perfil o Mis permisos. Cerrar sesión confirma pendientes. Borrar mi cuenta confirma contraseña. Más o Preferencias → Ayuda y recorrido → tema o recorrido. Volver regresa al origen. Los cambios del perfil se guardan al confirmar y se descartan al cerrar la hoja.

**F-31 · Avisos del taller (#96).** Campana → Avisos → elegir una fila para abrir el pedido, la cotización, Pagos por revisar, Fechas o Personas. Un toque abre la bandeja y otro abre el dato. Descartar actúa en la fila. «Recuperar avisos descartados» repone avisos vigentes. Volver mantiene el destino desde el que se abrió la campana.


### F-10 · Retrato privado y Contactar en ficha (#636)

Clientes → Ficha → Editar ficha muestra iniciales o retrato. Añadir, Cambiar, Quitar y Deshacer actúan en el retrato. Guardar confirma la edición. Contactar abre la hoja de canales y elegir un canal válido abre su destino explícito. Cuatro toques para editar y guardar sin teclear, seis para elegir, previsualizar y guardar una foto, cuatro para contactar. Con el selector cerrado, el foco vuelve a la acción de foto. Salir con cambios abre el control existente de edición pendiente. Quitar guarda una recuperación que vuelve a la ficha y enfoca Deshacer.

### F-02 · F-05 · Descartar borrador desde Opciones de cotización (#635)

Desde el borrador, ⋮ abre Opciones de cotización. Descartar borrador abre la confirmación en hoja. Volver retorna al ⋮. Descartar devuelve a Mis cotizaciones tras acuse y ofrece Deshacer. Tres toques desde borrador, cuatro desde Mis cotizaciones y uno para recuperar. El resultado de Deshacer conserva el folio y devuelve foco a la ficha. La variante mantiene la posición y el rótulo de Deshacer. El aviso va al foco y permanece disponible mientras se actúe en él o hasta que se cierre, para quitar el límite inaccesible de siete segundos del HTML.

### F-10 · Reunir y separar fichas (#629)

| Paso | Pantalla | Acción y lugar | Resultado |
| --- | --- | --- | --- |
| 1 | Clientes | Abrir la sugerencia de duplicado en su fila. | Comparar fichas con principal, notas, folios y sellos. |
| 2 | Comparar fichas | «Reunir fichas» o «Mantener separadas», al pie de la comparación. | Ficha principal o listas separadas. Deshacer se enfoca tras el acuse. |
| 3 | Ficha | Abrir «Fichas reunidas» y pulsar «Separar fichas» en el recibo. | Hoja de confirmación con historial y sellos que conserva cada ficha. |
| 4 | Hoja | Confirmar separación o volver. | Historias de origen con recuperación tras acuse, o regreso al control que abrió la hoja. |

Dos toques desde Clientes para decidir. Cuatro desde la ficha ya reunida para separar. La operación se confirma en su sitio, incluso al reintentar. [E-629](../evidence/E-629-reunir-separar-fichas-v117.md).

### P-134 · F13 · Catálogo, cubetas, conteo y Compras en el taller v1.18 (#649)

| Paso | Pantalla | Acción y lugar | Resultado |
| --- | --- | --- | --- |
| 1 | Más → Flores e insumos | Buscar, filtrar por tipo o «Por revisar» y leer la cubeta de existencias de cada flor/follaje. | Lista agrupada por tipo, «Costo por revisar» en oro y cubeta vacía/poca/llena u oro si falta para pedidos. |
| 2 | Ficha de flor o insumo | Ajustar dibujo, color, temporada, sinónimos, nota o foto y confirmar. | El borrador se conserva si la foto falla o el guardado se rechaza; al guardar se actualiza el costo revisado. |
| 3 | Compras → En el taller | Ajustar con −, número o + y tocar «Guardar n cambios». | Un solo Change541 atómico; «Deshacer» repone las cantidades previas; las presentaciones siguen en pausa (#615). |
| 4 | Compras | Marcar un faltante o cambiar el modo de descuento; usar «Deshacer». | La marca no toca existencias; el modo vuelve al anterior si sigue siendo el último cambio. |

Toques: caso usual 4 (abrir Flores e insumos, buscar, abrir ficha y guardar) y 6 en el largo con filtro y conteo; Compras mantiene 2 · 6. La cubeta se recalcula con las existencias y demanda reales; el conteo agrupa «Para tus pedidos» y «Lo demás». Reversión: «Deshacer» del conteo, la marca y el modo; el rechazo, el espacio o la desconexión conservan lo previo y el borrador. Pruebas dirigidas en `sizes118.test.ts`, `materials117.test.ts` y Workerd `sizes118.test.ts`; recorrido Edge y capturas ficticias quedan como evidencia manual de cierre.

### P-134 · F14 · Administrar ramos, tamaños ocultos y foto compartida (#649)

| Paso | Pantalla | Acción y lugar | Resultado |
| --- | --- | --- | --- |
| 1 | Administrar ramos | Buscar, abrir «Por flor» y cambiar Todos/Favoritos/Por revisar. | Tarjetas con la misma foto con cinta kraft, conteo de tamaños visibles y ocultos, precio mínimo o «Costo por revisar». |
| 2 | Ficha del ramo | Elegir un tamaño dibujado y revisar la receta en libreta. | Precio, costo y ganancia del tamaño; aviso si está oculto y no se ofrece al cotizar. |
| 3 | Editar ramo | Renombrar o «+ Tamaño» en la misma tarjeta, ocultar/poner a la venta y quitar con Deshacer. | `sizes118` cambia solo la visibilidad; nunca deja cero tamaños visibles; receta, etiqueta y multiplier se conservan; «Deshacer» revierte. |
| 4 | Editar ramo → Añadir flores e insumos | Tocar una flor o insumo (o una opción de color) varias veces, corregir con −/+ y tocar «Listo». | Cada toque suma uno; el panel sigue abierto hasta «Listo», resalta lo añadido y devuelve el foco al disparador. |

Toques: caso usual 3 (abrir, elegir tamaño, cotizar) y largo 9 con editar, ocultar, deshacer y guardar. La foto privada se comparte mediante la pieza `BouquetPhotoV118`; un error de foto conserva el borrador. La base `id: null` se oculta con el centinela `{kind:'base'}` del contrato único `sizes118`, y el Worker recupera el contrato si un escritor v1.17 omite la clave. Evidencia dirigida: `sizes118.test.ts` (app y Workerd), `bouquets117.test.ts` y `npm --prefix product/app run typecheck`.
