# Competencias desarrolladas o aplicadas

Las competencias se presentan mediante hechos documentados durante la residencia. El entorno indicado delimita la evidencia. Las competencias asociadas a la capacitación y a la medición con las usuarias se completarán cuando existan sus registros.

## Análisis de procesos y requisitos

Se contrastaron las fuentes operativas para describir el recorrido de una cotización y de un pedido, identificar qué decisiones corresponden a la titular y a la socia y traducir las necesidades en criterios observables. Se relacionaron las historias de usuario con el modelo de datos y con los criterios de aceptación por módulo. [Reconciliación del proceso (E-007)](../evidence/E-007-maca-process-reconciliation.md) y [modelo y criterios de aceptación (E-011)](../evidence/E-011-data-model-and-closing-plan.md).

## Diseño de arquitectura, datos y operación sin conexión

Se compararon opciones mediante prototipos técnicos y se documentó una arquitectura compartida para la aplicación web y la de Android. Se probaron el almacenamiento cifrado, la persistencia de operaciones y la convergencia en recorridos acotados. Se distinguieron las pruebas locales y de dispositivos de las comprobaciones pendientes para el despliegue definitivo. [ADR-001](../08-architecture-decision.md) y [pruebas de arquitectura (E-009)](../evidence/E-009-production-architecture-spikes.md).

## Desarrollo y verificación del software

Se implementó un cálculo que parte del catálogo y conserva la instantánea de una cotización enviada. La verificación contrastó la aritmética con casos privados, sin publicar sus valores. En Pedidos se probaron la conversión, el folio y los pagos informativos. Se utilizaron pruebas de dominio, protocolo e interfaz para distinguir qué resultados se obtuvieron en cada entorno. [Verificación del cálculo (E-013)](../evidence/E-013-calculation-validation-cases.md), [cotizador (E-015)](../evidence/E-015-build-quoter.md) y [pedidos (E-017)](../evidence/E-017-build-orders.md).

## Protección de datos y preparación de la entrega

Se verificó con valores de control la exclusión de costos, notas y campos internos de la tarjeta compartible. Se documentó y ensayó la recuperación del servicio de pruebas y la publicación de una versión privada de Android. La carga real en QA se trató como un ensayo acotado, con comprobaciones pendientes en las cuentas definitivas. [Cotizador (E-015)](../evidence/E-015-build-quoter.md), [carga del catálogo (E-016)](../evidence/E-016-load-real-catalog.md) y [entrega continua (#129)](https://github.com/IgnacioBarEsp/maca-cotizador/pull/129).

## Diseño de experiencia y mejora continua

Se incorporaron reglas de diseño a las instrucciones de trabajo, se añadió una prueba de comprensión con una captura y se introdujo el primer vistazo para observar la jerarquía de la pantalla. La retrospectiva de Precios y descuentos llevó a preguntar primero si bastaba corregir el dato o el nombre, ajustar el criterio visual y registrar la decisión humana. Con las mismas zonas observadas en el mismo orden, la comparación de la misma lista con ambos criterios cambió el veredicto del primer vistazo de FALLA a PASA; la variante M1 falló con ambos criterios. La comparación de rondas correspondió a tareas distintas y las respuestas del modelo variaron entre corridas, por lo que la sesión con las floristas sigue siendo necesaria. [Arnés inicial (#150)](https://github.com/IgnacioBarEsp/maca-cotizador/issues/150), [primer vistazo (#152)](https://github.com/IgnacioBarEsp/maca-cotizador/issues/152), [ajustes del arnés (#154)](https://github.com/IgnacioBarEsp/maca-cotizador/issues/154) y [retrospectiva de #121](../ux/09-aprendizajes-121.md).

## Coordinación de agentes y revisión de resultados

Se separaron la revisión en contexto limpio, la corrección y el cotejo posterior. En Ajustes, OpenCode inspeccionó el cambio de manera independiente, Codex corrigió los hallazgos y Claude verificó estas correcciones en el código y mediante las pruebas. El informe distingue la inspección estática de las ejecuciones posteriores. En diseño, la revisión externa se utilizó como contraste y la decisión se mantuvo bajo responsabilidad del residente. La crítica externa de diseño se realiza con un modelo local cuando se trabaja con datos reales, las pruebas de visión se registran como señales y el catálogo real permanece limitado a la cuenta de prueba en QA (D-048). La prueba de comprensión con MACA permanece pendiente. [Revisión de Ajustes (E-019)](../evidence/E-019-revision-adversarial.md) y [protocolo de diseño](../ux/08-protocolo-de-diseno.md).
