# CONCLUSIONES

## Conclusiones por objetivo específico

Cada apartado reproduce el objetivo específico del capítulo I (sección 1.3.2) y contrasta lo logrado con la evidencia disponible.

1. **Documentar el proceso actual de cotización y de pedidos, sus fuentes de información, sus reglas de precio y sus políticas.** Se documentaron las fuentes, reglas de precio y políticas del proceso actual a partir de la reconciliación del proceso sin datos privados (E-007). La documentación identifica la recaptura manual, la dependencia de la memoria y los límites de la hoja; no demuestra todavía una reducción de tiempo.

2. **Definir los requisitos, la arquitectura, el modelo de datos y los criterios de aceptación del sistema, y registrar cada decisión con su justificación.** Se definieron requisitos, criterios, modelo de datos y arquitectura, con decisiones justificadas en E-009 y E-011. La trazabilidad queda disponible para revisión, y los criterios propios de MACA se validan con las usuarias durante el piloto.

3. **Diseñar, con la participación de las usuarias, una interfaz para el teléfono que use la identidad visual y el lenguaje de la florería, y validarla con una prueba de usabilidad con tareas reales.** Se diseñaron la dirección visual B, el vocabulario de florería y el contrato visual, y se verificaron recorridos técnicos en navegador y teléfono (E-014, E-015). Del 1 al 8 de diciembre se rediseñaron pantallas con el protocolo de diseño; la ficha del ramo, el catálogo con pestañas, el texto grande y las confirmaciones documentan la alternativa elegida (E-026, E-034 a E-036). También se comprobaron la lectura con texto grande y el tamaño de los controles (E-034, E-035). El 9 y el 10 de diciembre se registró el mapa de flujos con los toques de cada tarea, medidos con un recorrido automatizado, y se rediseñaron con el mismo protocolo el detalle del pedido, apartar y la venta en tienda (E-045, E-048 y E-050; capítulo VI, Tabla 6.6). La prueba de usabilidad con tareas reales completará este objetivo (por revisar).

4. **Implementar el catálogo de flores, insumos y modelos con su receta y fotografía, y un motor de cálculo que reproduzca al centavo los casos de validación.** Se implementaron catálogo, recetas, fotografías y motor de cálculo. Cinco casos y un diagnóstico reprodujeron la aritmética esperada al centavo (E-012, E-013), y la comparación con una copia recalculada de la hoja del taller coincidió al centavo en tres configuraciones de un ramo ficticio (E-020; capítulo VI). Esto acredita exactitud técnica en los casos disponibles, no desempeño operativo con MACA.

5. **Implementar la cotización de tres formas, su versión compartible sin costos internos y su historial con estados.** Se implementaron la cotización desde un ramo, la versión compartible sin costos internos, el historial y la edición en el lugar (E-015, E-022, E-030). La cotización por presupuesto y el ramo especial, las otras dos formas, se muestran como «Muy pronto» en esta versión (E-032).

6. **Implementar la conversión de cotizaciones aceptadas en pedidos, con fecha, modalidad de entrega, estados, pagos informativos, saldo, agenda y avisos de las reglas de compra.** Se implementaron conversión, detalle, comprobante, pagos informativos, agenda, fechas especiales y avisos en los cambios archivados del 3 y 4 de diciembre (E-023, E-024 y E-033). Su efecto en los olvidos y en la autonomía de las floristas se evaluará en el piloto.

7. **Implementar el trabajo sin conexión, la sincronización entre los dispositivos de las dos usuarias y el cifrado de los datos.** El trabajo sin conexión y la sincronización con manejo de conflictos pasaron en la validación física de E-006; el cifrado de los datos y las pruebas de la arquitectura de producción pasaron en los prototipos de prueba de E-009; el cotizador añadió comprobaciones en E-015. El respaldo cifrado con su ensayo de restauración y la retención de los datos personales pasaron sus pruebas con datos ficticios (E-038 y E-041). La sincronización entre los dispositivos de las usuarias se comprobará en su entorno definitivo durante el piloto.

8. **Medir el tiempo de cotización con la hoja de cálculo y con el sistema siguiendo el mismo protocolo.** El protocolo de comparación quedó definido en el capítulo I, con los extremos del tiempo activo (D-050). La línea base con la hoja de cálculo comenzó con dos tiempos de una florista, de 60 y 87 segundos (capítulo VI, Tabla 6.3); la hipótesis se evaluará al completar los demás casos y la tanda con el sistema, con el método y la Tabla 6.4 del capítulo VI. [pendiente de medición: medianas de ambos métodos e hipótesis que se sostiene]

9. **Desplegar el sistema, capacitar a las usuarias y entregar los manuales.** La evidencia disponible cubre solo la preparación técnica de la entrega: entregas en entornos de prueba y una cadena de publicación (E-017 y el cambio archivado de entrega continua). El despliegue en las cuentas de MACA, la capacitación, los manuales y el acta de entrega corresponden al cierre de la residencia.

## Conclusión general

El objetivo general planteó analizar, diseñar e implementar un sistema web multiplataforma que, a partir del catálogo de modelos y recetas de MACA, permitiera cotizar en menos tiempo que con la hoja de cálculo y dar seguimiento a los pedidos hasta su entrega y pago. La parte de análisis, diseño e implementación se cumplió: el sistema reúne en una sola aplicación para la web y Android el catálogo, el cálculo, la cotización compartible, los pedidos con sus pagos y su agenda, y el trabajo sin conexión con datos cifrados y respaldados. Su comportamiento quedó verificado con 892 pruebas automatizadas y con la coincidencia al centavo frente a la hoja del taller (capítulo VI).

La segunda parte del objetivo, cotizar en menos tiempo, es la que contrasta la hipótesis, y no puede declararse cumplida sin la medición. La línea base con la hoja de cálculo comenzó y el método para comparar las medianas está definido. [pendiente de medición: resultado de la hipótesis, mediana con la hoja, mediana con el sistema y reducción]. El sistema elimina la recaptura manual de la receta, que motivó la meta del 50 %, pero esa razón de diseño no sustituye el dato.

En conjunto, la residencia deja a MACA una herramienta construida a partir de su propio proceso y lista para el piloto, con su trazabilidad completa desde cada problema hasta su evidencia. Lo pendiente depende del uso real: la medición del tiempo, la prueba de usabilidad, el piloto, la capacitación y la entrega en las cuentas de la empresa. [pendiente de medición: síntesis del piloto, la usabilidad y los pedidos olvidados]

## Recomendaciones

Se recomienda confirmar con MACA el catálogo, los casos y el entorno antes de medir. Se recomienda ejecutar la línea base y la medición posterior con el mismo protocolo, registrar las incidencias del piloto y conservar datos ficticios en las pruebas técnicas. Se recomienda no presentar como impacto demostrado ninguna cifra que no provenga de esos registros.

Para la entrega, se recomienda confirmar con MACA los plazos de retención antes de cargar datos personales reales, ensayar la restauración del respaldo en las cuentas de la empresa y en sus teléfonos, y completar el recorrido con TalkBack de las pantallas rediseñadas.

Como trabajo futuro, se recomienda construir las dos formas de cotizar que hoy se muestran como «Muy pronto», desde cero o desde una foto y por presupuesto, y la captura directa de los pedidos que llegan de una plataforma externa (D-017), en el orden que indique el uso durante el piloto. Mientras la organización no cuente con una cuenta de Apple, el sistema seguirá usándose en iPhone como aplicación web.

## Experiencia profesional adquirida

Se adquirió experiencia en levantamiento de procesos con protección de datos privados, modelado de datos, arquitectura multiplataforma, desarrollo guiado por especificaciones, pruebas automatizadas, diseño centrado en las usuarias, control de cambios, revisión adversarial, documentación técnica y entrega continua. La experiencia también incluyó reconocer los límites de la evidencia: una prueba técnica acredita el comportamiento probado, pero no sustituye la validación con las usuarias ni la medición del impacto.
