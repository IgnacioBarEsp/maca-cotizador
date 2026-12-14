# CAPÍTULO I. GENERALIDADES DEL PROYECTO

> **Capítulo aprobado por Ignacio el 18 de noviembre de 2026** ([#108](https://github.com/IgnacioBarEsp/maca-cotizador/issues/108)), después de la revisión adversarial y sus correcciones. Las citas remiten a [referencias.md](referencias.md). Las personas de la empresa se mencionan por su rol.

## Introducción

En este capítulo se describe el origen del proyecto «Análisis, diseño e implementación de un sistema web para la gestión de cotizaciones y pedidos en MACA D'tallitos» y el problema que atiende. Se exponen:
- los antecedentes que lo motivan;
- las preguntas que guían la investigación;
- la definición y la delimitación del problema;
- los problemas a resolver ordenados por prioridad;
- la justificación, los objetivos, la hipótesis, los alcances y las limitaciones.

El propósito es que el lector conozca qué se busca lograr, por qué es relevante para una microempresa florista de Zamora, Michoacán, y con qué criterios se evaluará el resultado.

## 1.1 Planteamiento del problema

### 1.1.1 Antecedentes

**Las micro, pequeñas y medianas empresas.** De acuerdo con los Censos Económicos 2019, el 99.8 % de los establecimientos del país pertenece a la categoría de micro, pequeños o medianos (Instituto Nacional de Estadística y Geografía [INEGI], 2024). El Estudio sobre la Demografía de los Negocios 2023 registró las acciones que los establecimientos mipymes sobrevivientes implementaron a partir de la pandemia de COVID-19:
- el 7.73 % utilizó las redes sociales para promover sus productos o servicios;
- el 10.04 % realizó entregas a domicilio;
- el 50.03 % no implementó acción alguna.

El uso de redes sociales fue la acción que más creció (INEGI, 2024). Por su parte, la Organización para la Cooperación y el Desarrollo Económicos analiza los riesgos que corren las pequeñas empresas cuando no se digitalizan o lo hacen sin preparación, así como las barreras que les impiden adoptar herramientas digitales (OECD, 2021).

**El cliente que escribe desde su teléfono.** En 2024 México registró 100.2 millones de personas usuarias de internet, el 83.1 % de la población de seis años o más, y el 97.2 % de ellas se conectó con un teléfono celular inteligente (INEGI, 2025a). Las personas usuarias de internet se conectaron principalmente para comunicarse (93.0 %) y para acceder a redes sociales (90.4 %). Además, el 90.6 % de quienes usan un teléfono inteligente empleó aplicaciones de mensajería instantánea (INEGI, 2025a).

En el caso de MACA D'tallitos, el primer contacto con el cliente ocurre casi siempre por Instagram, y la conversación continúa por mensaje (Barboza Espinoza, 2026g). Por eso el cliente espera la cotización en el mismo chat. En el ámbito de las ventas en línea, Oldroyd et al. (2011) encontraron que las empresas no responden con la rapidez suficiente a las solicitudes que reciben por internet.

**La floristería y la variación de precios.** La rosa es la flor que más se comercializa en el país, y el uso más común de las flores cortadas es la floristería: la decoración y los acontecimientos como bodas o funerales (Servicio de Información Agroalimentaria y Pesquera [SIAP], 2023). Para la florería, el precio de compra de la flor cambia con la temporada. Las usuarias mantienen altos a propósito los precios de la flor en su hoja y no los actualizan en cada compra, para no perder dinero si la flor sube; solo los suben en temporada alta. Sobre esas referencias, ajustan el precio final con su criterio (Barboza Espinoza, 2026g).

**La hoja de cálculo como sistema de cotización.** Muchas pequeñas empresas resuelven sus cálculos con hojas de cálculo construidas por ellas mismas. Una revisión de quince años de estudios sobre este tipo de hojas concluyó que sus errores son comunes y no triviales, y que la única técnica que había demostrado ser eficaz para detectarlos era la inspección celda por celda (Panko, 2000/2008). Powell et al. (2008) coinciden en que, entre quienes estudian el uso de hojas de cálculo, se acepta ampliamente que los errores son frecuentes en las hojas operativas y que pueden llevar a malas decisiones. Señalan también que se sabe relativamente poco sobre qué tipos de errores ocurren, cómo se originan y cómo pueden detectarse o evitarse. Advierten, además, que la evidencia disponible no permite una estimación cuantitativa confiable de su frecuencia.

**El caso de MACA D'tallitos.** MACA D'tallitos Florales es una florería de Zamora, Michoacán, dedicada al diseño, elaboración y venta de arreglos florales personalizados. La dirigen su titular y su socia, que atienden, cotizan y producen. Durante el levantamiento de información (julio a septiembre de 2026) se analizaron sus audios, videos, capturas de pantalla, fichas técnicas y la exportación de su libro de cotización. Ese análisis se documentó en la evidencia E-007 (Barboza Espinoza, 2026g), que describe el proceso actual:

1. El cliente escribe, casi siempre por Instagram, recibe un saludo automático y envía la imagen del diseño que desea, de la propia florería, de otra o una idea propia.
2. Las usuarias identifican la receta del arreglo (qué flores e insumos lleva y en qué cantidad), conocida en sus modelos y estimada en los demás, y la capturan en una hoja de Google Sheets desde una tablet.
3. La hoja suma el costo y lo multiplica por tres factores para mostrar tres precios de referencia. Con ellos, y con su criterio, las usuarias deciden el precio final, a veces después de discutirlo entre las dos.
4. Responden al cliente con el precio y una descripción breve, a veces con dos opciones. Si el cliente quiere apartar, le envían la publicación con las reglas de compra.
5. El anticipo se recibe por transferencia, depósito o en efectivo en la tienda; el efectivo lo recibe otra persona, que les avisa.
6. La nota del pedido se escribe a mano solo a veces. Escribirla da pereza, y cuando cotizan desde casa no tienen las hojas de nota a la mano. El resto del pedido queda en la memoria.

La evidencia registra los dolores que ellas mismas describen (Barboza Espinoza, 2026g):
- el cliente insiste en recibir la cotización mientras ellas están ocupadas;
- cotizar a mano les lleva tiempo;
- ya se les olvidó un pedido, y se dieron cuenta porque el cliente escribió;
- no tienen recordatorios y a veces confunden qué domicilio corresponde a cada pedido;
- algunos clientes preguntan una y otra vez por su pago y su pedido.

El análisis de la hoja de cálculo encontró errores latentes como los que describe la literatura. En la pestaña del cotizador, un insumo calcula su precio unitario multiplicando en lugar de dividir; el error no se nota solo porque ese paquete trae una pieza. En una pestaña de copia, una fila toma el precio unitario de otro insumo (Barboza Espinoza, 2026g).

Por último, el motor de cálculo del sistema se comparó con cinco casos: dos cotizaciones registradas por la empresa y tres fichas técnicas calculadas con las fórmulas de su hoja. El motor reprodujo al centavo el costo y los tres precios de referencia de los cinco casos (Barboza Espinoza, 2026k).

### 1.1.2 Preguntas de investigación

**Pregunta rectora.** ¿De qué manera una aplicación de cotización y seguimiento de pedidos, construida a partir del catálogo de modelos y recetas de la florería y diseñada con la participación de sus usuarias, puede reducir el tiempo de elaboración de las cotizaciones en MACA D'tallitos y dar un registro confiable de sus pedidos?

**Preguntas particulares:**
- ¿Qué información y qué reglas utiliza hoy la empresa para cotizar, y cuáles de ellas pueden registrarse para que el sistema las aplique de forma consistente?
- ¿Cómo debe calcularse el costo y el precio de referencia para que el sistema produzca los mismos resultados que la hoja de cálculo, sin sus errores latentes?
- ¿Qué características de diseño de la interfaz permiten que personas sin formación técnica cotizen desde un teléfono en menos tiempo que con la hoja de cálculo?
- ¿Cómo puede el sistema seguir funcionando sin conexión a internet y mantener la misma información en los dispositivos de las dos usuarias?
- ¿Qué datos del pedido deben registrarse para que no se olvide ninguno y para conocer en todo momento lo que resta por cobrar?
- ¿Cómo se protege la información de los clientes y los costos internos de la empresa?
- ¿Con qué indicadores se puede medir el efecto del sistema respecto al proceso actual?

### 1.1.3 Definición del problema

MACA D'tallitos elabora cada cotización de forma manual:
- las recetas de sus modelos existen en la memoria de las usuarias y en fichas técnicas dispersas;
- los precios de sus flores cambian por temporada;
- el cálculo depende de una hoja de cálculo cuya pestaña principal está protegida, pero cuyas fórmulas no se verifican y contienen errores latentes.

Como consecuencia, cotizar toma tiempo mientras el cliente espera la respuesta en el chat. Una vez aceptada la cotización, el pedido, sus pagos y sus datos de entrega no quedan registrados de manera estructurada: dependen de la memoria y de notas a mano, lo que ya provocó el olvido de un pedido y confusiones de domicilio.

### 1.1.4 Problemas a resolver, priorizados

Los problemas se identificaron en el levantamiento (E-007) y se priorizaron con una matriz de frecuencia por impacto. La prioridad es el producto de ambos criterios. La Tabla 1.1 define la escala de esa matriz y la Tabla 1.2 presenta los problemas priorizados.

**Tabla 1.1**

*Escala de la matriz de priorización*

| Valor | Frecuencia | Impacto |
|---|---|---|
| 1 | Ocurre por temporada o rara vez | Molestia sin pérdida de tiempo, dinero ni información |
| 2 | Ocurre varias veces por semana | Pérdida de tiempo o de información |
| 3 | Ocurre en cada cotización o en cada pedido | Riesgo de perder una venta, dinero o la confianza del cliente |

*Nota.* Elaboración propia.

**Tabla 1.2**

*Problemas de MACA D'tallitos priorizados por frecuencia e impacto*

| Núm. | Problema | Frecuencia | Impacto | Prioridad | Evidencia (E-007) |
|---|---|---|---|---|---|
| P1 | Cotizar es lento y repetitivo: en cada cotización se identifica la receta y se captura renglón por renglón, mientras el cliente espera | 3 | 3 | 9 | H1, H8 |
| P2 | Los pedidos aceptados dependen de la memoria y de notas sueltas, sin recordatorios: ya se olvidó un pedido y se confunden domicilios | 3 | 3 | 9 | H1, H8 |
| P3 | Las recetas de los modelos no están registradas en un solo lugar; dependen de la memoria y de fichas técnicas dispersas | 3 | 2 | 6 | H4 |
| P4 | Los pagos no se registran de forma estructurada: el efectivo lo recibe otra persona, y los clientes preguntan una y otra vez por su pago | 3 | 2 | 6 | H1, H8 |
| P5 | La nota del pedido se escribe a mano solo a veces; da pereza y no está disponible cuando cotizan desde casa | 3 | 2 | 6 | H1, H5 |
| P6 | El precio final se ajusta a criterio, con cálculos mentales, sobre referencias que no reflejan el precio de compra del momento; además, las fórmulas de la hoja contienen errores latentes | 3 | 2 | 6 | H2, H3 |
| P7 | Las reglas de compra se envían en cada conversación y sus excepciones no quedan registradas | 3 | 1 | 3 | H6 |

*Nota.* Elaboración propia a partir de la evidencia E-007 (Barboza Espinoza, 2026g).

La prioridad indica la importancia de cada problema. El orden de construcción la combina con las dependencias entre funciones, según el plan de cierre del proyecto (D-043):
- el pedido nace de una cotización aceptada, y la cotización necesita el catálogo con sus recetas;
- por eso se construyen primero el catálogo y el cotizador (P1, P3 y P6);
- después vienen la nota compartible (P5) y el pedido con sus pagos (P2 y P4);
- las reglas de compra (P7) se integran al pedido como avisos.

### 1.1.5 Delimitación del problema

- **Temporal:** del 14 de julio al 18 de diciembre de 2026, con 500 horas de residencia.
- **Espacial:** MACA D'tallitos, en Zamora, Michoacán. El desarrollo se realiza de forma remota; el levantamiento, las pruebas con usuarias y la capacitación se hacen con la empresa.
- **Usuarias:** la titular y la socia de la empresa, con cuentas separadas y los mismos permisos.
- **Funcional:** el detalle está en el registro de promesas del proyecto. Comprende:
  - el catálogo de flores, insumos y modelos con su receta y fotografía;
  - la cotización de tres formas (desde un modelo, por presupuesto o desde cero), con el precio final decidido por las usuarias;
  - la cotización compartible sin costos internos;
  - la conversión de la cotización aceptada en pedido;
  - el seguimiento del pedido con fecha, modalidad de entrega, estados, pagos informativos y saldo.
- **Tecnológica:**
  - El reporte preliminar de agosto de 2026 planteó un sistema web y excluyó una aplicación móvil nativa.
  - En la etapa de arquitectura (ADR-001, aprobado el 3 de octubre de 2026) se decidió construir el sistema con un solo código que genera la aplicación web y, además, una aplicación instalable en Android (D-032). El motivo fue que las usuarias cotizan desde la tablet y el teléfono, que deben trabajar sin conexión y que sus datos deben quedar cifrados en el dispositivo.
  - Este ajuste amplía el alcance tecnológico registrado sin reducir el funcional, y se conserva el título registrado del proyecto (sección 2.8.2).
- **Fuera del alcance de la aplicación interna:** punto de venta, procesamiento o cobro de pagos, facturación electrónica, inventario, compras, proveedores, producción y mensajes automáticos a clientes.
- **Catálogo para clientes:** se planteó como posibilidad condicionada y se publicó en diciembre de 2026 como un sitio web separado de la aplicación interna, con la autorización de MACA. Permite explorar los ramos y preparar una solicitud por WhatsApp; no recibe pagos ni crea pedidos (sección 5.5.12; E-049).

## 1.2 Justificación

**Operativa y económica.** Las cotizaciones son la puerta de entrada de los pedidos que llegan por mensaje, el canal por el que casi siempre escribe el cliente (Barboza Espinoza, 2026g). Reducir su tiempo de elaboración permite responder con más rapidez, un aspecto en el que las empresas suelen quedarse cortas (Oldroyd et al., 2011), y libera tiempo para atender y preparar los arreglos. Registrar cada pedido con sus pagos y su saldo reduce el riesgo de olvidos y responde las preguntas de los clientes sobre su pedido. La arquitectura elegida no requiere pagos mensuales en su configuración base (D-037), así que el beneficio no se compensa con un costo fijo para la microempresa.

**Calidad del cálculo.** Calcular a partir de la receta registrada, con un motor probado contra los casos de la empresa, busca disminuir los errores de captura y de fórmula que la literatura documenta en las hojas de cálculo (Panko, 2000/2008; Powell et al., 2008) y que se encontraron en la hoja de MACA. La comparación con cinco casos mostró que el motor reproduce al centavo la aritmética de la empresa (Barboza Espinoza, 2026k). El precio final sigue siendo una decisión de las usuarias.

**Social.** El proyecto atiende a una microempresa dirigida por mujeres. Entre los establecimientos mipymes con régimen de persona física que nacieron o sobrevivieron hasta 2023, el 47.35 % tenía a una mujer como propietaria (INEGI, 2024). Una herramienta adecuada a su forma de trabajar contribuye a que una microempresa local sostenga su crecimiento sin depender de la memoria de sus dueñas.

**Tecnológica y académica.** El proyecto integra competencias de Ingeniería en Tecnologías de la Información y las Comunicaciones:
- análisis de procesos y diseño centrado en el usuario (International Organization for Standardization [ISO], 2019);
- bases de datos y desarrollo multiplataforma;
- sincronización sin conexión, cifrado y protección de datos personales;
- pruebas automatizadas y despliegue.

Se documenta con un proceso de desarrollo guiado por especificaciones, que deja trazabilidad desde cada problema hasta la evidencia de su solución.

## 1.3 Objetivos

### 1.3.1 Objetivo general

Analizar, diseñar e implementar un sistema web multiplataforma para la gestión de cotizaciones y pedidos de MACA D'tallitos que, a partir de su catálogo de modelos y recetas, permita elaborar cotizaciones en menos tiempo que con la hoja de cálculo actual y dar seguimiento a los pedidos aceptados hasta su entrega y pago.

### 1.3.2 Objetivos específicos

1. Documentar el proceso actual de cotización y de pedidos, sus fuentes de información, sus reglas de precio y sus políticas.
2. Definir los requisitos, la arquitectura, el modelo de datos y los criterios de aceptación del sistema, y registrar cada decisión con su justificación.
3. Diseñar, con la participación de las usuarias, una interfaz para el teléfono que use la identidad visual y el lenguaje de la florería, y validarla con una prueba de usabilidad con tareas reales.
4. Implementar el catálogo de flores, insumos y modelos con su receta y fotografía, y un motor de cálculo que reproduzca al centavo los casos de validación.
5. Implementar la cotización de tres formas, su versión compartible sin costos internos y su historial con estados.
6. Implementar la conversión de cotizaciones aceptadas en pedidos, con fecha, modalidad de entrega, estados, pagos informativos, saldo, agenda y avisos de las reglas de compra.
7. Implementar el trabajo sin conexión, la sincronización entre los dispositivos de las dos usuarias y el cifrado de los datos.
8. Medir el tiempo de cotización con la hoja de cálculo y con el sistema siguiendo el mismo protocolo.
9. Desplegar el sistema, capacitar a las usuarias y entregar los manuales.

La Tabla 1.3 relaciona cada objetivo con sus problemas, su indicador y su evidencia.

**Tabla 1.3**

*Trazabilidad de los objetivos específicos*

| Objetivo | Problemas | Indicador | Evidencia |
|---|---|---|---|
| 1 | P1 a P7 | El proceso, las reglas de precio y las políticas están documentados y revisados contra las fuentes | E-007 |
| 2 | P1 a P7 | Cada requisito tiene al menos un criterio de aceptación medible, y cada decisión está registrada | ADR-001, modelo de datos, criterios de aceptación |
| 3 | P1 | En la prueba de usabilidad, las usuarias completan sin ayuda las tareas principales (meta: todas) | Criterio CA-CAP-02 |
| 4 | P1, P3, P6 | El motor reproduce al centavo los cinco casos de validación, y los criterios del catálogo se cumplen | E-013 y criterios CA-CAT |
| 5 | P1, P5 | Los criterios de aceptación del cotizador y de la cotización compartible se cumplen | Criterios del cotizador |
| 6 | P2, P4, P5, P7 | Los criterios de aceptación de pedidos, pagos y agenda se cumplen, y los olvidos durante el piloto se registran (definidos en 1.4) | Criterios de pedidos y registro del piloto |
| 7 | P2, P4 | Las pruebas automatizadas de sincronización y cifrado pasan, y la prueba con dos dispositivos reales se completa | Evidencia del bloque de calidad |
| 8 | P1 | Se previó medir la línea base y la medición posterior con el protocolo de medición por formulario; el cronometraje se canceló (D-052) y el objetivo no se cumplió | Criterios CA-SES-01 y CA-CAP-01 |
| 9 | Todos | El sistema está desplegado, la capacitación se realizó y los manuales se entregaron | Acta de entrega y manuales |

*Nota.* Elaboración propia.

## 1.4 Hipótesis

**Variable independiente:** el método de cotización (la hoja de cálculo actual o el sistema).

**Variable dependiente:** el tiempo mediano de elaboración de una cotización.

**Medición prevista:** el protocolo de medición por formulario (D-050) preveía cronometrar el tiempo activo de cada cotización:
- partía con la hoja de cálculo o la app abierta;
- empezaba al terminar de leer el encargo;
- en los primeros cuatro casos, se detenía al obtener el precio final;
- en el quinto caso, se detenía cuando el mensaje para el cliente estaba listo para compartir.

Cada florista registraría sus tiempos en un formulario, en dos tandas con los mismos extremos:
- **línea base:** cronometraría con la hoja de cálculo cinco solicitudes reales de clientes y completaría con casos de práctica si le faltaban (CA-SES-01);
- **medición con el sistema:** después de la entrega y una demostración breve, repetiría con la app los mismos cinco casos, en el mismo orden (CA-CAP-01).

Los tiempos se emparejarían por florista y por caso, y la mediana de cada método se calcularía sobre los pares completos y equivalentes: hasta diez por método. Este protocolo sustituyó el 4 de diciembre de 2026 a la sesión presencial de medición. El 11 de diciembre de 2026 el autor canceló el cronometraje, antes de completar la línea base y sin la tanda con el sistema (D-052). Se había pedido a las dos floristas registrar los cinco casos, y solo llegó la respuesta de una de ellas. El autor interpretó la respuesta incompleta como señal de lo que les pesa la tarea y decidió no insistir, para no pedirles justamente la tarea que posponen (sección 6.4). La línea base quedó como la respuesta que una florista dio el 6 de diciembre de 2026, con dos tiempos que ella misma tomó con la hoja de cálculo, y la hipótesis quedó sin contrastar (sección 6.4).

**Regla de decisión:**
- Con dos usuarias y hasta diez cotizaciones por método, no se aplicaría una prueba estadística inferencial.
- Las hipótesis se evaluarían con una regla descriptiva sobre las medianas, cuyos tres casos cubren todos los resultados posibles.
- El umbral del 50 % es una meta de diseño, no una estimación previa: el sistema elimina la recaptura de la receta, que hoy se hace a mano en cada cotización (Barboza Espinoza, 2026g).

### 1.4.1 Hipótesis de investigación

La mediana del tiempo de cotización con el sistema es igual o menor que la mitad de la mediana con la hoja de cálculo.

### 1.4.2 Hipótesis nula

La mediana del tiempo de cotización con el sistema es igual o mayor que la mediana con la hoja de cálculo.

### 1.4.3 Hipótesis alternativa

La mediana del tiempo de cotización con el sistema es menor que la mediana con la hoja de cálculo, pero mayor que su mitad.

**Indicadores complementarios.** No forman parte de la hipótesis, pero se reportan en los resultados:
- **Exactitud del cálculo:** el costo y los precios de referencia coinciden al centavo con los casos de validación. Ya se verificó en E-013 y se vuelve a comprobar con cada cambio del motor.
- **Pedidos olvidados durante el piloto:** se cuenta como olvidado todo pedido registrado que llega a su fecha de entrega sin haberse preparado.
- **Tiempo de respuesta en la práctica:** lo que tarda la florería en contestar, desde que recibe el mensaje hasta que envía el precio.
  - Incluye la espera antes de empezar a cotizar, que el cronómetro de la hipótesis no mide.
  - Se previó registrarlo como una estimación de las floristas antes y después del piloto, no como un tiempo cronometrado.
  - En la línea base con la hoja de cálculo, una de las floristas lo estimó entre 30 minutos y una hora y media. Lo atribuyó a que posponen la cotización porque les resulta poco atractiva (florista de MACA, comunicación personal, 6 de diciembre de 2026).

## 1.5 Alcances y limitaciones

- **Número de usuarias:** la empresa tiene dos usuarias, por lo que los resultados no permiten una generalización estadística. Se interpretan como evidencia del caso.
- **Duración de la medición:** el piloto con datos reales dura alrededor de una semana (D-043). Su conteo de pedidos olvidados describe ese periodo y no un comportamiento de largo plazo.
- **Datos reales:**
  - los datos personales de clientes se cargan solo cuando la empresa confirma sus plazos de retención (D-039);
  - el catálogo real se carga después del ensayo de restauración de respaldos;
  - las pruebas previas usan datos ficticios.
- **Tiempo:** el periodo de residencia es fijo. Las funciones se construyen en el orden de la sección 1.1.4 para que lo que se termine primero ya sea útil.
- **Infraestructura gratuita:** los servicios se usan dentro de sus planes gratuitos (D-037). Si el uso creciera, existe una ruta de escalamiento documentada que requiere la aprobación de la empresa.
- **Plataformas:** en iPhone el sistema se usa como aplicación web. Su instalación como aplicación de iPhone queda condicionada a una cuenta de Apple de la empresa (D-032, D-041).
- **Dependencia de las usuarias:** la línea base, la validación de la interfaz y el piloto requieren su disponibilidad en las fechas acordadas.
- **Medición del tiempo:** el 11 de diciembre de 2026 el autor canceló el cronometraje (D-052). La línea base quedó como la respuesta de una florista, con dos tiempos que ella misma tomó con la hoja de cálculo, y no hubo tanda con el sistema. La hipótesis queda sin contrastar: no se sostiene ni se rechaza (sección 6.4).

## Conclusiones del capítulo

El problema de MACA D'tallitos no es la falta de conocimiento: las usuarias saben qué lleva cada uno de sus modelos y cómo ponerle precio. El problema es que ese conocimiento se recaptura en cada cotización, en una hoja con errores latentes, mientras el cliente espera en el chat, y que los pedidos aceptados se sostienen en la memoria y en notas sueltas.

Los antecedentes ubican esta situación en el contexto de las microempresas mexicanas, en un país donde casi todas las personas usuarias de internet se conectan desde el teléfono, y en la literatura sobre los errores de las hojas de cálculo. Los objetivos y la hipótesis convierten la necesidad en metas medibles, con indicadores y una regla de decisión definidos antes de medir.

Los capítulos siguientes describen la empresa (capítulo II), los fundamentos y las herramientas elegidas (capítulo III), la metodología (capítulo IV), el desarrollo (capítulo V) y los resultados (capítulo VI).
