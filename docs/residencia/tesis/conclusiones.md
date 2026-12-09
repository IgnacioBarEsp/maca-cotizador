# CONCLUSIONES

## Conclusiones por objetivo específico

Cada apartado reproduce el objetivo específico del capítulo I (sección 1.3.2) y contrasta lo logrado con la evidencia disponible.

1. **Documentar el proceso actual de cotización y de pedidos, sus fuentes de información, sus reglas de precio y sus políticas.** Se documentaron las fuentes, reglas de precio y políticas del proceso actual a partir de la reconciliación sanitizada (`E-007`). La documentación identifica la recaptura manual, la dependencia de la memoria y los límites de la hoja; no demuestra todavía una reducción de tiempo.

2. **Definir los requisitos, la arquitectura, el modelo de datos y los criterios de aceptación del sistema, y registrar cada decisión con su justificación.** Se definieron requisitos, criterios, modelo de datos y arquitectura, con decisiones justificadas en `E-009` y `E-011`. La trazabilidad queda disponible para revisión; la validación con las usuarias de los criterios exclusivos de MACA permanece pendiente.

3. **Diseñar, con la participación de las usuarias, una interfaz para el teléfono que use la identidad visual y el lenguaje de la florería, y validarla con una prueba de usabilidad con tareas reales.** Se diseñaron la dirección visual B, el vocabulario de florería y el contrato visual, y se verificaron recorridos técnicos en navegador y teléfono (`E-014`, `E-015`). Del 1 al 8 de diciembre se rediseñaron pantallas con el protocolo de diseño; la ficha del ramo, el Catálogo B, el texto grande y las confirmaciones documentan la alternativa elegida (`E-027`, `E-034` a `E-036`). Con el texto del navegador al 200 % en Edge ninguna palabra se parte en las pantallas revisadas, y los controles revisados del Catálogo B miden al menos 48 px (`E-034`, `E-035`). La participación directa de las usuarias en la prueba de usabilidad con tareas reales y su autonomía permanecen pendientes: `[PENDIENTE: medición con MACA]`.

4. **Implementar el catálogo de flores, insumos y modelos con su receta y fotografía, y un motor de cálculo que reproduzca al centavo los casos de validación.** Se implementaron catálogo, recetas, fotografías y motor de cálculo. Cinco casos y un diagnóstico reprodujeron la aritmética esperada al centavo (`E-012`, `E-013`), y la comparación con una copia recalculada de la hoja del taller coincidió al centavo en tres configuraciones de un ramo ficticio (`E-020`; capítulo VI). Esto acredita exactitud técnica en los casos disponibles, no desempeño operativo con MACA.

5. **Implementar la cotización de tres formas, su versión compartible sin costos internos y su historial con estados.** Se implementaron la cotización desde un ramo, la versión compartible sin costos internos, el historial y la edición en el lugar (`E-015`, `E-022`, `E-030`). La cotización por presupuesto y el ramo especial, las otras dos formas, se muestran como «Muy pronto» y permanecen pendientes (`E-032`). La medición comparativa de tiempo permanece pendiente: `[PENDIENTE: medición con MACA]`.

6. **Implementar la conversión de cotizaciones aceptadas en pedidos, con fecha, modalidad de entrega, estados, pagos informativos, saldo, agenda y avisos de las reglas de compra.** Se implementaron conversión, detalle, comprobante, pagos informativos, agenda, fechas especiales y avisos en los changes archivados del 3 y 4 de diciembre (`2026-12-03-order-detail-in-place`, `2026-12-03-special-dates-reminders`, `2026-12-04-order-conversion-single-screen`). El piloto no se ha ejecutado; por tanto, no se afirma reducción de olvidos ni autonomía: `[PENDIENTE: medición con MACA]`.

7. **Implementar el trabajo sin conexión, la sincronización entre los dispositivos de las dos usuarias y el cifrado de los datos.** El trabajo sin conexión y la sincronización con manejo de conflictos pasaron en la validación física de `E-006`; el cifrado de los datos y las pruebas de la arquitectura de producción pasaron en los spikes de `E-009`; el cotizador añadió comprobaciones en `E-015`. La prueba de sincronización entre los dos dispositivos reales de las usuarias y su entorno definitivo permanecen pendientes.

8. **Medir el tiempo de cotización con la hoja de cálculo y con el sistema siguiendo el mismo protocolo.** El protocolo de comparación quedó definido en el capítulo I, con los extremos del tiempo activo (D-050). La línea base con la hoja de cálculo comenzó con dos tiempos de una florista, de 60 y 87 segundos (capítulo VI, Tabla 6.3); faltan los demás casos y la tanda con el sistema, por lo que no se reporta una mediana. La hipótesis no puede aceptarse ni rechazarse: `[PENDIENTE: medición con MACA]`.

9. **Desplegar el sistema, capacitar a las usuarias y entregar los manuales.** La evidencia disponible cubre solo la preparación técnica de la entrega: entregas en entornos de prueba y una cadena de publicación (`E-017`; `2026-11-29-add-release-pipeline`). No respalda el despliegue en las cuentas de MACA, la capacitación de las usuarias ni la entrega de manuales; esas tres actividades permanecen pendientes, junto con el acta de entrega.

## Recomendaciones

Se recomienda confirmar con MACA el catálogo, los casos y el entorno antes de medir. Se recomienda ejecutar la línea base y la medición posterior con el mismo protocolo, registrar las incidencias del piloto y conservar datos ficticios en las pruebas técnicas. Se recomienda no presentar como impacto demostrado ninguna cifra que no provenga de esos registros.

## Experiencia profesional adquirida

Se adquirió experiencia en levantamiento y sanitización de procesos, modelado de datos, arquitectura multiplataforma, desarrollo guiado por especificaciones, pruebas automatizadas, diseño centrado en las usuarias, control de cambios, revisión adversarial, documentación técnica y entrega continua. La experiencia también incluyó reconocer los límites de la evidencia: una prueba técnica acredita el comportamiento probado, pero no sustituye la validación con las usuarias ni la medición del impacto.
