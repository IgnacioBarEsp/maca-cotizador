# CAPÍTULO V. DESARROLLO DEL SISTEMA

> **Nota de lectura.** Este capítulo describe la construcción hasta el 8 de diciembre de 2026 y señala lo que cambió hasta el 14 (versión 0b75a94 de la rama principal); los resultados a esa fecha están en el capítulo VI. Las claves D-0xx remiten a las decisiones vigentes; E-0xx, a las evidencias del proyecto; y los nombres de capacidades, a las especificaciones OpenSpec. Las personas de MACA se identifican por su rol. En este capítulo se omiten precios, costos, factores comerciales, proporciones derivadas, recetas, fotografías del catálogo real y datos de clientes. Las letras y números que acompañan a algunas pantallas, como la lista A, la lista E1 o la calculadora G1, identifican la alternativa elegida en su ronda de diseño.

Las [referencias del capítulo V](referencias.md#referencias-del-capítulo-v) reúnen las fuentes consultadas. Las claves citadas corresponden al [registro de decisiones](../03-decisions.md) y al [índice de evidencias](../evidence/README.md) del proyecto.

## Introducción

En este capítulo se describen los requisitos, la arquitectura, el modelo de datos, el diseño de la experiencia y la implementación del sistema para la gestión de cotizaciones y pedidos de MACA D'tallitos. D-043 programó la sesión con MACA antes de Pedidos, como recoge la Tabla 4.7 del [capítulo IV](capitulo-4-metodologia.md). En la integración se adelantó la carga del catálogo en QA el 28 de noviembre. El 29 de noviembre se integraron, en este orden, la entrega continua, la corrección de deuda, Pedidos y Ajustes. Del 1 al 8 de diciembre se integraron precios y descuentos, clientes, el rediseño de las acciones en el lugar, las fechas especiales, el catálogo con pestañas, el texto al 200 % y las confirmaciones junto al control (§5.5.8 a §5.5.10), el 10 de diciembre se rediseñaron cinco recorridos y se protegió el servicio, y el 11 se integraron tres rediseños más y los ajustes de la versión web (§5.5.11). La medición con MACA y el despliegue en las cuentas definitivas se describen en la sección 5.5.13 ([PR #124](https://github.com/IgnacioBarEsp/maca-cotizador/pull/124), [#129](https://github.com/IgnacioBarEsp/maca-cotizador/pull/129), [#130](https://github.com/IgnacioBarEsp/maca-cotizador/pull/130), [#133](https://github.com/IgnacioBarEsp/maca-cotizador/pull/133) y [#139](https://github.com/IgnacioBarEsp/maca-cotizador/pull/139)).

La exposición distingue tres estados. **Verificado** significa que existe una prueba automatizada o manual registrada en el entorno que se precisa, ya sea local o de aseguramiento de calidad (QA). **Parcial** indica que solo una parte del alcance o de las plataformas cuenta con evidencia. **Pendiente** señala que no existe evidencia de implementación o de validación al corte. En consecuencia, una especificación aprobada no se presenta como una función terminada, una prueba en QA no se confunde con un despliegue en las cuentas de MACA y un cambio archivado no equivale a un piloto realizado (E-011; especificación de pedidos).

También se delimitan dos clases de datos reales. El catálogo y las recetas reales se cargaron en una cuenta de QA, sin publicar su contenido, conforme a D-048. Los datos personales reales no se cargaron: su incorporación continúa condicionada a la confirmación de los plazos de retención por parte de MACA (D-019, D-039 y D-048; E-016). La sesión de validación con MACA, el despliegue en sus cuentas y el piloto se describen únicamente como actividades previstas.

## 5.1 Requisitos del sistema

Los requisitos se formularon a partir del proceso observado y se expresaron como resultados observables, sin elegir inicialmente una tecnología. Para hacerlos verificables se definieron 60 criterios de aceptación, 62 desde el 1 de diciembre, distribuidos en nueve grupos, con al menos un criterio para cada historia HU-01 a HU-18. Cada criterio exige una prueba automatizada o una prueba manual con fecha, entorno y resultado; su sola redacción no demuestra cumplimiento (E-011 y el documento de criterios de aceptación).

### 5.1.1 Catálogo, cotización y clientes

**Catálogo y recetas.** Se requiere administrar flores, insumos, adicionales y ramos, buscarlos por nombre o sinónimo y conservar cantidades, unidades, alternativas y variantes de tamaño. El precio unitario se deriva de la unidad de compra; un cambio de precio repercute en los modelos relacionados; y un elemento utilizado en una receta se desactiva en lugar de eliminarse cuando su borrado afectaría el historial. Estos comportamientos se trazan a CA-CAT-01–07 (D-027 y D-044; E-012).

**Cálculo y cotización.** La cotización debe calcular el costo y las referencias configuradas, mientras que el precio final permanece bajo decisión de la titular o de la socia. Las líneas conservan una instantánea de los valores utilizados; un borrador puede actualizarlos sin borrar el precio negociado; y una cotización enviada queda congelada. La salida compartida excluye costos, referencias, márgenes, notas internas y demás información que no esté destinada al cliente (D-012, D-013, D-022 y D-044; especificaciones de cotización y de pedidos; E-013 y E-015).

El motor se validó con cinco casos privados y reprodujo al centavo el costo y las referencias de todos ellos. Un sexto caso, tratado como diagnóstico, calculó correctamente el costo cuando la hoja de origen contenía una referencia equivocada. El resultado acredita la correspondencia aritmética en esos casos, no una reducción del tiempo de cotización ni la ausencia de errores en cualquier entrada futura (D-030; E-013).

**Clientes.** La ficha mínima comprende nombre, teléfono normalizado, canal y notas breves, además del historial de cotizaciones y pedidos. Una cotización enviada requiere ficha de cliente. El pedido de mostrador admite una venta sin ficha cuando se registra por el recorrido previsto para ese caso. La búsqueda por nombre o teléfono y la presentación del historial ya cuentan con pruebas; la fusión, el borrado a petición y la anonimización con dos dispositivos permanecen dentro del trabajo de calidad y privacidad, no del alcance demostrado por el cotizador; la anonimización se probó después del 8 de diciembre (E-041) (D-013 y D-014; especificaciones de cotización y de pedidos; E-015 y E-017).

**Formas de cotizar.** El recorrido desde un ramo está implementado. La selección por presupuesto y el ramo especial se mostraban como «Muy pronto» hasta que se integraron el 13 y el 14 de diciembre (sección 5.5.11; E-073 y E-074). Las imágenes de referencia del cliente y las opciones múltiples agrupadas en un mismo mensaje tampoco deben darse por concluidas con base en las evidencias disponibles (CA-COT-05, CA-COT-07, CA-COT-09 y CA-NOT-02; especificación de experiencia; E-015).

### 5.1.2 Pedidos, pagos y seguimiento

El alcance aprobado contempla convertir una cotización aceptada en pedido sin recapturar su receta ni su precio, registrar una venta de mostrador en una sola secuencia lógica y asignar un folio incluso sin conexión. El pedido conserva fecha, turno, modalidad, entrega, estados y autoría. La conversión, el folio y la intención local se comprometen de manera idempotente; el Worker verifica la instantánea heredada y evita que una cotización produzca más de un pedido, incluso después de un borrado lógico (D-016–D-018 y D-035; especificación de pedidos; E-017).

Los pagos son informativos: registran importe, forma, fecha efectiva, fecha de captura y autoría, pero no procesan cobros, reembolsos ni conciliaciones. Son registros de solo anexión; una corrección se representa mediante una reversa única. El saldo se deriva del total menos los pagos y no se almacena. Dos pagos capturados sin conexión se conservan aunque produzcan sobrepago, caso que se muestra sin truncar el saldo a cero (D-014 y D-035; especificación de pedidos; E-017).

El seguimiento incluye siete estados del dominio, correcciones con motivo, evidencia de entrega sin fotografías ni firmas y cancelación con resultado registrado. El comprobante comparte una proyección pública con folio, estado, entrega y resumen de pagos; texto, vista previa e imagen se originan en la misma proyección para impedir que salgan campos internos o personales no seleccionados (D-016 y D-028; especificación de pedidos; E-017).

Para el primer piloto técnico se implementaron la agenda Hoy/Mañana y avisos locales genéricos. La semana completa, los pedidos de plataforma, el resumen ampliado de insumos, las reglas operativas completas, el resumen diario ampliado y la paridad de alertas web quedaron explícitamente diferidos y requieren aprobación, responsable y fecha antes de presentarse como alcance del piloto (especificación de pedidos, requisito «Pilot boundary»; E-017). La Tabla 5.1 resume los requisitos funcionales y el estado de su evidencia.

**Tabla 5.1**

*Requisitos funcionales y estado de la evidencia al 8 de diciembre de 2026*

| Módulo | Requisito y criterios relacionados | Estado y límite de la evidencia |
|---|---|---|
| Catálogo | Administración, búsqueda, recetas, variantes y actualización de modelos; CA-CAT-01–06 | **Verificado** en pruebas locales, navegador y recorridos de QA con datos ficticios (E-012, E-014 y E-015) |
| Importación del listado de insumos | Normalización, detección de duplicados y reporte de filas inválidas (CA-CAT-07) | **Verificado** con un archivo ficticio (E-012 y E-016) |
| Importación del paquete de catálogo | Plan previo, carga y repetición | **Verificado en QA** con paquetes ficticios y el catálogo real autorizado por D-048 (E-016). La aceptación de la carga definitiva (CA-CAL-16) queda **Pendiente** |
| Cotización desde un ramo | Ajuste sin alterar el modelo, precio final, temporada, instantánea y congelamiento; CA-COT-01–04, 06 y 08 | **Verificado** en el alcance de E-013, E-015 y E-018; no comprende todas las formas de cotizar |
| Presupuesto, ramo especial e imagen de referencia | Selección por presupuesto, creación especial y hasta tres referencias; CA-COT-05, 07 y 09 | **Parcial**: presupuesto y ramo especial integrados el 13 y el 14 de diciembre (E-073 y E-074); la imagen de referencia tiene diseño elegido (P-26) sin programar |
| Clientes | Ficha, búsqueda e historial; CA-COT-10 | **Parcial**: ficha básica e historial verificados (E-015 y E-017); la lista y la ficha de la primera parte de #134, verificadas en Edge y Galaxy S21 (E-021). La fusión con dos dispositivos sigue pendiente (CA-CAL-10); la anonimización se probó después del 8 de diciembre (E-041) |
| Precios y descuentos | Configuración de referencias, nombres por porcentaje real y calculadora G1 | **Verificado** en Edge e integrado el 1 de diciembre (#162). El contraste del subrayado seleccionado quedó corregido (E-020) |
| Salida de la cotización | Proyección pública y exclusión de información interna (CA-NOT-01) | **Verificado** mediante pruebas con valores de control y generación de PNG (E-015) |
| Compartir una cotización | Demostración manual en Android y web (CA-NOT-03) | **Parcial**. En Galaxy S21 se compartió por WhatsApp a un chat de prueba. En Edge se simularon el destino y el portapapeles. Las opciones múltiples (CA-NOT-02) siguen **Pendientes** (E-015) |
| Pedido propio y mostrador | Conversión, venta, folio y prevención de duplicados; CA-PED-01–03 | **Verificado** en pruebas de protocolo, Edge y Galaxy S21; las carreras de conversión y reversa se probaron en D1 local; en QA se comprobó la restauración del servicio, con el cotejo remoto de invariantes pendiente (E-017) |
| Pedidos de plataforma | Captura manual sin cotización; CA-PED-04 | **Pendiente para después del piloto**, con aprobación de alcance e identidad de la referencia externa (especificación de pedidos) |
| Estados, entrega, búsqueda y cancelación | Transiciones y correcciones, búsqueda por folio, y datos de entrega (CA-PED-05 y CA-PED-09–10) | **Verificado** en el alcance de Pedidos. Las entregas sucesivas conservan autoría y fecha (E-017) |
| Pagos y saldo | Anexión, reversa, concurrencia y sobrepago (CA-PED-06–07) | **Verificado** en dominio y Worker. En el recorrido físico se comprobó saldo y liquidación. El sobrepago se verificó en pruebas automatizadas (E-017) |
| Borrado concurrente | Rechazo visible de ediciones y pagos sobre un pedido borrado en otro dispositivo (CA-PED-08) | **Verificado** mediante pruebas de protocolo (E-017) |
| Comprobante | Proyección pública y reenvío con el nuevo estado (CA-NOT-04–05) | **Verificado** con vista y selector simulado en Edge y compositor en Galaxy S21. Se canceló antes de elegir el chat. El reenvío actualizado se comprobó en [una prueba automatizada](../../../product/app/src/order/receipt.test.ts#L22) (E-017) |
| Agenda y avisos | Hoy/Mañana, búsqueda y avisos genéricos; CA-SEG-01 y 03 | **Parcial**: el alcance de piloto está probado; Semana, resúmenes ampliados y paridad web están diferidos (E-017) |
| Reglas y datos derivados | Reglas completas, resumen de insumos, resumen diario y reportes; CA-SEG-02, 04–05 y CA-CAL-11 | **Pendiente** o diferido después del piloto, según la especificación (especificación de pedidos; E-017) |

*Nota.* Elaboración propia a partir de los requisitos, los criterios de aceptación y las evidencias E-011–E-021; la anonimización, con E-041, posterior al corte.

### 5.1.3 Requisitos no funcionales

Los requisitos no funcionales comprenden exactitud, operación local, sincronización, seguridad, accesibilidad, compatibilidad, recuperación y verificabilidad. La Tabla 5.2 no presenta una certificación global: cada fila conserva el entorno y los límites de su prueba (D-020, D-021 y D-033–D-036; E-009).

**Tabla 5.2**

*Requisitos no funcionales y verificación al corte*

| Dimensión | Criterio | Evidencia disponible | Estado y pendiente principal |
|---|---|---|---|
| Exactitud | CA-COT-03 | Cinco coincidencias al centavo y un diagnóstico correcto, sin publicar montos (E-013) | **Verificado** para los casos definidos; se repite al modificar el motor |
| Operación sin conexión | CA-CAL-01 | En Galaxy S21 se guardaron cotizaciones y se crearon pedidos desde una cotización y desde mostrador. Al reconectar, los dos pedidos llegaron a QA con sus folios. Las pruebas automatizadas cubrieron por separado pagos, transiciones y reintentos (E-015 y E-017) | **Parcial**. Queda por completar el recorrido manual de las cuatro acciones, incluida su sincronización, en Android y web |
| Propagación entre equipos | CA-CAL-02 | Cotización sincronizada en ambos sentidos y pedidos recibidos en QA; se conservaron las mediciones de cada recorrido (E-015 y E-017) | **Parcial**: falta completar el seguimiento físico bidireccional del bloque de pedidos |
| Aviso de cambios en web | CA-CAL-03 | Edge y Chrome recuperaron el borrador y el aviso de cambios pendientes después de cerrar y reabrir sin red (E-018) | **Verificado** en los navegadores ensayados. Quedan por comprobar el desalojo real y la operación sin conexión en iPhone |
| Cifrado y bloqueo | CA-CAL-04–05 | SQLCipher, almacén web cifrado y bloqueo probados en sus entornos; la suite móvil llegó a 10/10 (E-012 y E-015) | **Verificado** en los adaptadores y equipos probados; no equivale a una auditoría de producción |
| Identidad y autorización | CA-CAL-06 | Cuenta fuera de lista observada antes de autorizarla y credencial de acceso (*token*) vencida rechazada sin cambios en 13 tablas (E-015 y E-018) | **Parcial**: la prueba con una credencial auténtica de otro proyecto sigue sin ejecutarse |
| Autoría y fechas | CA-CAL-07 | Registros con autora y fechas de captura y efectivas; entregas sucesivas de solo anexión (especificación de pedidos; E-017) | **Verificado** en el alcance implementado |
| Experiencia accesible | Criterios de experiencia | Controles con nombre y mínimo de 48 px en auditorías de E-014, E-017 y E-019; foco y contraste corregidos | **Parcial**: quedan TalkBack completo y los casos de #127 relativos a la carga inicial y al uso del interruptor con reducción de movimiento |
| Respaldo y restauración | CA-CAL-08 | Exportación e importación en D1 local con coincidencia de huellas digitales (*hash*); reversión (*rollback*) del Worker probada en local y QA (E-015 y E-017) | **Parcial**: el ensayo automatizado con dos dispositivos y datos ficticios pasó y se integró después del 8 de diciembre (E-038; sección 6.1); falta repetirlo en las cuentas y los teléfonos de MACA |
| Exportación del negocio | CA-CAL-09 | Requisito definido en el ADR y el modelo | **Pendiente** de evidencia específica al corte |
| Retención y borrado | CA-CAL-10 | Reglas y plazos propuestos documentados (D-019, D-029 y D-044) | **Parcial**: la anonimización y el rechazo de datos ya retirados se probaron después del 8 de diciembre con plazos provisionales (E-041; sección 6.1); falta que MACA confirme los plazos |
| Integración continua | CA-CAL-13 | Tipos y pruebas por paquete; entrega a QA y Releases privadas con compuertas (especificación de entrega continua; E-017 y E-019) | **Verificado** para los flujos y artefactos publicados; sin las claves de las cuentas definitivas, el paso se registra como omitido y no como aprobado |
| Producción y carga definitiva | CA-CAL-15–16 | D-048 autorizó el ensayo con el catálogo real en QA. E-016 verifica la carga en esa cuenta de prueba. Desde el 14 de diciembre, los flujos de producción están integrados sin desplegar (E-069) | **Pendiente** en las cuentas de MACA tras la restauración previa exigida por D-039 |
| Validación con las usuarias | CA-SES-01–02, CA-CAP-01–02 y CA-ENT-01 | Protocolo y guion preparados (D-043 y D-049) | **Pendiente**: capacitación y demostración autónoma. La sesión se cerró sin completarse y la medición posterior se canceló el 11 de diciembre (D-052) |

*Nota.* Elaboración propia a partir de los criterios de aceptación, ADR-001, las decisiones D-019–D-021 y D-033–D-041, y las evidencias E-009, E-012–E-019, E-038 y E-041.

## 5.2 Arquitectura del sistema

La arquitectura de producción se aprobó mediante ADR-001 el 3 de octubre de 2026. Se seleccionó una base TypeScript con Expo SDK 57 para Android, iPhone y web. Android se distribuye mediante APK; la aplicación nativa de iPhone depende de la cuenta Apple de la empresa; y la web se sirve desde el mismo Worker que expone la API. Esta decisión busca compartir el dominio y el protocolo sin presentar como equivalentes las capacidades de todas las plataformas (D-002, D-032 y D-041; E-009).

En el dispositivo móvil se utiliza SQLite con SQLCipher; en la web, IndexedDB con campos y metadatos cifrados mediante una clave derivada de una frase de acceso. Ambos almacenes se integran detrás de una misma interfaz de almacenamiento y conservan la cola de operaciones junto con los datos. El bloqueo de pantalla, la caducidad de credenciales y la revocación forman parte del límite de seguridad; una frase olvidada en la web implica borrar la copia local y volver a vincular, con pérdida de lo que no se hubiera sincronizado (D-020 y D-033; E-009 y E-012).

El servidor se compone de un Cloudflare Worker, D1 para registros y metadatos y Workers KV para imágenes y objetos previstos por el diseño de respaldo. Firebase Authentication interviene únicamente al comprobar la identidad durante la vinculación. Después, el Worker valida la lista permitida y emite una credencial por instalación, con revocación y caducidad; no se delega en Firebase la autorización de cada operación de negocio (D-034; ADR-001, secciones 5.3 y 5.4).

La sincronización realiza primero el envío y después la descarga incremental. La información editable se fusiona por campo; cotizaciones y pedidos se protegen por revisión; los pagos se anexan; y los borrados se propagan como marcas que impiden revivir registros. Las operaciones se aplican en lotes atómicos con un presupuesto de sentencias D1. En primer plano se consulta el servidor cada 12 segundos, además de sincronizar al arrancar, regresar a la aplicación o recuperar la conexión (D-010 y D-035; E-009). La Figura 5.1 muestra la arquitectura lógica del sistema.

**Figura 5.1**

*Arquitectura lógica del sistema*

![Aplicación, almacenes cifrados y vinculación al servicio de sincronización](figuras/figura-5-1-arquitectura-logica.png)

*Nota.* [ADR-001](../08-architecture-decision.md) y [E-009](../evidence/E-009-production-architecture-spikes.md).

La evidencia de arquitectura procede de pruebas pequeñas de arquitectura (*micro-spikes*), no de un despliegue definitivo. En ellos se probaron la atomicidad, la convergencia, el almacenamiento cifrado y la sincronización con servicios y dispositivos de prueba. Posteriormente, E-015 y E-017 verificaron el producto en QA; E-018 cerró la prueba de rechazo con una credencial vencida; y la alineación de los APK se comprobó en las versiones publicadas en GitHub. Permanecen abiertos, entre otros, el token auténtico de otro proyecto, la web sin conexión en iPhone, el desalojo real del navegador, la fusión de clientes con dos dispositivos y la restauración en las cuentas definitivas (D-041; E-009, E-015 y E-017–E-019).

La entrega continua agregó una frontera operativa separada: los cambios de producto en la rama principal despliegan QA y comprueban que el servidor y la página respondan; si esas comprobaciones fallan, se intenta restaurar la versión anterior. Las versiones de Android publicadas en GitHub se construyen como versiones privadas de vista previa: el flujo verifica versión, arquitectura, alineación y firma, y adjunta el APK con su huella digital SHA-256, que se comprueba al descargarlo y ensayarlo. Mientras falten las claves de las cuentas definitivas, ese paso se marca como omitido y registra solo los nombres de las claves, nunca sus valores (especificación de entrega continua; tareas 6 a 8 del cambio archivado que la creó).

## 5.3 Modelo de datos

El modelo organiza el producto en siete entidades. En el servidor, los registros se conservan en la tabla genérica del protocolo, con entidad, identificador, revisión, operación, secuencia y campos JSON. El dispositivo y el Worker aplican el diccionario: el primero antes de incorporar una operación a la cola y el segundo sobre el registro resultante. Las tablas auxiliares garantizan idempotencia, folios, reserva de conversión, reversa única y alias de clientes (D-044; diccionario de datos, secciones 1 a 3). La Tabla 5.3 describe las entidades principales y la Figura 5.2, los vínculos entre ellas.

**Tabla 5.3**

*Entidades principales, reglas y estado de implementación*

| Entidad | Finalidad y regla esencial | Sincronización | Estado al corte |
|---|---|---|---|
| Ajuste (*setting*) | Conserva referencias y reglas de cotización, entrega y retención | Fusión por campo y registro inicial único | Ajustes permite configurar vigencia y anticipo. Se cargaron valores iniciales de retención, que MACA debe confirmar (E-012 y E-019); su aplicación se probó después del 8 de diciembre (E-041) |
| Material (*material*) | Representa flores, insumos y adicionales con unidad y precio de compra | Fusión por campo; desactivación cuando está en uso | Implementado y cargado en QA; el contenido real no se reproduce (E-012 y E-016) |
| Modelo de ramo (*model*) | Representa un ramo, receta, variantes y fotografía opcional | Fusión por campo | Implementado; paquete completo validado y cargado en QA (E-014 y E-016) |
| Cliente (*client*) | Ficha mínima e historial de cotizaciones y pedidos | Fusión por campo y alias en el servidor | Ficha e historial implementados (E-015 y E-017). Fusión **Parcial** con una operación de servidor probada localmente y en simulador. Queda el recorrido de fusión con dos dispositivos (E-009 y CA-CAL-10); la anonimización se probó después del 8 de diciembre (E-041) |
| Cotización (*quote*) | Conserva líneas, precios utilizados, cliente, estado y salida pública | Protegida por revisión; congelada al enviarse | Implementada desde un ramo y para mostrador; otras entradas siguen abiertas (E-015 y E-017) |
| Pedido (*order*) | Conserva pedido, folio, entrega, estados, historial e instantánea heredada | Protegida por revisión; reserva única por cotización | Implementada en el alcance de piloto; plataforma y funciones ampliadas diferidas (especificación de pedidos; E-017) |
| Pago (*payment*) | Registra pagos informativos y reversas | Solo anexión; no edición ni borrado | Implementado con saldo derivado y tratamiento explícito de sobrepago (especificación de pedidos; E-017) |

*Nota.* Elaboración propia a partir del modelo de datos, las especificaciones de cotización y de pedidos, E-012–E-019 y E-041.

**Figura 5.2**

*Modelo conceptual de datos*

![Entidades principales y vínculos entre catálogo, cotización, pedido y pago](figuras/figura-5-2-modelo-conceptual-datos.png)

*Nota.* [Modelo de datos](../10-data-model.md) y especificación de pedidos.

El dinero se representa como enteros en centavos; cantidades y factores, como texto decimal; y los cálculos, con aritmética racional exacta. El redondeo se realiza al centavo en los totales definidos. Las referencias separan las líneas sujetas a factor de las que conservan su propio importe, y la cotización mantiene una instantánea para que cambios posteriores del catálogo no alteren una propuesta enviada (D-012, D-027 y D-044; E-013).

Los estados de la cotización son borrador, enviada, aceptada, rechazada y cancelada. La etiqueta «vencida» se deriva de la fecha. El pedido emplea siete estados y conserva su historial con autor, instante y motivo de corrección. Las entregas sucesivas se registran sin sustituir los eventos anteriores, mientras que los pagos se corrigen únicamente mediante reversas (D-017 y D-044; especificaciones de cotización y de pedidos).

El saldo se calcula como total menos pagos. También se ejercitaron el historial básico, los avisos de precios desactualizados y la agenda Hoy/Mañana (E-015, E-017 y E-018). La agenda semanal y el resumen ampliado pertenecen al alcance posterior al piloto. El modelo describe el último precio cobrado por ramo para la cotización por presupuesto, cuya implementación y verificación siguen pendientes, al igual que los reportes de temporada ([modelo de datos, sección 7](../10-data-model.md); [especificación de pedidos](../../../openspec/specs/product-orders/spec.md)).

La retención distingue la eliminación de datos personales de la conservación de folios, fechas, importes, recetas, origen y estado. El almacenamiento de valores iniciales de retención acredita que pueden registrarse. La aplicación de las reglas se probó después con datos ficticios y plazos provisionales (E-041; sección 6.1). Queda pendiente que MACA confirme los plazos. Por ello, el catálogo real cargado en QA no se interpreta como autorización para incorporar clientes, destinatarios o pedidos reales (D-019, D-029, D-039 y D-048; E-016).

## 5.4 Diseño de la experiencia

El diseño se orientó a las actividades compartidas por la titular y la socia, quienes atienden mensajes, cotizan, producen y coordinan entregas desde la tienda y desde casa. La persona de tienda recibe efectivo y entrega recolecciones, pero no utiliza el sistema; las usuarias registran esas acciones con su fecha efectiva. Las protopersonas y los recorridos se elaboraron por rol, sin incorporar datos personales, y sirvieron para revisar que las pantallas respondieran a problemas observados y no a una lista abstracta de funciones (D-003 y D-014; E-007; protopersonas del proyecto).


La primera versión funcional del catálogo fue rechazada porque no conservaba la identidad prometida: abría en materiales, empleaba vocabulario técnico y no mostraba fotografías. El plan de experiencia mantuvo el dominio y el cálculo validados, pero rehízo la navegación y las pantallas. Se adoptó la dirección B, «Marca del logo», con encabezado azul, acentos dorados, fondo crema, superficies de papel y una combinación de tipografía editorial para nombres e importes y sans serif para controles (D-045 y D-046; E-012 y E-014).

El lenguaje visible utiliza expresiones de florería y mensajes de guardado comprensibles. Los controles frecuentes emplean botones grandes y acciones de más y menos; la información técnica se sustituye por estados que indican si el trabajo quedó solo en el teléfono o ya llegó a la cuenta. Una prueba automática revisa el vocabulario y otra el contrato visual, de modo que la reaparición de términos prohibidos o de patrones genéricos constituya una regresión detectable (D-045–D-047; E-014, E-015 y E-019).

La revisión de experiencia combina comparación con la referencia, accesibilidad, recorridos e inspección con las diez heurísticas de Nielsen (1994), como se registró en E-015. La evaluación heurística identifica posibles problemas que luego se contrastan con las usuarias (Moran y Gordon, 2023). La sesión presencial de validación prevista para el 2 o 3 de diciembre no se realizó y se sustituyó por una confirmación a distancia (sección 5.5.13); al corte no se habían medido tiempos, errores ni finalización de tareas con la titular o la socia (D-043 y D-049; CA-SES-01–02).

La Figura 5.3 resume el flujo de cotización desde un ramo, y la Figura 5.4 compara el recorrido antes y después de habilitar la selección del ramo.

**Figura 5.3**

*Flujo de cotización desde un ramo*

![Flujo desde la selección del ramo hasta marcar la cotización como enviada](figuras/figura-5-3-flujo-cotizacion.png)

*Nota.* [E-015](../evidence/E-015-build-quoter.md).

**Figura 5.4**

*Recorrido desde Cotizar antes y después de habilitar la selección de un ramo*

![Diagrama comparativo de la opción Desde un ramo antes y después de habilitar el flujo](figuras/figura-5-4-cotizar-antes-despues.png)

*Nota.* Diagrama estructural de elaboración propia. Compara el aviso de la versión de E-014 con el acceso al catálogo en la de E-015. [E-014](../evidence/E-014-maca-experience.md) y [E-015](../evidence/E-015-build-quoter.md).

### Protocolo de diseño y revisión

El protocolo se formalizó el 30 de noviembre a partir del rediseño de «Precios y descuentos». La primera propuesta de #121 repartía una tarea en tres pantallas y mostraba alrededor de 25 elementos. La lista E1 la concentró en una pantalla con unos 12 elementos y sin líneas de ayuda. El análisis identificó un problema de nomenclatura: el porcentaje que aparecía en el nombre debía corresponder a la proporción entre el factor de la referencia y el del precio completo. Así se pudo corregir la etiqueta y dejar la calculadora como herramienta complementaria. La sección 5.5.8 distingue el alcance de estas decisiones y su programación ([protocolo de diseño](../ux/08-protocolo-de-diseno.md); [retrospectiva de #121](../ux/09-aprendizajes-121.md)). La Tabla 5.4 resume el protocolo vigente al corte.

**Tabla 5.4**

*Protocolo de diseño vigente al corte*

| Paso | Regla | Evidencia esperada |
|---|---|---|
| 0. Problema y modelo mental | Comprobar si basta corregir un dato, valor inicial o nombre. Describir las palabras, unidades y decisiones de las floristas con su fuente | Descripción breve de la tarea sustentada en la hoja, una entrevista o una decisión del proyecto |
| 1. Una tarea por pantalla | Hasta 12 elementos a 360 × 800 y cero líneas de ayuda por defecto. Se excluye la barra de pestañas. Una lista que crece cuenta como un elemento y cada fila admite hasta tres piezas | Captura y conteo en la auditoría del paso 5 |
| 2. Comprensión y jerarquía | El título expresa el propósito. Se toma la escala de la pantalla aprobada más cercana. En frío se comprueban propósito y acción. En el primer vistazo se comprueba que la acción no atraiga la mirada antes que la información principal y que esta figure entre las primeras tres zonas | Captura sin explicación previa y copia desenfocada. Se registra el resultado real |
| 3. Patrones existentes | Reutilizar el alta en la propia lista, la opción de deshacer una baja y los gestos visuales ya aprobados. El acento dorado se limita a un elemento | Comparación con la referencia de la misma familia y revisión de accesibilidad |
| 4. Prototipo y elección | Presentar dos o tres alternativas en la primera ronda, incluida la variante más sencilla, con crítica externa. Después se corrige lo pedido. Tras tres rondas sin acuerdo se comparan la más sencilla y la mejor variante | Alternativas, crítica y alternativa elegida antes de programar |
| 5. Auditoría | Registrar la evidencia de los pasos anteriores. Una revisión adversarial de interfaz abarca el código y el diseño | Tabla de auditoría y revisión independiente. Si un diseño elegido falla una prueba, se conserva el fallo y se anota su aceptación |

*Nota.* Elaboración propia a partir del [protocolo de diseño](../ux/08-protocolo-de-diseno.md).

Las instrucciones de los asistentes de programación incorporaron el protocolo, tanto en las generales del repositorio como en las reglas que se aplican según el tipo de archivo. En Claude Code, unos comandos automáticos (*hooks*) recuerdan el protocolo y comprueban que el prototipo modificado tenga un registro vigente de prueba. El programa de prueba en frío presenta una captura a un modelo de visión local que simula a una florista familiarizada con el taller, sin conocimiento previo de esa pantalla. Con una copia desenfocada, el modelo identifica las zonas que atraen la mirada y el programa determina el veredicto del primer vistazo. El registro conserva el resultado y, cuando una falla se acepta, la razón ([#150](https://github.com/IgnacioBarEsp/maca-cotizador/issues/150), [#152](https://github.com/IgnacioBarEsp/maca-cotizador/issues/152) y [#154](https://github.com/IgnacioBarEsp/maca-cotizador/issues/154)). La Tabla 5.5 compara su aplicación antes y después de esos ajustes.

**Tabla 5.5**

*Cambios en las instrucciones de los asistentes y observaciones de su aplicación*

| Aspecto | Antes | Después |
|---|---|---|
| Inicio del diseño | Se partía del modelo mental | Se comprueba primero si basta corregir el dato o el nombre |
| Prueba en frío y primer vistazo | La persona simulada desconocía el contexto. Se exigía que el dato principal atrajera primero la mirada | La persona simulada conoce el taller. Se admite que el título o la foto se vean primero si la acción mantiene su posición y el dato aparece entre las tres primeras zonas |
| Rondas y crítica | La calculadora pasó por siete rondas y recibió crítica externa en la sexta | La lista A de Clientes se eligió en una ronda de tres alternativas con crítica externa |
| La misma lista A con ambos criterios | Identificó el propósito y la acción. Falló el primer vistazo porque se veía primero el título | Identificó el mismo propósito y acción. Pasó el primer vistazo en dos de dos corridas. La variante M1, cuyo botón dominaba la lectura, falló con ambos criterios |

*Nota.* Elaboración propia a partir de la [retrospectiva de #121](../ux/09-aprendizajes-121.md), apartados sobre cambios, comparativa y límites.

La comparación de la misma captura, con las mismas zonas observadas en el mismo orden, muestra que el veredicto del primer vistazo pasó de FALLA a PASA. Los conteos de rondas corresponden a dos tareas de complejidad distinta. Las respuestas del modelo variaron entre corridas y queda por contrastar con las floristas la interpretación del distintivo dorado de la lista. El ajuste de esas instrucciones a partir de estas observaciones documenta una aplicación de la competencia de mejora continua. La medición con las usuarias se describe en la sección 5.5.13.

La reorganización posterior dejó cinco destinos: Cotizar, Pedidos, Clientes, Catálogo y Ajustes. La carga desde Excel se ubicó en Catálogo; vigencia y anticipo pasaron a «Reglas de tus cotizaciones»; y vibración, avisos y movimiento quedaron en «Preferencias». Estas preferencias se guardan solo en la instalación o dispositivo (SecureStore en móvil y el almacenamiento local del navegador en web) y no entran en la cola de sincronización. Los avisos solo pueden activarse en una aplicación móvil compatible y con cuenta vinculada; en web o sin cuenta, el control se deshabilita y explica el motivo (especificación de experiencia; E-019).

Las comprobaciones de accesibilidad incluyeron nombres, roles, contraste, foco y dimensiones. En Pedidos se corrigieron desbordamientos a 360 px y se verificaron 166 observaciones con mínimo de 48 × 48 px; en Ajustes se corrigió el contraste de los interruptores. No obstante, la revisión completa de TalkBack y el movimiento del indicador al cargar las preferencias y del interruptor durante su uso permanecen abiertos, los dos casos de movimiento en #127. Estas condiciones impiden presentar toda la aplicación como validada en accesibilidad o reducción de movimiento (E-017 y E-019; E-019-revision-adversarial).

## 5.5 Implementación por bloques

La implementación se organizó según las prioridades de D-043, con el orden de integración descrito en la introducción. La Tabla 5.6 agrupa los bloques por tema. Los conteos de pruebas corresponden a la versión indicada para cada bloque (E-011–E-036).

**Tabla 5.6**

*Bloques de implementación y alcance verificado*

| Bloque | Resultado principal | Evidencia y límite |
|---|---|---|
| Modelo y criterios | Siete entidades y 60 criterios en nueve grupos | E-011; trabajo de diseño, no código de producto |
| Base y catálogo | Dominio compartido, Worker, app, almacenes, catálogo e importación | E-012; verificación local con datos ficticios |
| Cálculo | Aritmética racional y validación privada | E-013; cinco casos y diagnóstico, sin publicar valores |
| Experiencia MACA | Dirección B, vocabulario, fotos y receta ajustable | E-014; navegador y revisión adversarial, con pruebas físicas posteriores |
| Cotizador | Cotización desde ramo, cliente, historial, tarjeta y sincronización | E-015; QA, Edge, Android emulado y S21 |
| Catálogo completo | Paquete con insumos, ramos, tamaños y fotos; carga idempotente | E-016; paquete real en QA, no en las cuentas definitivas |
| Entrega continua | QA con comprobaciones de salud y reversión; APK privado firmado y verificado | Especificación de entrega continua y tareas del cambio; entorno de prueba |
| Pedidos | Conversión, mostrador, folio, estados, pagos, comprobante, agenda y avisos | E-017; alcance de piloto, con funciones ampliadas diferidas |
| Deuda de producto | Actualización de borradores, avisos y recuperación de fotos; compuertas de QA | E-018; limpieza automática de KV retirada por riesgo de pérdida |
| Nuevo orden y Ajustes | Cinco pestañas, carga en Catálogo y preferencias locales | E-019; app y Shared verificados, Worker sin cambios |
| Precios y descuentos | Lista E1, nombres por porcentaje real, calculadora G1 y protocolo v3 | E-020; integrado el 1 de diciembre (#162), verificado en Edge |
| Relaciones con clientes | Lista A y ficha de la clienta (primera parte de #134) | E-021; Edge y Galaxy S21 con APK de QA |
| Acciones en el lugar | Editor, detalle y conversión de pedidos, filtros, ficha del ramo, vista previa, comprobante y fechas especiales | E-022–E-033; Edge con datos ficticios y recorridos específicos en emulador Android; pruebas físicas pendientes |
| Catálogo con pestañas | Pestañas, cuadrícula de fotos y alta por tipo | E-034; Edge y Galaxy S21, sin lector de pantalla |
| Texto grande y confirmaciones | Texto al 200 % sin palabras partidas; confirmaciones junto al control y acciones en renglones | E-035 y E-036; Edge, con S21 y TalkBack en el siguiente lote |

*Nota.* Elaboración propia a partir de los cambios archivados y E-011–E-036.

### 5.5.1 Base del producto, catálogo y cálculo

El primer bloque implementó el código compartido, el Worker y la aplicación Expo. Incluyó validación del diccionario, almacenamiento cifrado, vinculación, sincronización, catálogo, recetas, factores configurables e importación de una lista ficticia. E-012 registró 47 pruebas compartidas, 82 del servidor y 55 de la aplicación, además de tipos, exportación web y recorridos manuales en navegador. El bloque no desplegó producción ni cargó datos reales (E-012).

El motor utiliza aritmética racional y conserva los importes como centavos enteros. E-013 comprobó los cinco casos privados y el diagnóstico ya descritos. Con el cotizador se verificó además el catálogo ficticio de demostración: el 28 de noviembre se cargaron en QA, mediante las pantallas reales, 20 insumos y ocho ramos con receta y fotografía; los ocho resultados de referencia esperados coincidieron y la segunda cuenta ficticia recibió la información. De este modo, el catálogo ficticio quedó verificado en QA, sin confundirlo con el catálogo real de MACA (D-030; E-013 y E-015).

### 5.5.2 Experiencia MACA y cotizador desde un ramo

El rediseño incorporó la dirección B, fotografías de ramos ficticios, receta ajustable y controles accesibles. El bloque registró 47 pruebas compartidas, 88 del Worker y 97 de la aplicación, con revisión de 83 controles en nueve pantallas a 360 × 800 px. Las correcciones posteriores a la revisión adversarial cubrieron cola de fotografías, mensajes de guardado, dimensiones y compatibilidad de formatos. Las pruebas con personas y TalkBack no se dieron por realizadas en ese bloque (E-014; tareas del cambio archivado de experiencia).

El cotizador permitió iniciar desde un ramo, ajustar cantidades sin modificar el original, elegir cliente, decidir el precio final y compartir una tarjeta. Incorporó historial, estados, vigencia derivada y congelamiento de la propuesta. La tarjeta y el texto usan una proyección pública; las pruebas con centinelas comprobaron que no salieran valores internos, notas, teléfono ni imágenes de referencia. La fotografía de la tarjeta procede del catálogo y su llave queda congelada al enviar (D-047; especificación de cotización; E-015).

E-015 documentó 72 pruebas compartidas, 98 del Worker y 137 de la aplicación en una de sus verificaciones, y 16 escenarios de Edge sin errores de consola. Después de las correcciones adversariales, la evidencia registró 74 pruebas compartidas, 100 del Worker y 163 de la aplicación. En la revisión de cierre, posterior, la aplicación sumaba 178 (sección 4.7.1). En el Galaxy S21 se probaron sincronización, trabajo sin conexión, reconexión, compartir a un chat propio, hápticos y almacenamiento cifrado. La revisión de accesibilidad leyó el árbol del teléfono, pero no constituyó un recorrido completo con TalkBack (E-015). La Figura 5.5 muestra la tarjeta compartible en el Galaxy S21.

**Figura 5.5**

*Tarjeta de cotización compartible en Galaxy S21*

![Vista previa de una cotización con ramo y cliente ficticios y campos monetarios ocultos](figuras/figura-5-5-tarjeta-sanitizada.png)

*Nota.* [E-015](../evidence/E-015-build-quoter.md), prueba en Galaxy S21 con ramo y cliente ficticios. Importe y anticipo ocultos.

### 5.5.3 Carga del catálogo completo

El bloque de carga completa definió un paquete único con flores e insumos, ramos, recetas, tamaños y fotografías. Antes de escribir, la aplicación presenta un plan con elementos nuevos, existentes y problemas. La idempotencia por nombre evita duplicados; una receta con una flor desconocida queda fuera; y las fotografías se validan por contenido, tamaño y capacidad de decodificación. E-016 registró 86 pruebas compartidas y 168 de la aplicación, con revisión adversarial corregida y barrido de privacidad sin nombres reales ni fotografías en el diff (D-048; E-016).

En QA, el primer plan del paquete ficticio encontró dos ramos nuevos, ocho ramos y veinte insumos existentes y un ramo inválido. Al repetir el mismo archivo, los dos ramos pasaron a figurar como existentes. El segundo plan registró diez ramos existentes y cero altas, conservó el diagnóstico de la fila inválida y dejó deshabilitada la carga. En una ejecución privada posterior, el paquete real contenía 25 flores e insumos, 22 ramos y 22 fotografías, con un plan sin problemas. La carga incorporó 24 flores e insumos porque uno ya existía con el mismo nombre. Los 22 ramos y sus fotografías llegaron al Galaxy S21. La cuenta conservó también los elementos ficticios de la prueba (E-016).

D-048 autorizó ensayar en QA con el catálogo real. D-039 conserva el ensayo previo de restauración para desplegar y cargar los datos en las cuentas definitivas, como exige CA-CAL-16. Los casos y el entorno de la medición con MACA se regían por el protocolo de medición por formulario (§5.5.13), cancelado el 11 de diciembre de 2026 (D-052). En la carga definitiva se deberán revisar los elementos marcados como existentes, ya que conservan el precio registrado en la cuenta de destino (D-039 y D-048; E-016).

### 5.5.4 Pedidos, pagos, comprobante y avisos

El bloque de Pedidos (#123) implementó la conversión de cotizaciones aceptadas y la venta de mostrador con una intención local durable e idempotente. En el Worker, cotización, pedido, pago inicial, folio, índices e idempotencia se procesan en un lote atómico. Las pruebas con fallo inyectado no dejaron filas parciales y el reintento devolvió el mismo resultado canónico. En D1 local también se probaron carreras de conversión y reversa, pagos concurrentes, borrado, recuperación tras reinicio y preservación de entregas sucesivas (especificación de pedidos; E-017).

La interfaz incluye el asistente de entrega, los siete estados con palabras de florería, el anillo de pagos, el comprobante, la agenda Hoy/Mañana y avisos locales genéricos. La proyección del comprobante excluye por defecto receta, costos, referencias, notas, teléfono, destinatario, domicilio completo y mensaje de tarjeta. Una sola acción entrega texto e imagen cuando la plataforma lo admite; en la prueba física se abrió el compositor de WhatsApp y se canceló antes de elegir un chat o enviar (E-017).

En Edge se repitieron 21 vistas a 360 × 800 con 166 observaciones de controles, dimensiones mínimas de 48 × 48 px y cero errores de consola en la verificación de cierre. En el Galaxy S21, la versión 0.3.1 comprobó pedidos propios y de mostrador, corrección y segunda entrega, saldo y liquidación, comprobante y trabajo sin conexión. El sobrepago quedó verificado en pruebas de dominio, Worker y componentes, no en un recorrido físico. Dos pedidos creados en modo avión conservaron sus folios al sincronizar con QA. La prueba física cubrió la creación y recuperación de esos pedidos. El recorrido de pago y cambio de estado sin conexión con sincronización en Android y web sigue pendiente (CA-CAL-01). Un aviso genérico apareció en pantalla bloqueada después de adelantar controladamente el reloj del teléfono; posteriormente se restauró la configuración (E-017). La Figura 5.6 muestra el comprobante en el Galaxy S21.

**Figura 5.6**

*Comprobante de pedido en Galaxy S21*

![Vista previa de un comprobante de pedido ficticio con folio, estado y liquidación](figuras/figura-5-6-comprobante-sanitizado.png)

*Nota.* [E-017](../evidence/E-017-build-orders.md), versión de prueba 0.3.1 con datos ficticios y montos ocultos.

Las suites finales del bloque informaron 93 pruebas compartidas, 115 del Worker y 267 de Vitest más nueve de Node en la aplicación. El ensayo local de exportación e importación conservó, según sus huellas digitales, las tablas verificadas y el saldo ficticio; la alternancia entre Worker actual y anterior conservó registros e índices. No obstante, el cotejo de invariantes antes y después de la reversión remota de QA, la revisión física bidireccional completa y la revisión completa de TalkBack continuaron abiertos. La aprobación de la titular de los datos y las confirmaciones de MACA seguían pendientes, por lo que el bloque no acredita un piloto empresarial ([E-017](../evidence/E-017-build-orders.md) y [su revisión](../evidence/E-017-revision-adversarial.md)).

### 5.5.5 Corrección de deuda y compuertas abiertas

El bloque #128 resolvió tres deudas: un borrador ya compara sus referencias guardadas con las actuales y puede actualizarlas conservando el precio escrito y su motivo; los avisos conservan la progresión de opacidad al cambiar o retirarse; y una fotografía rechazada conserva su copia local y ofrece acciones de recuperación. E-018 registró 86 pruebas compartidas, 101 del Worker y 188 de la aplicación más tres de exportación, con la comprobación de tipos y la exportación web aprobadas (E-018).

La limpieza automática de fotografías huérfanas se retiró del alcance. La revisión mostró que una imagen sin referencia en D1 podía pertenecer todavía a un borrador local o a un respaldo; eliminarla habría introducido un riesgo de pérdida. La deuda permanece abierta hasta diseñar candidatas explícitas, referencias materializadas, periodo de gracia y restauración conjunta de D1 y KV (E-018; registro de deuda técnica).

En QA, Edge y Chrome recuperaron un borrador ficticio y el aviso de cambios pendientes después de cerrar y reabrir sin conexión, aunque ninguno obtuvo reserva contra desalojo. Una credencial auténtica vencida fue rechazada (respuesta 401, no autorizado) en vinculación y descarga, sin modificaciones en las 13 tablas revisadas. La prueba con una credencial auténtica de otro proyecto siguió sin ejecutarse por falta de una credencial ficticia disponible; no se convirtió esa omisión en una prueba superada. La medición en hardware Android de la salida parcial del aviso también quedó pendiente (D-041; E-018).

### 5.5.6 Nuevo orden de la aplicación y Ajustes

El bloque #126 sustituyó «Más» por «Ajustes» y fijó el orden Cotizar, Pedidos, Clientes, Catálogo y Ajustes. La ficha conserva su función en Clientes, la importación se trasladó a Catálogo y Ajustes reúne precios, reglas, preferencias, cuenta y ayuda. Las entradas muestran valores vigentes de la aplicación en lugar de descripciones genéricas, salvo Ayuda, cuya excepción quedó especificada (especificación de experiencia; E-019).

La importación se reorganizó en elegir archivo, revisar el plan y confirmar, conservando las validaciones y el pegado desde Excel. Las preferencias de vibración, avisos y movimiento se almacenan localmente, persisten al reiniciar y no escriben en el protocolo. Las pruebas también cubrieron retorno entre versiones, cancelación de avisos, navegación hacia atrás y nombres de pantalla en los mensajes de recuperación (E-019).

E-019 registró 345 pruebas de la aplicación en 39 archivos y 93 compartidas, con la comprobación de TypeScript y OpenSpec aprobada. El Worker no cambió. Diez composiciones compararon Galaxy S21 y Edge a 360 px con el prototipo aprobado. La revisión adversarial terminó sin hallazgos bloqueantes ni graves abiertos. Quedaron pendientes dos casos de #127: el giro del indicador durante el arranque mientras se cargan las preferencias y el desplazamiento del pulgar al cambiar un interruptor con la reducción de movimiento ya activa. También quedaron pendientes el uso de la API pública del selector de archivos y una prueba táctil de un aviso real en esa instalación sin cuenta ([E-019](../evidence/E-019-reorganize-app-settings.md) y [su revisión, R-02](../evidence/E-019-revision-adversarial.md)). La Figura 5.7 compara el prototipo de Ajustes con la aplicación en el teléfono y en Edge.

**Figura 5.7**

*Ajustes y barra de cinco pestañas*

![Comparación de Ajustes entre el prototipo, Galaxy S21 y Edge](figuras/figura-5-7-ajustes-sanitizado.png)

*Nota.* [E-019](../evidence/E-019-reorganize-app-settings.md), comparación con el prototipo en Galaxy S21 y Edge. Ejemplos comerciales y valores operativos ocultos.

### 5.5.7 Entrega continua y versiones de prueba

El cambio de entrega continua (#125) actualizó la entrada del repositorio y automatizó dos recorridos. El primero despliega Worker y web en QA cuando cambian archivos de producto en la rama principal, aplica las migraciones previstas y verifica que el servidor y la página respondan. Si una de esas comprobaciones falla, intenta restaurar la versión anterior y marca la ejecución como fallida. El segundo construye un APK arm64 de vista previa, verifica versión, firma y alineación, y adjunta el instalador, su huella SHA-256 y las notas a una publicación privada en GitHub. Las tareas sin secretos se omiten de forma explícita (especificación de entrega continua).

Las tareas 6 y 7 documentan el ensayo de QA, la restauración automática provocada a propósito con una comprobación inválida y la instalación de la versión 0.2.0 en el Galaxy S21. La tarea 8 registra las correcciones de seguridad y la publicación de la versión 0.2.1 con el mismo certificado. E-017 documenta pruebas en el teléfono con las versiones 0.3.0 y 0.3.1. En la base integrada al 30 de noviembre, el archivo de configuración declaraba la versión 0.4.0; la versión al 8 de diciembre se indica en la sección 5.5.10 ([tareas 6 a 8 del cambio de entrega continua](../../../openspec/changes/archive/2026-11-29-add-release-pipeline/tasks.md); [E-017](../evidence/E-017-build-orders.md)).

Estos artefactos acreditan una cadena repetible de entrega y recuperación en el entorno de prueba. No sustituyen las comprobaciones de datos, la configuración de las cuentas de MACA ni la aprobación del despliegue de producción. En particular, la existencia de una versión instalable publicada no implica que la versión haya sido entregada a la titular o a la socia ni utilizada durante un piloto (especificación de entrega continua; D-039 y D-041). La Figura 5.8 resume el flujo de entrega continua.

**Figura 5.8**

*Flujo de entrega continua a QA y versión privada de Android*

![Rutas de despliegue a QA, restauración y publicación privada del APK](figuras/figura-5-8-entrega-continua.png)

*Nota.* Elaboración propia con base en la [especificación de entrega continua](../../../openspec/specs/release-pipeline/spec.md) y las [tareas 6 a 8 del flujo ensayado](../../../openspec/changes/archive/2026-11-29-add-release-pipeline/tasks.md). El despliegue mostrado corresponde a QA.

### 5.5.8 Precios, descuentos y clientes

**Precios y descuentos (#121).** El 1 de diciembre de 2026 se integraron en la rama principal la lista E1 de precios y descuentos, los nombres por porcentaje real y la calculadora G1 (#162). El porcentaje del nombre se calcula al dividir el factor de la referencia entre el factor del precio completo, multiplicar el cociente por cien y redondearlo para presentarlo; el importe se sigue calculando con el factor guardado. El cambio llevó el protocolo de sincronización a su tercera versión: el servidor rechaza a las aplicaciones de versiones anteriores antes de entregarles o aplicarles datos, y la aplicación conserva sus operaciones pendientes si el servidor rechaza su envío. En Edge a 360 × 800 se comprobaron el contraste, el ajuste, el teclado y el guardado de G1 con datos ficticios. La comparación con la hoja del taller se presenta en el capítulo VI ([E-020](../evidence/E-020-prices-and-discounts.md)).

**Relaciones con clientes (primera parte de #134).** El mismo día se integraron la lista elegida y la ficha de la clienta. Cada fila muestra el nombre y un dato de la relación, junto al distintivo de clienta de casa cuando corresponde, y omite precios, saldos, folios y estados. La ficha reúne el canal de contacto, las acciones para escribir y llamar, las cotizaciones que se volvieron pedido, la nota y el historial sin importes. En el Galaxy S21, con un APK de QA cuya huella digital se verificó en el teléfono, se comprobaron la lista, una ficha con cuatro movimientos y los objetivos táctiles de 48 px. La prueba física encontró que un nombre de dos líneas partía el dato a media palabra; se corrigió y se volvió a verificar en el teléfono. La revisión independiente del código encontró dos hallazgos graves y ninguno bloqueante, que se corrigieron antes del cierre. La segunda y la tercera parte conservan su alcance en #134 ([E-021](../evidence/E-021-client-relationships.md)).

### 5.5.9 Acciones en el lugar

Entre el 1 y el 4 de diciembre de 2026 se rediseñaron las pantallas de cotización y de pedidos con un mismo principio: una acción sencilla, como renombrar, anotar un pago o cambiar la fecha, se resuelve junto al dato que se toca, sin abrir un formulario ni una pantalla aparte. Cada cambio inventarió las acciones de su pantalla antes y después, presentó alternativas conforme al protocolo de diseño (§5.4) y se programó la alternativa elegida. La Tabla 5.7 resume los cambios.

**Tabla 5.7**

*Acciones en el lugar y sus evidencias, del 1 al 4 de diciembre de 2026*

| Pantalla | Cambio principal | Evidencia |
|---|---|---|
| Editor de cotización | La receta, el tamaño y el precio escrito se ajustan en la misma vista | E-022 |
| Detalle del pedido | Estado, anticipo, pagos, entrega y cancelación se resuelven junto al estado, sin paneles aparte | E-023 |
| Convertir en pedido | Fecha, entrega, turno, dirección, quien recibe, tarjeta y anticipo en una sola pantalla de filas | E-024 |
| Historial y agenda | El filtro se elige desde el título y la búsqueda abarca todos los estados o días | E-025 |
| Ficha del ramo | Nombre editable en el lugar, receta con búsqueda integrada y tamaños editables | E-026 |
| Cotizador | El precio se mantiene consistente al cambiar de tamaño | E-027 |
| Recuperación de pagos | Un pago ya anotado muestra el pedido original y la acción «Ver el pedido» | E-028 |
| Carga desde Excel | Se protege la fuente vigente y los errores se corrigen en el archivo | E-029 |
| Vista previa y comprobante | «Compartir» junto a la tarjeta de la cotización y fijo al pie del comprobante | E-030 y E-031 |
| Inicio de Cotizar | Sin barra de marca; los modos futuros se muestran como «Muy pronto» | E-032 |
| Fechas especiales | Un aviso prepara un precio de promoción que la florista decide guardar y aplicar | E-033 |

*Nota.* Elaboración propia a partir de E-022 a E-033. Las capturas y los recorridos usan datos ficticios.

El editor conserva la exactitud del cálculo: en siete casos, entre ellos un tallo más, una sustitución, un tamaño mayor con temporada y un precio escrito con su motivo, el precio y la ganancia coincidieron al centavo con el cálculo de referencia ([E-022](../evidence/E-022-quote-editor-in-place.md)). Las demás pantallas se verificaron con recorridos reproducibles en Edge, con datos ficticios y la red saliente bloqueada. Cada cambio cerró con una revisión adversarial independiente; varias encontraron problemas graves, como los cuatro de la consistencia del precio al cambiar de tamaño, y todos se corrigieron antes de archivar (E-026 a E-031). En Android 15 emulado se verificaron el editor (E-022), detalle y conversión (E-024), filtros (E-025), ficha del ramo (E-026), consistencia del precio (E-027), recuperación de pago (E-028), importación (E-029), vista previa (E-030), comprobante (E-031), inicio de Cotizar (E-032) y fechas especiales (E-033). TalkBack en emulador se comprobó para el foco de filtros, ficha e inicio (E-025, E-026 y E-032); estos recorridos no sustituyen las pruebas físicas ni una revisión completa del lector.

### 5.5.10 Catálogo con pestañas, texto grande y confirmaciones junto al control

**Catálogo con pestañas (#120).** El catálogo pasó de un control segmentado a dos pestañas con su propia posición, una cuadrícula de fotografías común a ramos e insumos, un buscador compartido por nombre o sinónimo y un botón «+» que abre la ficha del tipo que se está viendo. La carga desde Excel y el interruptor de productos no disponibles quedaron al pie de cada cuadrícula. La búsqueda se midió con 200 ramos y 500 insumos: la mediana fue de 0.31 ms por tecla y el máximo de 1.05 ms, muy por debajo de un cuadro de 16 ms. En el Galaxy S21 la cuadrícula se midió también con el catálogo real de la cuenta de QA, y abrir Catálogo pasó de un cuadro de 77–81 ms a cuadros de 5–17 ms después de diferir el montaje del lado oculto. El lector de pantalla quedó fuera de esa verificación ([E-034](../evidence/E-034-catalog-tabs-grid.md)).

**Texto al 200 % (#190).** Con el texto del navegador al 200 % en Edge, a 320 y 360 px, ninguna palabra se parte. Los nombres de las pestañas y el precio de la vista previa crecen hasta 1.2 veces y el título del catálogo hasta 1.5 veces; los elementos que ya no caben se apilan. Un precio de cinco cifras también quedó en una línea dentro de su recuadro, y una prueba automática del contrato de diseño impide reintroducir el problema. Queda una advertencia abierta: con el texto al 130 % a 320 px, la palabra «presupuesto» todavía se parte en la fila «Muy pronto» de Cotizar, porque el apilado empieza al 150 %. La comprobación con el tamaño de letra más grande de Android, en el Galaxy S21 y con TalkBack, quedó para el siguiente lote ([E-035](../evidence/E-035-large-text-one-line.md)).

**Confirmaciones junto al control (#201).** Las preguntas del momento, como salir sin guardar o borrar un ramo, se contestan en una ventana que nace del control tocado; las acciones de Ajustes y de Pedidos se leen como renglones, y los avisos como notas. Desaparecieron 21 botones con forma de caja blanca y la tarjeta de «Tu cuenta», y los 20 avisos de advertencia pasaron de recuadro a línea de texto. Las demás tarjetas, etiquetas y avisos informativos o de error quedaron fuera del cambio. La revisión independiente de código y diseño terminó sin hallazgos bloqueantes ni graves; la comprobación en el Galaxy S21 y con TalkBack también quedó para el siguiente lote ([E-036](../evidence/E-036-house-confirmations-and-rows.md)).

La versión de la aplicación declarada en la base integrada al corte es la 0.5.0 ([configuración de la aplicación](../../../product/app/app.json)). Las suites de esa base se presentan en el capítulo VI.

### 5.5.11 Rediseños y funciones del 10 al 14 de diciembre

El 10 de diciembre se rediseñaron cinco recorridos con el protocolo de la sección 5.4. El detalle del pedido reúne arriba la hora, quién recoge y el estado (E-048). Apartar exige escribir la fecha, y la venta en tienda se registra pagada y entregada con una sola acción (E-050). El editor deja a la vista los precios de la regla, el costo y el precio final (E-051). La carga desde Excel pasó de tres pantallas a una, marca lo que entró y permite deshacerlo (E-053). En Clientes se busca antes de agregar, y la hoja de alta avisa cuando el teléfono ya pertenece a otra ficha (E-056). Estas pantallas modifican o sustituyen las descritas en las secciones 5.5.4, 5.5.6 y 5.5.8 a 5.5.10, que se conservan como registro de su construcción. Los cinco recorridos se comprobaron en Edge; el Galaxy S21 y TalkBack quedaron pendientes. Su costo en toques se presenta en la sección 6.6.

El 11 de diciembre se integraron tres rediseños más y dos correcciones de pantalla. En Cotizar, el botón de la tarjeta es siempre el siguiente paso («Enviar», «Ya aceptó» y «Apartar el pedido»), y ningún texto afirma que el mensaje salió: al volver de compartir, la florista indica si la mandó (E-057). En Ajustes, quitar una fecha propia o un aviso, descartar cambios de precios y borrar un cambio que el servidor rechazó ofrecen «Deshacer» en el mismo renglón, y desapareció la acción de restaurar las fechas de México, que ahora solo se apagan (E-059). El detalle de un pedido con envío muestra el teléfono de quien recibe, con «Llamar» y «Escribir», y el costo del envío (E-067). En Catálogo, cambiar de pestaña con cambios sin guardar o con una carga de Excel lista pregunta antes de descartarlos (E-066). Las fotografías muestran una silueta mientras cargan, sin pulso cuando se pide reducir el movimiento, comprobado en pruebas automatizadas (E-068). Estas pantallas modifican las descritas en las secciones 5.5.2, 5.5.4, 5.5.6, 5.5.9 y 5.5.10, y se comprobaron en Edge; el Galaxy S21 y TalkBack quedaron pendientes.

Dos cambios no tienen pantalla nueva. La noche del 10 de diciembre, después de la versión a68ae5a, se integró la protección del servicio: el Worker rechaza los envíos demasiado grandes y limita las solicitudes por dirección y por cuenta, comprobado en pruebas locales y sin comprobar en el servicio publicado (E-054). El 11, la versión web pasó a usar seis fuentes propias que se guardan para trabajar sin conexión, y su JavaScript principal pesa 15 % menos sin comprimir (9 % comprimido); una prueba de punta a punta revisa la versión publicada en QA sin iniciar sesión (E-065; [PR #279](https://github.com/IgnacioBarEsp/maca-cotizador/pull/279)). Sus resultados se presentan en la sección 6.1.

Del 12 al 14 de diciembre se integraron en la rama principal los cambios que seguían en ramas de trabajo al corte anterior, cada uno con su especificación archivada y su evidencia (E-073 y E-074 conservan pendientes de revisión de diseño y capturas), y con la alternativa elegida por delegación y registrada en la galería de diseño del proyecto:

- **Sincronización sin pérdidas silenciosas.** Un pedido o pago que el servidor rechaza aparece «por revisar» con su motivo, y lo que una restauración le quitó a la cuenta se lista para volver a capturarlo (E-064). Si entra otra cuenta en el teléfono, lo que no se envió se aparta y se relee antes de borrar nada, y vuelve cuando entra su dueña (E-070; D-053 a D-056). Una cotización ya no puede apuntar a una clienta borrada, y una fila de lo perdido puede ocultarse con «Ya lo capturé» sin borrar su copia (E-075, P-19 B). Los datos personales vencidos también se borran de las copias del teléfono ([#222](https://github.com/IgnacioBarEsp/maca-cotizador/issues/222)).
- **Las tres formas de cotizar.** La cotización por presupuesto propone los ramos que entran en un monto, sin bajar del precio mínimo, y muestra el último precio cobrado (E-073). El ramo especial arma la receta flor por flor con − y + y comparte una lista de flores sin costos (E-074). Ambas formas se eligieron con la variante A de P-09 y la pantalla de inicio ya no las muestra como «Muy pronto». Sus evidencias siguen abiertas: E-073 tiene pendientes las capturas y la revisión adversarial, y E-074, la re-revisión, la mitad de diseño en Edge y las capturas.
- **Entrega y comprobante.** Los turnos de entrega, los días sin envío y las zonas se programan en Ajustes; cambiar las horas de un turno con pedidos conserva lo prometido, y dos teléfonos que editan a la vez no se pisan (E-072; P-11 B′; D-057 y D-059). En un envío con costo, el comprobante suma «Ramo» y «Envío» antes del total (E-071; P-15 A′).
- **Cuentas con rol.** Ajustes reúne «Cuenta» y, para la administradora, «Personas», donde aprueba o rechaza a quien pide acceso, cambia permisos y quita el acceso (E-076; P-21 B y P-22 B).
- **Excel en formato .xlsx.** La carga del catálogo acepta archivos .xlsx, reconoce columnas con otros nombres y muestra en dos grupos qué columnas usó y cuáles dejó fuera (E-077; P-23 B).
- **Seguridad y producción.** La auditoría de seguridad (#232), todavía en curso, corrigió en tres partes el límite de solicitudes del Worker, la validación de entradas, la conexión del teléfono solo por HTTPS y las cabeceras de la versión web (PR #299, #300 y #301); los avisos de dependencias con arreglo compatible se corrigieron y los que quedan son de herramientas de desarrollo (sección 6.1). Los flujos de producción, el APK firmado, el alta y la baja de cuentas y el vigilante del respaldo quedaron integrados sin desplegar (E-069), y las guías 07 y 08 describen la publicación, el traspaso a las cuentas de MACA y la reversa.

El 14 de diciembre se cerraron además, antes del código, cinco rondas de diseño: la Ayuda (P-24 A2), Cuenta con el estado del guardado (P-25 B-R2), la imagen de referencia (P-26 A2), los resultados de la temporada (P-27 C2), que se programaron ese mismo día con entrada desde Pedidos ([PR #322](https://github.com/IgnacioBarEsp/maca-cotizador/pull/322)), y el Club Florece (P-28, A3 con cambios). Ese mismo día se escribieron el manual técnico, el guion de capacitación, el guion de pruebas en el Galaxy S21 y el protocolo de usabilidad con las floristas, que no toma tiempos (guías 09 a 11; Anexo B). También se integró la regla de dominio del Club Florece (#199), que cuenta las flores de cada clienta y evita canjear dos veces la misma tarjeta; está fusionada en el código compartido, sin pantalla, con su diseño elegido (P-28) y el [issue #199](https://github.com/IgnacioBarEsp/maca-cotizador/issues/199) abierto ([PR #317](https://github.com/IgnacioBarEsp/maca-cotizador/pull/317) y [PR #320](https://github.com/IgnacioBarEsp/maca-cotizador/pull/320)). Las pantallas nuevas se comprobaron en Edge; el Galaxy S21 y TalkBack quedaron para el lote de pruebas en el teléfono (#254).

### 5.5.12 Sitio público del catálogo

El catálogo para clientes es un sitio web separado de la aplicación y de sus datos, servido con Cloudflare Pages desde diciembre de 2026. Muestra los ramos con fotografías y vistas en tres dimensiones, permite filtrarlos y prepara el mensaje de WhatsApp con el nombre del ramo. No consulta la base del sistema, no recibe pagos ni crea pedidos. Su auditoría se presenta en la sección 6.3 (E-049). El 11 de diciembre se agregaron la imagen que aparece al compartir el enlace, una página para direcciones inexistentes y los datos que leen los buscadores (E-060), así como siluetas de carga en el catálogo y en las publicaciones de redes (E-068). Estos cambios están integrados en la rama principal; su publicación y la tarjeta al compartir en WhatsApp quedan por comprobar.

### 5.5.13 Alcance por completar

Para el cierre de la residencia quedan las pantallas cuyo diseño se eligió el 14 de diciembre y que aún no se programan: la imagen de referencia, la Ayuda, Cuenta con el estado del guardado y el Club Florece (P-24 a P-26 y P-28); la pantalla del Club Florece; algunas comprobaciones en iPhone, en Android y con TalkBack, y las funciones que la especificación deja para después del piloto. Ninguna se presenta como resultado por figurar en el modelo o en una especificación (D-041; especificaciones de experiencia y de pedidos).

La sesión presencial prevista por D-043 se sustituyó por una confirmación a distancia (D-049), y desde el 4 de diciembre cada florista debía cronometrar sus casos y registrarlos en un formulario; el 7 de diciembre D-050 fijó qué tramo se cronometraba. El 11 de diciembre el autor canceló el cronometraje (D-052): la línea base quedó como la respuesta que una florista dio el 6 de diciembre y la tanda con el sistema no se realizó. El capítulo VI reporta lo que se obtuvo y el método que queda para contrastar la hipótesis. Para entregar el sistema a la empresa faltan el ensayo de restauración, el despliegue en las cuentas de MACA con su catálogo, el piloto y la capacitación con su prueba de uso (D-039, D-043, D-049, D-050 y D-052).

El rubro 12 del Anexo XXVIII comprende los resultados y los productos técnicos de la residencia (Tecnológico Nacional de México, 2015, p. 217). El capítulo V reúne modelos, prototipos y recorridos, con evidencia de pruebas locales, de QA o del teléfono de prueba. El capítulo VI reúne la verificación técnica y las mediciones disponibles, y deja señaladas las que dependen de MACA. Los anexos reúnen el estado del manual de usuario y la relación de evidencias.

## 5.6 Problemas encontrados y cómo se resolvieron

Las secciones anteriores describen cada bloque con sus correcciones. La Tabla 5.8 las reúne para mostrar qué problema apareció, cómo se resolvió y dónde se documenta.

**Tabla 5.8**

*Problemas encontrados durante la residencia y su solución*

| Área | Problema encontrado | Cómo se resolvió | Sección |
|---|---|---|---|
| Plan y alcance | La pausa del 5 de octubre al 13 de noviembre dejó 439 horas estimadas para cinco semanas | El plan de cierre D-043 conservó todo el alcance, sustituyó el prototipo separado por la aplicación en incrementos y ordenó los bloques por su valor para la florería | 4.6 |
| Interfaz | El 14 de noviembre la interfaz inicial no tenía la marca de MACA, usaba palabras de sistema y pedía formularios en lugar de botones − y + | Se aprobaron el *Plan de experiencia MACA* (D-045) y la dirección visual B (D-046), y una prueba automática vigila el vocabulario | 4.3.2 y 4.3.3 |
| Cotización | El 28 de noviembre la cotización se veía genérica: botones apilados y el precio final como campo de formulario | Se rediseñó tomando como norma la tarjeta que recibe el cliente y se agregó una prueba automática del contrato visual | 4.3.3 |
| Diseño de pantallas | La primera propuesta de precios y descuentos repartía una tarea en tres pantallas con unos 25 elementos | Se formalizó el protocolo de diseño: una tarea por pantalla, hasta 12 elementos, alternativas y elección antes de programar | 5.4 |
| Pruebas de diseño | La prueba simulada del primer vistazo falló la lista de Clientes porque se veía primero el título, y la persona simulada no conocía el taller | La persona simulada conoce el taller y el criterio acepta que el título o la foto se vean primero si la acción conserva su lugar | 5.4 (Tabla 5.5) |
| Acciones sencillas | Renombrar, anotar un pago o cambiar una fecha abría formularios o pantallas aparte | Cada acción se resuelve junto al dato que se toca, en once pantallas de cotización y pedidos | 5.5.9 |
| Estilo de los controles | 21 botones con forma de caja blanca y 20 avisos en recuadro no seguían el estilo de la aplicación | Las confirmaciones nacen del control tocado, las acciones se leen como renglones y los avisos como notas | 5.5.10 |
| Velocidad | Abrir el catálogo con datos reales tomaba un cuadro de 77 a 81 ms en el Galaxy S21 | Se difirió el montaje de la pestaña oculta y los cuadros bajaron a 5–17 ms | 5.5.10 |
| Datos | Borrar automáticamente las fotografías sin referencia podía eliminar imágenes de un borrador local o de un respaldo | Se retiró esa limpieza del alcance hasta diseñar un borrado seguro, registrada como deuda técnica | 5.5.5 |
| Medición con MACA | La sesión presencial de medición no pudo realizarse | Una confirmación a distancia (D-049) y el cronometraje de cada florista en un formulario (#23, D-050). El 11 de diciembre se canceló el cronometraje y la línea base quedó como la respuesta de una florista (D-052) | 5.5.13 |
| Seguridad | La pasada de seguridad encontró que el límite de solicitudes dejaba pasar el tráfico si faltaba, que se aceptaban imágenes con un tipo falso y que el teléfono admitía una dirección sin HTTPS | El límite falla cerrado, se valida la firma de las imágenes, una prueba impide publicar sin el límite y el teléfono exige HTTPS; se corrigieron los avisos de dependencias con arreglo compatible, entre ellos el crítico, y los restantes son de herramientas de desarrollo | 5.5.11 y 6.1 |
| Redacción | Las revisiones independientes encontraron afirmaciones más amplias que su evidencia, como la lectura con texto al 200 % en Android | Se acotó cada afirmación al entorno en que se comprobó y se marcaron como pendientes las demás | 6.3 |

*Nota.* Elaboración propia a partir de las secciones indicadas y de sus evidencias.

La Figura 5.9 muestra el efecto de varias de estas soluciones en dos pantallas, con datos ficticios. En Cotizar se retiró la barra de marca, las tarjetas blancas pasaron a filas con foto y las cotizaciones pendientes quedaron a la vista desde el inicio (E-032). En Catálogo, las pestañas y la cuadrícula de fotos sustituyeron al selector y a las tarjetas, para reconocer cada ramo por su foto (E-034).

**Figura 5.9**

*Cotizar y Catálogo en la primera versión MACA y en diciembre*

![Cuatro capturas: Cotizar y Catálogo del 26 de noviembre, con barra de marca y tarjetas, junto a sus versiones de diciembre, con filas, pendientes, pestañas y fotos](figuras/figura-5-9-evolucion-de-pantallas.png)

*Nota.* Capturas con datos ficticios y fotos de demostración. [E-014](../evidence/E-014-maca-experience.md), [E-032](../evidence/E-032-quote-entry-without-brand-banner.md) y [E-034](../evidence/E-034-catalog-tabs-grid.md). Las capturas de diciembre corresponden a los primeros días del mes; el diseño siguió cambiando.

## Conclusiones del capítulo

Al 8 de diciembre de 2026 el sistema cuenta con una base compartida, almacenamiento local cifrado, sincronización, catálogo, cálculo validado, cotización desde un ramo, carga completa de paquetes, pedidos, pagos informativos, comprobantes, agenda y avisos en el alcance definido para pruebas. Del 1 al 8 de diciembre se integraron precios y descuentos, la relación con las clientas, las acciones en el lugar, las fechas especiales, el catálogo con pestañas, el texto al 200 % y las confirmaciones junto al control, el 10 de diciembre se rediseñaron cinco recorridos y se protegió el servicio, el 11 se integraron Cotizar y Enviar, Ajustes con «Deshacer», el contacto de quien recibe y los ajustes de la versión web, y del 12 al 14 se integraron la sincronización sin pérdidas silenciosas, las tres formas de cotizar, los turnos y zonas de entrega, las cuentas con rol, la importación de .xlsx y la preparación de producción (sección 5.5.11). La experiencia incorporó la identidad de MACA, un contrato visual verificable y un protocolo que obliga a diseñar desde el modelo mental de las floristas. La entrega continua produce versiones privadas instalables y permite restaurar QA ante fallos de publicación (E-011–E-036; especificación de entrega continua).

El alcance verificado no equivale al sistema empresarial concluido. El catálogo real llegó únicamente a una cuenta de prueba; los datos personales reales no se cargaron. Los bloques del 1 al 4 de diciembre se verificaron en Edge y en los recorridos específicos de Android emulado descritos en la sección 5.5; los recorridos físicos completos siguen pendientes; el texto al 200 % y las confirmaciones junto al control esperan su comprobación en el Galaxy S21 y con TalkBack. Al corte, el cronometraje se había cancelado y no hubo tanda con el sistema (D-052); la producción estaba preparada sin desplegar y el despliegue en sus cuentas, el piloto y la capacitación seguían pendientes. Esta delimitación permite que el capítulo siguiente evalúe resultados solo a partir de evidencias observables, sin convertir el diseño aprobado o las pruebas técnicas en impacto demostrado (D-039, D-043, D-048, D-049 y D-050; E-016–E-036).
