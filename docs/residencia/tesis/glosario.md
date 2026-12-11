# Glosario

Los términos aparecen en los capítulos I a VI. Las equivalencias de la interfaz se apoyan en el [plan de experiencia](../ux/05-plan-de-experiencia-maca.md) y las definiciones técnicas en el [marco teórico](capitulo-3-marco-teorico.md), el [diccionario de datos](../10-data-model.md) y el [desarrollo del sistema](capitulo-5-desarrollo.md).

## Florería y operación

| Término | Significado en el proyecto |
|---|---|
| Adicional | Elemento que se agrega a un ramo o a la cotización. Se puede cobrar a su propio precio según la regla aplicable. |
| Agenda | Vista de los pedidos por fecha y turno de entrega. El alcance comprobado muestra Hoy y Mañana. |
| Anticipo | Parte del importe que se acuerda o registra antes de completar el pago. |
| Arreglo floral | Composición de flores e insumos preparada para una solicitud. |
| Catálogo | Conjunto de flores, insumos, adicionales y modelos de ramo disponibles para el taller. |
| Cliente o clienta | Persona que pide o compra un arreglo. El reporte usa las dos formas, según el contexto; en la aplicación, la pestaña se llama Clientes. |
| Comprobante | Información del pedido preparada para compartir, con los campos públicos previstos. |
| Cotización | Propuesta de descripción, importe y vigencia para una solicitud. Puede conservar ajustes propios respecto del modelo del catálogo. |
| Costo | Valor calculado de los elementos utilizados. Sirve de base para obtener referencias de precio. |
| Entrega y recolección | Modalidades en las que el pedido se envía o se entrega a quien acude a recogerlo. |
| Factor | Multiplicador que interviene en el cálculo de un precio de referencia. |
| Floristas o usuarias | La titular y la socia, las dos personas para quienes se construyó el sistema. |
| Folio | Identificador que permite localizar un pedido y distinguirlo de otros. |
| Insumo | Elemento de preparación o presentación que se utiliza en una receta, además de las flores. |
| Modelo de ramo | Diseño registrado que sirve de punto de partida para preparar o cotizar un ramo. |
| Pago informativo | Registro de un pago efectuado fuera del sistema. Identifica importe, forma, fecha y autoría. |
| Pedido | Compromiso de preparación y entrega que tiene folio, estado y condiciones de seguimiento. |
| Precio de referencia | Importe que el sistema calcula para orientar la decisión de las usuarias. |
| Precio final | Importe que las usuarias deciden presentar al cliente. |
| Precio de temporada | Valor aplicable en un periodo definido cuando se configura esa opción. |
| Ramo especial | Propuesta de arreglo a medida, que parte de cero o de una foto. El capítulo I la llama cotización desde cero. En esta versión se muestra como «Muy pronto». |
| Receta | Conjunto de flores e insumos y sus cantidades para un modelo o una cotización, con las variantes previstas. |
| Reversa | Registro que corrige el efecto de un pago conservando la anotación original. |
| Saldo | Diferencia entre el total del pedido y los pagos registrados. |
| Turno | Intervalo operativo que ayuda a ordenar las entregas. |
| Venta de mostrador | Venta registrada directamente en el recorrido previsto para atención presencial. |
| Vigencia | Periodo durante el cual se mantiene la propuesta de cotización. |

## Desarrollo, datos y validación

| Término | Significado en el proyecto |
|---|---|
| APK | Paquete que permite instalar una versión de la aplicación en Android. |
| API | Interfaz por la cual la aplicación intercambia operaciones y datos con el servidor. |
| ADR | Registro de una decisión de arquitectura y su justificación. |
| Aritmética racional | Cálculo mediante fracciones exactas antes de aplicar el redondeo definido. |
| Auditoría | Inspección documentada de una versión o artefacto contra criterios previamente definidos. |
| Cifrado | Transformación de los datos para que su lectura requiera la clave correspondiente. |
| Criterio de aceptación | Condición observable que permite comprobar un requisito. |
| Cola de operaciones | Almacén de operaciones pendientes de enviar al servicio de sincronización. |
| Convergencia | Llegada de las copias del sistema a un estado compatible después de intercambiar cambios. |
| Credencial de acceso (*token*) | Dato temporal que demuestra ante el servidor la identidad de quien vincula o usa la aplicación. |
| Deuda técnica | Trabajo diferido cuyo costo o riesgo se registra para su seguimiento. |
| Diseño centrado en el usuario | Proceso de diseño guiado por las tareas, el contexto y la evaluación con las personas usuarias. |
| Entrega continua | Automatización de la verificación y de la preparación de versiones para un entorno definido. |
| Expo | Conjunto de herramientas con el que se construye la aplicación multiplataforma. |
| Firebase Authentication | Servicio usado para comprobar identidad durante la vinculación de una instalación. |
| Fusión por campo | Regla que combina cambios en campos según el protocolo de sincronización. |
| Git y PR | Git registra el historial de versiones. Un PR o solicitud de incorporación reúne los cambios para revisión antes de integrarlos. |
| Hápticos | Respuestas táctiles que acompañan algunas acciones de la interfaz móvil. |
| Heurística de usabilidad | Principio general que orienta la inspección de una interfaz. |
| Idempotencia | Propiedad por la cual repetir una operación identificada conserva el efecto ya aplicado. |
| IndexedDB | Almacén local del navegador utilizado por la aplicación web. |
| Instantánea | Copia de los datos de una cotización que conserva las condiciones utilizadas al emitirla. |
| Integración continua | Ejecución automática de comprobaciones al incorporar cambios al proyecto. |
| *Issue* o solicitud de trabajo | Registro en GitHub de una tarea, un problema o una mejora, con su descripción, criterios y avance. |
| Lighthouse | Herramienta de Google que audita una página web y califica su rendimiento, accesibilidad, buenas prácticas y optimización para buscadores. |
| Modelo de datos | Conjunto de entidades, atributos, relaciones y reglas de los registros. |
| OpenSpec y SDD | OpenSpec organiza los artefactos del desarrollo guiado por especificaciones. SDD designa ese enfoque de trabajo. |
| Piloto | Uso acotado, planificado para observar el sistema en tareas reales antes de completar su entrega. |
| Primer vistazo | Evaluación de la jerarquía visual con una captura desenfocada, con foco en la relación entre la información y la acción principal. |
| Proyección pública | Selección de campos de una cotización o un pedido que pueden incluirse en la salida compartida. |
| Prototipo | Representación que permite explorar o evaluar un recorrido antes de completarlo. |
| Prototipo de prueba (*spike*) | Construcción pequeña y desechable que comprueba una duda técnica antes de decidir la arquitectura. |
| Prueba en frío | Prueba en la que un modelo de visión local, que simula a una florista, dice qué entiende de una captura. No sustituye la prueba con usuarias. |
| QA | Entorno de aseguramiento de calidad utilizado para ensayar el sistema y sus versiones. |
| Reversión (*rollback*) | Regreso a una versión o a un estado previo conforme al procedimiento aplicable. |
| Revisión adversarial | Inspección independiente que intenta refutar afirmaciones o encontrar fallos con evidencia. |
| SDK | Conjunto de herramientas y bibliotecas para desarrollar aplicaciones sobre una plataforma. |
| Sincronización | Intercambio de operaciones y datos para mantener copias entre una instalación y el servicio. |
| SQLCipher | Componente que cifra la base SQLite de la instalación móvil. |
| Worker, D1 y KV | Componentes del servidor. El Worker atiende la API, D1 guarda registros y metadatos y KV almacena imágenes. |
