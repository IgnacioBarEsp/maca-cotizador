# INTRODUCCIÓN GENERAL

La gestión de cotizaciones y pedidos en una florería relaciona dos tareas. La primera consiste en calcular una propuesta a partir de los insumos, la receta y los ajustes solicitados. La segunda comienza cuando se acepta el precio e incluye el seguimiento de la preparación, la entrega y el pago. En MACA D’tallitos, la titular y la socia distribuían estas tareas entre la hoja de cálculo y los mensajes. El diagnóstico documentó dificultades para elaborar cotizaciones, identificar compromisos y consultar el estado de un pedido (Barboza Espinoza, 2026g).

El proyecto de residencia tuvo como propósito analizar, diseñar e implementar un sistema web multiplataforma que reúna el catálogo, el cálculo de cotizaciones y el seguimiento de pedidos, y que permita elaborar cotizaciones en menos tiempo que con la hoja de cálculo. La reducción del tiempo no se evaluó, porque el cronometraje con las floristas se canceló antes de la comparación con el sistema (D-052). El sistema combina reglas de cálculo con los datos del catálogo, permite ajustar un ramo para una solicitud y registra el precio final decidido por las usuarias. Una cotización aceptada puede convertirse en un pedido con folio, datos de entrega y pagos informativos. La arquitectura comparte el código de la aplicación web y la de Android y permite conservar trabajo local cuando se interrumpe la conexión. Los objetivos están en el [capítulo I](capitulo-1-generalidades.md#13-objetivos) y el desarrollo, en el [capítulo V](capitulo-5-desarrollo.md).

Las claves D-0xx, E-0xx y CA- remiten al registro de decisiones, a las evidencias y a los criterios de aceptación del proyecto; ADR-001 es el documento que fija la arquitectura. Estos documentos internos se conservan en el repositorio privado del proyecto.

La lectura se organiza de la siguiente manera:

1. El [capítulo I](capitulo-1-generalidades.md) plantea el problema, establece los objetivos y formula la hipótesis y las limitaciones.
2. El [capítulo II](capitulo-2-marco-contextual.md) describe la florería, los roles de trabajo, el proceso previo y la intervención del residente.
3. El [capítulo III](capitulo-3-marco-teorico.md) presenta los fundamentos y las herramientas que sustentan las decisiones técnicas.
4. El [capítulo IV](capitulo-4-metodologia.md) documenta el procedimiento de desarrollo, el diseño centrado en las usuarias y la estrategia de validación.
5. El [capítulo V](capitulo-5-desarrollo.md) expone los requisitos, la arquitectura, los datos, la experiencia y la implementación, con el alcance de cada prueba.
6. El [capítulo VI](capitulo-6-resultados.md) reúne la verificación técnica, la comparación del cálculo con la hoja del taller y la línea base del tiempo de cotización, y señala los resultados que dependían del cronometraje, cancelado, y los que dependen de la capacitación.
7. Las [conclusiones](conclusiones.md) contrastan cada objetivo con su evidencia, responden las preguntas de investigación y el objetivo general, y proponen el trabajo futuro; después siguen las [competencias](competencias.md) desarrolladas o aplicadas y las fuentes de información.
8. Los [Anexos](anexos.md) reúnen el glosario, el manual de usuario, la carta de autorización de la empresa, los registros de productos y la relación de objetivos, actividades y evidencias.

Esta versión reporta el avance al 11 de diciembre de 2026: el sistema construido, sus comprobaciones técnicas, el costo en toques de las tareas y los dos tiempos de la línea base que una florista informó con la hoja de cálculo. El cronometraje se canceló antes de la medición con el sistema; el estado de la validación, el despliegue, el piloto y la capacitación se indica en las conclusiones; la estrategia de validación se describe en la sección 4.7 y el alcance por completar, en la sección 5.5.13.
