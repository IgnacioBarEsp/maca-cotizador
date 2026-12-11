# CAPÍTULO III. MARCO TEÓRICO

> **Aprobado por Ignacio el 28 de noviembre de 2026 (#115).** Dos pasadas de revisión adversarial independiente, la segunda sin Blockers ni Majors. Las citas remiten a [referencias.md](referencias.md).

## 3.1 Introducción

En este capítulo se presentan los conceptos y las herramientas que fundamentan el diseño de un sistema para elaborar cotizaciones y dar seguimiento a pedidos en una microempresa florista. El marco se organiza en dos partes: primero se exponen los fundamentos relacionados con la fijación de precios, la interacción con las personas usuarias, la operación local sin conexión, la sincronización y la protección de la información; después se describen las tecnologías consideradas y las razones de su selección en el proyecto.

La exposición distingue entre tres tipos de afirmaciones. Las definiciones, los antecedentes y las características de productos externos se respaldan con fuentes consultadas y se citan en formato APA 7. Las decisiones específicas de arquitectura se identifican con las claves D-0xx o con secciones del documento de decisión de arquitectura (ADR-001), pues describen acuerdos internos del proyecto y no hechos generales de la literatura. Los límites de la evidencia se expresan en el propio texto para que una propuesta de diseño no se presente como un resultado ya demostrado.

El sistema se plantea para que la información esencial pueda consultarse y registrarse desde más de un dispositivo, incluso cuando la conexión no esté disponible. La arquitectura aprobada combina una aplicación universal con almacenamiento local, un servicio de sincronización y mecanismos de seguridad. Estas decisiones responden a las restricciones de operación, mantenimiento y costo fijadas en el ADR-001 (Barboza Espinoza, 2026a); no implican que cada herramienta sea adecuada para cualquier organización o escenario.

## 3.2 Fundamentos

### 3.2.1 Cotización y fijación de precios

Una cotización transforma información sobre los elementos necesarios para un producto o servicio en una propuesta económica comunicable. Para apoyar ese proceso, es necesario distinguir el costo calculado, el precio sugerido como referencia y el precio final que se ofrece. La automatización puede hacer repetible la operación aritmética, pero no reemplaza las decisiones comerciales que correspondan a la persona responsable.

En la literatura de mercadotecnia, fijar el precio a partir de los costos del negocio se describe como un objetivo de precios basado en el costo. Gomez Albrecht et al. (2023, sección 12.3) lo presentan como una forma sencilla de fijar precios y advierten su principal riesgo: el precio puede no corresponder al valor que percibe el cliente, porque al cliente no le interesa el costo del negocio sino el valor que recibe. Por eso el sistema usa el costo para proponer referencias y deja el precio final a la persona que conoce al cliente.

En el sistema se adoptó un esquema de referencias calculadas mediante factores aplicados al costo. Si se representa el costo total por C y un factor de referencia por f, el valor de referencia se expresa como R = C × f. Se utilizan los factores de referencia que define la empresa; sus valores de partida aparecen solo en la comparación de la sección 6.2. Conforme a D-012, las referencias orientan la decisión: la persona usuaria establece el precio final y el sistema guarda el factor efectivo. El motivo es opcional, salvo cuando el precio queda por debajo de la referencia más baja, caso que se trata como descuento y requiere un motivo (D-012 y D-044). Por tanto, el sistema no interpreta una referencia como precio obligatorio ni como regla que sustituya el criterio humano.

Esta separación es importante para modelar correctamente una cotización. El cálculo requiere representar sus componentes y cantidades, aplicar las reglas definidas y producir un resultado que se pueda revisar. La interfaz, por su parte, debe mostrar con claridad cuáles valores son resultados calculados y cuál es el valor final seleccionado. El registro de la operación conserva la referencia utilizada, el factor efectivo y una instantánea de los valores que se usaron; también advierte cuando las referencias cambian antes de enviar la cotización (D-012).

El uso de factores proporciona una forma de expresar relaciones entre costo y precio de referencia; no demuestra por sí mismo que el resultado sea rentable ni que corresponda al precio de mercado. La decisión comercial depende de otros elementos que no se modelan como verdades universales en este capítulo. En consecuencia, los factores se tratan como parámetros de la operación y no como recomendaciones aplicables a otras empresas.

En la implementación, la representación exacta del dinero es un requisito adicional. El ADR-001 establece guardar los importes como centavos enteros y las cantidades como texto decimal; D-044 especifica además que los factores se representan como texto decimal, se utiliza aritmética racional exacta y se redondea al centavo en los puntos definidos (D-044; ADR-001, secciones 5.1 y 5.2). Esta representación responde a un criterio interno de consistencia del cálculo.

### 3.2.2 Diseño centrado en el usuario y usabilidad

El diseño de una interfaz para cotizar y dar seguimiento a pedidos debe considerar las tareas que se realizan, la información necesaria en cada paso y la forma en que se reconoce el resultado de una acción. En este proyecto, ese planteamiento se adopta como criterio de diseño: se busca que el flujo refleje el vocabulario y las actividades del trabajo, que los formularios hagan visibles sus datos y que la solución se revise con las personas que la utilizarán. El proceso de la tesis propone una prueba de usabilidad y define tareas principales como parte de la evaluación del sistema.

La norma ISO 9241-210:2019 se titula *Ergonomics of human-system interaction — Part 210: Human-centred design for interactive systems* y tiene por objeto el diseño centrado en el ser humano para sistemas interactivos (International Organization for Standardization [ISO], 2019). Se la menciona solo por su título y objeto; el texto de la norma no se consultó.

Para revisar aspectos concretos de la interfaz se pueden utilizar las heurísticas de Nielsen. Estas se presentan como principios generales de evaluación de interfaces, no como una norma ni como sustituto de pruebas con personas. Nielsen (1994) señala que las heurísticas iniciales se desarrollaron junto con Rolf Molich en 1990 y se refinaron en 1994. Entre las ideas aplicables a formularios y estados de pedido se encuentran hacer visible el estado del sistema, mantener consistencia, prevenir errores, favorecer el reconocimiento en vez del recuerdo y utilizar un lenguaje familiar. En el contexto de cotizaciones, estas ideas permiten formular preguntas de revisión: ¿se distingue con claridad una cotización guardada de una enviada?, ¿se entiende qué dato falta?, ¿se puede reconocer el estado de sincronización?, ¿un control evita una operación involuntaria?

Estas preguntas guían la inspección, pero no prueban por sí solas que una interfaz sea fácil de usar. La usabilidad debe observarse mediante tareas y criterios definidos; el proyecto prevé comprobar que las usuarias completen las tareas principales durante la prueba correspondiente. La arquitectura o el aspecto visual no se toman como evidencia suficiente de que una tarea se pueda completar de manera comprensible.

La accesibilidad web complementa la revisión de usabilidad. Las Pautas de Accesibilidad para el Contenido Web (WCAG, por sus siglas en inglés) 2.2 son una recomendación del Consorcio World Wide Web (W3C) que organiza criterios comprobables en torno a contenido perceptible, operable, comprensible y robusto (World Wide Web Consortium [W3C], 2024). Para el contraste de texto, el criterio 1.4.3 establece relaciones mínimas distintas para texto normal y grande, con excepciones; para el tamaño mínimo de objetivos de puntero, el criterio 2.5.8 contempla un mínimo de 24 por 24 píxeles de hojas de estilo en cascada (CSS) o alternativas y excepciones aplicables (World Wide Web Consortium, Web Accessibility Initiative [WAI], 2026a, 2026b). Estas referencias ayudan a revisar la versión web y los controles táctiles, sin reducir la accesibilidad a una sola dimensión ni afirmar que el cumplimiento se haya alcanzado sin evaluación.

### 3.2.3 Aplicaciones de enfoque local primero (*local-first*) y trabajo sin conexión

El enfoque de «local primero» (*local-first*) prioriza el control de las personas sobre sus datos, el trabajo local y la colaboración entre dispositivos. Kleppmann et al. (2019) presentan estos principios como una visión que combina el trabajo sin conexión con la posibilidad de colaborar. En este proyecto se adopta como antecedente el trabajo sin conexión y la sincronización posterior, sin afirmar que la solución satisfaga todos los ideales de «local primero».

En una aplicación de cotización y pedidos, el almacenamiento local puede permitir consultar registros y guardar cambios mientras no existe conexión. Para que esa capacidad sea confiable, las escrituras locales no deben depender de que una solicitud remota termine correctamente. La arquitectura aprobada establece que las escrituras se registran localmente y que la sincronización se ejecuta posteriormente. La interfaz debe hacer visible cuándo hay cambios pendientes, puesto que trabajar sin conexión no equivale a que los datos ya estén disponibles en los demás dispositivos (D-021; ADR-001, secciones 5.1 y 5.2).

La sincronización introduce el problema de que dos réplicas pueden cambiar datos mientras están desconectadas. El trabajo de Kleppmann y Beresford (2017; trabajo original publicado en 2016) describe un tipo de dato de notación de objetos de JavaScript (JSON) replicado cuyas modificaciones concurrentes pueden fusionarse para que las réplicas converjan, incluso sin depender de garantías de orden en la red. Ese resultado sirve como antecedente para comprender una familia de soluciones, pero no permite concluir que cualquier sistema *local-first* deba usar un tipo de dato replicado libre de conflictos (CRDT). Tampoco se afirma que el sistema del proyecto implemente dicho algoritmo.

La arquitectura del proyecto define políticas explícitas por tipo de registro. D-010 y D-035 distinguen los cambios por campo para información editable, la protección por revisión u operación para cotizaciones y pedidos, los pagos de solo anexión y los borrados representados mediante marcas de borrado (*tombstones*). Estas reglas forman parte del protocolo elegido; no se afirma que el sistema implemente CRDT. Tampoco se clasifica aquí el protocolo dentro de una familia de control de concurrencia, porque no se dispuso de una fuente leída sobre esa clasificación (D-010 y D-035; ADR-001, sección 5.2).

La sincronización se concibe como un intercambio incremental de operaciones entre cliente y servidor. El protocolo v1 realiza primero el envío de operaciones locales y después solicita cambios remotos; contempla idempotencia, revisiones, manejo de errores y una época del conjunto de datos (D-035; ADR-001, sección 5.2). Tales reglas buscan que los reintentos y las desconexiones se puedan manejar de forma explícita. No constituyen una garantía absoluta de disponibilidad: la red, las cuotas del proveedor y el almacenamiento local condicionan el comportamiento.

### 3.2.4 Privacidad, datos personales y protección local

La protección de la información se aborda mediante principios de diseño y controles técnicos definidos para el proyecto: guardar solo los datos necesarios, limitar su permanencia, cifrar información local y permitir el borrado conforme a las reglas acordadas (D-019 y D-020). También se contempla que la sincronización propague los borrados y que las copias de respaldo tengan un tratamiento separado (ADR-001, secciones 5.1, 5.2 y 5.5). Estas decisiones constituyen requisitos internos de arquitectura; su mención no equivale a certificar que el sistema cumple una obligación legal.

La sección 3.2.5 presenta información general sobre la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP). Esta exposición no constituye asesoría legal ni una evaluación de cumplimiento. El proyecto prevé una recomendación de privacidad y que la organización confirme los plazos de retención antes de cargar datos personales reales (D-019, D-029 y D-039).

El cifrado requiere distinguir algoritmo, almacenamiento de claves y operación. En web, el diseño contempla cifrar los campos y metadatos guardados en IndexedDB con una clave derivada de una frase de acceso mediante la función de derivación de claves basada en contraseña, versión 2 (PBKDF2), y el estándar de cifrado avanzado (AES) en modo Galois/Counter (GCM). La clave no se conserva en el almacenamiento del navegador y permanece en memoria durante la sesión (D-033; ADR-001, secciones 4.2 y 5.1). PBKDF2 deriva claves utilizando una función seudoaleatoria, una sal, un contador de iteraciones y una longitud de clave; RFC 8018 la recomienda para aplicaciones nuevas (Moriarty et al., 2017, sección 5.2). NIST SP 800-132 aborda la derivación de claves maestras desde contraseñas para proteger datos almacenados (Turan et al., 2010, resumen). GCM es un modo de cifrado autenticado con datos asociados (Dworkin, 2007, resumen).

Estas descripciones explican el papel de las primitivas, pero no demuestran que cualquier configuración sea segura. La fortaleza práctica también depende de la calidad de la frase, la gestión de la sal y los parámetros, la generación y reutilización de valores criptográficos, la protección de la sesión y el comportamiento de la plataforma. La decisión del proyecto documenta la configuración prevista y el riesgo residual asociado a una frase débil y a la pérdida de datos locales si se olvida (D-033; ADR-001, secciones 4.2 y 7). No se presenta ese mecanismo como protección frente a todos los atacantes o escenarios.

### 3.2.5 Protección de datos personales en México

En México, el tratamiento de datos personales por particulares se rige por la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP), publicada en el Diario Oficial de la Federación el 20 de marzo de 2025 y con última reforma publicada el 14 de noviembre de 2025. La ley tiene por objeto regular un tratamiento «legítimo, controlado e informado» de los datos personales y establece, entre otras excepciones, la aplicable a las sociedades de información crediticia en los supuestos de su legislación y a la recolección y almacenamiento para uso exclusivamente personal, sin fines de divulgación ni utilización comercial (LFPDPPP, 2025, art. 1).

La ley define los datos personales como cualquier información concerniente a una persona identificada o identificable, y los datos sensibles como aquellos que afectan la esfera más íntima o cuyo uso indebido puede dar origen a discriminación; entre ellos menciona el estado de salud (LFPDPPP, 2025, art. 2, fraccs. V y VI). Para efectos del diseño, los datos de contacto y entrega se tratan como datos personales conforme a esa definición. Las notas breves previstas por el sistema no se han definido como un campo para datos sensibles; su tratamiento, si llegara a plantearse, requiere una decisión explícita y no se presupone en este capítulo.

La ley enumera ocho principios: licitud, finalidad, lealtad, consentimiento, calidad, proporcionalidad, información y responsabilidad (LFPDPPP, 2025, art. 5). Entre ellos, tres grupos de disposiciones son pertinentes para el diseño:
- **Finalidad y proporcionalidad.** El tratamiento se limita a las finalidades informadas y debe ser necesario, adecuado y relevante para ellas (LFPDPPP, 2025, arts. 11 y 12).
- **Calidad.** El responsable procura que los datos sean exactos, completos, correctos y actualizados; cuando dejan de ser necesarios, se suprimen al concluir el plazo de conservación, previo bloqueo cuando corresponda (LFPDPPP, 2025, art. 10).
- **Información.** El aviso de privacidad comunica la existencia y las características principales del tratamiento. Entre otros elementos, incluye la identidad y el domicilio del responsable, los datos tratados, con identificación de los sensibles, las finalidades, las opciones para limitar su uso o divulgación, los medios para ejercer los derechos de acceso, rectificación, cancelación y oposición, y el procedimiento para comunicar cambios al aviso (LFPDPPP, 2025, arts. 14 y 15).

Además, el artículo 18 establece el deber de implementar y mantener medidas de seguridad administrativas, técnicas y físicas para proteger los datos personales, considerando el riesgo, las posibles consecuencias, la sensibilidad de los datos y el desarrollo tecnológico (LFPDPPP, 2025, art. 18).

El proyecto no ofrece asesoría legal ni afirma el cumplimiento de la ley. D-019 prevé anonimizar los datos de clientes sin compras y los de destinatarios y receptores después de la entrega, conforme a plazos que debe confirmar la organización. El borrado a petición se propaga sin que una sincronización lo revierta; en las copias diarias, el borrado se hace efectivo a los 30 días. Se entrega además una recomendación escrita sobre el aviso de privacidad. D-029 propone plazos sujetos a confirmación antes de cargar datos personales reales. D-020 y D-033 establecen medidas técnicas como el cifrado, el bloqueo de la aplicación, la caducidad de la sesión y la revocación de dispositivos (D-019, D-020, D-029 y D-033; ADR-001, secciones 5.1, 5.2, 5.4 y 7).

Así, los plazos de retención, el borrado y el cifrado se explican como apoyos técnicos a los principios de calidad y proporcionalidad, y al deber de seguridad (LFPDPPP, 2025, arts. 5, 10, 12 y 18); no constituyen prueba de cumplimiento.

## 3.3 Herramientas

Las herramientas que siguen se describen con base en documentación pública consultada y en las decisiones internas vigentes. Cuando no se localizó una fuente que fije un hito histórico, la herramienta se describe sin él.

### 3.3.1 TypeScript

TypeScript es un superconjunto tipado de JavaScript. El sistema de tipos permite comprobar estáticamente los programas y los tipos se eliminan al compilar, por lo que el resultado ejecutable es JavaScript (Microsoft, s. f.). El proyecto fue presentado pensando en el desarrollo de aplicaciones JavaScript de gran escala. Microsoft anunció TypeScript 1.0 en 2014 y señaló que la primera versión pública, 0.8, se había publicado en octubre de 2012 (Turner, 2014).

En esta arquitectura se eligió TypeScript para mantener un lenguaje común entre la aplicación, el código compartido y el Worker. El ADR-001 señala que el desarrollo está a cargo de una sola persona y que un lenguaje ayuda a limitar la diversidad de tecnologías (ADR-001, sección 2). La tipificación permite expresar estructuras de cotizaciones, pedidos y operaciones de sincronización; su posible aporte a la revisión del código es una justificación de diseño, no una medición de defectos evitados. En el producto se fijaron versiones diferentes por paquete: 5.9.3 en los paquetes compartido y servidor, y 6.0.3 en la aplicación (Barboza Espinoza, 2026o).

### 3.3.2 React y React Native

React se describe como una biblioteca para construir interfaces de usuario compuestas por componentes. Poco después de la apertura del código, Pete Hunt (2013) explicó la motivación de React. Cheng Lou (2014) relató que la propuesta se presentó primero en Facebook y que el código se abrió en mayo de 2013. Estos antecedentes no atribuyen la creación a una sola persona.

React Native es una biblioteca JavaScript para construir interfaces de usuario nativas. Utiliza React y representa componentes como primitivas de interfaz de cada plataforma. Su sitio oficial indica que Meta lo lanzó en 2015 y que se utiliza para crear aplicaciones para Android, iOS y otras plataformas (Meta, s. f.). Se eligieron React y React Native dentro de la estrategia de una aplicación con interfaz web y distribución móvil, pero no se presupone que las interfaces web y nativas sean idénticas en ejecución ni que toda biblioteca sea compatible con todas las plataformas.

La elección se vincula con D-002 y D-032: se requiere una solución para Android, iPhone y web, y se decidió construirla a partir de una base de código universal. En iPhone, el sistema se usa como aplicación web; su instalación nativa queda condicionada a una cuenta de Apple de la organización (D-032 y D-041). Las versiones declaradas son React 19.2.3 y React Native 0.86.3 (Barboza Espinoza, 2026o). La compatibilidad con cada dispositivo y módulo se valida por separado; la decisión tecnológica no sustituye esas pruebas.

### 3.3.3 Expo y su kit de desarrollo de software

Expo es un conjunto de herramientas y servicios para desarrollar aplicaciones basadas en React Native. Su glosario define el kit de desarrollo de software de Expo (SDK) como un conjunto de bibliotecas que facilitan el acceso a funciones del dispositivo y del sistema operativo (Expo, s. f.-b). La disponibilidad web debe verificarse por módulo.

La página institucional de Expo indica 2015 como año de fundación, pero no identifica a sus fundadores (Expo, s. f.-a). Por ello no se atribuye su creación a personas específicas.

En el proyecto se eligió Expo SDK 57 para producir la aplicación Android, web y, de manera condicionada, la aplicación instalable en iPhone, con versiones fijadas y compilaciones de desarrollo. La distribución se seleccionó por el objetivo multiplataforma; su configuración y condiciones se registran en el ADR-001 (D-032 y D-041; ADR-001, sección 3). La dependencia de Expo declara la versión 57.0.26 (Barboza Espinoza, 2026o).

### 3.3.4 Cloudflare Workers, D1 y Workers KV

Cloudflare Workers permite ejecutar código JavaScript o TypeScript en la red de Cloudflare. Su modelo de ejecución utiliza aislamientos de V8, contextos ligeros y aislados, en vez de iniciar una máquina virtual por cada función (Cloudflare, s. f.-c). Cloudflare anunció Workers en septiembre de 2017 y señaló su disponibilidad general en marzo de 2018 (Varda, 2017).

D1 es una base de datos del lenguaje de consulta estructurado (SQL) administrada con semántica SQLite que se consulta desde Workers o mediante el protocolo de transferencia de hipertexto (HTTP) (Cloudflare, s. f.-a). Workers KV almacena y recupera información global como pares de clave y valor (Cloudflare, s. f.-b). D1 ofrece un modelo relacional para registros del servidor y KV sirve como almacén clave-valor.

Se eligió un Worker como servicio HTTP y capa de lógica, D1 para datos y registro de cambios, y KV para objetos como imágenes y copias cifradas. La elección responde al volumen estimado, al mantenimiento acotado y al costo base definido para el proyecto. La decisión está condicionada a vigilar el consumo y mantener datos locales ante fallas de sincronización (D-034 y D-037; ADR-001, secciones 2, 3, 4.1, 5.3 y 6). No se fija una versión numérica para los servicios administrados; las versiones 4.145.0 de Wrangler y 5.20261001.1 de @cloudflare/workers-types corresponden a dependencias de desarrollo (Barboza Espinoza, 2026o).

### 3.3.5 SQLite y SQLCipher

SQLite es una biblioteca integrada que implementa un motor SQL, funciona sin un proceso de servidor separado y lee y escribe archivos. El proyecto comenzó el 9 de mayo de 2000 (SQLite, s. f.-a). La página oficial de desarrolladores identifica a Richard Hipp como desarrollador principal; por ello, no se le atribuye en este texto la creación única del proyecto (SQLite, s. f.-b).

SQLCipher es una extensión de seguridad de SQLite que cifra el archivo completo de la base de datos. Zetetic describe el cifrado estándar de cifrado avanzado (AES) de 256 bits y sitúa el lanzamiento público en noviembre de 2008 (Zetetic, s. f.). Expo documenta la configuración de SQLCipher en expo-sqlite para Android e iOS; el código fuente de la rama del SDK 57 identifica la compilación como edición comunitaria, condición corroborada en el paquete usado (Expo, s. f.-c, s. f.-d; Barboza Espinoza, 2026o). La disponibilidad de una biblioteca no demuestra que una aplicación concreta esté correctamente configurada ni que su clave se proteja adecuadamente.

Se eligió SQLite local en móvil por tratarse de almacenamiento integrado y permitir conservar registros durante periodos sin conexión. Para la web se seleccionó IndexedDB: la alternativa expo-sqlite para web se encontraba en alfa en el SDK 57, requería cabeceras COOP/COEP y WebKit no permitía el aislamiento necesario. SQLite se usa así en el teléfono y, como D1, también en el servidor, de modo que el mismo motor sirve en los dos extremos de la sincronización. SQLCipher se incorpora para cifrar el archivo local; la clave móvil se guarda por separado y su eliminación forma parte de la revocación (D-033; ADR-001, secciones 4.2 y 5.1). La aplicación declara expo-sqlite 57.0.3; en su fuente empaquetada se identifica SQLCipher 4.7.0 Community y SQLite 3.49.1 (Barboza Espinoza, 2026o).

### 3.3.6 IndexedDB, Web Crypto API, PBKDF2 y AES-GCM

IndexedDB es una interfaz de programación de aplicaciones (API) de almacenamiento estructurado en el navegador, con transacciones, almacenes de objetos e índices. El borrador de trabajo de su especificación contempla su uso por aplicaciones web, incluidas aquellas que necesitan funcionar sin conexión (W3C, 2026a). Se eligió para la persistencia local web por su disponibilidad en el navegador y porque la alternativa expo-sqlite web seguía en alfa en el SDK 57 y requería condiciones de aislamiento que no se podían satisfacer en WebKit (ADR-001, sección 4.2). El primer borrador público de Web Cryptography Level 2 describe operaciones criptográficas disponibles desde JavaScript, entre ellas cifrado, descifrado y derivación de claves (W3C, 2025).

La función de derivación de claves basada en contraseña, versión 2 (PBKDF2), deriva una clave mediante una función seudoaleatoria, una sal, un contador de iteraciones y la longitud solicitada; RFC 8018, cuya versión 2.1 se publicó en 2017, la recomienda para nuevas aplicaciones (Moriarty et al., 2017, sección 5.2). NIST SP 800-132, publicada en 2010, describe derivación de claves maestras a partir de contraseñas para aplicaciones de almacenamiento (Turan et al., 2010). El modo Galois/Counter (GCM) proporciona cifrado autenticado con datos asociados; la recomendación NIST SP 800-38D se publicó en 2007 (Dworkin, 2007). Estos componentes son piezas con responsabilidades distintas: IndexedDB persiste registros, Web Crypto expone primitivas y los algoritmos establecen operaciones criptográficas; la aplicación debe combinarlos con una gestión de claves y parámetros adecuada.

Para la versión web se eligió IndexedDB porque permite persistencia local en el navegador, incluso cuando no hay conexión. Se definió cifrar campos y metadatos con Web Crypto, derivando una clave con PBKDF2 y usando AES-GCM (D-033; ADR-001, secciones 4.2 y 5.1). Esta elección responde a la exigencia de almacenamiento cifrado, no a una afirmación de inmunidad frente a la extracción de datos o a frases débiles. Las versiones de estas API dependen del navegador; no se declara un número de versión del producto.

### 3.3.7 Aplicación web progresiva y service workers

Una aplicación web progresiva (PWA, por sus siglas en inglés) combina el alcance de las aplicaciones web con capacidades de aplicaciones específicas de plataforma y puede distribuirse desde una base de código web (LePage y Richard, 2020). La guía consultada describe como objetivos la confiabilidad ante redes lentas o sin conexión y la posibilidad de instalación en una ventana independiente. El borrador de recomendación candidata para trabajadores de servicio (*service workers*) describe procesos controlados por eventos, capaces de intervenir en solicitudes y respuestas y apoyar aplicaciones web que funcionen sin conexión (W3C, 2026b).

El origen del término se trata con cautela: en su artículo de 2015, Alex Russell atribuye a Frances Berriman la expresión “Progressive Open Web Apps” y relata que acordaron abreviarla a “Progressive Apps” (Russell, 2015). No se afirma que una sola persona acuñara por sí misma el nombre actual.

Se eligió un *service worker* para precargar la aplicación web y mantener disponibles sus recursos estáticos. La decisión excluye de la caché las API y las imágenes y limita la promesa de operación sin conexión: un *service worker* no garantiza por sí mismo que los datos de negocio estén guardados, que la sincronización se complete o que el navegador no desaloje su almacenamiento (D-021 y D-033; ADR-001, sección 5.1). Workbox 7.4.1 se utiliza como herramienta de construcción del *service worker* (Barboza Espinoza, 2026o).

### 3.3.8 Firebase Authentication

Firebase Authentication es un servicio de autenticación que ofrece servicios de respaldo, kits de desarrollo de software (SDK) y bibliotecas de interfaz. Su documentación describe autenticación con contraseña, teléfono y proveedores federados, así como integración con OAuth 2.0 y OpenID Connect (Google, s. f.).

En este proyecto, Firebase Authentication se eligió con un alcance reducido: verificar la contraseña al vincular un dispositivo mediante la interfaz de transferencia de estado representacional (REST). El Worker verifica la credencial de autenticación, comprueba que la cuenta esté autorizada y emite una credencial por dispositivo, que puede revocarse y caduca de acuerdo con la política definida (D-034; ADR-001, secciones 3 y 5.4). Firebase Authentication no sustituye la autorización del sistema: la lista de cuentas autorizadas y la validación del Worker definen qué cuentas pueden vincularse. No se usa el servicio para autorizar cada operación de negocio.

### 3.3.9 Desarrollo guiado por especificaciones y OpenSpec

El desarrollo guiado por especificaciones (SDD, por sus siglas en inglés) organiza el trabajo alrededor de requisitos explícitos que guían la implementación y su verificación. OpenSpec se presenta como un marco de trabajo ligero para crear y mantener especificaciones, propuestas y tareas; su flujo distingue explorar, proponer, aplicar, verificar y archivar cambios (Fission AI, s. f.-b). No se afirma que OpenSpec esté certificado o alineado con ISO/IEC/IEEE 29148.

En el proyecto, las especificaciones permiten expresar por adelantado los datos que debe guardar una cotización, las reglas de transición de un pedido y los criterios con los que se verificará un cambio. Se eligió este flujo porque deja trazabilidad entre los problemas, las decisiones, la implementación y la evidencia. D-008 exige que los cambios relevantes sigan SDD, y D-042 concreta las superficies y la evidencia por cambio (D-008 y D-042). OpenSpec se considera una herramienta de proceso, no una norma de ingeniería de requisitos.

### 3.3.10 Git y GitHub

La historia breve de Git sitúa su nacimiento en 2005, después de que se rompiera la relación entre la comunidad que desarrollaba el núcleo de Linux y la empresa de BitKeeper; *Pro Git* también identifica la velocidad, el diseño sencillo y el desarrollo distribuido como objetivos iniciales (Chacon y Straub, 2014, sección 1.2). GitHub indica en su página institucional de prensa que fue fundada en febrero de 2008 (GitHub, s. f.-a). Estos hitos corresponden a herramientas distintas: Git es el sistema de control de versiones y GitHub es la plataforma cuya fecha de fundación se consigna en la fuente institucional.

Su uso en el proyecto se relaciona con mantener los documentos y cambios trazables, conservar evidencia y revisar cada bloque antes de incorporarlo. D-008 establece que los cambios relevantes siguen SDD; D-042 establece evidencia y validaciones por cambio (D-008 y D-042). No se fija una versión de Git o GitHub en el ADR-001 ni en los paquetes de producto (Barboza Espinoza, 2026a, 2026o). La relación con el proceso de trabajo es una decisión del proyecto y no una comparación general de sistemas de control de versiones.

### 3.3.11 Vitest

Vitest es un marco de trabajo de pruebas para JavaScript y TypeScript impulsado por Vite. La documentación oficial explica que surgió ante la falta de un ejecutor de pruebas nativo para Vite y la duplicación de configuración que se producía al adaptar herramientas de otros contextos. Puede reutilizar configuración y transformaciones de Vite y ofrece una interfaz de programación de aplicaciones (API) compatible con Jest en los aspectos descritos por su guía (Vitest, s. f.). El primer lanzamiento público verificable, v0.0.1, se publicó el 3 de diciembre de 2021; esta fecha no prueba cuándo comenzó el desarrollo (Vitest, 2021).

Se eligió Vitest para ejecutar pruebas del código JavaScript y TypeScript del proyecto. En particular, la arquitectura necesita comprobar reglas de cálculo, almacenamiento, sincronización y contratos compartidos; la existencia del marco de trabajo permite automatizar esas verificaciones, pero no constituye evidencia de que una prueba específica haya pasado. La versión fijada en los paquetes compartido, servidor y aplicación es 4.1.12 (Barboza Espinoza, 2026o).

### 3.3.12 Síntesis comparativa de herramientas

La Tabla 3.1 resume las herramientas, sus versiones y su propósito.

**Tabla 3.1**

*Herramientas, versiones y propósito en el sistema*

| Herramienta o componente | Versión usada o identificada | Propósito en el sistema | Fuente de la descripción y de la decisión |
|---|---|---|---|
| TypeScript | 5.9.3 en el código compartido y el servidor; 6.0.3 en la aplicación | Lenguaje tipado para aplicación, lógica compartida y Worker | Microsoft (s. f.); Turner (2014); (ADR-001, sección 2; Barboza Espinoza, 2026o) |
| React | 19.2.3 | Composición de interfaces | Hunt (2013); Lou (2014); (D-032; Barboza Espinoza, 2026o) |
| React Native y React Native Web | 0.86.3 y 0.21.3 | Interfaz nativa y representación web | Meta (s. f.); (ADR-001, sección 3; Barboza Espinoza, 2026o) |
| Expo / Expo SDK | SDK 57; paquete expo 57.0.26 | Construcción y distribución universal | Expo (s. f.-a, s. f.-b); (D-032; ADR-001, sección 3; Barboza Espinoza, 2026o) |
| EAS Build y EAS Update | Servicios de Expo; sin versión fijada | Compilación y actualización de la aplicación | (ADR-001, secciones 3 y 6) |
| Cloudflare Workers | Servicio administrado; fecha de compatibilidad 2026-08-01 | Interfaz HTTP, lógica del servidor y entrega web | Cloudflare (s. f.-c); Varda (2017); (ADR-001, secciones 3 y 5.3; Barboza Espinoza, 2026o) |
| D1 | Servicio administrado; sin número fijado en el ADR | Datos SQL del servidor y registro de cambios | Cloudflare (s. f.-a); (ADR-001, secciones 3 y 5.3) |
| Workers KV | Servicio administrado; sin número fijado en el ADR | Almacenamiento clave-valor para objetos del sistema | Cloudflare (s. f.-b); (ADR-001, secciones 3 y 5.1) |
| SQLite / expo-sqlite | expo-sqlite 57.0.3; SQLite 3.49.1 | Persistencia local móvil | SQLite (s. f.-a); Expo (s. f.-c); (ADR-001, sección 5.1; Barboza Espinoza, 2026o) |
| SQLCipher | 4.7.0, edición comunitaria, incluida en expo-sqlite | Cifrado de la base SQLite móvil | Zetetic (s. f.); Expo (s. f.-c, s. f.-d); (D-033; Barboza Espinoza, 2026o) |
| IndexedDB | API del navegador; sin versión de producto fijada | Persistencia local web | W3C (2026a); (ADR-001, sección 4.2) |
| Web Crypto, PBKDF2 y AES-GCM | API y algoritmos; sin versión de producto fijada | Derivación de clave y cifrado autenticado en web | W3C (2025); Moriarty et al. (2017); Dworkin (2007); (D-033) |
| PWA y *service worker* | Workbox 7.4.1; especificación sin versión fijada por el proyecto | Disponibilidad de recursos web y soporte de operación local | LePage y Richard (2020); W3C (2026b); (D-021 y D-033; ADR-001, sección 5.1; Barboza Espinoza, 2026o) |
| SecureStore, expo-local-authentication y Reanimated | expo-secure-store 57.0.4; Reanimated 4.5.1; expo-local-authentication 57.0.3 | Almacenamiento de la llave móvil, bloqueo y movimiento de la interfaz | (D-020, D-033 y D-047; ADR-001, sección 5.1; Barboza Espinoza, 2026o) |
| Firebase Authentication | Servicio; sin versión fijada | Verificación de identidad al vincular dispositivos | Google (s. f.); (ADR-001, sección 5.4) |
| OpenSpec / SDD | OpenSpec 1.6.0 | Especificación, implementación, verificación y archivo de cambios | Fission AI (s. f.-b); (D-008 y D-042; Barboza Espinoza, 2026o) |
| Git y GitHub | Versiones no registradas | Repositorio, trazabilidad de cambios y revisión | Chacon y Straub (2014); GitHub (s. f.-a); (D-008 y D-042; Barboza Espinoza, 2026a, 2026o) |
| Vitest | 4.1.12 | Pruebas automatizadas de JavaScript y TypeScript | Vitest (s. f., 2021); (Barboza Espinoza, 2026o) |
| jose, Vitest Pool Workers y GitHub Actions | jose 6.2.12; Vitest Pool Workers 0.22.0; GitHub Actions sin versión | Verificación de credenciales de autenticación, pruebas y automatización del servidor | (ADR-001, secciones 5.4 y 8; Barboza Espinoza, 2026o) |

*Nota.* Elaboración propia a partir de la documentación citada, el ADR-001, las decisiones vigentes y los manifiestos de dependencias del proyecto (Barboza Espinoza, 2026a, 2026e, 2026o).

## 3.4 Conclusiones del capítulo

En este capítulo se relacionaron los fundamentos de cotización, interacción, trabajo local y protección de información con las decisiones técnicas del sistema. El esquema de factores, definidos por la empresa, se delimitó como generador de referencias y no como sustituto del precio final establecido por la persona usuaria. El diseño de interfaz se orientó mediante heurísticas y criterios de accesibilidad, con la salvedad de que una revisión heurística no reemplaza las pruebas con las personas usuarias.

El trabajo sin conexión y la sincronización posterior requieren que almacenamiento y gestión de cambios se diseñen de manera conjunta. La arquitectura elegida especifica reglas diferentes según el tipo de dato; no se atribuye a CRDT ni se clasifica dentro de una familia de control de concurrencia. La seguridad se presenta como una combinación de almacenamiento local, cifrado y gestión de claves, con riesgos que continúan dependiendo de la configuración y el uso.

La selección de TypeScript, React Native, Expo, Workers, D1, KV, SQLite, SQLCipher, IndexedDB, Web Crypto, Firebase Authentication y Vitest corresponde a necesidades y restricciones registradas en el ADR-001. OpenSpec y SDD apoyan la trazabilidad del trabajo. La versión web se construye con React Native Web; la aplicación móvil utiliza además SecureStore, expo-local-authentication, Reanimated y los servicios de Expo Application Services (EAS); el servidor incorpora jose, Vitest Pool Workers y GitHub Actions. Las versiones de los paquetes se consignaron cuando están registradas en los manifiestos del proyecto.

Por último, la norma ISO 9241-210 se cita solo por su título y objeto, y la LFPDPPP se expone de manera descriptiva, sin interpretación jurídica aplicada al caso ni afirmación de cumplimiento. Con esta base, los capítulos siguientes podrán explicar la metodología aplicada y mostrar cómo se implementaron y evaluaron las decisiones descritas.
