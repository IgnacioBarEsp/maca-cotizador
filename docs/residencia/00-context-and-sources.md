# Contexto y fuentes

## Propósito

MACA D'tallitos necesita reducir el trabajo repetitivo al cotizar arreglos florales y seguir cada pedido hasta su entrega y registro de pago. El sistema reunirá modelos, recetas, materiales y precios para que cotizar sea elegir, ajustar y compartir, no volver a capturar todo desde cero. El material de septiembre de 2026 confirmó un segundo dolor igual de importante: **no olvidar pedidos** y saber qué falta en cada uno ([E-007](evidence/E-007-maca-process-reconciliation.md)).

El título oficial de la residencia es el aprobado; conservarlo con el alcance multiplataforma está pendiente de confirmación del asesor interno: **“Análisis, diseño e implementación de un sistema web para la gestión de cotizaciones y pedidos en MACA D'tallitos”**. La experiencia objetivo deberá funcionar de forma universal; la decisión técnica que lo haga posible corresponde al ADR #88.

## Precedencia cuando algo se contradice

| Orden | Fuente | Uso permitido |
|---:|---|---|
| 1 | Código, pruebas y especificaciones OpenSpec activas | Estado y comportamiento realmente implementado. |
| 2 | Decisiones actuales de Ignacio registradas en este directorio y en los issues de cambio (#79, #90) | Alcance y acuerdos actuales de producto. |
| 3 | Deck final entregado a MACA | Explicación de producto presentada a la florería. |
| 4 | Material entregado por MACA y capturas de sus publicaciones | Material de entrada para normalizar; no se copia al repositorio. |
| 5 | Documentos previos de residencia | Historia y requisitos administrativos. |
| 6 | GitHub Project #2 e issues | Estado diario, trabajo y evidencia enlazada. |

Si una fuente histórica dice algo distinto a las decisiones actuales, se conserva como historia y se registra la normalización; no se cambia en silencio.

## Fuentes revisadas

| Fuente | Hecho confirmado | Uso en el proyecto | Protección |
|---|---|---|---|
| Deck final de MACA, 15 diapositivas | Explica el recorrido, los módulos, las tres formas de cotizar, los pedidos y el catálogo público condicionado. | Base de las promesas de producto. | Se conserva externamente; aquí solo se resume. |
| Fichas técnicas | 22 recetas con técnica, empapelado, unidades variadas, alternativas y versión que duplica cantidades. | Inventario de recetas y modelo de datos. | No se copian nombres, cantidades ni fotografías. |
| Libro "COTIZADOR" (exportación del Google Sheets que usan en tablet) | Tres pestañas. Las etiquetas 80/100/75 % son margen sobre el costo (×1.8, ×2.6 y ×1.75). Hay pestañas auxiliares o históricas con fórmulas distintas. | Motor de precios (D-012) y validación histórica. | No se publican costos, celdas ni precios por material. |
| `Listado de flores.xlsx` | Catálogo de flores, surtidos, eucaliptos e insumos, sin precios. | Catálogo interno y tabla de equivalencias. | No se replica el listado. |
| Comentarios y audio del 24 de agosto | Fracciones de paquete y conceptos generales Follaje y Surtido. | Cantidades decimales en recetas y cotizaciones. | No se transcriben datos personales. |
| Videos, audios y capturas del proceso (1 de septiembre) | Flujo real de cotización, apartado, anticipo, recolección y nota; dolores de control. | AS-IS, decisiones D-012 a D-018 y entregables UX. | Solo se usan conclusiones sanitizadas (E-007). |
| Nota de cliente escrita a mano | Campos que hoy registran por pedido. | Modelo de datos del pedido. | No se reproduce el ejemplo. |
| Capturas de Instagram: políticas, pedidos, envíos, pagos, horario, asesoría y testimonios (2 de septiembre) | Reglas publicadas y sus contradicciones; promesa de historial para fidelidad. | Reglas configurables (D-018) y ficha de cliente (D-013). | Las políticas son públicas; los testimonios no se copian. |
| Hoja de pedido de la plataforma de afiliación (9 de septiembre) | Existe un segundo canal de pedidos con verificación de entrega. | Pedidos de canal externo (D-017). | Contiene datos de terceros; no se copia. |
| Transcripciones e interpretación de Ignacio (28 de septiembre) | Texto completo de videos y audios, y lectura del proceso. | Base de E-007 con correcciones registradas. | Contiene datos personales; permanece privada. |
| Spec privado de reconciliación (29 de septiembre) | Entrevista de 21 preguntas, red team de 13 hallazgos y 33 decisiones. | Fuente de D-012 a D-026. | Privado; se versiona solo lo sanitizado. |
| Documentos de residencia previos | Periodo, título, 500 horas y antecedentes. | Evidencia administrativa e historia. | Se conserva el contexto, no datos personales sensibles. |
| GitHub Project #2 / issues | Backlog y estado de trabajo. | Seguimiento operativo. | Sin datos sensibles en los issues. |

## Hechos de producto ya conocidos

- Las personas usuarias principales son Mayra y Stephanie. Tienen cuentas separadas y las mismas capacidades. Otra persona de la tienda recibe efectivo y entrega recolecciones, pero no usa el sistema (D-014).
- Existe una **ficha mínima de cliente** con historial de cotizaciones y pedidos (D-013). La decisión anterior de guardar al cliente solo dentro de cada operación (D-004) se conserva como historia.
- El sistema no es punto de venta, no procesa cobros ni reembolsos y no sustituye la administración financiera de la florería. Sí registra anticipos, pagos, forma de pago, fecha efectiva y saldo.
- El precio final es criterio de las usuarias sobre precios de referencia calculados (D-012).
- MACA publica reglas de anticipo, anticipación, turnos, zonas y cancelación que el sistema usará para advertir, no para bloquear (D-018).
- Hay pedidos que llegan de una plataforma externa y se capturan a mano (D-017).
- El producto debe seguir funcionando sin conexión y sincronizar lo pendiente al reconectarse. El mecanismo se decide en el ADR #88, que ya tiene insumos nuevos: avisos locales, folio por dispositivo, fusión de clientes, retención y seguridad del dispositivo.
- La dirección deseada es una experiencia universal compatible con Android, iPhone y web, y ahora también se sabe que cotizan en tablet. Esto no aprueba todavía Expo, React Native, base de datos, autenticación ni proveedor.

## Información pendiente que no se debe inventar

Por la decisión D-027, las confirmaciones de precio, los valores de las reglas operativas, el volumen de la plataforma y el dispositivo se resolvieron sin preguntar a MACA. Quedaron como evidencia, supuestos reversibles o ajustes editables ([E-007](evidence/E-007-maca-process-reconciliation.md#resolución-de-las-preguntas-sin-maca)). Sigue pendiente:

1. La confirmación de MACA de los plazos de retención propuestos (D-029), que es el gate de D-019 antes de cargar datos personales reales. D-039 (ADR-001, aprobado el 3 de octubre de 2026) la adelanta a la sesión del prototipo (#35) en lugar de la capacitación (#70).
2. La revisión de lo precargado (los supuestos de precio, los estados del pedido, los turnos y reglas, el envío y la cancelación, el alcance con lo que no incluye y las acciones sin conexión) en la prueba del prototipo (#35). Mientras no ocurra, esos valores son supuestos, no reglas confirmadas.
3. La estrategia técnica de identidad, almacenamiento local, sincronización, respaldo y conflictos (ADR #88).
4. Los builds exactos de runtime que deberán registrarse en futuras pruebas físicas, además de los dispositivos ya validados en E-006.
5. El alcance exacto de los resúmenes de materiales y los reportes de temporada.

## Regla para los archivos originales

Los originales se consultan desde su ubicación privada y solo se resume lo necesario para una decisión o evidencia. Hay tres ubicaciones privadas dentro del repositorio:
- `docs/Residencia documentos tal cual/`: material de MACA y antecedentes, que antes vivía en el escritorio de la laptop;
- `docs/residencia/private/`: documentos de trabajo privados, como el spec de reconciliación;
- `residencia-sources/`.

Las tres están ignoradas por Git, y el validador de residencia falla si alguna ruta privada se vuelve rastreable (D-026).

Si en el futuro hiciera falta un dato real en pruebas, se usan datos ficticios, anonimizados o explícitamente autorizados. Nunca se agregan al repositorio archivos originales de MACA, teléfonos, domicilios, costos, imágenes privadas, recetas completas, audio ni datos de salud.
