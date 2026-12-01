# CAPÍTULO V. DESARROLLO DEL SISTEMA

> **Corte documental del 1 de diciembre de 2026.** Las claves D-0xx remiten a las decisiones vigentes; E-0xx, a las evidencias del proyecto; y los nombres de capacidades, a las especificaciones OpenSpec. Las personas de MACA se identifican por su rol. No se reproducen precios, costos, recetas, fotografías del catálogo real ni datos de clientes.

Las [referencias del capítulo V](referencias.md#referencias-del-capítulo-v) reúnen las fuentes consultadas. Las [decisiones del proyecto](../03-decisions.md) y el [índice de evidencias](../evidence/README.md) permiten consultar las claves citadas en el capítulo. En el caso de E-020 se indica el commit de referencia, ya que la evidencia procede de la rama de #121.

## Introducción

En este capítulo se describen los requisitos, la arquitectura, el modelo de datos, el diseño de la experiencia y la implementación del sistema para la gestión de cotizaciones y pedidos de MACA D'tallitos. El desarrollo se organizó de forma incremental: primero se definieron el modelo y los criterios de aceptación; después se construyeron la base y el catálogo; luego se revisaron la experiencia y el cotizador; y finalmente se incorporaron la carga completa del catálogo, los pedidos, las correcciones de deuda, el nuevo orden de la aplicación y la entrega continua de versiones de prueba (D-043; E-011–E-019).

La exposición distingue tres estados. **Verificado** significa que existe una prueba automatizada o manual registrada en el entorno que se precisa, ya sea local o de aseguramiento de calidad (QA). **Parcial** indica que solo una parte del alcance o de las plataformas cuenta con evidencia. **Pendiente** señala que no existe evidencia de implementación o de validación al corte. En consecuencia, una especificación aprobada no se presenta como una función terminada, una prueba en QA no se confunde con un despliegue en las cuentas de MACA y un *change* archivado no equivale a un piloto realizado (E-011; spec `product-orders`).

También se delimitan dos clases de datos reales. El catálogo y las recetas reales se cargaron en una cuenta de QA, sin publicar su contenido, conforme a D-048. Los datos personales reales no se cargaron: su incorporación continúa condicionada a la confirmación de los plazos de retención por parte de MACA (D-019, D-039 y D-048; E-016). La sesión de validación con MACA, el despliegue en sus cuentas y el piloto se describen únicamente como actividades previstas.

## 5.1 Requisitos del sistema

Los requisitos se formularon a partir del proceso observado y se expresaron como resultados observables, sin elegir inicialmente una tecnología. Para hacerlos verificables se definieron 60 criterios de aceptación distribuidos en nueve grupos, con al menos un criterio para cada historia HU-01 a HU-18. Cada criterio exige una prueba automatizada o una prueba manual con fecha, entorno y resultado; su sola redacción no demuestra cumplimiento (E-011; `docs/residencia/11-acceptance-criteria.md`).

### 5.1.1 Catálogo, cotización y clientes

**Catálogo y recetas.** Se requiere administrar flores, insumos, adicionales y ramos, buscarlos por nombre o sinónimo y conservar cantidades, unidades, alternativas y variantes de tamaño. El precio unitario se deriva de la unidad de compra; un cambio de precio repercute en los modelos relacionados; y un elemento utilizado en una receta se desactiva en lugar de eliminarse cuando su borrado afectaría el historial. Estos comportamientos se trazan a CA-CAT-01–07 (D-027 y D-044; E-012).

**Cálculo y cotización.** La cotización debe calcular el costo y las referencias configuradas, mientras que el precio final permanece bajo decisión de la titular o de la socia. Las líneas conservan una instantánea de los valores utilizados; un borrador puede actualizarlos sin borrar el precio negociado; y una cotización enviada queda congelada. La salida compartida excluye costos, referencias, márgenes, notas internas y demás información que no esté destinada al cliente (D-012, D-013, D-022 y D-044; specs `product-quoting` y `product-orders`; E-013 y E-015).

El motor se validó con cinco casos privados y reprodujo al centavo el costo y las referencias de todos ellos. Un sexto caso, tratado como diagnóstico, calculó correctamente el costo cuando la hoja de origen contenía una referencia equivocada. El resultado acredita la correspondencia aritmética en esos casos, no una reducción del tiempo de cotización ni la ausencia de errores en cualquier entrada futura (D-030; E-013).

**Clientes.** La ficha mínima comprende nombre, teléfono normalizado, canal y notas breves, además del historial de cotizaciones y pedidos. Una cotización enviada requiere ficha de cliente. El pedido de mostrador admite una venta sin ficha cuando se registra por el recorrido previsto para ese caso. La búsqueda por nombre o teléfono y la presentación del historial ya cuentan con pruebas; la fusión, el borrado a petición y la anonimización con dos dispositivos permanecen dentro del trabajo de calidad y privacidad, no del alcance demostrado por el cotizador (D-013 y D-014; specs `product-quoting` y `product-orders`; E-015 y E-017).

**Formas de cotizar aún abiertas.** El recorrido desde un ramo está implementado. La selección por presupuesto y el ramo especial continúan señalados como «Muy pronto», sin conducir a una edición accidental del catálogo. Las imágenes de referencia del cliente y las opciones múltiples agrupadas en un mismo mensaje tampoco deben darse por concluidas con base en las evidencias disponibles (CA-COT-05, CA-COT-07, CA-COT-09 y CA-NOT-02; spec `product-experience`; E-015).

### 5.1.2 Pedidos, pagos y seguimiento

El alcance aprobado contempla convertir una cotización aceptada en pedido sin recapturar su receta ni su precio, registrar una venta de mostrador en una sola secuencia lógica y asignar un folio incluso sin conexión. El pedido conserva fecha, turno, modalidad, entrega, estados y autoría. La conversión, el folio y la intención local se comprometen de manera idempotente; el Worker verifica la instantánea heredada y evita que una cotización produzca más de un pedido, incluso después de un borrado lógico (D-016–D-018 y D-035; spec `product-orders`; E-017).

Los pagos son informativos: registran importe, forma, fecha efectiva, fecha de captura y autoría, pero no procesan cobros, reembolsos ni conciliaciones. Son registros de solo anexión; una corrección se representa mediante una reversa única. El saldo se deriva del total menos los pagos y no se almacena. Dos pagos capturados sin conexión se conservan aunque produzcan sobrepago, caso que se muestra sin truncar el saldo a cero (D-014 y D-035; spec `product-orders`; E-017).

El seguimiento incluye siete estados del dominio, correcciones con motivo, evidencia de entrega sin fotografías ni firmas y cancelación con resultado registrado. El comprobante comparte una proyección pública con folio, estado, entrega y resumen de pagos; texto, vista previa e imagen se originan en la misma proyección para impedir que salgan campos internos o personales no seleccionados (D-016 y D-028; spec `product-orders`; E-017).

Para el primer piloto técnico se implementaron la agenda Hoy/Mañana y avisos locales genéricos. La semana completa, los pedidos de plataforma, el resumen ampliado de insumos, las reglas operativas completas, el resumen diario ampliado y la paridad de alertas web quedaron explícitamente diferidos y requieren aprobación, responsable y fecha antes de presentarse como alcance del piloto (spec `product-orders`, requisito «Pilot boundary»; E-017).

**Tabla 5.1.** Requisitos funcionales y estado de la evidencia al 1 de diciembre de 2026.

| Módulo | Requisito y criterios relacionados | Estado y límite de la evidencia |
|---|---|---|
| Catálogo | Administración, búsqueda, recetas, variantes y actualización de modelos; CA-CAT-01–06 | **Verificado** en pruebas locales, navegador y recorridos de QA con datos ficticios (E-012, E-014 y E-015) |
| Importación | Normalización del listado, duplicados, filas inválidas y paquete completo; CA-CAT-07 | **Verificado** con paquetes ficticios y con el paquete real en QA; la carga en las cuentas definitivas sigue pendiente (E-016; CA-CAL-16) |
| Cotización desde un ramo | Ajuste sin alterar el modelo, precio final, temporada, instantánea y congelamiento; CA-COT-01–04, 06 y 08 | **Verificado** en el alcance de E-013, E-015 y E-018; no comprende todas las formas de cotizar |
| Presupuesto, ramo especial e imagen de referencia | Selección por presupuesto, creación especial y hasta tres referencias; CA-COT-05, 07 y 09 | **Pendiente**; los caminos no disponibles se muestran como «Muy pronto» (spec `product-experience`; E-015) |
| Clientes | Ficha, búsqueda e historial; CA-COT-10 | **Parcial**: ficha básica e historial verificados (E-015 y E-017). La lista y la ficha de 134-A tienen diseño aprobado y programación pendiente. La fusión y la anonimización con dos dispositivos siguen pendientes (CA-CAL-10) |
| Precios y descuentos | Configuración de referencias e importes derivados | **Parcial**: la lista E1 se programó y se verificó en Edge en la rama de #121. Quedan la integración, las comprobaciones físicas y la programación de G1 (E-020 en la rama de #121) |
| Cotización compartida | Salida pública y función de compartir; CA-NOT-01 y 03 | **Verificado** con centinelas, PNG y hoja de compartir en Android; CA-NOT-02, opciones múltiples, pendiente (E-015 y E-017) |
| Pedido propio y mostrador | Conversión, venta, folio y prevención de duplicados; CA-PED-01–03 | **Verificado** en pruebas de protocolo, Edge y Galaxy S21; las carreras de conversión y reversa se probaron en D1 local; en QA se comprobó la restauración del servicio, con el cotejo remoto de invariantes pendiente (E-017) |
| Pedidos de plataforma | Captura manual sin cotización; CA-PED-04 | **Pendiente para después del piloto**, con aprobación de alcance e identidad de la referencia externa (spec `product-orders`) |
| Estados, entrega y cancelación | Transiciones, correcciones, evidencia y resultado; CA-PED-05, 08–10 | **Verificado** en el alcance del bloque; cada entrega sucesiva conserva su autoría y fecha (spec `product-orders`; E-017) |
| Pagos y saldo | Anexión, reversa, concurrencia y sobrepago; CA-PED-06–08 | **Verificado** en dominio y Worker; el recorrido físico cubrió saldo y liquidación, no sobrepago; la revisión física bidireccional completa continúa abierta (E-017) |
| Comprobante | Proyección pública, actualización de estado y nueva compartición; CA-NOT-04–05 | **Verificado** en Edge y S21 con datos ficticios; el envío al destino se canceló antes de elegir un chat (E-017) |
| Agenda y avisos | Hoy/Mañana, búsqueda y avisos genéricos; CA-SEG-01 y 03 | **Parcial**: el alcance de piloto está probado; Semana, resúmenes ampliados y paridad web están diferidos (E-017) |
| Reglas y datos derivados | Reglas completas, resumen de insumos, resumen diario y reportes; CA-SEG-02, 04–05 y CA-CAL-11 | **Pendiente** o diferido después del piloto, según la especificación (spec `product-orders`; E-017) |

Fuente: elaboración propia a partir de los requisitos, los criterios de aceptación y las evidencias E-011–E-019.

### 5.1.3 Requisitos no funcionales

Los requisitos no funcionales comprenden exactitud, operación local, sincronización, seguridad, accesibilidad, compatibilidad, recuperación y verificabilidad. La Tabla 5.2 no presenta una certificación global: cada fila conserva el entorno y los límites de su prueba (D-020, D-021 y D-033–D-036; E-009).

**Tabla 5.2.** Requisitos no funcionales y verificación al corte.

| Dimensión | Criterio | Evidencia disponible | Estado y pendiente principal |
|---|---|---|---|
| Exactitud | CA-COT-03 | Cinco coincidencias al centavo y un diagnóstico correcto, sin publicar montos (E-013) | **Verificado** para los casos definidos; se repite al modificar el motor |
| Operación sin conexión | CA-CAL-01 y 03 | Cotización y pedidos conservados localmente; dos pedidos creados sin red se sincronizaron con folios canónicos (E-015 y E-017) | **Verificado** en los recorridos descritos; no cubre todos los dispositivos ni escenarios |
| Propagación entre equipos | CA-CAL-02 | Cotización sincronizada en ambos sentidos y pedidos recibidos en QA; se conservaron las mediciones de cada recorrido (E-015 y E-017) | **Parcial**: falta completar el seguimiento físico bidireccional del bloque de pedidos |
| Persistencia web | CA-CAL-01 y 03 | Edge y Chrome recuperaron el borrador y su aviso tras cerrar y reabrir sin red (E-018) | **Parcial**: no hubo reserva contra desalojo; el desalojo real y la web sin conexión en iPhone siguen abiertos |
| Cifrado y bloqueo | CA-CAL-04–05 | SQLCipher, almacén web cifrado y bloqueo probados en sus entornos; la suite móvil llegó a 10/10 (E-012 y E-015) | **Verificado** en los adaptadores y equipos probados; no equivale a una auditoría de producción |
| Identidad y autorización | CA-CAL-06 | Cuenta fuera de lista observada antes de autorizarla y token vencido rechazado sin cambios en 13 tablas (E-015 y E-018) | **Parcial**: el token auténtico de otro proyecto permanece en SKIP |
| Autoría y fechas | CA-CAL-07 | Registros con autora y fechas de captura y efectivas; entregas sucesivas de solo anexión (spec `product-orders`; E-017) | **Verificado** en el alcance implementado |
| Experiencia accesible | Criterios `product-experience` | Controles con nombre y mínimo de 48 px en auditorías de E-014, E-017 y E-019; foco y contraste corregidos | **Parcial**: TalkBack completo y los controles nativos de movimiento de #127 siguen pendientes |
| Respaldo y restauración | CA-CAL-08 | Exportación e importación en D1 local con coincidencia por hash; *rollback* de Worker probado en local y QA (E-015 y E-017) | **Parcial**: falta el ensayo con dos dispositivos y las cuentas definitivas |
| Exportación del negocio | CA-CAL-09 | Requisito definido en el ADR y el modelo | **Pendiente** de evidencia específica al corte |
| Retención y borrado | CA-CAL-10 | Reglas y plazos propuestos documentados (D-019, D-029 y D-044) | **Pendiente** de confirmación, anonimización y prueba con dos dispositivos |
| Integración continua | CA-CAL-13 | Tipos y pruebas por paquete; entrega a QA y Releases privadas con compuertas (spec `release-pipeline`; E-017 y E-019) | **Verificado** para los flujos y artefactos publicados; la ausencia de secretos produce SKIP, no PASS |
| Producción y carga real | CA-CAL-15–16 | Existe QA y el catálogo real llegó a una cuenta de prueba (E-016) | **Pendiente** en las cuentas de MACA, con restauración previa y *rollback* documentado |
| Validación con las usuarias | CA-SES-01–02, CA-CAP-01–02 y CA-ENT-01 | Protocolo y guion preparados (D-043 y D-049) | **Pendiente**: sesión, capacitación, medición posterior y demostración autónoma |

Fuente: elaboración propia a partir de los criterios de aceptación, ADR-001, las decisiones D-019–D-021 y D-033–D-041, y las evidencias E-009 y E-012–E-019.

## 5.2 Arquitectura del sistema

La arquitectura de producción se aprobó mediante ADR-001 el 3 de octubre de 2026. Se seleccionó una base TypeScript con Expo SDK 57 para Android, iPhone y web. Android se distribuye mediante APK; la aplicación nativa de iPhone depende de la cuenta Apple de la empresa; y la web se sirve desde el mismo Worker que expone la API. Esta decisión busca compartir el dominio y el protocolo sin presentar como equivalentes las capacidades de todas las plataformas (D-002, D-032 y D-041; E-009).

En el dispositivo móvil se utiliza SQLite con SQLCipher; en la web, IndexedDB con campos y metadatos cifrados mediante una clave derivada de una frase de acceso. Ambos almacenes se integran detrás de la interfaz `RecordStore` y conservan la cola de operaciones junto con los datos. El bloqueo de pantalla, la caducidad de credenciales y la revocación forman parte del límite de seguridad; una frase olvidada en la web implica borrar la copia local y volver a vincular, con pérdida de lo que no se hubiera sincronizado (D-020 y D-033; E-009 y E-012).

El servidor se compone de un Cloudflare Worker, D1 para registros y metadatos y Workers KV para imágenes y objetos previstos por el diseño de respaldo. Firebase Authentication interviene únicamente al comprobar la identidad durante la vinculación. Después, el Worker valida la lista permitida y emite una credencial por instalación, con revocación y caducidad; no se delega en Firebase la autorización de cada operación de negocio (D-034; ADR-001, secciones 5.3 y 5.4).

La sincronización realiza primero el envío y después la descarga incremental. La información editable se fusiona por campo; cotizaciones y pedidos se protegen por revisión; los pagos se anexan; y los borrados se propagan como marcas que impiden revivir registros. Las operaciones se aplican en lotes atómicos con un presupuesto de sentencias D1. En primer plano se consulta el servidor cada 12 segundos, además de sincronizar al arrancar, regresar a la aplicación o recuperar la conexión (D-010 y D-035; E-009).

**Figura 5.1.** Arquitectura lógica del sistema.

Diagrama pendiente de maquetación. La sección 5.2 describe sus componentes y sus límites.

Fuente: [ADR-001](../08-architecture-decision.md) y [E-009](../evidence/E-009-production-architecture-spikes.md).

La evidencia de arquitectura procede de *micro-spikes*, no de un despliegue definitivo. En ellos se probaron la atomicidad, la convergencia, el almacenamiento cifrado y la sincronización con servicios y dispositivos de prueba. Posteriormente, E-015 y E-017 verificaron el producto en QA; E-018 cerró el negativo con un token vencido; y la alineación de los APK se comprobó en los artefactos de Releases. Permanecen abiertos, entre otros, el token auténtico de otro proyecto, la web sin conexión en iPhone, el desalojo real del navegador, la fusión y anonimización con dos dispositivos y la restauración en las cuentas definitivas (D-041; E-009, E-015 y E-017–E-019).

La entrega continua agregó una frontera operativa separada: los cambios de producto en `main` despliegan QA y comprueban salud y página; si las sondas fallan, se intenta restaurar la versión anterior. Las Releases de Android se construyen como versiones privadas de vista previa: el flujo verifica versión, arquitectura, alineación y firma, y adjunta el APK con su SHA-256; la coincidencia de esa suma se comprueba al descargar y ensayar la Release. La falta de secretos mantiene el trabajo correspondiente en SKIP con los nombres de las variables, nunca con sus valores (spec `release-pipeline`; tareas 6–8 del *change* archivado `add-release-pipeline`).

## 5.3 Modelo de datos

El modelo organiza el producto en siete entidades. En el servidor, los registros se conservan en la tabla genérica del protocolo, con entidad, identificador, revisión, operación, secuencia y campos JSON. El dispositivo y el Worker aplican el diccionario: el primero antes de incorporar una operación a la cola y el segundo sobre el registro resultante. Las tablas auxiliares garantizan idempotencia, folios, reserva de conversión, reversa única y aliases de clientes (D-044; `docs/residencia/10-data-model.md`, secciones 1–3).

**Tabla 5.3.** Entidades principales, reglas y estado de implementación.

| Entidad | Finalidad y regla esencial | Sincronización | Estado al corte |
|---|---|---|---|
| `setting` | Conserva referencias configurables, reglas de cotización, entrega y retención | Fusión por campo; registro único sembrado | Implementado; Ajustes separa precios, reglas y preferencias locales sin cambiar esta entidad (E-012 y E-019) |
| `material` | Representa flores, insumos y adicionales con unidad y precio de compra | Fusión por campo; desactivación cuando está en uso | Implementado y cargado en QA; el contenido real no se reproduce (E-012 y E-016) |
| `model` | Representa un ramo, receta, variantes y fotografía opcional | Fusión por campo | Implementado; paquete completo validado y cargado en QA (E-014 y E-016) |
| `client` | Ficha mínima e historial de cotizaciones y pedidos | Fusión por campo; aliases para fusión | Ficha e historial implementados; fusión y anonimización física pendientes (E-015 y E-017; CA-CAL-10) |
| `quote` | Conserva líneas, precios utilizados, cliente, estado y salida pública | Protegida por revisión; congelada al enviarse | Implementada desde un ramo y para mostrador; otras entradas siguen abiertas (E-015 y E-017) |
| `order` | Conserva pedido, folio, entrega, estados, historial e instantánea heredada | Protegida por revisión; reserva única por cotización | Implementada en el alcance de piloto; plataforma y funciones ampliadas diferidas (spec `product-orders`; E-017) |
| `payment` | Registra pagos informativos y reversas | Solo anexión; no edición ni borrado | Implementado con saldo derivado y tratamiento explícito de sobrepago (spec `product-orders`; E-017) |

Fuente: elaboración propia a partir del modelo de datos, las especificaciones `product-quoting` y `product-orders`, y E-012–E-019.

**Figura 5.2.** Modelo conceptual de datos.

Diagrama pendiente de maquetación. La Tabla 5.3 recoge las entidades y reglas que lo sustentan.

Fuente: [Modelo de datos](../10-data-model.md) y especificación de pedidos.

El dinero se representa como enteros en centavos; cantidades y factores, como texto decimal; y los cálculos, con aritmética racional exacta. El redondeo se realiza al centavo en los totales definidos. Las referencias separan las líneas sujetas a factor de las que conservan su propio importe, y la cotización mantiene una instantánea para que cambios posteriores del catálogo no alteren una propuesta enviada (D-012, D-027 y D-044; E-013).

Los estados de la cotización son borrador, enviada, aceptada, rechazada y cancelada. La etiqueta «vencida» se deriva de la fecha. El pedido emplea siete estados y conserva su historial con autor, instante y motivo de corrección. Las entregas sucesivas se registran sin sustituir los eventos anteriores, mientras que los pagos se corrigen únicamente mediante reversas (D-017 y D-044; specs `product-quoting` y `product-orders`).

El saldo no se guarda: se calcula como total menos la suma de pagos. La agenda, el historial del cliente, el último precio cobrado y los avisos de precios desactualizados también se derivan de los registros. El resumen ampliado de insumos y los reportes de temporada están definidos como datos derivados, pero su presentación forma parte del trabajo posterior al piloto o pendiente, no de las funciones verificadas en E-017 (modelo de datos, sección 7; spec `product-orders`).

La retención distingue la eliminación de datos personales de la conservación de folios, fechas, importes, recetas, origen y estado. Los plazos para clientes sin compras, destinatarios, receptores e imágenes de cotizaciones continúan como propuestas editables pendientes de confirmación. Por ello, el catálogo real cargado en QA no se interpreta como autorización para incorporar clientes, destinatarios o pedidos reales (D-019, D-029, D-039 y D-048; E-016).

## 5.4 Diseño de la experiencia

El diseño se orientó a las actividades compartidas por la titular y la socia, quienes atienden mensajes, cotizan, producen y coordinan entregas desde la tienda y desde casa. La persona de tienda recibe efectivo y entrega recolecciones, pero no utiliza el sistema; las usuarias registran esas acciones con su fecha efectiva. Las protopersonas y los recorridos se elaboraron por rol, sin incorporar datos personales, y sirvieron para revisar que las pantallas respondieran a problemas observados y no a una lista abstracta de funciones (D-003 y D-014; E-007; `docs/residencia/ux/01-protopersonas.md`).

La primera versión funcional del catálogo fue rechazada porque no conservaba la identidad prometida: abría en materiales, empleaba vocabulario técnico y no mostraba fotografías. El plan de experiencia mantuvo el dominio y el cálculo validados, pero rehízo la navegación y las pantallas. Se adoptó la dirección B, «Marca del logo», con encabezado azul, acentos dorados, fondo crema, superficies de papel y una combinación de tipografía editorial para nombres e importes y sans serif para controles (D-045 y D-046; E-012 y E-014).

El lenguaje visible utiliza expresiones de florería y mensajes de guardado comprensibles. Los controles frecuentes emplean botones grandes y acciones de más y menos; la información técnica se sustituye por estados que indican si el trabajo quedó solo en el teléfono o ya llegó a la cuenta. Una prueba automática revisa el vocabulario y otra el contrato visual, de modo que la reaparición de términos prohibidos o de patrones genéricos constituya una regresión detectable (D-045–D-047; E-014, E-015 y E-019).

La revisión de experiencia combina comparación con la referencia, accesibilidad, recorridos e inspección con las diez heurísticas de Nielsen (1994), como se registró en E-015. La evaluación heurística identifica posibles problemas que luego se contrastan con las usuarias (Moran & Gordon, 2023). La sesión de validación con MACA continúa prevista para el 2 o 3 de diciembre de 2026; al corte no se habían medido tiempos, errores ni finalización de tareas con la titular o la socia (D-043 y D-049; CA-SES-01–02).

**Figura 5.3.** Flujo de cotización desde un ramo.

Diagrama pendiente de maquetación. Se representará el recorrido desde la selección del ramo hasta la vista previa y la compartición.

Fuente: [E-015](../evidence/E-015-build-quoter.md).

**Figura 5.4.** Pantalla Cotizar antes y después del rediseño.

Composición sanitizada pendiente. Las capturas deberán corresponder a las dos etapas comparadas.

Fuente: [E-014](../evidence/E-014-maca-experience.md).

### Protocolo de diseño y revisión

El protocolo se formalizó el 30 de noviembre a partir del rediseño de «Precios y descuentos». La primera propuesta de #121 repartía una tarea en tres pantallas y mostraba alrededor de 25 elementos. La lista E1 la concentró en una pantalla con unos 12 elementos y sin líneas de ayuda. El análisis identificó un problema de nomenclatura: el porcentaje que aparecía en el nombre debía corresponder a la proporción entre el factor de la referencia y el del precio completo. Así se pudo corregir la etiqueta y dejar la calculadora como herramienta complementaria. La sección 5.5.8 distingue el alcance de estas decisiones y su programación. [Protocolo de diseño](../ux/08-protocolo-de-diseno.md) y [retrospectiva de #121](../ux/09-aprendizajes-121.md).

**Tabla 5.4.** Protocolo de diseño vigente al corte.

| Paso | Regla | Evidencia esperada |
|---|---|---|
| 0. Problema y modelo mental | Comprobar si basta corregir un dato, valor inicial o nombre. Describir las palabras, unidades y decisiones de las floristas con su fuente | Descripción breve de la tarea sustentada en la hoja, una entrevista o una decisión del proyecto |
| 1. Una tarea por pantalla | Hasta 12 elementos a 360 × 800 y cero líneas de ayuda por defecto. Se excluye la barra de pestañas. Una lista que crece cuenta como un elemento y cada fila admite hasta tres piezas | Captura y conteo en la auditoría del paso 5 |
| 2. Comprensión y jerarquía | El título expresa el propósito. Se toma la escala de la pantalla aprobada más cercana. En frío se comprueban propósito y acción. En el primer vistazo se comprueba que la acción no atraiga la mirada antes que la información principal y que esta figure entre las primeras tres zonas | Captura sin explicación previa y copia desenfocada. Se registra el resultado real |
| 3. Patrones existentes | Reutilizar el alta en la propia lista, la opción de deshacer una baja y los gestos visuales ya aprobados. El acento dorado se limita a un elemento | Comparación con la referencia de la misma familia y revisión de accesibilidad |
| 4. Prototipo y elección | Presentar dos o tres alternativas en la primera ronda, incluida la variante más sencilla, con crítica externa. Después se corrige lo pedido. Tras tres rondas sin acuerdo se comparan la más sencilla y la mejor variante | Alternativas, crítica y elección del residente antes de programar |
| 5. Auditoría | Registrar la evidencia de los pasos anteriores. Una revisión adversarial de interfaz abarca el código y el diseño | Tabla de auditoría y revisión independiente. Si un diseño elegido falla una prueba, se conserva el fallo y se anota la aceptación del residente |

Fuente: elaboración propia a partir del [protocolo de diseño](../ux/08-protocolo-de-diseno.md).

El arnés trasladó el protocolo a las instrucciones canónicas y a las reglas por ruta. En Claude Code, los *hooks* recuerdan el protocolo y comprueban que el prototipo modificado tenga un registro vigente de prueba. El script de prueba en frío presenta una captura a un modelo de visión local que simula a una florista familiarizada con el taller, sin conocimiento previo de esa pantalla. Con una copia desenfocada, el modelo identifica las zonas que atraen la mirada y el script determina el veredicto del primer vistazo. El registro conserva el resultado y la decisión del residente cuando corresponde. [#150](https://github.com/IgnacioBarEsp/maca-cotizador/issues/150), [#152](https://github.com/IgnacioBarEsp/maca-cotizador/issues/152) y [#154](https://github.com/IgnacioBarEsp/maca-cotizador/issues/154).

**Tabla 5.5.** Cambios en el arnés y observaciones de su aplicación.

| Aspecto | Antes | Después |
|---|---|---|
| Inicio del diseño | Se partía del modelo mental | Se comprueba primero si basta corregir el dato o el nombre |
| Prueba en frío y primer vistazo | La persona simulada desconocía el contexto. Se exigía que el dato principal atrajera primero la mirada | La persona simulada conoce el taller. Se admite que el título o la foto se vean primero si la acción mantiene su posición y el dato aparece entre las tres primeras zonas |
| Rondas y crítica | La calculadora pasó por siete rondas y recibió crítica externa en la sexta | La lista A de Clientes se eligió en una ronda de tres alternativas con crítica externa |
| La misma lista A con ambos criterios | Identificó el propósito y la acción. Falló el primer vistazo porque se veía primero el título | Identificó el mismo propósito y acción. Pasó el primer vistazo en dos de dos corridas. La variante M1, cuyo botón dominaba la lectura, falló con ambos criterios |
| Respuestas incompletas en la sesión registrada | Dos omisiones de ocho corridas | Cero de ocho corridas. Se amplió el margen de respuesta y se agregó un reintento ante JSON inválido |

Fuente: elaboración propia a partir de la [retrospectiva de #121](../ux/09-aprendizajes-121.md), apartados sobre cambios, comparativa y límites.

La comparación de la misma captura muestra un cambio en cómo se interpretó el orden observado. Los conteos de rondas corresponden a dos tareas de complejidad distinta. Las respuestas del modelo variaron entre corridas y queda por contrastar con las floristas la interpretación del distintivo dorado de la lista. El ajuste del arnés a partir de estas observaciones documenta una aplicación de la competencia de mejora continua. La sesión con las usuarias sigue prevista para el 2 o 3 de diciembre (D-043 y D-049; [retrospectiva de #121](../ux/09-aprendizajes-121.md)).

La reorganización posterior dejó cinco destinos: Cotizar, Pedidos, Clientes, Catálogo y Ajustes. La carga desde Excel se ubicó en Catálogo; vigencia y anticipo pasaron a «Reglas de tus cotizaciones»; y vibración, avisos y movimiento quedaron en «Preferencias». Estas preferencias se guardan solo en la instalación o dispositivo —SecureStore en móvil y `localStorage` en web— y no entran en la cola de sincronización. Los avisos solo pueden activarse en una aplicación móvil compatible y con cuenta vinculada; en web o sin cuenta, el control se deshabilita y explica el motivo (spec `product-experience`; E-019).

Las comprobaciones de accesibilidad incluyeron nombres, roles, contraste, foco y dimensiones. En Pedidos se corrigieron desbordamientos a 360 px y se verificaron 166 observaciones con mínimo de 48 × 48 px; en Ajustes se corrigió el contraste de los interruptores. No obstante, la revisión completa de TalkBack y el movimiento de controles nativos durante la hidratación permanecen abiertos, el segundo como #127. Estas condiciones impiden presentar toda la aplicación como validada en accesibilidad o reducción de movimiento (E-017 y E-019; E-019-revision-adversarial).

## 5.5 Implementación por bloques

La implementación siguió el orden de valor establecido en D-043 y se amplió después con carga de catálogo, pedidos, mantenimiento y entrega continua. Cada bloque conserva su propia especificación y evidencia. Los conteos de pruebas corresponden a la versión indicada para cada bloque (E-011–E-019).

**Tabla 5.6.** Bloques de implementación y alcance verificado.

| Bloque | Resultado principal | Evidencia y límite |
|---|---|---|
| Modelo y criterios | Siete entidades y 60 criterios en nueve grupos | E-011; trabajo de diseño, no código de producto |
| Base y catálogo | Dominio compartido, Worker, app, almacenes, catálogo e importación | E-012; verificación local con datos ficticios |
| Cálculo | Aritmética racional y validación privada | E-013; cinco casos y diagnóstico, sin publicar valores |
| Experiencia MACA | Dirección B, vocabulario, fotos y receta ajustable | E-014; navegador y revisión adversarial, con pruebas físicas posteriores |
| Cotizador | Cotización desde ramo, cliente, historial, tarjeta y sincronización | E-015; QA, Edge, Android emulado y S21 |
| Catálogo completo | Paquete con insumos, ramos, tamaños y fotos; carga idempotente | E-016; paquete real en QA, no en las cuentas definitivas |
| Entrega continua | QA con sondas y *rollback*; APK privado firmado y verificado | Spec `release-pipeline` y tareas del *change*; entorno de prueba |
| Pedidos | Conversión, mostrador, folio, estados, pagos, comprobante, agenda y avisos | E-017; alcance de piloto, con funciones ampliadas diferidas |
| Deuda de producto | Actualización de borradores, avisos y recuperación de fotos; gates de QA | E-018; limpieza automática de KV retirada por riesgo de pérdida |
| Nuevo orden y Ajustes | Cinco pestañas, carga en Catálogo y preferencias locales | E-019; app y Shared verificados, Worker sin cambios |
| Precios y descuentos | Lista E1 en rama de trabajo, nomenclatura aprobada y calculadora G1 elegida | **Parcial** para E1 (E-020 en la rama de #121). G1 queda **Pendiente** de programación |
| Relaciones con clientes | Ficha y lista A aprobadas para 134-A | **Pendiente** de programación. La pestaña de E-019 sí está integrada |

Fuente: elaboración propia a partir de los *changes* archivados y E-011–E-019.

### 5.5.1 Base del producto, catálogo y cálculo

El primer bloque implementó el código compartido, el Worker y la aplicación Expo. Incluyó validación del diccionario, almacenamiento cifrado, vinculación, sincronización, catálogo, recetas, factores configurables e importación de una lista ficticia. E-012 registró 47 pruebas compartidas, 82 del servidor y 55 de la aplicación, además de tipos, exportación web y recorridos manuales en navegador. El bloque no desplegó producción ni cargó datos reales (E-012).

El motor utiliza aritmética racional y conserva los importes como centavos enteros. E-013 comprobó los cinco casos privados y el diagnóstico ya descritos. Con el cotizador se verificó además el catálogo ficticio de demostración: el 28 de noviembre se cargaron en QA, mediante las pantallas reales, 20 insumos y ocho ramos con receta y fotografía; los ocho resultados de referencia esperados coincidieron y la segunda cuenta ficticia recibió la información. De este modo, el catálogo ficticio quedó verificado en QA, sin confundirlo con el catálogo real de MACA (D-030; E-013 y E-015).

### 5.5.2 Experiencia MACA y cotizador desde un ramo

El rediseño incorporó la dirección B, fotografías de ramos ficticios, receta ajustable y controles accesibles. El bloque registró 47 pruebas compartidas, 88 del Worker y 97 de la aplicación, con revisión de 83 controles en nueve pantallas a 360 × 800 px. Las correcciones posteriores a la revisión adversarial cubrieron cola de fotografías, mensajes de guardado, dimensiones y compatibilidad de formatos. Las pruebas con personas y TalkBack no se dieron por realizadas en ese bloque (E-014; tareas del *change* archivado `2026-11-27-establish-maca-experience`).

El cotizador permitió iniciar desde un ramo, ajustar cantidades sin modificar el original, elegir cliente, decidir el precio final y compartir una tarjeta. Incorporó historial, estados, vigencia derivada y congelamiento de la propuesta. La tarjeta y el texto usan una proyección pública; las pruebas con centinelas comprobaron que no salieran valores internos, notas, teléfono ni imágenes de referencia. La fotografía de la tarjeta procede del catálogo y su llave queda congelada al enviar (D-047; spec `product-quoting`; E-015).

E-015 documentó 72 pruebas compartidas, 98 del Worker y 137 de la aplicación en una de sus verificaciones, y 16 escenarios de Edge sin errores de consola. Después de las correcciones adversariales, la evidencia registró 74 pruebas compartidas, 100 del Worker y 163 de la aplicación. En el Galaxy S21 se probaron sincronización, trabajo sin conexión, reconexión, compartir a un chat propio, hápticos y almacenamiento cifrado. La revisión de accesibilidad leyó el árbol del teléfono, pero no constituyó un recorrido completo con TalkBack (E-015).

**Figura 5.5.** Tarjeta de cotización compartible en Galaxy S21.

![Vista previa de una cotización con ramo y cliente ficticios y campos monetarios ocultos](figuras/figura-5-5-tarjeta-sanitizada.png)

Fuente: [E-015](../evidence/E-015-build-quoter.md), prueba en Galaxy S21 con ramo y cliente ficticios. Importe y anticipo ocultos.

### 5.5.3 Carga del catálogo completo

El bloque de carga completa definió un paquete único con flores e insumos, ramos, recetas, tamaños y fotografías. Antes de escribir, la aplicación presenta un plan con elementos nuevos, existentes y problemas. La idempotencia por nombre evita duplicados; una receta con una flor desconocida queda fuera; y las fotografías se validan por contenido, tamaño y capacidad de decodificación. E-016 registró 86 pruebas compartidas y 168 de la aplicación, con revisión adversarial corregida y barrido de privacidad sin nombres reales ni fotografías en el diff (D-048; E-016).

La prueba ficticia en QA cargó dos ramos nuevos sin duplicar los veinte insumos ni los ocho ramos existentes, rechazó un ramo inválido y reprodujo el mismo plan al repetir el archivo. En una ejecución privada posterior, el paquete real contenía 25 flores e insumos, 22 ramos y 22 fotografías, con un plan sin problemas. La carga incorporó 24 flores e insumos porque uno ya existía con el mismo nombre, y los 22 ramos con sus fotografías llegaron al Galaxy S21. En esa cuenta quedaron también los elementos ficticios anteriores, por lo que los totales visibles no equivalen al contenido del paquete (E-016).

Estos resultados demuestran la importación y sincronización en una cuenta de prueba. No demuestran el despliegue en las cuentas de MACA, la carga en una base definitiva vacía ni la incorporación de datos personales. Antes del piloto deberá repetirse la carga en el entorno correspondiente y revisar los elementos marcados como existentes, porque conservan el precio ya registrado en la cuenta de destino (D-039 y D-048; CA-CAL-15–16; E-016).

### 5.5.4 Pedidos, pagos, comprobante y avisos

El bloque de Pedidos (#123) implementó la conversión de cotizaciones aceptadas y la venta de mostrador con una intención local durable e idempotente. En el Worker, cotización, pedido, pago inicial, folio, índices e idempotencia se procesan en un lote atómico. Las pruebas con fallo inyectado no dejaron filas parciales y el reintento devolvió el mismo resultado canónico. En D1 local también se probaron carreras de conversión y reversa, pagos concurrentes, borrado, recuperación tras reinicio y preservación de entregas sucesivas (spec `product-orders`; E-017).

La interfaz incluye el asistente de entrega, los siete estados con palabras de florería, el anillo de pagos, el comprobante, la agenda Hoy/Mañana y avisos locales genéricos. La proyección del comprobante excluye por defecto receta, costos, referencias, notas, teléfono, destinatario, domicilio completo y mensaje de tarjeta. Una sola acción entrega texto e imagen cuando la plataforma lo admite; en la prueba física se abrió el compositor de WhatsApp y se canceló antes de elegir un chat o enviar (E-017).

En Edge se repitieron 21 vistas a 360 × 800 con 166 observaciones de controles, dimensiones mínimas de 48 × 48 px y cero errores de consola en la verificación de cierre. En el Galaxy S21, la versión 0.3.1 comprobó pedidos propios y de mostrador, corrección y segunda entrega, saldo y liquidación, comprobante y trabajo sin conexión. El sobrepago quedó verificado en pruebas de dominio, Worker y componentes, no en un recorrido físico. Dos pedidos creados en modo avión conservaron sus folios al sincronizar con QA. Un aviso genérico apareció en pantalla bloqueada después de adelantar controladamente el reloj del teléfono; posteriormente se restauró la configuración (E-017).

**Figura 5.6.** Comprobante de pedido en Galaxy S21.

![Vista previa de un comprobante de pedido ficticio con folio, estado y liquidación](figuras/figura-5-6-comprobante-sanitizado.png)

Fuente: [E-017](../evidence/E-017-build-orders.md), versión de prueba 0.3.1 con datos ficticios y montos ocultos.

Las suites finales del bloque informaron 93 pruebas compartidas, 115 del Worker y 267 de Vitest más nueve de Node en la aplicación. El ensayo local de exportación e importación conservó por hash las tablas verificadas y el saldo ficticio; la alternancia entre Worker actual y anterior conservó registros e índices. No obstante, el cotejo de invariantes antes y después del *rollback* remoto de QA, la revisión física bidireccional completa y la revisión completa de TalkBack continuaron abiertos. La aprobación de la titular de los datos y las confirmaciones de MACA seguían pendientes, por lo que el bloque no acredita un piloto empresarial (E-017; E-017-revision-adversarial).

### 5.5.5 Corrección de deuda y compuertas abiertas

El bloque #128 resolvió tres deudas: un borrador ya compara sus referencias guardadas con las actuales y puede actualizarlas conservando el precio escrito y su motivo; los avisos conservan la progresión de opacidad al cambiar o retirarse; y una fotografía rechazada conserva su copia local y ofrece acciones de recuperación. E-018 registró 86 pruebas compartidas, 101 del Worker y 188 de la aplicación más tres de exportación, con tipos y exportación web en verde (E-018).

La limpieza automática de fotografías huérfanas se retiró del alcance. La revisión mostró que una imagen sin referencia en D1 podía pertenecer todavía a un borrador local o a un respaldo; eliminarla habría introducido un riesgo de pérdida. La deuda permanece abierta hasta diseñar candidatas explícitas, referencias materializadas, periodo de gracia y restauración conjunta de D1 y KV (E-018; deuda `debt-bd132967e1a2`).

En QA, Edge y Chrome recuperaron un borrador ficticio y el aviso de cambios pendientes después de cerrar y reabrir sin conexión, aunque ninguno obtuvo reserva contra desalojo. Un token auténtico vencido recibió 401 en vinculación y descarga, sin modificaciones en las 13 tablas revisadas. El token auténtico de otro proyecto siguió en SKIP por falta de una credencial ficticia disponible; no se convirtió esa omisión en una prueba superada. La medición en hardware Android de la salida parcial del aviso también quedó pendiente (D-041; E-018).

### 5.5.6 Nuevo orden de la aplicación y Ajustes

El bloque #126 sustituyó «Más» por «Ajustes» y fijó el orden Cotizar, Pedidos, Clientes, Catálogo y Ajustes. La ficha conserva su función en Clientes, la importación se trasladó a Catálogo y Ajustes reúne precios, reglas, preferencias, cuenta y ayuda. Las entradas muestran valores vigentes de la aplicación en lugar de descripciones genéricas, salvo Ayuda, cuya excepción quedó especificada (spec `product-experience`; E-019).

La importación se reorganizó en elegir archivo, revisar el plan y confirmar, conservando las validaciones y el pegado desde Excel. Las preferencias de vibración, avisos y movimiento se almacenan localmente, persisten al reiniciar y no escriben en el protocolo. Las pruebas también cubrieron retorno entre versiones, cancelación de avisos, navegación hacia atrás y nombres de pantalla en los mensajes de recuperación (E-019).

E-019 registró 345 pruebas de la aplicación en 39 archivos y 93 compartidas, con TypeScript y OpenSpec en verde; el Worker no cambió. Diez composiciones compararon Galaxy S21 y Edge a 360 px con el prototipo aprobado. La revisión adversarial terminó sin Blockers ni Majors abiertos. Quedaron diferidos el movimiento del pulgar y del indicador durante la hidratación (#127), la adopción de la API pública del selector de archivos y una prueba táctil de un aviso real en esa instalación sin cuenta (E-019; E-019-revision-adversarial).

**Figura 5.7.** Ajustes y barra de cinco pestañas.

![Comparación de Ajustes entre el prototipo, Galaxy S21 y Edge](figuras/figura-5-7-ajustes-sanitizado.png)

Fuente: [E-019](../evidence/E-019-reorganize-app-settings.md), comparación con el prototipo en Galaxy S21 y Edge. Ejemplos comerciales y valores operativos ocultos.

### 5.5.7 Entrega continua y versiones de prueba

El *change* `add-release-pipeline` (#125) actualizó la entrada del repositorio y automatizó dos recorridos. El primero despliega Worker y web en QA cuando cambian archivos de producto en `main`, aplica las migraciones previstas y verifica salud y página. Si una sonda falla, intenta restaurar la versión anterior y marca la ejecución como fallida. El segundo construye un APK arm64 de vista previa, verifica versión, firma y alineación, y adjunta el binario, su SHA-256 y las notas a una Release privada. Las tareas sin secretos se omiten de forma explícita (spec `release-pipeline`).

Las tareas 6 y 7 documentan el ensayo de QA, el *rollback* automático provocado por una sonda inválida y la instalación de la versión 0.2.0 en el Galaxy S21. La tarea 8 registra las correcciones de seguridad del flujo y la publicación satisfactoria de la versión 0.2.1 con el mismo certificado. Después, E-017 comprobó en el teléfono las versiones 0.3.0 y 0.3.1. Al corte, la aplicación declara la versión 0.4.0 en su configuración (tareas del *change* `add-release-pipeline`; E-017; `product/app/app.json`).

Estos artefactos acreditan una cadena repetible de entrega y recuperación en el entorno de prueba. No sustituyen las comprobaciones de datos, la configuración de las cuentas de MACA ni la aprobación del despliegue de producción. En particular, la existencia de una Release instalable no implica que la versión haya sido entregada a la titular o a la socia ni utilizada durante un piloto (spec `release-pipeline`; D-039 y D-041).

**Figura 5.8.** Flujo de entrega continua a QA y versión privada de Android.

Diagrama pendiente de maquetación. Se representarán las rutas de despliegue a QA y de publicación del APK, incluidas la recuperación y la omisión de tareas cuando falten secretos.

Fuente: [Especificación de entrega continua](../../../openspec/specs/release-pipeline/spec.md) y [E-017](../evidence/E-017-build-orders.md).

### 5.5.8 Trabajo en curso y límites para el cierre

**Precios y descuentos (#121). Parcial.** La lista E1 se programó en la rama `sdd/issue-121-prices-and-discounts`, en el commit [`6c55345`](https://github.com/IgnacioBarEsp/maca-cotizador/commit/6c55345). E-020 documenta la prueba de la lista en Edge con datos ficticios, incluidas la edición del factor y la actualización del precio de ejemplo. La rama seguía sin fusionar al corte. Quedaron pendientes la prueba física de la interfaz en Galaxy S21, el lector nativo y el cierre del contraste del subrayado seleccionado. [E-020 en el commit de la prueba de E1](https://github.com/IgnacioBarEsp/maca-cotizador/blob/6c55345f4c9cca9ab0687dfb1cbd87e56c74494e/docs/residencia/evidence/E-020-prices-and-discounts.md).

Se decidió nombrar las referencias por su proporción real respecto del precio completo. Se dividió el factor de la referencia entre el del precio completo, se multiplicó el cociente por cien y se redondeó al entero. Así se obtuvo la etiqueta «Al 69 %». El cambio de nombre conserva el cálculo por factor. El commit de E1 todavía recoge el nombre anterior en la prueba. La calculadora G1 se eligió como herramienta complementaria y su programación permanece **Pendiente**. E-020 también registra un ensayo D7 con datos ficticios sobre una revisión anterior de la misma rama. La comparación se documentará en el capítulo VI con su versión y sus límites. [Retrospectiva de #121](../ux/09-aprendizajes-121.md) y [E-020, apartado 4.1](https://github.com/IgnacioBarEsp/maca-cotizador/blob/6c55345f4c9cca9ab0687dfb1cbd87e56c74494e/docs/residencia/evidence/E-020-prices-and-discounts.md).

**Relaciones con clientes (#134-A). Pendiente de programación.** La ficha aprobada reúne el canal de contacto, las acciones para escribir y llamar, las cotizaciones que se volvieron pedido, la nota y el historial sin importes. El 1 de diciembre se eligió la lista A. Cada fila muestra el nombre y un dato de la relación, junto al distintivo de clienta de casa cuando corresponde. La lista omite precios, saldos, folios y estados, y evita duplicar la inicial del nombre. La ficha básica y la pestaña independiente corresponden a los bloques ya verificados. [Ficha aprobada](https://github.com/IgnacioBarEsp/maca-cotizador/issues/134#issuecomment-7272471965), [decisión sobre la lista A](https://github.com/IgnacioBarEsp/maca-cotizador/issues/134#issuecomment-7297681105) y [E-019](../evidence/E-019-reorganize-app-settings.md).

También permanecen abiertos la cotización por presupuesto, el ramo especial y las imágenes de referencia; la fusión y anonimización con dos dispositivos; las funciones explícitamente posteriores al piloto; los gates de iPhone, desalojo y token de otro proyecto; la limpieza segura de fotografías huérfanas; y los pendientes de #127. Ninguno debe convertirse en resultado por el solo hecho de figurar en el modelo o en una especificación (D-041; specs `product-experience` y `product-orders`; E-017–E-019).

Antes de cerrar el sistema para la empresa se requiere realizar la sesión con MACA y registrar sus decisiones, completar las comprobaciones de seguridad y restauración aplicables, desplegar en sus cuentas, cargar allí el catálogo, ejecutar el piloto y realizar la capacitación con las mediciones definidas. La sesión remota y la videollamada previstas por D-049 no se habían celebrado al corte. Los resultados económicos, de tiempo, autonomía y olvidos se evaluarán en el capítulo VI solo cuando existan registros de esas actividades (D-039, D-043 y D-049; CA-SES, CA-CAL, CA-CAP y CA-ENT).

## Conclusiones del capítulo

Al 1 de diciembre de 2026 el sistema cuenta con una base compartida, almacenamiento local cifrado, sincronización, catálogo, cálculo validado, cotización desde un ramo, carga completa de paquetes, pedidos, pagos informativos, comprobantes, agenda y avisos en el alcance definido para pruebas. La experiencia incorporó la identidad de MACA, un contrato visual verificable y un protocolo que obliga a diseñar desde el modelo mental de las floristas. La entrega continua produce versiones privadas instalables y permite restaurar QA ante fallos de publicación (E-011–E-019; spec `release-pipeline`).

El alcance verificado no equivale al sistema empresarial concluido. El catálogo real llegó únicamente a una cuenta de prueba; los datos personales reales no se cargaron. La lista E1 permanece en una rama de trabajo y G1 y 134-A tienen diseño aprobado y programación pendiente. La sesión con MACA, el despliegue en sus cuentas, el piloto y la capacitación no se habían realizado al corte. Esta delimitación permite que el capítulo siguiente evalúe resultados solo a partir de evidencias observables, sin convertir el diseño aprobado o las pruebas técnicas en impacto demostrado (D-039, D-043, D-048 y D-049; E-016–E-019).
