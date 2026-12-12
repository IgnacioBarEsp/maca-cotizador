# CAPÍTULO VI. RESULTADOS

> **Nota de lectura.** Las cifras de este capítulo corresponden al avance al 11 de diciembre de 2026 (versión 1bd5eb6 de la rama principal) y proceden de evidencias y ejecuciones registradas. Los resultados que dependían del cronometraje con las floristas, cancelado el 11 de diciembre de 2026 (D-052), no se estiman: el texto declara que no se obtuvieron y describe el método que queda para obtenerlos. Los que dependen de la prueba de uso con la capacitación llevan una marca de pendiente, entre corchetes.

## Introducción

En este capítulo se presentan los resultados de la residencia que corresponden al rubro 12 del Anexo XXVIII (Tecnológico Nacional de México, 2015, p. 217). Se distinguen tres clases de resultado. Los **verificados** cuentan con una prueba automatizada o con un recorrido registrado. Los **parciales** cuentan con una parte de los registros que exige su protocolo. Los **pendientes** dependen de actividades con MACA que no se habían realizado al corte: la capacitación con su prueba de uso y el piloto. La segunda tanda de la medición se canceló junto con el resto del cronometraje (D-052). El capítulo V describe cómo se construyó cada bloque; aquí se reúnen las cifras que permiten evaluar el sistema frente a los objetivos y la hipótesis del capítulo I. La sección 6.5 añade las opiniones que expresaron las floristas, que no son resultados medidos, y la sección 6.6 reporta el costo en toques de las tareas principales.

## 6.1 Verificación técnica del sistema

Cada bloque del sistema se cerró con pruebas automatizadas en sus tres paquetes: el código compartido, que contiene el dominio y el cálculo; el Worker, que atiende la sincronización; y la aplicación. La Tabla 6.1 muestra el crecimiento de esas suites desde la base del producto hasta el corte.

**Tabla 6.1**

*Pruebas automatizadas por paquete y por bloque*

| Bloque | Evidencia | Compartido | Worker | Aplicación |
|---|---|---:|---:|---:|
| Base del producto y catálogo | E-012 | 47 | 82 | 55 |
| Cotizador, después de su revisión adversarial | E-015 | 74 | 100 | 163 |
| Pedidos, pagos y comprobante | E-017 | 93 | 115 | 267 + 9 |
| Clientes, al iniciar su primera parte (#134) | E-021 | 103 | No registrado | 397 + 9 |
| Corte del 8 de diciembre (versión e22c405 de la rama principal) | Ejecución del 8 de diciembre | 111 | 128 | 537 + 9 |
| Corte del 10 de diciembre (versión a68ae5a de la rama principal) | Ejecución del 10 de diciembre | 115 | 146 + 7 | 622 + 9 |
| Corte del 11 de diciembre (versión 1bd5eb6 de la rama principal) | Ejecución de este capítulo | 125 | 164 + 7 | 814 + 15 |

*Nota.* Elaboración propia. En el Worker y en la aplicación, el primer número corresponde a pruebas de Vitest y el segundo a pruebas de Node. Las 7 pruebas de Node del Worker comprueban el script de respaldo (E-038) y se agregaron después del corte del 8 de diciembre. E-021 no registró el Worker en su línea base. Las tres últimas filas se obtuvieron al ejecutar las pruebas de los tres paquetes. El 10 de diciembre de 2026 se ejecutaron 12 archivos en el código compartido, 17 en el Worker y 56 en la aplicación, todos aprobados. La tarde del 11 de diciembre de 2026 se ejecutaron, en la versión 1bd5eb6, 12, 18 y 66 archivos, también todos aprobados; las 15 pruebas de Node de la aplicación incluyen las que comprueban la copia sin conexión de las fuentes (E-065).

Al corte del 11 de diciembre, los tres conjuntos de pruebas suman 1125 pruebas aprobadas y ninguna fallida, frente a 899 del 10 de diciembre y 785 del 8 de diciembre. El aumento del 8 al 10 de diciembre corresponde al respaldo cifrado, la retención de datos personales, el mapa de flujos y los rediseños del detalle del pedido y de apartar. El aumento desde la versión a68ae5a, integrado la noche del 10 y el 11 de diciembre, corresponde a los rediseños del precio, del catálogo, de Clientes, de Cotizar y Enviar y de Ajustes, al endurecimiento de la seguridad, a la versión web más ligera y a las siluetas de carga (E-051, E-053, E-054, E-056, E-057, E-059 y E-065 a E-068). En solicitudes que modifican el producto, el flujo de producto ejecuta tipos, pruebas y exportación web en Ubuntu con Node 24.18.0. El flujo de gobernanza se activa para sus rutas declaradas y comprueba, entre otros aspectos, las especificaciones y la paridad de instrucciones en Ubuntu, Windows y macOS con Node 22.22.0 y 24. Las pruebas cubren los riesgos que el capítulo I asignó al sistema:

- **Exactitud del cálculo.** El motor reprodujo al centavo cinco casos privados y un caso diagnóstico (E-013). El editor en el lugar conservó el precio y la ganancia al centavo en siete casos de ajuste (E-022).
- **Privacidad de lo que se comparte.** La tarjeta y el comprobante se generan con los campos autorizados para compartir; las pruebas con datos de control ficticios comprobaron que no salieran costos, notas ni teléfonos. La tarjeta excluye la imagen de referencia del cliente; el comprobante la excluye salvo que exista permiso y la florista active la casilla, inicialmente desmarcada (E-015, E-017 y E-031).
- **Trabajo sin conexión.** Dos pedidos creados en modo avión en el Galaxy S21 conservaron sus folios al sincronizar con QA, y los borradores se recuperaron en Edge y Chrome después de cerrar y reabrir sin conexión (E-017 y E-018).
- **Integridad de los pedidos.** Con fallos inyectados, la conversión de una cotización en pedido no dejó filas parciales y el reintento devolvió el mismo resultado (E-017). Una venta en tienda interrumpida se retoma al reiniciar la app, en lugar de registrar el pago dos veces (E-050).
- **Respaldo y restauración.** Un ensayo automatizado con dos dispositivos y datos ficticios generó un respaldo cifrado, simuló la pérdida de la base y la restauró. Los borrados se conservaron, los dos dispositivos recibieron el aviso de restauración y los cambios que no habían llegado al servidor se recuperaron. Ningún valor respaldado contenía nombres ni teléfonos legibles (E-038).
- **Abuso del servicio.** En pruebas locales, el Worker rechazó los envíos de más de 4 MB y limitó las solicitudes por dirección y por cuenta. Ante esos rechazos, la aplicación conservó el cambio en su cola y lo aplicó una sola vez al reintentar. El límite no se ha comprobado en el servicio publicado, y una sola dirección todavía puede agotar la cuota diaria de solicitudes de la cuenta gratuita; el riesgo se aceptó porque la aplicación sigue funcionando sin conexión y no pierde datos (E-054).
- **Versión web en QA.** Una prueba de punta a punta sobre la versión publicada en QA (despliegue de 5332fde, anterior al corte y sin las siluetas de carga) aprobó 15 de 15 comprobaciones en Edge a 360 × 800, también sin conexión, sin iniciar sesión; los recorridos que requieren cuenta siguen pendientes (E-065; [PR #279](https://github.com/IgnacioBarEsp/maca-cotizador/pull/279)). Con los cambios de E-065 (fuentes propias, paquete más ligero y sondeo), la versión web quedó lista en 3.6 s en lugar de 5.1 s, en Edge con el procesador y la red limitados (E-065).
- **Retención de datos personales.** Con los plazos provisionales, un pedido vencido perdió la dirección, la destinataria, la tarjeta y sus imágenes, y conservó el folio, el monto y el estado; un pedido dentro del plazo no se modificó. El servidor rechazó un cambio que volvía a escribir un dato personal en un registro anonimizado (E-041).

Estos resultados acreditan el comportamiento probado en los entornos indicados. No acreditan el funcionamiento con los datos y los dispositivos definitivos de MACA, que se comprobará en el piloto. El ensayo de restauración en el Galaxy S21 y en la web, y la retención en las cuentas de MACA, se realizarán con el despliegue y después de que la empresa confirme sus plazos de retención (E-038 y E-041).

## 6.2 Comparación del cálculo con la hoja del taller

Se cotizó un ramo ficticio de dos tallos. Un paquete de tres unidades tenía un costo de $300.00. La app se ejecutó en «Porcentajes de antes (como en tu Excel)» y se recalculó una copia temporal del libro con LibreOffice Calc en modo local. Se compararon el costo y tres precios de referencia por caso, al centavo. La tercera prueba calculó el precio completo con una fórmula equivalente de costo más margen en una celda de prueba ([E-020](../evidence/E-020-prices-and-discounts.md#comparación-con-excel)). La Tabla 6.2 presenta los resultados.

**Tabla 6.2**

*Costo y precios de referencia del ramo ficticio, en pesos mexicanos*

| Configuración | Multiplicadores | Costo | Precios de la hoja | Precios de la app | Diferencia hoja − app (costo / referencias) |
|---|---|---:|---|---|---|
| Factores de partida | ×2.6 · ×1.8 · ×1.75 | $200.00 | $520.00 · $360.00 · $350.00 | $520.00 · $360.00 · $350.00 | $0.00 / $0.00 · $0.00 · $0.00 |
| Niveles 100/90/60 | ×2.6 · ×2.34 · ×1.56 | $200.00 | $520.00 · $468.00 · $312.00 | $520.00 · $468.00 · $312.00 | $0.00 / $0.00 · $0.00 · $0.00 |
| Completo con costo más margen | ×2.5 · ×2.34 · ×1.56 | $200.00 | $500.00 · $468.00 · $312.00 | $500.00 · $468.00 · $312.00 | $0.00 / $0.00 · $0.00 · $0.00 |

*Nota.* Elaboración propia con un ramo ficticio y la copia recalculada, documentada en [E-020](../evidence/E-020-prices-and-discounts.md#comparación-con-excel).

La pestaña principal acopla sus tres columnas de precio. Se fijó un factor a la vez en la fórmula de referencia de la hoja para comparar los factores independientes de la app. Para ilustrar esa diferencia, una lectura simultánea del caso ficticio con el completo fijado en ×2.6 y una referencia en ×1.8 produce $160.00 en la columna acoplada, frente a $350.00 al configurar ×1.75 como referencia independiente. El resultado valida el cálculo por referencia bajo entradas equivalentes. La disposición original de las columnas requiere esa distinción al interpretar los resultados.

## 6.3 Accesibilidad y revisión del diseño

La accesibilidad se verificó con mediciones en el navegador y en el teléfono de prueba, no con usuarias. En Edge a 360 × 800 se revisaron 166 observaciones de controles en 21 vistas del recorrido de Pedidos, cotizaciones y clientes, todas con un objetivo táctil de al menos 48 × 48 px (E-017). Una medición posterior encontró tres campos de la ficha de la clienta por debajo de esa medida al escribir; se corrigieron el 10 de diciembre (E-055 y E-056). El catálogo con pestañas mantuvo esa medida en sus pestañas, su buscador y sus controles, y en el Galaxy S21 las opciones de foto del insumo midieron 48 dp (E-034). El subrayado que marca la opción elegida en Precios y descuentos alcanzó un contraste de 4.16:1 (E-020). Con el texto del navegador al 200 % en Edge, ninguna palabra se parte en las pantallas revisadas a 320 y 360 px, y una prueba del contrato de diseño impide reintroducir el problema. A 320 × 560 y con texto al 200 %, la cuadrícula de Ramos e Insumos ocupó el 36 % de la altura útil; se registró como advertencia (E-034). Queda abierta otra advertencia, sobre el texto al 130 %, descrita en la sección 5.5.10 (E-035).

El protocolo de diseño descrito en el capítulo V se aplicó con registros desiguales. Las evidencias de la ficha del ramo (E-026), la vista previa y el comprobante (E-030 y E-031), el inicio de Cotizar (E-032), las fechas especiales (E-033), el catálogo con pestañas (E-034), el texto grande (E-035) y las confirmaciones junto al control (E-036) registran la alternativa elegida, mientras que E-028 y E-029 no registran alternativas. La crítica externa consta como omitida en E-036 y no consta en E-026 ni en E-035. Después del 8 de diciembre, el detalle del pedido (E-048) y las pantallas de apartar y de venta en tienda (E-050) se rediseñaron con el mismo protocolo: su alternativa se eligió por delegación después de críticas de modelos externos y locales, y pasaron en Edge las revisiones de teclado, foco y texto ampliado. El detalle del pedido expuso además sus avisos a la tecnología asistiva, y la venta en tienda se guardó sin conexión. El mismo 10 de diciembre se rediseñaron el precio de la cotización (E-051), la carga del catálogo (E-053) y el alta de clientas (E-056): sus alternativas se eligieron por delegación después de críticas de modelos locales, y pasaron en Edge las revisiones de teclado, foco y texto ampliado, salvo el nombre del archivo de Excel, que con el texto al 200 % se corta cuando no cabe en la línea. El 11 de diciembre se integraron, con el mismo protocolo, Cotizar y Enviar (E-057), Ajustes con «Deshacer» (E-059) y el teléfono de quien recibe con el costo del envío en el detalle del pedido (E-067); pasaron en Edge las revisiones de teclado, foco y texto al 200 % a 320 px, con objetivos táctiles de 48 px. La pregunta antes de salir del catálogo con cambios sin guardar reutilizó la ventana de confirmación existente y se comprobó con un recorrido automatizado y capturas en Edge (E-066). La escucha con TalkBack y la comprobación en el Galaxy S21 quedaron pendientes en todos, para el lote de pruebas en el teléfono. La auditoría heredada de E-027 corresponde al arreglo del cálculo, no a la crítica del rediseño de la ficha. Las pruebas en frío con un modelo local que solo ve la captura se registran como señales y no como validación con usuarias; cuando una señal falló en un diseño ya elegido, la falla quedó registrada como aceptada (E-030 y E-034 a E-036).

En el sitio web del catálogo para clientes (secciones 1.1.5 y 5.5.12), las mismas pruebas mostraron tres límites (E-042). El modelo produjo todas las respuestas descritas a continuación. El primero es que las dos señales pueden contradecirse. En la primera ronda del botón «Cómo llegar», ninguna de las cuatro versiones pasó ambas. Con el botón de contorno, la florista simulada veía primero la dirección, pero tomaba «Cotizar mi envío» como la acción principal. Con el botón relleno, entendía la acción, pero la veía antes que la dirección. Se eligió el contorno. Al retirar la foto de esa sección se repitió la ronda, el contorno volvió a fallar y se conservó el botón dorado, la única versión que pasó ambas señales. El segundo límite es que el veredicto depende de cómo se redacta la acción esperada. Con «filtrar», las capturas de los filtros de redes fallaron porque la florista respondió «abrir la publicación», que es la acción real. Con «seguir bajando», la sección «Nosotras» falló aunque tocar los nombres del índice también era correcto. El tercer límite es que una captura con una foto distinta recibió otro veredicto del modelo para la misma acción. Con una sola corrida por captura quedó sin medir la repetibilidad. Por eso las pruebas orientan la elección entre alternativas, pero no la sustituyen. Ya publicado el sitio, Lighthouse 12.8.2, la herramienta de Google para auditar páginas web (Google, 2025), se ejecutó tres veces con su perfil móvil y la caché vacía. La mediana fue de 92 sobre 100 en rendimiento, con 100 en accesibilidad, buenas prácticas y optimización para buscadores en las tres corridas (E-049). En la app interna queda pendiente el recorrido completo con TalkBack del catálogo (E-034); la prueba de usabilidad con las floristas también sigue pendiente.

## 6.4 Línea base del tiempo de cotización

La hipótesis del capítulo I compara el tiempo activo de cotizar con la hoja de cálculo y con el sistema (sección 1.4; D-050). Se previó que cada florista cronometrara cinco casos con cada método, en dos tandas registradas en un formulario, y que la mediana de cada método se calculara sobre los pares completos. Se pidió a las dos floristas registrar los cinco casos, y solo llegó la respuesta de una de ellas. El 11 de diciembre de 2026 el autor canceló el cronometraje: interpretó la respuesta incompleta como señal de lo que les pesa la tarea y decidió no pedirles más la tarea que posponen (D-052). La línea base quedó como la respuesta que una florista dio el 6 de diciembre de 2026: dos tiempos que ella misma tomó al cotizar con la hoja de cálculo (Tabla 6.3).

**Tabla 6.3**

*Tiempos con la hoja de cálculo que informó una florista*

| Caso | Encargo | Tiempo activo |
|---|---|---:|
| A | Unas tres variedades de flor, con la receta conocida | 1:00 (60 s) |
| B | Más de tres variedades de flor | 1:27 (87 s) |

*Nota.* Elaboración propia con los tiempos que una florista informó el 6 de diciembre de 2026 (#23). Ella los tomó sin observador. Ambos se detuvieron con el mensaje para el cliente listo, como el quinto caso del protocolo.

Constituyen la respuesta de una sola florista, no la medición de una muestra, y no forman ningún par con el sistema. Por eso no se reporta una mediana ni se fija el umbral de la hipótesis, que sería la mitad de la mediana con la hoja con la línea base completa (D-050). En los dos casos informados, el tiempo activo con la hoja fue corto: de 60 a 87 segundos.

El tiempo de respuesta, que incluye la espera antes de empezar, es otra magnitud, y es largo. La misma florista estimó que, en la práctica, la florería tarda de 30 minutos a una hora y media en contestar y atribuyó esa demora a que posponen la cotización (florista de MACA, comunicación personal, 6 de diciembre de 2026). Esa cifra es una estimación autoinformada del tiempo de respuesta, no un tiempo cronometrado, y se reporta aparte como indicador complementario. El tiempo de respuesta podrá estimarse de nuevo después del piloto, sin atribuir causalidad a esa comparación autoinformada.

El autor resume así lo que las floristas le contaron y su propia lectura: la cotización es breve una vez iniciada, pero la idea de hacerla les pesa, y por eso tardan mucho más en empezarla (D-052, 11 de diciembre de 2026). Es coherente con lo que registró el levantamiento del proceso. En un audio recibido el 10 de agosto de 2026, una de las floristas contaba: «pues sí nos lleva nuestro tiempo el estar cotizando un ramo, porque es ver el diseño, ver qué tipo de flor y así» (comunicación personal, 10 de agosto de 2026). En un video recibido ese mismo día, una de las floristas describía la tarea así: «sí es como un poquito tedioso […] y es de examinar el modelo, ver cuántas flores y es estar poniendo pues manualmente toda la información» (comunicación personal, 10 de agosto de 2026). En ese material también describían al cliente que insiste en recibir el precio mientras ellas están ocupadas (E-007, hallazgo H8). El video del proceso, grabado a fines de agosto, muestra que cotizar consiste en identificar la receta, capturarla en la hoja, comparar tres referencias y decidir el precio, a veces entre las dos (E-007, hallazgo H1), con ajustes a criterio y cálculos mentales (problemas P1 y P6 de la Tabla 1.2). Las dos citas dicen que cotizar lleva tiempo y es tedioso y manual. Ninguna de estas fuentes es una medición, y ninguna dice por sí sola que empezar les pese: esa parte descansa en la respuesta de la florista y en la lectura del autor.

**Lectura de estos datos.** Lo que pesa en la cotización no parece ser el minuto de cálculo, sino empezarla: la florista la describió como una tarea que posponen, y la petición de cinco cotizaciones cronometradas no obtuvo respuesta completa. Por eso el aporte que puede hacer el sistema a la demora no es tanto acortar el tiempo activo como volver la tarea menos pesada de empezar. Varias decisiones de diseño apuntan en esa dirección: calcula el precio desde la receta del ramo, cotizar suma 9 toques según el mapa de flujos (sección 6.6) y la cotización sale lista para compartir. Además, en la app del teléfono, enviar una cotización suena y vibra, y cada logro de la tienda, como un pedido nuevo, un pago o una entrega, se celebra una sola vez; está comprobado en pruebas automatizadas y falta probarlo en el teléfono (E-040). Las opiniones sobre las demostraciones apuntan en esa dirección (sección 6.5), pero no provienen de uso real. Si cotizar con la app les resulta menos pesado que con la hoja se evaluará en la prueba de uso de la capacitación (sección 6.7); esta tesis no lo da por demostrado.

**Método que queda para contrastar la hipótesis.** Si en un trabajo posterior ambas floristas registran las dos tandas, los tiempos se emparejan por florista y por caso, y se descartan los pares incompletos o con extremos distintos de los del protocolo. Con los pares restantes se calculan la mediana con la hoja de cálculo y la mediana con el sistema. El umbral de la hipótesis es la mitad de la mediana con la hoja, y la reducción se expresa como la diferencia entre ambas medianas dividida entre la mediana con la hoja. La regla de decisión de la sección 1.4 se aplica sin inferencia estadística: si la mediana con el sistema es igual o menor que el umbral, se sostiene la hipótesis de investigación; si es igual o mayor que la mediana con la hoja, la nula; en otro caso, la alternativa.

Con el cronometraje cancelado, solo se cuenta con los dos tiempos de la Tabla 6.3 y ningún par completo. Con esos datos no se puede calcular una mediana por método ni aplicar la regla de decisión de la sección 1.4. La hipótesis queda sin contrastar: no se sostiene ni se rechaza, y esta tesis no afirma que el sistema reduzca el tiempo de cotización.

## 6.5 Opiniones de las floristas sobre la propuesta y las demostraciones

Las floristas todavía no usan el sistema en su trabajo, por lo que esta sección no mide su aceptación. Registra, como opiniones, lo que la titular y la socia expresaron por WhatsApp al recibir la propuesta y las demostraciones (Tabla 6.4). Son un antecedente de la evaluación de usabilidad pendiente (sección 6.7), no su resultado.

**Tabla 6.4**

*Opiniones expresadas por las floristas antes de usar el sistema*

| Fecha | Material recibido | Opinión expresada |
|---|---|---|
| 23 de agosto de 2026 | Propuesta del sistema en 15 diapositivas | La titular escribió que se quedaron sin palabras al verla y que la idea estaba muy bien planteada, «con todas las alternativas para cotizar» (titular de MACA, comunicación personal, 23 de agosto de 2026) |
| 1 de octubre de 2026 | Informe de avance | La socia lo calificó como un gran avance (socia de MACA, comunicación personal, 1 de octubre de 2026) |
| 28 de noviembre de 2026 | Video de demostración del cotizador, de un minuto y medio | La titular lo encontró «súper intuitivo», pensó que no les costaría aprender a usarlo y que ayudaría a reducir el tiempo de cotizar. La socia dijo que, además de bonito, era «súper práctico» (titular y socia de MACA, comunicaciones personales, 28 de noviembre de 2026) |
| 7 de diciembre de 2026 | Avance de la página de catálogo para clientes, que la propuesta planteaba como posibilidad adicional | La socia la revisó en el celular y en la computadora, le pareció muy bonita, pidió agregar TikTok y señaló una foto de ramo invertida (socia de MACA, comunicación personal, 7 de diciembre de 2026) |

*Nota.* Elaboración propia a partir de los mensajes del grupo de WhatsApp del proyecto. Se citan por rol y sin datos de contacto.

Las opiniones coinciden en valorar el aspecto y la facilidad aparente del sistema, pero ninguna proviene de una tarea real. Una florista explicó que posponen las cotizaciones porque les resultan poco atractivas (sección 6.4). La segunda tanda, cancelada el 11 de diciembre (D-052), habría comparado el tiempo activo; la estimación del tiempo de respuesta podrá recogerse de nuevo después del piloto, sin atribuir una causa a su variación.

## 6.6 Costo en toques de las tareas principales

El mapa de flujos de la aplicación registra cuántos toques cuesta cada tarea de las floristas (E-045). Cada toque, selección o campo llenado suma uno. Las cifras no tienen todas el mismo origen, y la Tabla 6.5 indica el de cada fila. El mapa se levantó con un recorrido automatizado de la versión web a 360 × 800, con el catálogo y una clienta ficticios, la mañana del 9 de diciembre de 2026; se repitió esa noche con los mismos toques y sin errores en la consola. El 10 de diciembre, los rediseños de apartar, de la venta en tienda, del precio de la cotización, de la carga del catálogo, de Clientes y de Cotizar y Enviar se recorrieron de nuevo en Edge (E-050, E-051, E-053, E-056 y E-057). El cobro conserva una estimación hecha con el rediseño del detalle del pedido, y armar y entregar se contó en el código, sin recorrido.

**Tabla 6.5**

*Toques por tarea en el caso usual y en el caso largo*

| Tarea | Caso usual | Caso largo | Origen de la cifra |
|---|---:|---:|---|
| Cotizar desde un ramo | 9 | 9 | Recorrido en Edge del rediseño de Cotizar y Enviar, 10 de diciembre (E-057) |
| Ajustar la receta y fijar el precio | 6 | 15 | Recorrido automatizado en Edge del 10 de diciembre (E-051) |
| Enviar la cotización y darle seguimiento | 3 | 10 | Recorrido en Edge del rediseño de Cotizar y Enviar, 10 de diciembre (E-057) |
| Apartar el pedido | 6 | 22 | Caso usual: recorrido del 9 de diciembre (E-045), repetido en Edge el 10. Caso largo: recorrido en Edge del 10 de diciembre (E-050) |
| Venta en tienda | 3 | 8 | Recorrido en Edge del 10 de diciembre (E-050) |
| Cobrar | 3 | 6 | Estimación del rediseño del detalle del pedido (E-048) |
| Consultar la agenda y el detalle | 2 | 5 | Recorrido automatizado del 9 de diciembre (E-045) |
| Armar, entregar y emitir el comprobante | 4 | 8 | Conteo en el código, actualizado con el rediseño del detalle del pedido (E-048) |
| Cargar el catálogo desde Excel | 3 | 9 | Recorrido automatizado en Edge del 10 de diciembre (E-053) |
| Buscar o registrar a una clienta y actualizar su ficha | 4 | 13 | Recorrido automatizado en Edge del 10 de diciembre (E-056) |

*Nota.* Elaboración propia con el mapa de flujos del proyecto (E-045) y las evidencias de cada rediseño. Las cifras constan en el registro de flujos del proyecto y en el diseño de cada cambio. El caso usual es el camino corto; el largo recorre todos los pasos, por ejemplo, un apartado con envío, domicilio, destinataria y tarjeta. El rediseño del precio se integró el 10 de diciembre, después de la versión a68ae5a de la Tabla 6.1; antes costaba 10 toques en el caso usual (E-051). Antes de sus rediseños, la carga del catálogo costaba 8 toques en el caso usual y 21 en el largo (E-053); la tarea de Clientes, 4 y 15 (E-056), y cotizar desde un ramo, 10, con 3 y 11 para enviar y dar seguimiento (E-057). El rediseño de Cotizar y Enviar se integró el 11 de diciembre. La estimación del cobro y el conteo de armar y entregar se confirmarán al repetir el recorrido.

Antes de los rediseños, la suma de las tareas de una venta completa por WhatsApp, sin registrar a una clienta nueva, daba 25 toques y un dato escrito (E-045). Con los rediseños del detalle del pedido y de Cotizar y Enviar, la misma suma de las filas de la Tabla 6.5 da 22 toques: 9 para cotizar, 6 para apartar, 3 para cobrar el resto y 4 para armar y entregar. Ambas cifras suman tareas y no provienen de un recorrido de la venta completa; incluyen una estimación y un conteo del código, y se confirmarán al repetir ese recorrido. Los toques describen el esfuerzo de la interfaz, no el tiempo de las floristas, que no se midió con el sistema (sección 6.4).

## 6.7 Resultados pendientes y resultados no obtenidos

La prueba de uso con tareas reales se hará en la capacitación, que seguía pendiente al cierre de este documento:

- **Usabilidad y autonomía:** la prueba con tareas reales y la capacidad de las floristas para cotizar y registrar pedidos sin ayuda. El indicador es el número de tareas principales que cada florista completa sin ayuda, frente a la meta de todas (CA-CAP-02). [pendiente: tareas completadas sin ayuda por florista en la prueba de uso de la capacitación]
- **Esfuerzo percibido al cotizar:** al terminar la prueba de uso, cada florista dice, con sus palabras, si cotizar con la app le resulta más o menos pesado que con la hoja de cálculo y por qué (sección 6.4). [pendiente: opinión de cada florista sobre el esfuerzo de cotizar con la app frente a la hoja, en la prueba de uso de la capacitación]

Los siguientes resultados no se obtuvieron al cierre de este documento. Se enumeran con su método para que puedan completarse:

- **Tiempo de cotización con el sistema y prueba de la hipótesis:** la segunda tanda del protocolo de medición, cancelada el 11 de diciembre de 2026 junto con el resto del cronometraje (D-052). El método de la sección 6.4 queda para un trabajo posterior.
- **Pedidos olvidados durante el piloto:** el indicador complementario definido en la sección 1.4, que cuenta los pedidos registrados que llegan a su fecha de entrega sin haberse preparado.
- **Tiempo de respuesta después del piloto:** la estimación de las floristas, comparada sin atribuir causalidad con la de la línea base.
- **Impacto económico y social:** cualquier ahorro de tiempo o efecto en la atención a las clientas se calcularía desde las mediciones anteriores y no desde estimaciones. Sin la medición del tiempo con el sistema, esta tesis no reporta ningún ahorro.

## Conclusiones del capítulo

Al 11 de diciembre de 2026, los resultados verificados son técnicos: 1125 pruebas automatizadas aprobadas, la exactitud del cálculo al centavo frente a la hoja del taller en tres configuraciones, la privacidad de lo que se comparte, la creación de pedidos sin conexión, el respaldo con su restauración y la retención de datos personales en los entornos de prueba. El mapa de flujos registra el costo en toques de cada tarea: ocho de las diez filas de la Tabla 6.5 provienen de recorridos, una es una estimación y otra un conteo del código. El cronometraje se canceló, y la línea base del tiempo de cotización quedó como dos tiempos que informó una florista, insuficientes para calcular una mediana; la hipótesis queda sin contrastar. La prueba de uso, con el esfuerzo que perciben al cotizar con la app, sigue pendiente con la capacitación, y el piloto y el impacto podrán evaluarse con los registros de MACA; las pruebas técnicas no los sustituyen.
