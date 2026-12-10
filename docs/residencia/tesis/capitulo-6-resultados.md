# CAPÍTULO VI. RESULTADOS

> **Nota de lectura.** Las cifras de este capítulo corresponden al avance al 8 de diciembre de 2026 y proceden de evidencias y ejecuciones registradas. Los resultados que dependen de la medición con MACA no se estiman.

## Introducción

En este capítulo se presentan los resultados de la residencia que corresponden al rubro 12 del Anexo XXVIII (Tecnológico Nacional de México, 2015, p. 217). Se distinguen tres clases de resultado. Los **verificados** cuentan con una prueba automatizada o con un recorrido registrado. Los **parciales** cuentan con una parte de los registros que exige su protocolo. Los **pendientes** dependen de actividades con MACA que no se habían realizado al corte: la segunda tanda de la medición, el piloto y la capacitación. El capítulo V describe cómo se construyó cada bloque; aquí se reúnen las cifras que permiten evaluar el sistema frente a los objetivos y la hipótesis del capítulo I. La sección 6.5 añade las opiniones que expresaron las floristas, que no son resultados medidos.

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
| Corte del 8 de diciembre (versión e22c405 de la rama principal) | Ejecución de este capítulo | 111 | 128 | 537 + 9 |

*Nota.* Elaboración propia. En la aplicación, el primer número corresponde a pruebas de Vitest y el segundo a pruebas de Node. E-021 no registró el Worker en su línea base. La última fila se obtuvo al ejecutar las pruebas de los tres paquetes el 8 de diciembre de 2026: 11 archivos en el código compartido, 15 en el Worker y 51 en la aplicación, todos aprobados.

Al corte, los tres conjuntos de pruebas suman 785 pruebas aprobadas y ninguna fallida. En solicitudes que modifican el producto, el flujo de producto ejecuta tipos, pruebas y exportación web en Ubuntu con Node 24.18.0. El flujo de gobernanza se activa para sus rutas declaradas y comprueba, entre otros aspectos, las especificaciones y la paridad de instrucciones en Ubuntu, Windows y macOS con Node 22.22.0 y 24. Las pruebas cubren los riesgos que el capítulo I asignó al sistema:

- **Exactitud del cálculo.** El motor reprodujo al centavo cinco casos privados y un caso diagnóstico (E-013). El editor en el lugar conservó el precio y la ganancia al centavo en siete casos de ajuste (E-022).
- **Privacidad de lo que se comparte.** La tarjeta y el comprobante se generan con los campos autorizados para compartir; las pruebas con datos de control ficticios comprobaron que no salieran costos, notas ni teléfonos. La tarjeta excluye la imagen de referencia del cliente; el comprobante la excluye salvo que exista permiso y la florista active la casilla, inicialmente desmarcada (E-015, E-017 y E-031).
- **Trabajo sin conexión.** Dos pedidos creados en modo avión en el Galaxy S21 conservaron sus folios al sincronizar con QA, y los borradores se recuperaron en Edge y Chrome después de cerrar y reabrir sin conexión (E-017 y E-018).
- **Integridad de los pedidos.** Con fallos inyectados, la conversión de una cotización en pedido no dejó filas parciales y el reintento devolvió el mismo resultado (E-017).

Estos resultados acreditan el comportamiento probado en los entornos indicados. No acreditan el funcionamiento con los datos y los dispositivos definitivos de MACA, que se comprobará en el piloto.

## 6.2 Comparación del cálculo con la hoja del taller

Se cotizó un ramo ficticio de dos tallos. Un paquete de tres unidades tenía un costo de $300.00. La app se ejecutó en «Porcentajes de antes (como en tu Excel)» y se recalculó una copia temporal del libro con LibreOffice Calc en modo local. Se compararon el costo y tres precios de referencia por caso, al centavo. La tercera prueba calculó el precio completo con una fórmula equivalente de costo más margen en una celda de prueba. [E-020](../evidence/E-020-prices-and-discounts.md#comparación-con-excel).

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

La accesibilidad se verificó con mediciones en el navegador y en el teléfono de prueba, no con usuarias. En Edge a 360 × 800 se revisaron 166 observaciones de controles en 21 vistas del recorrido de Pedidos, cotizaciones y clientes, todas con un objetivo táctil de al menos 48 × 48 px (E-017); el catálogo con pestañas mantuvo esa medida en sus pestañas, su buscador y sus controles, y en el Galaxy S21 las opciones de foto del insumo midieron 48 dp (E-034). El subrayado que marca la opción elegida en Precios y descuentos alcanzó un contraste de 4.16:1 (E-020). Con el texto del navegador al 200 % en Edge, ninguna palabra se parte en las pantallas revisadas a 320 y 360 px, y una prueba del contrato de diseño impide reintroducir el problema. A 320 × 560 y con texto al 200 %, la cuadrícula de Ramos e Insumos ocupó el 36 % de la altura útil; se registró como advertencia (E-034). Queda otra advertencia abierta: con el texto al 130 % a 320 px, la palabra «presupuesto» todavía se parte en la fila «Muy pronto» de Cotizar, porque el apilado empieza al 150 % (E-035).

El protocolo de diseño descrito en el capítulo V se aplicó con registros desiguales. Las evidencias de la ficha del ramo (E-026), la vista previa y el comprobante (E-030 y E-031), el inicio de Cotizar (E-032), las fechas especiales (E-033), el catálogo con pestañas (E-034), el texto grande (E-035) y las confirmaciones junto al control (E-036) registran la alternativa elegida, mientras que E-028 y E-029 no registran alternativas. La crítica externa consta como omitida en E-036 y no consta en E-026 ni en E-035. La auditoría heredada de E-027 corresponde al arreglo del cálculo, no a la crítica del rediseño de la ficha. Las pruebas en frío con un modelo local que solo ve la captura se registran como señales y no como validación con usuarias; cuando una señal falló en un diseño ya elegido, la falla quedó registrada como aceptada (E-030 y E-034 a E-036).

En el sitio web del catálogo para clientes (sección 1.1.5), las mismas pruebas mostraron tres límites (E-042). El modelo produjo todas las respuestas descritas a continuación. El primero es que las dos señales pueden contradecirse. En la primera ronda del botón «Cómo llegar», ninguna de las cuatro versiones pasó ambas. Con el botón de contorno, la florista simulada veía primero la dirección, pero tomaba «Cotizar mi envío» como la acción principal. Con el botón relleno, entendía la acción, pero la veía antes que la dirección. Se eligió el contorno. Al retirar la foto de esa sección se repitió la ronda, el contorno volvió a fallar y se conservó el botón dorado, la única versión que pasó ambas señales. El segundo límite es que el veredicto depende de cómo se redacta la acción esperada. Con «filtrar», las capturas de los filtros de redes fallaron porque la florista respondió «abrir la publicación», que es la acción real. Con «seguir bajando», la sección «Nosotras» falló aunque tocar los nombres del índice también era correcto. El tercer límite es que una captura con una foto distinta recibió otro veredicto del modelo para la misma acción. Con una sola corrida por captura quedó sin medir la repetibilidad. Por eso las pruebas orientan la elección entre alternativas, pero no la sustituyen. En la app interna queda pendiente el recorrido completo con TalkBack del catálogo (E-034); la prueba de usabilidad con las floristas también sigue pendiente.

## 6.4 Línea base del tiempo de cotización

La hipótesis del capítulo I compara el tiempo activo de cotizar con la hoja de cálculo y con el sistema (sección 1.4; D-050). Cada florista cronometra cinco casos con cada método, en dos tandas registradas en un formulario, y la mediana de cada método se calcula sobre los pares completos. El 6 de diciembre de 2026 una florista envió los dos primeros tiempos con la hoja de cálculo (Tabla 6.3).

**Tabla 6.3**

*Primeros tiempos de la línea base con la hoja de cálculo*

| Caso | Encargo | Tiempo activo |
|---|---|---:|
| A | Unas tres variedades de flor, con la receta conocida | 1:00 (60 s) |
| B | Más de tres variedades de flor | 1:27 (87 s) |

*Nota.* Elaboración propia con los tiempos que una florista reportó el 6 de diciembre de 2026 (#23). Ambos se detuvieron con el mensaje para el cliente listo, como el quinto caso del protocolo.

Son dos registros preliminares, todavía sin pares completos. Por eso no se reporta una mediana ni se fija todavía el umbral de la hipótesis, que será la mitad de la mediana con la hoja cuando la línea base esté completa (D-050). Debe confirmarse el número de cada caso y repetirse cualquier registro cuyo punto de cierre difiera del protocolo; solo uno puede corresponder al quinto caso de esa florista.

La misma florista estimó que, en la práctica, la florería tarda de 30 minutos a una hora y media en contestar y atribuyó esa demora a que posponen la cotización (florista de MACA, comunicación personal, 6 de diciembre de 2026). Esa cifra es una estimación autoinformada del tiempo de respuesta, no un tiempo cronometrado, y se reporta aparte como indicador complementario. El tiempo de respuesta se estimará de nuevo después del piloto, sin atribuir causalidad a esa comparación autoinformada.

**Resultado de la hipótesis:** se reportará al completar la segunda tanda de la medición (por revisar).

## 6.5 Opiniones de las floristas sobre la propuesta y las demostraciones

Las floristas todavía no usan el sistema en su trabajo, por lo que esta sección no mide su aceptación. Registra, como opiniones, lo que la titular y la socia expresaron por WhatsApp al recibir la propuesta y las demostraciones (Tabla 6.4). Son un antecedente de la evaluación de usabilidad pendiente (sección 6.6), no su resultado.

**Tabla 6.4**

*Opiniones expresadas por las floristas antes de usar el sistema*

| Fecha | Material recibido | Opinión expresada |
|---|---|---|
| 23 de agosto de 2026 | Propuesta del sistema en 15 diapositivas | La titular escribió que se quedaron sin palabras al verla y que la idea estaba muy bien planteada, «con todas las alternativas para cotizar» (titular de MACA, comunicación personal, 23 de agosto de 2026) |
| 1 de octubre de 2026 | Informe de avance | La socia lo calificó como un gran avance (socia de MACA, comunicación personal, 1 de octubre de 2026) |
| 28 de noviembre de 2026 | Video de demostración del cotizador, de un minuto y medio | La titular lo encontró «súper intuitivo», pensó que no les costaría aprender a usarlo y que ayudaría a reducir el tiempo de cotizar. La socia dijo que, además de bonito, era «súper práctico» (titular y socia de MACA, comunicaciones personales, 28 de noviembre de 2026) |
| 7 de diciembre de 2026 | Avance de la página de catálogo para clientes, que la propuesta planteaba como posibilidad adicional | La socia la revisó en el celular y en la computadora, le pareció muy bonita, pidió agregar TikTok y señaló una foto de ramo invertida (socia de MACA, comunicación personal, 7 de diciembre de 2026) |

*Nota.* Elaboración propia a partir de los mensajes del grupo de WhatsApp del proyecto. Se citan por rol y sin datos de contacto.

Las opiniones coinciden en valorar el aspecto y la facilidad aparente del sistema, pero ninguna proviene de una tarea real. Una florista explicó que posponen las cotizaciones porque les resultan poco atractivas (sección 6.4). La segunda tanda comparará el tiempo activo; la estimación del tiempo de respuesta se recogerá de nuevo después del piloto, sin atribuir una causa a su variación.

## 6.6 Resultados por obtener con MACA

Los siguientes resultados dependen de actividades que no se habían realizado al corte. Se reportarán solo a partir de sus registros:

- **Tiempo de cotización con el sistema y prueba de la hipótesis:** la segunda tanda del protocolo de medición, después de la entrega y una demostración breve.
- **Usabilidad y autonomía:** la prueba con tareas reales y la capacidad de las floristas para cotizar y registrar pedidos sin ayuda.
- **Pedidos olvidados durante el piloto:** el indicador complementario definido en la sección 1.4.
- **Impacto económico y social:** cualquier ahorro de tiempo o efecto en la atención a las clientas se calculará desde las mediciones anteriores y no desde estimaciones.

## Conclusiones del capítulo

Al 8 de diciembre de 2026, los resultados verificados son técnicos: 785 pruebas automatizadas aprobadas, la exactitud del cálculo al centavo frente a la hoja del taller en tres configuraciones, la privacidad de lo que se comparte y el trabajo sin conexión en los entornos de prueba. La línea base del tiempo de cotización empezó con dos tiempos de una florista, insuficientes para calcular una mediana. La hipótesis, la usabilidad, el piloto y el impacto se evaluarán con los registros de MACA, sin sustituirlos por las pruebas técnicas.
