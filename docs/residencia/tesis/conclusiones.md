# CONCLUSIONES

## Conclusiones por objetivo específico

Cada apartado reproduce el objetivo específico del capítulo I (sección 1.3.2) y contrasta lo logrado con la evidencia disponible.

1. **Documentar el proceso actual de cotización y de pedidos, sus fuentes de información, sus reglas de precio y sus políticas.** Se documentaron las fuentes, reglas de precio y políticas del proceso actual a partir de la reconciliación del proceso sin datos privados (E-007). La documentación identifica la recaptura manual, la dependencia de la memoria y los límites de la hoja; no demuestra todavía una reducción de tiempo.

2. **Definir los requisitos, la arquitectura, el modelo de datos y los criterios de aceptación del sistema, y registrar cada decisión con su justificación.** Se definieron requisitos, criterios, modelo de datos y arquitectura, con decisiones justificadas en E-009 y E-011. La trazabilidad queda disponible para revisión, y los criterios propios de MACA se validan con las usuarias durante el piloto.

3. **Diseñar, con la participación de las usuarias, una interfaz para el teléfono que use la identidad visual y el lenguaje de la florería, y validarla con una prueba de usabilidad con tareas reales.** Se diseñaron la dirección visual B, el vocabulario de florería y el contrato visual, y se verificaron recorridos técnicos en navegador y teléfono (E-014, E-015). Del 1 al 8 de diciembre se rediseñaron pantallas con el protocolo de diseño; la ficha del ramo, el catálogo con pestañas, el texto grande y las confirmaciones documentan la alternativa elegida (E-026, E-034 a E-036). También se comprobaron la lectura con texto grande y el tamaño de los controles (E-034, E-035). El 9 de diciembre se registró el mapa de flujos con los toques de cada tarea, la mayoría obtenidos con recorridos y el resto estimados o contados en el código, y el 10 de diciembre se rediseñaron con el mismo protocolo el detalle del pedido, apartar, la venta en tienda, el precio de la cotización, la carga del catálogo y el alta de clientas (E-045, E-048, E-050, E-051, E-053 y E-056; capítulo VI, Tabla 6.6). El objetivo queda parcial: falta validar el diseño con la prueba de usabilidad con tareas reales.

4. **Implementar el catálogo de flores, insumos y modelos con su receta y fotografía, y un motor de cálculo que reproduzca al centavo los casos de validación.** Se implementaron catálogo, recetas, fotografías y motor de cálculo. Cinco casos y un diagnóstico reprodujeron la aritmética esperada al centavo (E-012, E-013), y la comparación con una copia recalculada de la hoja del taller coincidió al centavo en tres configuraciones de un ramo ficticio (E-020; capítulo VI). Esto acredita exactitud técnica en los casos disponibles, no desempeño operativo con MACA.

5. **Implementar la cotización de tres formas, su versión compartible sin costos internos y su historial con estados.** Se implementaron la cotización desde un ramo, la versión compartible sin costos internos, el historial y la edición en el lugar (E-015, E-022, E-030). Las otras dos formas, por presupuesto y el ramo especial, se muestran como «Muy pronto» en esta versión, por lo que el objetivo queda parcial (E-032).

6. **Implementar la conversión de cotizaciones aceptadas en pedidos, con fecha, modalidad de entrega, estados, pagos informativos, saldo, agenda y avisos de las reglas de compra.** Se implementaron la conversión, el detalle, el comprobante, los pagos informativos, la agenda de hoy y mañana, las fechas especiales y el aviso de la regla de anticipo (E-017, E-023, E-024 y E-033). Quedan diferidos los avisos de las demás reglas de compra, la agenda de la semana, los pedidos de plataforma y los resúmenes de insumos y del día, por lo que el objetivo queda parcial. Su efecto en los olvidos y en la autonomía de las floristas se evaluará en el piloto.

7. **Implementar el trabajo sin conexión, la sincronización entre los dispositivos de las dos usuarias y el cifrado de los datos.** El trabajo sin conexión y la sincronización con manejo de conflictos pasaron en la validación física de E-006; el cifrado de los datos y las pruebas de la arquitectura de producción pasaron en los prototipos de prueba de E-009; el cotizador añadió comprobaciones en E-015. El respaldo cifrado con su ensayo de restauración y la retención de los datos personales pasaron sus pruebas con datos ficticios (E-038 y E-041). La sincronización entre los dispositivos de las usuarias se comprobará en su entorno definitivo durante el piloto.

8. **Medir el tiempo de cotización con la hoja de cálculo y con el sistema siguiendo el mismo protocolo.** El protocolo de comparación quedó definido en el capítulo I, con los extremos del tiempo activo (D-050). La línea base con la hoja de cálculo comenzó con dos tiempos de una florista, de 60 y 87 segundos (capítulo VI, Tabla 6.3); la hipótesis se evaluará al completar los demás casos y la tanda con el sistema, con el método y la Tabla 6.4 del capítulo VI. [pendiente de medición: medianas de ambos métodos e hipótesis que se sostiene]

9. **Desplegar el sistema, capacitar a las usuarias y entregar los manuales.** La evidencia disponible cubre solo la preparación técnica de la entrega: entregas en entornos de prueba y una cadena de publicación (E-017 y el cambio archivado de entrega continua). El despliegue en las cuentas de MACA, la capacitación, los manuales y el acta de entrega corresponden al cierre de la residencia.

## Respuesta a las preguntas de investigación

Las preguntas particulares del capítulo I (sección 1.1.2) se responden con la evidencia disponible al 10 de diciembre de 2026:

- **Información y reglas.** La empresa cotiza con recetas, precios de compra, factores y políticas publicadas. El sistema registra las recetas, los precios, los factores y la regla de anticipo; las demás reglas de compra quedan diferidas (capítulo II; sección 5.1.2).
- **Cálculo.** El costo se obtiene de la receta y cada referencia se calcula por separado. Así se igualó la aritmética de la hoja al centavo sin acoplar sus columnas de precio (sección 6.2).
- **Diseño de la interfaz.** Se documentaron decisiones de lenguaje, jerarquía y toques. Su efecto en el tiempo de las floristas no se ha medido, por lo que la pregunta queda abierta (secciones 6.4 y 6.6).
- **Trabajo sin conexión.** Los cambios se guardan cifrados en el dispositivo y se sincronizan mediante una cola de operaciones; falta comprobarlo en los dispositivos de MACA (sección 6.1).
- **Datos del pedido.** Se registran el folio, la fecha, la modalidad, el estado, los pagos y el saldo. Si con eso se evitan los olvidos se sabrá en el piloto.
- **Protección de la información.** Se combinan el cifrado local, la lista de campos autorizados para compartir, el respaldo cifrado y la retención, probados con datos ficticios (sección 6.1).
- **Indicadores.** Se definieron la mediana del tiempo activo, la exactitud del cálculo, los pedidos olvidados y el tiempo de respuesta (sección 1.4).

Respecto de la pregunta rectora, el proyecto muestra cómo construir la aplicación a partir del catálogo de la florería, que su cálculo coincide con el de la empresa en los casos probados y que cada pedido queda registrado con su folio, sus pagos y su saldo. No demuestra todavía que reduzca el tiempo de cotización.

## Conclusión general

El objetivo general planteó analizar, diseñar e implementar un sistema web multiplataforma que, a partir del catálogo de modelos y recetas de MACA, permitiera cotizar en menos tiempo que con la hoja de cálculo y dar seguimiento a los pedidos hasta su entrega y pago. El análisis se cumplió, y el diseño y la implementación se cumplieron en lo que verifica el Anexo E: el sistema reúne en una sola aplicación para la web y Android el catálogo, el cálculo, la cotización desde un ramo con su versión compartible, los pedidos con sus pagos y su agenda, y el trabajo sin conexión con datos cifrados y con un respaldo cifrado probado con datos ficticios. Su comportamiento quedó verificado con 899 pruebas automatizadas y con la coincidencia al centavo frente a la hoja del taller (capítulo VI). Quedan pendientes dos de las tres formas de cotizar, por presupuesto y el ramo especial (objetivo 5); los avisos de las demás reglas de compra y la agenda de la semana (objetivo 6); la prueba de usabilidad que valida el diseño (objetivo 3); y el despliegue en las cuentas de MACA, con el primer respaldo real y su ensayo de restauración, la capacitación y los manuales (objetivo 9).

La segunda parte del objetivo, cotizar en menos tiempo, es la que contrasta la hipótesis, y no puede declararse cumplida sin la medición. La línea base con la hoja de cálculo comenzó y el método para comparar las medianas está definido. [pendiente de medición: resultado de la hipótesis, mediana con la hoja, mediana con el sistema y reducción]. El sistema elimina la recaptura manual de la receta, que motivó la meta del 50 %, pero esa razón de diseño no sustituye el dato.

En conjunto, la residencia deja a MACA una herramienta construida a partir de su propio proceso, con trazabilidad desde cada problema hasta su evidencia, y lista para su despliegue y su piloto. Lo pendiente depende de ese despliegue y del uso real: la entrega en las cuentas de la empresa, la medición del tiempo, la prueba de usabilidad, el piloto y la capacitación. [pendiente de medición: síntesis del piloto, la usabilidad y los pedidos olvidados]

## Recomendaciones

Se recomienda confirmar con MACA el catálogo, los casos y el entorno antes de medir. Se recomienda ejecutar la línea base y la medición posterior con el mismo protocolo, registrar las incidencias del piloto y conservar datos ficticios en las pruebas técnicas. Se recomienda no presentar como impacto demostrado ninguna cifra que no provenga de esos registros.

Para la entrega, se recomienda confirmar con MACA los plazos de retención antes de cargar datos personales reales, ensayar la restauración del respaldo en las cuentas de la empresa y en sus teléfonos, y completar el recorrido con TalkBack de las pantallas rediseñadas.

Como trabajo futuro, se recomienda construir las dos formas de cotizar que hoy se muestran como «Muy pronto», por presupuesto y el ramo especial, que parte de cero o de una foto, y la captura directa de los pedidos que llegan de una plataforma externa (D-017), en el orden que indique el uso durante el piloto. Mientras la organización no cuente con una cuenta de Apple, el sistema seguirá usándose en iPhone como aplicación web.

## Experiencia profesional adquirida

Se adquirió experiencia en levantamiento de procesos con protección de datos privados, modelado de datos, arquitectura multiplataforma, desarrollo guiado por especificaciones, pruebas automatizadas, diseño centrado en las usuarias, control de cambios, revisión adversarial, documentación técnica y entrega continua. La experiencia también incluyó reconocer los límites de la evidencia: una prueba técnica acredita el comportamiento probado, pero no sustituye la validación con las usuarias ni la medición del impacto.
