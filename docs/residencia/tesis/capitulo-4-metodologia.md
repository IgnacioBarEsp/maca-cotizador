# CAPÍTULO IV. METODOLOGÍA

> **Pendiente de aprobación de Ignacio (#122).** Corresponde al rubro 11 del Anexo XXVIII (procedimiento y descripción de las actividades realizadas). Las citas remiten a [referencias.md](referencias.md#referencias-del-capítulo-iv). Las personas de la empresa se mencionan por su rol.

## 4.1 Introducción

En este capítulo se describe la metodología seguida para especificar, diseñar, construir y validar el proyecto «Análisis, diseño e implementación de un sistema web para la gestión de cotizaciones y pedidos en MACA D'tallitos», título registrado de la residencia. Se propone conservar la denominación institucional «sistema web», aunque la solución tenga alcance multiplataforma; la propuesta está pendiente de confirmación del asesor interno (D-001; Barboza Espinoza, 2026c, 2026t). La residencia profesional se desarrolla del 14 de julio al 18 de diciembre de 2026, con 500 horas oficiales estimadas (Barboza Espinoza, 2026d). En correspondencia con el rubro 11 del Anexo XXVIII, se exponen el enfoque de ingeniería, el diseño centrado en el usuario (capítulo III), aplicado aquí a las usuarias de MACA, el procedimiento operativo, las herramientas de control, el cronograma y la estrategia de validación.

Las condiciones de la florería impiden adoptar un esquema improvisado o una entrega única al cierre. MACA D'tallitos opera con dos usuarias no técnicas, la titular y la socia (en adelante, las floristas), que trabajan desde teléfonos y tablet, en tienda y en casa, sin conexión garantizada y con datos personales de clientes y destinatarios. La computadora se contempla como plataforma para la solución, pero no se afirma como dispositivo de uso actual observado (D-002, D-003, D-019 y D-020; Barboza Espinoza, 2026a, 2026c). Además, la entrega institucional del 18 de diciembre de 2026 es fija y el proyecto registró una pausa operativa del 5 de octubre al 13 de noviembre (D-043; Barboza Espinoza, 2026c, 2026d).

Por ello, la metodología articula dos ejes: primero, un enfoque ágil, iterativo e incremental de desarrollo guiado por especificaciones (SDD) con la herramienta OpenSpec, sobre la base de trabajo que instala Project Engineering OS: los requisitos se escriben antes de programar, cada comportamiento se describe con un ejemplo verificable, revisiones automáticas impiden avanzar sin la evidencia necesaria y una revisión independiente intenta refutar cada cambio (D-008 y D-042; Barboza Espinoza, 2026c, 2026h); segundo, un diseño centrado en el usuario, aplicado a las usuarias de MACA, basado en evidencia de la empresa, evaluación heurística, pruebas iterativas con pocos participantes y un sistema visual alineado con la marca (D-027, D-045 y D-046; Barboza Espinoza, 2026c, 2026j). Las secciones 4.2 a 4.7 documentan el estado integrado en la rama principal al 28 de noviembre de 2026: las quince evidencias, de E-001 a E-015, están en esa rama. La sección 4.8 añade las actividades realizadas hasta el 4 de diciembre de 2026 y las que permanecen programadas. Los capítulos I (#108, PR #109), II (#113, PR #114) y III (#115, PR #117) están aprobados e integrados en la rama principal (Barboza Espinoza, 2026d, 2026t).

## 4.2 Enfoque: desarrollo guiado por especificaciones (SDD)

### 4.2.1 Metodología ágil, desarrollo iterativo e incremental y deuda técnica

El sistema se construye de manera iterativa e incremental por bloques ordenados según su valor operativo para la florería. Larman y Basili (2003) reseñan la historia del desarrollo iterativo e incremental. Cunningham (1992), en su informe sobre el sistema WyCash, describe el crecimiento incremental de un programa a partir de un prototipo funcional y la revisión de sus secciones maduras. Tras la pausa de octubre y la reanudación del 13 de noviembre de 2026 (D-043), esta organización permitió entregar en secuencia capacidades utilizables: el modelo de datos, el catálogo con sus recetas y el cotizador. Los pedidos, la calidad y el despliegue quedan programados para diciembre (Barboza Espinoza, 2026c, 2026d).

El enfoque es ágil. El *Manifiesto por el desarrollo ágil de software* valora el software funcionando, la colaboración con el cliente y la respuesta ante el cambio, y entre sus principios pide entregar software funcional con frecuencia y aceptar que los requisitos cambien, incluso en etapas tardías (Beck et al., 2001). No se adoptó un marco formal como Scrum, porque el desarrollo lo realiza una sola persona. Las prácticas ágiles se aplican así: versiones de prueba frecuentes (sección 5.5.7) y demostraciones a las floristas (sección 6.5); un tablero de seguimiento con los estados pendiente, en progreso, bloqueado y completado (sección 4.5.1); y cambios de rumbo cuando la evidencia los pidió, como el rechazo de la primera interfaz que dio lugar al Plan de experiencia MACA (sección 4.3.2). El manifiesto prefiere el software funcionando a la documentación extensa; aquí cada incremento lleva una especificación breve y su evidencia, que además sirven de base a esta tesis.

El crecimiento incremental a partir de prototipos y exploraciones tempranas (*spikes*) exige controlar la deuda técnica. Cunningham (1992) comparó el código inicial no consolidado con adquirir una deuda. Una deuda pequeña acelera el desarrollo si se paga pronto con una reescritura. El tiempo dedicado a código no consolidado es el «interés», y la deuda no pagada puede frenar a una organización entera. Para evitar deuda oculta, el repositorio mantiene un registro estructurado de deuda técnica que se evalúa en cada cambio, con un umbral de cinco unidades (Barboza Espinoza, 2026p, 2026r).

Al 28 de noviembre de 2026, el registro contiene trece elementos: cuatro resueltos, uno con excepción vigente y ocho abiertos. Entre los resueltos están la auditoría de dependencias Expo y la captura de las versiones exactas de compilación (Barboza Espinoza, 2026p, 2026q). La excepción de 90 días corresponde a los enlaces del archivo de instrucciones del repositorio y vence el 1 de enero de 2027 (Barboza Espinoza, 2026o, 2026r). Los ocho elementos abiertos son menores. Cuatro son deudas técnicas y cuentan una unidad cada una para el umbral. Los otros cuatro son mejoras opcionales y quedan fuera de ese cálculo. Entre las deudas técnicas están limpiar las fotos huérfanas en Workers KV y avisar en los borradores abiertos cuando cambian «Mis precios» (Barboza Espinoza, 2026k, 2026q, 2026u).

Durante el cierre del cotizador, la revisión automática de deuda técnica detuvo el plan del producto en seis de cinco unidades. Dos deudas menores se resolvieron con pruebas antes de la fusión. El plan quedó en cuatro de cinco unidades (Barboza Espinoza, 2026u).

### 4.2.2 Project Engineering OS: la base del repositorio

Antes de escribir el código del sistema, el repositorio se preparó con Project Engineering OS, un proyecto de código abierto diseñado por el autor y publicado con licencia MIT (Barboza Espinoza, 2026w). Su repositorio público se creó el 23 de julio de 2026 y la herramienta se distribuye como paquete de npm. El repositorio de este sistema se preparó en agosto de 2026 con la versión 0.2.0 y pasó a la 1.0.0 el 4 de octubre, que trajo la evidencia por perfil de cada cambio adoptada con la decisión D-042 (E-010; Barboza Espinoza, 2026r). El autor presentó el proyecto en una conferencia en Colombia [PENDIENTE: nombre y fecha del evento].

La herramienta instala en un repositorio nuevo las reglas de trabajo que describe este capítulo:

- el flujo de desarrollo guiado por especificaciones con OpenSpec en una versión exacta, y las revisiones automáticas que deben pasar antes de proponer y antes de archivar un cambio (secciones 4.2.3 y 4.4.1);
- la jerarquía de fuentes de verdad y los perfiles de evidencia (sección 4.2.4);
- el registro de deuda técnica con el umbral que detiene el plan cuando se supera (sección 4.2.1);
- un mismo juego de instrucciones para cinco asistentes de programación, con reglas según el tipo de archivo y habilidades reutilizables (*skills*) (sección 4.5.3);
- un diagnóstico del entorno que solo lee y nunca modifica, y las reglas sobre permisos, secretos y costos.

Así, las reglas de cómo se trabaja quedaron fijadas antes del primer cambio del producto, y los requisitos del sistema se definieron después con MACA.

### 4.2.3 OpenSpec: requisitos y escenarios verificables

El proyecto adopta el desarrollo guiado por especificaciones (SDD, por sus siglas en inglés) con OpenSpec, en la versión 1.6.0 fijada en el proyecto, por mandato de la decisión D-008 (Barboza Espinoza, 2026c, 2026h). OpenSpec es una herramienta para escribir y mantener especificaciones revisables. Su ciclo comprende explorar, proponer y revisar, aplicar, verificar y archivar; al final se contrasta la implementación con lo acordado (Fission AI, s. f.-a, s. f.-b, s. f.-c).

Su forma de redactar retoma dos prácticas:

- **Palabras de obligación (RFC 2119 y RFC 8174).** Estos documentos técnicos fijan el significado de palabras en inglés como *MUST* o *SHALL* («debe»), que expresan un requisito absoluto, y *SHOULD* («debería»), que admite excepciones justificadas (Bradner, 1997, secciones 1 y 3). El RFC 8174 precisa que ese valor solo aplica cuando las palabras aparecen en mayúsculas (Leiba, 2017, secciones 1–2). Las especificaciones del proyecto siguen esa convención y están escritas en inglés; en esta tesis se citan traducidas.
- **Escenarios de ejemplo inspirados en BDD.** El desarrollo guiado por comportamiento (BDD, por sus siglas en inglés) organiza el trabajo en iteraciones pequeñas mediante ejemplos concretos en el lenguaje del negocio, con tres prácticas: descubrir, formular y automatizar (Cucumber Open, s. f.-a). En su lenguaje Gherkin, cada ejemplo indica un contexto, un evento y el resultado esperado (Cucumber Open, s. f.-b).

El proyecto toma de BDD la estructura «cuando ocurre esto, entonces se espera aquello», pero no ejecuta los ejemplos con la herramienta Cucumber: cada escenario se comprueba con pruebas automatizadas en Vitest, recorridos automáticos en el navegador o pruebas manuales documentadas (Barboza Espinoza, 2026n, 2026p).

### 4.2.4 Fuentes de verdad y perfiles de evidencia

Para resolver contradicciones entre documentos históricos, especificaciones y código, el repositorio aplica la jerarquía de siete niveles definida en su guía de fuentes de verdad (Barboza Espinoza, 2026i), mostrada en la Tabla 4.1.

**Tabla 4.1.** Jerarquía de fuentes de verdad del repositorio para resolver contradicciones.

| Orden | Fuente de verdad | Qué responde dentro del proyecto |
|---:|---|---|
| 1 | Código actual, entorno de ejecución y pruebas | Qué hace realmente el sistema ahora |
| 2 | Especificaciones vigentes de OpenSpec | Qué comportamiento observable se espera |
| 3 | Instrucciones del repositorio para el residente y los asistentes de programación, y configuración de OpenSpec | Cómo debe realizarse el trabajo en el repositorio |
| 4 | Tablero de GitHub «Residencia MACA 2026» | Qué está activo, bloqueado, listo o completado hoy |
| 5 | Comprobaciones automáticas de GitHub Actions | Qué comprobaciones automáticas corrieron y su resultado |
| 6 | Solicitudes de trabajo (*issues*), solicitudes de incorporación (PR), aprobaciones y fichas de evidencia | Qué evidencia manual y decisiones aprobadas existen |
| 7 | Cambios archivados de OpenSpec | Por qué se hicieron cambios anteriores |

Fuente: elaboración propia a partir de *Sources of truth and drift* (Barboza Espinoza, 2026i).

Ante una contradicción entre fuentes, que el proyecto llama «deriva», el procedimiento exige nombrar ambas fuentes, clasificar el impacto, aplicar el orden de la Tabla 4.1 y registrar una decisión o una solicitud de corrección. Una prueba aprobada solo demuestra lo que comprueba, y una verificación omitida nunca cuenta como aprobada (Barboza Espinoza, 2026i). De los nueve perfiles de evidencia, dos se aplican a todo el repositorio: documentación y herramientas de los asistentes. Los cinco perfiles técnicos (interfaz, seguridad, servidor, datos y despliegue) se declaran en cada cambio de producto, que además registra por qué no aplican los demás (D-042). Los perfiles de inteligencia artificial, que se refiere a funciones del producto que usen esa tecnología, y de biblioteca no aplican (Barboza Espinoza, 2026r). El uso de asistentes de inteligencia artificial durante el desarrollo se describe en la sección 4.5.3.

## 4.3 Diseño centrado en el usuario

### 4.3.1 Inspección heurística, pruebas iterativas y mínimas preguntas

El diseño responde a una premisa práctica: si la aplicación exige más esfuerzo o usa lenguaje extraño, las floristas volverán a la hoja de cálculo (Barboza Espinoza, 2026j). Se emplean dos métodos de evaluación. La evaluación heurística, atribuida a Nielsen y Molich (1990), consiste en que cada evaluador inspeccione por separado la interfaz con pautas de usabilidad y después consolide los hallazgos; no sustituye la investigación con usuarios (Moran y Gordon, 2023). Para las pruebas iterativas con pocos participantes, Nielsen (2000), a partir del modelo matemático de Nielsen y Landauer (1993) sobre el hallazgo de problemas de usabilidad, explica los rendimientos decrecientes al agregar participantes y recomienda rondas pequeñas e iterativas. El enfoque se enmarca en el diseño centrado en el ser humano para sistemas interactivos, objeto de la norma ISO 9241-210:2019, citada solo por su título y objeto (ISO, 2019; véase el capítulo III).

La información de la florería se reunió con pocos instrumentos y sin entrevistas formales. El 12 de agosto de 2026 MACA respondió un formulario de datos para la residencia, con nueve preguntas sobre su identidad, sus horarios para grabar y firmar y sus roles; prefirió revisar los roles en conversación con el residente. El 22 de agosto el residente envió la propuesta de 15 diapositivas descrita en el capítulo II, que la titular y la socia aprobaron al día siguiente. El 30 de agosto el residente pidió un video del proceso de cotización completo y una explicación de los porcentajes para clientes frecuentes y de los factores de precio. Los videos y audios recibidos el 31 de agosto, una vez retirados sus datos privados, dieron origen a la evidencia E-007. El 9 de septiembre la titular compartió como referencia la nota de pedido de la plataforma de envío de flores con la que trabajan, y al 1 de octubre el residente ya había incorporado las políticas de anticipo y envío que la florería publica en Instagram (titular y socia de MACA, comunicaciones personales, 12 de agosto a 1 de octubre de 2026).

En investigación y diseño se elaboraron cuatro entregables: protopersonas, mapas de empatía, recorridos del proceso actual e historias de usuario (HU-01 a HU-18), a partir de E-007, separando hechos observados (H1–H9) de supuestos marcados (Barboza Espinoza, 2026a, 2026e). Con base en ello, la decisión de «preguntas mínimas» (D-027) sustituyó el cuestionario previsto (D-025) al resolver 17 de 20 dudas mediante el material de MACA o supuestos editables precargados, dejando para las sesiones de diciembre solo decisiones exclusivas de la florería como la retención de datos (D-029 y D-039; Barboza Espinoza, 2026c).

### 4.3.2 Rechazo del bloque C4 y Plan de experiencia MACA (D-045)

El 14 de noviembre de 2026 se produjo un ajuste metodológico determinante: tras implementar la base del catálogo (E-012), se rechazó la interfaz inicial del bloque C4 (Barboza Espinoza, 2026c, 2026j, 2026k). Aunque el cálculo exacto, el cifrado y la sincronización pasaban sus pruebas, la interfaz ignoraba la propuesta de 15 diapositivas entregada en agosto: carecía de logotipo, colores y tipografías de MACA; empleaba términos de sistema («factor», «multiplicador», «unidad de receta», «vínculo», «dispositivo»); abría en materiales en lugar de cotizar; no mostraba fotos; y requería formularios en vez de botones táctiles − y + (Barboza Espinoza, 2026j).

La causa radicó en que, al sustituir el prototipo separado por la aplicación en incrementos (D-043), las listas verificaron función y accesibilidad sin comparar contra una verdad visual explícita. La decisión D-045 aprobó entonces el *Plan de experiencia MACA* en doce planes operativos, conservando intacta toda la lógica validada y rehaciendo por completo las pantallas, la navegación y los textos (Barboza Espinoza, 2026c, 2026j).

### 4.3.3 Dirección de diseño B (D-046), lenguaje y controles de experiencia

Se prototiparon seis pantallas clave en tamaño 360 × 800 px bajo dos direcciones visuales: A («Editorial del deck») y B («Marca del logo»). El 26 de noviembre el residente eligió la **dirección B** (D-046), con encabezado en el azul del logotipo y marca dorada, fondo crema, tarjetas color papel, texto azul oscuro, azul MACA, verde salvia y las tipografías de licencia libre *Libre Caslon Text* y *Plus Jakarta Sans*, incluidas en la aplicación para funcionar sin conexión (Barboza Espinoza, 2026c, 2026j). Se exigió el contraste de nivel AA de las pautas de accesibilidad WCAG, con un dorado más oscuro para el texto pequeño, controles de al menos 48 px (botones principales de 56 px), mensajes comprensibles de guardado y reglas de movimiento refinadas en D-047: respuesta instantánea en − y +, avisos que entran en 200 ms y salen en 150 ms y, con movimiento reducido, solo un cambio de opacidad de 150 ms o menos (Barboza Espinoza, 2026c, 2026j, 2026k). El glosario de florería quedó protegido por una prueba automática de vocabulario y por los ocho controles de terminado resumidos en la Tabla 4.2.

**Tabla 4.2.** Controles de calidad de experiencia incorporados tras el rediseño (D-045 a D-047).

| Control de experiencia | Meta o criterio operativo | Verificación y estado |
|---|---|---|
| 1. Verdad visual | Fidelidad al deck, prototipo alfa y dirección B | Capturas en el S21 junto a la referencia; si una pantalla se ve genérica, se corrige antes de justificar la diferencia; contrato visual vigilado por una prueba automática (D-045; Barboza Espinoza, 2026q) |
| 2. Lenguaje de florería | Tuteo cálido y cero términos prohibidos | Prueba automática de vocabulario sobre 27 archivos, con un caso que debe fallar |
| 3. Meta de toques | Tres toques o menos hasta el precio y dos más para compartir; botones − y + sin teclado | Conteo en recorridos capturados y en dispositivo |
| 4. Accesibilidad | Contraste AA, controles ≥ 48 px y nombres accesibles | Revisión automática de la página y del árbol de accesibilidad en el Galaxy S21 |
| 5. Prueba breve («prueba de pasillo») | Guion de 3 minutos anotando dudas sin ayuda | Programada para la sesión del 2 o 3 de diciembre (plan 10) |
| 6. Revisión con mirada de florista | Refutar pasos sobrantes o palabras técnicas | Revisión independiente, sin modificar el código, antes de archivar el cambio |
| 7. Evaluación heurística | 10 heurísticas de Nielsen y reglas internas del plan | Inspección independiente con severidades; el efecto de las pautas internas se observará en las tareas de la sesión |
| 8. Movimiento | Botones − y + instantáneos, avisos de 200 ms o menos y movimiento reducido | Revisión estática, Edge y medición cuadro por cuadro en el Galaxy S21 (D-047). La prueba con red lenta del plan 9 no se ha ejecutado |

Fuente: elaboración propia a partir de *Plan de experiencia MACA*, E-014 y E-015 (Barboza Espinoza, 2026j, 2026k, 2026q).

«Prueba de pasillo» es un rótulo informal interno, sustentado en pruebas iterativas con pocos participantes (Nielsen, 2000; Barboza Espinoza, 2026j). Las pautas de diseño del plan 9 son internas; su efecto en las tareas se observará en la sesión de diciembre (sección 4.7.3).

El 28 de noviembre, al revisar la cotización en el Galaxy S21, el residente la encontró genérica: los botones − y + estaban apilados, el precio final era un campo de formulario y los ramos dejaban un hueco. La comparación con la dirección B había justificado esas diferencias en lugar de corregirlas. El residente rediseñó la pantalla tomando como norma la tarjeta que recibe el cliente. También dejó el hallazgo como regla verificable antes de integrar nuevos cambios de interfaz y agregó una prueba automática del contrato visual. Sus siete comprobaciones fallan con el diseño anterior y pasan con el corregido (Barboza Espinoza, 2026q). Hasta el 28 de noviembre las floristas no habían evaluado directamente ninguna pantalla. Ese día recibieron un video de demostración del cotizador, de un minuto y medio; la titular respondió que era «súper intuitivo» y que no les costaría aprender a usarlo, y la socia, que además de bonito era «súper práctico» (titular y socia de MACA, comunicaciones personales, 28 de noviembre de 2026). Son opiniones sobre un video, no una evaluación de uso: su participación se apoya en el material que compartieron (E-007) y en la medición de diciembre.

## 4.4 Procedimiento de desarrollo y ejemplo real de cambio archivado

### 4.4.1 Ciclo de trabajo de cada cambio

Todo cambio importante del proyecto recorre nueve etapas, desde que se registra como solicitud de trabajo (*issue*) en GitHub hasta que se cierra en el tablero (Barboza Espinoza, 2026h, 2026l). La Figura 4.1 las muestra.

**Figura 4.1.** Ciclo de trabajo de cada cambio en el proyecto.

![Nueve etapas del ciclo de trabajo de cada cambio, desde la solicitud hasta el archivo](figuras/figura-4-1-ciclo-de-trabajo.png)

Fuente: elaboración propia a partir de las guías de preparación, cierre y evidencia del proyecto (Barboza Espinoza, 2026h, 2026l).

1. **Solicitud, descripción y revisión de preparación (etapas 1 a 3).** Cada solicitud conserva intacto su texto original y agrega una descripción ampliada con el alcance, lo que queda fuera, los criterios de aceptación y la forma de revertir el cambio. Un comando del proyecto revisa esa descripción y solo responde aprobado, fallido o una excepción visible y con fecha de vencimiento (Barboza Espinoza, 2026v).
2. **Propuesta y construcción (etapas 4 y 5).** Se escriben la propuesta, el diseño, las especificaciones con sus escenarios, la lista de tareas, un resumen y el estado del sistema antes del cambio. Cada tarea se marca como terminada solo cuando existe su evidencia. Las reglas del repositorio indican qué acciones pueden hacerse sin consulta, cuáles requieren la aprobación del residente, por ejemplo las que implican costos, y cuáles están prohibidas, como borrar historial o exponer contraseñas.
3. **Pruebas y revisión independiente (etapas 6 y 7).** Se ejecutan las comprobaciones de las áreas que toca el cambio (D-042) y se registra su ficha de evidencia. Después, un revisor que no participó en la construcción lee el cambio sin modificarlo e intenta refutarlo. La práctica se apoya en los beneficios de la revisión de código descritos por Bacchelli y Bird (2013): encontrar defectos, compartir conocimiento y comprender los cambios. El nombre «revisión adversarial» es propio del proyecto y no proviene de ese artículo. Los hallazgos se clasifican, de mayor a menor gravedad, como bloqueantes (*Blocker*), mayores (*Major*), menores (*Minor*) y preguntas; los dos primeros deben corregirse y verificarse de nuevo antes de archivar (D-043; Barboza Espinoza, 2026c, 2026h).
4. **Revisión de cierre, archivo e integración (etapas 8 y 9).** Se revisan las seis guías del proyecto (D-011) y la deuda técnica. Un comando de cierre comprueba que ningún archivo privado de MACA quede en el repositorio (D-026) y que la evidencia esté completa. OpenSpec archiva el cambio y actualiza las especificaciones vigentes; después el cambio se integra mediante una solicitud de incorporación (PR) con sus pruebas automáticas y la solicitud se cierra en el tablero (Barboza Espinoza, 2026l, 2026r).

### 4.4.2 Ejemplo real archivado: la experiencia MACA (#110, PR #111)

El ciclo completo se ilustra con el cambio que estableció la experiencia MACA (solicitud #110, que también cerró #42). Se archivó el 26 de noviembre de 2026, aunque la carpeta del archivo lleva la fecha del 27 en horario universal, y se integró en la rama principal mediante el PR #111. La solicitud superó la revisión de preparación con 13 comprobaciones aprobadas y ninguna fallida, y declaró cinco áreas afectadas (D-042): documentación, interfaz, seguridad, servidor y datos. Creó la especificación de experiencia y amplió la del catálogo para guardar las fotografías de los ramos en el servidor, con un máximo de 400 KB por foto. La especificación de experiencia establece, traducida del inglés:

> **Requisito: lenguaje de florista.** Todo texto que la usuaria pueda ver debe usar las palabras del glosario de florería. Una prueba automatizada sobre los textos de la interfaz debe fallar cuando un texto visible use una palabra de sistema prohibida.
>
> **Escenario: una pantalla usa una palabra de sistema.** Cuando un texto visible de la interfaz contiene una palabra prohibida, como «material», «factor», «multiplicador», «sincronizar», «vincular», «dispositivo» o «registro», entonces la prueba de vocabulario falla e indica el texto y la palabra que debe usarse en su lugar.

Tras implementar la dirección B y la cola cifrada de fotografías, se aprobaron todas las pruebas automáticas: 47 del código compartido, 88 del servidor y 97 de la aplicación, entre ellas la de vocabulario sobre 27 archivos. Un recorrido en Microsoft Edge con una pantalla de teléfono de 360 × 800 px revisó 83 controles en 9 pantallas con capturas comparativas; la prueba con el lector de pantalla TalkBack en el Galaxy S21 se dejó para el bloque del cotizador (Barboza Espinoza, 2026k). La revisión independiente no encontró hallazgos bloqueantes y sí seis mayores, entre ellos la pérdida de una foto cuando se guardaban dos a la vez, un aviso de «Todo guardado» inexacto con la sesión vencida, botones − y + de 40 px y una falla de imágenes WebP en Safari de iPhone. Los seis se corrigieron y una nueva verificación confirmó que no quedaba ninguno. Los hallazgos de una segunda revisión, hecha con un modelo de lenguaje local, se contrastaron con el código y resultaron infundados (Barboza Espinoza, 2026k). Se registraron dos deudas menores, se revisaron las seis guías y el cambio se integró en la rama principal mediante el PR #111 (Tabla 4.3).

**Tabla 4.3.** Trazabilidad del ciclo en el cambio archivado de la experiencia MACA (#110, PR #111).

| Etapa del ciclo | Evidencia y resultado verificado |
|---|---|
| 1 a 3. Solicitud, descripción y preparación | #110 (cierra #42); revisión de preparación con 13 comprobaciones aprobadas y ninguna fallida (26 nov 2026) |
| 4. Propuesta y especificaciones | Propuesta, diseño, especificaciones de experiencia y de catálogo, tareas, resumen y estado previo del sistema |
| 5 y 6. Construcción, pruebas y E-014 | 47 pruebas del código compartido, 88 del servidor y 97 de la aplicación aprobadas; revisión de tipos sin errores; exportación web aprobada; 83 controles revisados a 360 × 800 px |
| 7. Revisión independiente | Ningún hallazgo bloqueante; seis mayores corregidos y verificados de nuevo; los de la segunda revisión, infundados |
| 8. Revisión de cierre | 21 validaciones y 17 evidencias aprobadas, seis guías revisadas y dos deudas menores registradas |
| 9. Archivo e integración | Archivado con OpenSpec 1.6.0, integrado en la rama principal mediante el PR #111 y ligado a E-014 |

Fuente: elaboración propia a partir de los documentos archivados de #110 y de E-014 (Barboza Espinoza, 2026k).

## 4.5 Herramientas de gestión, integración continua y sistema de evidencia

### 4.5.1 Tablero de GitHub, herramientas del proyecto e integración continua

La gestión diaria se lleva en las solicitudes de GitHub y en el tablero **Residencia MACA 2026**, con cinco estados («Pendiente», «Bloqueado», «En progreso», «Completado» y «Archivado»). Las horas se cuentan solo en las tareas finales, no en las que las agrupan (D-006), y está prohibido borrar solicitudes (D-025; Barboza Espinoza, 2026c, 2026m). La herramienta create-project-engineering-os, en su versión 1.0.0, comprueba que las instrucciones y reglas de los distintos asistentes de programación sean consistentes (Barboza Espinoza, 2026r).

La integración continua aplica la práctica descrita por Fowler (2024): integrar los cambios con frecuencia y validarlos con compilación y pruebas automatizadas. En el proyecto se implementa con flujos de GitHub Actions que se activan con cada solicitud de incorporación (GitHub, s. f.-b). La Tabla 4.4 resume los cuatro flujos. La rama principal no tiene activada en GitHub la protección que impide integrar sin pruebas aprobadas; por eso, exigir que los tres trabajos del flujo de producto estén aprobados antes de integrar es una **regla de procedimiento** que se verifica en cada solicitud (D-043; Barboza Espinoza, 2026p).

**Tabla 4.4.** Flujos de integración continua configurados en el repositorio.

| Flujo | Cuándo se ejecuta | Qué comprueba | Carácter |
|---|---|---|---|
| Producto | Cambios en el código del producto | Tres trabajos en Ubuntu con Node 24.18.0, uno por paquete (código compartido, servidor y aplicación): instalación limpia, revisión de tipos, pruebas y exportación web | Obligatorio por regla de procedimiento (D-043) |
| Constructor del proyecto | Cambios en la gobernanza o en la raíz del repositorio | Seis combinaciones de sistema (Ubuntu, Windows y macOS) y versión de Node (22.22.0 y 24): sincronía de instrucciones, comprobaciones de OpenSpec, diagnóstico del entorno, deuda técnica y validación de especificaciones | Informativo |
| Firmas de dependencias | Cambios en la lista de dependencias | Firmas de los paquetes instalados y comparación del constructor 1.0.0 con el paquete publicado | Informativo (E-010) |
| Exploraciones de arquitectura | Cambios en los prototipos técnicos previos | Revisión de tipos, pruebas, simulador y exportación web con Node 22.22.0 | Informativo (heredado de #88) |

Fuente: elaboración propia a partir de la configuración de GitHub Actions, E-010 y E-012 (Barboza Espinoza, 2026p, 2026r).

### 4.5.2 Sistema de evidencia (E-001 a E-015) y confidencialidad

Para construir la tesis de manera incremental (D-008), cada hito genera una ficha de evidencia en el repositorio con un registro mínimo: fecha, solicitud, cambio, resultado, pruebas, horas reales y datos privados. El reporte final se compone desde cinco capas: necesidad y alcance, experiencia de usuario, método, resultados y administración (Barboza Espinoza, 2026l). Conforme a D-007, D-026 y D-031, ninguna fuente privada de MACA entra al repositorio: la revisión del estado de la residencia falla si un archivo privado queda bajo control de versiones. La Tabla 4.5 registra las quince evidencias disponibles al 28 de noviembre de 2026. Todas están integradas en la rama principal; E-015 corresponde al cambio #112, archivado e integrado mediante el PR #119.

**Tabla 4.5.** Registro de evidencias verificables generadas en el proyecto (E-001 a E-015).

| Evidencia | Fecha | Solicitud | Alcance verificado | Integración |
|---|---|---|---|---|
| E-001 | 28 ago 2026 | #79 | Fuente de verdad del proyecto, tablero con 500 h y forma de revertir | PR #80 |
| E-002 | 28 ago 2026 | #79 | Revisión independiente de la fuente de verdad | PR #80 |
| E-003 | 28 ago 2026 | #39 | Exploración técnica y autorización del primer prototipo de prueba | PR #81 |
| E-004 | 28 ago 2026 | #33 | Prototipo web de escritorio con base local, cola de envíos y conflictos | PR #82 |
| E-005 | 28 ago 2026 | #83 | Actualización de las seis guías vigentes | PR #84 |
| E-006 | 30 ago 2026 | #85 | Validación física en Galaxy S21 e iPhone 16 Pro | PR #86 y #87 |
| E-007 | 29–30 sep 2026 | #90 | Reconciliación del proceso real, sin datos privados (D-012 a D-030) | PR #99 |
| E-008 | 30 sep 2026 | #100 | Retiro de los datos privados de una receta histórica (D-031) | PR #101 |
| E-009 | 30 sep–3 oct 2026 | #88 | Prototipos pequeños de la arquitectura de producción y ADR-001 | PR #102 |
| E-010 | 3–4 oct 2026 | #103 | Constructor 1.0.0, D-042 y ensayo para revertir | PR #105 |
| E-011 | 13 nov 2026 | #32 y #36 | Modelo de datos (D-044), criterios y plan de cierre | PR #106 |
| E-012 | 13 nov 2026 | #40 a #43 | Código compartido, servidor y aplicación con catálogo | PR #107 |
| E-013 | 13 nov 2026 | #24 | Cálculo: cinco casos al centavo y un diagnóstico | PR #107 |
| E-014 | 26 nov 2026 | #110 y #42 | Dirección visual B (D-046), vocabulario y fotografías | PR #111 |
| E-015 | 26–28 nov 2026 | #112 | Cotizador desde un ramo, entorno de prueba remoto, contrato visual y pruebas en el S21 | PR #119 |

Fuente: elaboración propia a partir del índice de evidencias, la historia verificable y las evidencias E-001 a E-015 (Barboza Espinoza, 2026d, 2026l, 2026q).

### 4.5.3 Asistentes de inteligencia artificial y reparto del trabajo

El desarrollo se apoyó en varios asistentes de programación con inteligencia artificial, coordinados por el residente. Ninguno decide por él: las decisiones de alcance, diseño y aprobación quedan registradas como suyas, y cada resultado de un asistente se contrasta con el código y las pruebas antes de aceptarse. El reparto fue el siguiente:

- **Claude (Claude Code), asistente principal.** Coordina el trabajo: escribe las instrucciones de cada tarea para los demás asistentes, verifica sus resultados en el código, ejecuta las revisiones de preparación y de cierre y prepara las evidencias.
- **Codex (ChatGPT).** Escribió código del producto, como el inicio de Cotizar con filtros en el título (PR #182); corrigió los hallazgos de la revisión de Ajustes (E-019) y revisó en solo lectura los cambios de E-024 a E-029.
- **OpenCode.** Hace revisiones independientes, como la de Ajustes (E-019) y las de los detalles de pedido y de la ficha del ramo (E-023 y E-026), además de borradores de cambios y prototipos de pantallas. El modelo se elige según la tarea: uno de mayor capacidad para revisiones y correcciones en varios archivos, uno económico para tareas pequeñas y uno gratuito cuando se agota la cuota de uso.
- **Antigravity y Gemini.** Dieron segundas opiniones: Gemini criticó las capturas de Precios y descuentos y de Clientes (E-020 y E-021), y Antigravity revisó la edición de cotizaciones en el lugar (E-022).
- **Modelos locales en LM Studio.** Revisan código y hacen las pruebas en frío de las capturas sin enviar datos fuera del equipo, como Gemma 4 12B en Precios y descuentos (E-020) y Qwen3 Coder 30B en una revisión del cambio de experiencia (E-014). Se carga un solo modelo a la vez.

Las instrucciones que leen todos los asistentes provienen de una sola fuente instalada por Project Engineering OS (sección 4.2.2). Cuando un asistente alcanzaba su límite de uso, la tarea pasaba a otro con la misma instrucción escrita, de modo que el relevo no dependía de la memoria de una conversación. Dos reglas fijan qué recibe cada uno. Los asistentes externos que dan segundas opiniones reciben solo código y documentos del repositorio con datos ficticios, nunca precios, recetas, clientes ni el catálogo real de MACA. Lo privado que necesita una segunda revisión se trabaja con modelos locales. Estos corren en el equipo del residente, con un procesador Intel Core Ultra 5 225, una tarjeta gráfica AMD Radeon RX 9070 XT de 16 GB y 32 GB de memoria RAM. Los modelos que caben en la memoria de la tarjeta, como gpt-oss-20b, responden más rápido; los mayores ocupan también la memoria del sistema y se vuelven lentos cuando corre otra tarea pesada, como una compilación de Android.

## 4.6 Cronograma y distribución de horas

El plan oficial conserva **500 horas estimadas** asignadas solo a las tareas finales del plan, y no a las épicas que las agrupan, para evitar contarlas dos veces (D-006; Barboza Espinoza, 2026c, 2026m). Las horas reales trabajadas se llevan aparte en bitácora privada (D-025) y permanecen pendientes de consolidación numérica en las evidencias para no fabricar estimaciones posteriores (Barboza Espinoza, 2026l, 2026r). El 29 de septiembre de 2026 (#90), se redistribuyeron 46 horas entre tareas finales para agregar siete funcionalidades reconciliadas (#91–#97) sin exceder las 500 horas (Tabla 4.6).

**Tabla 4.6.** Distribución oficial de las 500 horas estimadas por fase del plan de trabajo.

| Fase / épica actual | Horas | % | Objetivo resumido |
|---|---:|---:|---|
| 0. Trámite | 32 | 6.4 % | Revisiones, evidencias administrativas y tiempo formal de residencia |
| 1. Investigación | 36 | 7.2 % | Contexto de MACA, observación, reglas y validación de necesidades |
| 2. Diseño | 47 | 9.4 % | Flujos, experiencia, datos y criterios antes de construir |
| 3. Catálogos y recetas | 77 | 15.4 % | Materiales, adicionales, modelos, recetas y normalización de insumos |
| 4. Cotizador | 102 | 20.4 % | Referencias y precio final, tres formas de cotizar, ficha, imagen e historial |
| 5. Nota al cliente | 30 | 6.0 % | Cotización y comprobante con folio compartibles sin costos internos |
| 6. Pedidos | 64 | 12.8 % | Conversión, canal externo, estados, entrega, reglas, pagos, agenda y avisos |
| 7. Calidad y despliegue | 64 | 12.8 % | Pruebas, usabilidad, seguridad, retención, respaldo y liberación |
| 8. Documentación y entrega | 48 | 9.6 % | Manuales, capacitación, reporte y actas |
| **Total** | **500** | **100.0 %** | **Estimación oficial única de residencia** |

Fuente: elaboración propia a partir de *Backlog y horas oficiales* (Barboza Espinoza, 2026m).

Tras el levantamiento inicial (julio–agosto), la evidencia audiovisual (E-007), el ADR-001 (E-009) y el constructor 1.0.0 (E-010), el proyecto estuvo detenido del **5 de octubre al 13 de noviembre de 2026**, restando 439 horas estimadas en cinco semanas hacia el 18 de diciembre (D-024, D-043; Barboza Espinoza, 2026c, 2026d). El plan de cierre D-043 conservó todo el alcance, sustituyó el prototipo separado por la aplicación construida en incrementos (#34) y ordenó los bloques por valor como muestra la Tabla 4.7.

**Tabla 4.7.** Semanas del plan de cierre por bloques de valor (D-043) y fechas reales o estado al 28 de noviembre de 2026.

| Semana del plan (D-043) | Bloque y alcance resumido | Solicitudes | Fecha real y estado al 28 de noviembre de 2026 |
|---|---|---|---|
| 13–17 nov | Modelo de datos y criterios de aceptación | #32, #36 | Integrado el 13 nov (PR #106, E-011) |
| 17–24 nov | Base del producto, catálogo, importación y casos de cálculo | #40–#43, #24 | Integrado el 14 nov (PR #107; E-012 y E-013 del 13 nov) |
| 26 nov | Plan de experiencia, dirección B, fotografías en el servidor y vocabulario | #110, #42 | Rediseño del 14 al 26 nov; integrado el 26 nov (PR #111, E-014) |
| 27 nov–1 dic | Cotizador desde ramo, ficha mínima, compartir, historial y S21 | #112 (cierra #45, #47, #50, #51 y #53; avanza #46, #54 y #91) | Integrado el 28 nov (PR #119, cambio archivado y E-015) |
| 2 o 3 dic | Sesión con MACA: medición comparativa, ajustes y cuentas | #35, #23, #37, #34 | No ejecutado; programado (llamada de respaldo antes del 5 dic) |
| 3–8 dic | Pedidos, pagos, comprobante, agenda, reglas y avisos | #56–#60, #93–#96 | No ejecutado; programado |
| 8–11 dic | Seguridad, reportes, despliegue definitivo, aprobaciones pendientes de D-041, ensayo de restauración, carga real y arranque del piloto | #62, #64, #65, #66, #97, #43 | No ejecutado; programado |
| 11–18 dic | Piloto (~1 semana), manuales, capacitación con medición posterior y entrega | #63, #66, #68–#72 | No ejecutado; programado |

Fuente: elaboración propia a partir de las semanas de *Backlog y horas oficiales* y las fechas reales de *Historia verificable* y de las fusiones (Barboza Espinoza, 2026d, 2026m).

## 4.7 Estrategia de validación

La validación se apoya en los 60 criterios observables del documento de criterios de aceptación, organizados en nueve grupos: catálogo (CA-CAT), cotizador (CA-COT), nota al cliente (CA-NOT), pedidos (CA-PED), seguimiento (CA-SEG), sesión con las floristas (CA-SES), calidad y despliegue (CA-CAL), capacitación (CA-CAP) y entrega (CA-ENT). En ellos ningún criterio se da por cumplido sin evidencia registrada (Barboza Espinoza, 2026n). Se distinguen tres niveles según lo ejecutado al 28 de noviembre de 2026.

### 4.7.1 Pruebas automatizadas y validación numérica

En el primer nivel, el motor de cálculo con fracciones exactas reprodujo al centavo el costo y las tres referencias de cinco casos privados de MACA y calculó correctamente un caso de diagnóstico cuyo error pertenecía a una pestaña copia de la hoja (#24, D-030, E-013; Barboza Espinoza, 2026b). Al pasar la revisión de cierre del cotizador se registraron 74 pruebas del código compartido, 100 del servidor (Worker) y 178 de la aplicación en Vitest. También pasaron tres pruebas de Node que verifican que la exportación web exige la configuración de cuenta. Las correcciones previas a la integración añadieron otras dos pruebas (Barboza Espinoza, 2026u). El recorrido de 16 escenarios en Edge terminó sin errores de consola. La prueba de la tarjeta compartida también verificó que no aparecieran datos internos mediante valores de control colocados a propósito en los datos internos (Barboza Espinoza, 2026q).

### 4.7.2 Pruebas en dispositivo físico, navegador y entorno desplegado

En el segundo nivel se validaron inicialmente los prototipos de prueba (*spikes*) en Samsung Galaxy S21 (Android 15) e iPhone 16 Pro (iOS 26.6.1) (E-006; Barboza Espinoza, 2026s), así como reinicio en frío con SQLCipher en S21, arranque sin red en Chrome para Android y envíos simultáneos a la base de datos del servidor (D1), que confirmaron que cada lote se guarda completo o no se guarda, dentro del límite de 50 operaciones por lote (E-009; Barboza Espinoza, 2026o).

La validación física del cotizador en el Galaxy S21 se cerró con dos dispositivos, sincronización, uso sin conexión, compartición real por WhatsApp, hápticos, movimiento medido cuadro por cuadro, almacenamiento cifrado con resultado 10/10 y lectura del árbol de accesibilidad. Esta revisión se hizo leyendo el árbol, no mediante un recorrido manual de TalkBack. Cuatro campos medían menos de 48 dp: dos de la cotización y dos buscadores de las pantallas de #110. Se corrigieron; los buscadores midieron 48 px en Edge y queda repetir esa medición en el teléfono. En el entorno de pruebas (QA, aseguramiento de calidad) se deshabilitaron el registro y el borrado de cuentas por las propias usuarias, confirmado mediante consultas de solo lectura. El servidor de QA registró de 3 a 4 ms de procesador por solicitud. En la prueba para revertir una versión (*rollback*) se restauró al 100 % la versión anterior y sus comprobaciones de salud volvieron a responder como antes (Barboza Espinoza, 2026q).

Siguen abiertos, y no cuentan como aprobados:

- tres pruebas de vinculación que deben ser rechazadas y quedaron sin ejecutar: una cuenta válida fuera de la lista permitida, una credencial auténtica de otro proyecto y una credencial auténtica vencida;
- la web sin conexión en iPhone;
- el desalojo real del navegador;
- el navegador de escritorio que guarda datos;
- la fusión de clientes y la anonimización con dos dispositivos;
- el ensayo de restauración sobre la base desplegada;
- el instalador interno para Android generado con el servicio de compilación de Expo;
- el iPhone nativo, condicionado a la cuenta Apple;
- las pruebas que dependen de las cuentas definitivas.

### 4.7.3 Sesión de medición con las floristas, piloto y capacitación (programados)

Al 28 de noviembre de 2026 **no se ha ejecutado todavía** ninguna prueba cronometrada ni capacitación con las floristas reales; se documenta únicamente el protocolo diseñado:

- **Sesión del 2 o 3 de diciembre (#35, #23, #37, CA-SES-01 y CA-SES-02).** Con un catálogo ficticio (D-039), las floristas resolverán cinco encargos estandarizados, repartidos entre ellas o resueltos por una sola según su tiempo: una cotización habitual; un ajuste que conserva el original; una variante de tamaño; una actualización por temporada; y un descuento con motivo, cliente ficticio y tarjeta lista para compartir. Primero usarán la hoja de cálculo como línea base y luego la app, sin ayuda. Se registrarán quién resolvió cada encargo, duración, toques, errores, dudas y finalización (meta: 5/5) (Barboza Espinoza, 2026j, 2026n). Después revisarán los valores precargados, confirmarán los plazos de retención propuestos (D-029, compuerta de D-019) y congelarán el alcance.
- **Piloto y capacitación (~8 al 18 de diciembre).** Tras cargar el catálogo real (CA-CAL-16) después del ensayo de restauración, se prevé un piloto aproximado de una semana (D-043), seguido alrededor del 15 de diciembre por la capacitación con medición posterior (#70 y #66, CA-CAP-01), prueba de tareas reales (#63, CA-CAP-02) y demostración autónoma sin ayuda (CA-ENT-01; Barboza Espinoza, 2026c, 2026n).

El diseño de medición es provisional al corte. La sesión con MACA confirmará el catálogo, los casos y el entorno de cada medición: CA-SES-01 prevé un catálogo ficticio y D-048 abrió la posibilidad de comparar con los ramos reales cargados en QA. El protocolo acordado se registrará en el capítulo VI.

Estas mediciones ponen a prueba la hipótesis del capítulo I (sección 1.4). La variable dependiente es la mediana del tiempo de elaboración de una cotización. La regla descriptiva compara la mediana con el sistema con la mitad de la mediana con la hoja de cálculo, sin prueba estadística inferencial. Si la mediana del sistema es igual o menor que esa mitad, se cumple la hipótesis de investigación; si es mayor que la mitad pero menor que la mediana de la hoja, corresponde a la hipótesis alternativa; si es igual o mayor que la mediana de la hoja, corresponde a la hipótesis nula. La medición de la sesión, con el catálogo de demostración, se reporta como intermedia; la que decide es la medición posterior en la capacitación, con el catálogo real (CA-CAP-01). Para la sesión, el residente decidió adoptar los extremos del plan 10 como definición operativa de la medición del capítulo I. El cronómetro empieza al terminar de leer el encargo y se detiene al anotar el precio final. Se aplica el mismo inicio y final con la hoja de cálculo y con la app. En el quinto encargo, dejar el mensaje listo se registra como parte de la tarea.

**Actualización posterior al corte (4 y 7 de diciembre de 2026).** Esta sección y la Tabla 4.8 conservan el estado al 28 de noviembre. Después, el protocolo de #23 sustituyó la sesión presencial de medición: cada florista cronometra sus casos y los registra en un formulario, en dos tandas, con los extremos descritos arriba (D-050). La sección 1.4 del capítulo I describe ese protocolo y la sección 4.8.2 registra su avance.

La Tabla 4.8 sintetiza el estado real de los tres niveles.

**Tabla 4.8.** Matriz de niveles de validación: estado ejecutado frente a actividades programadas (al 28 de noviembre de 2026).

| Nivel | Qué verifica | Evidencia ejecutada | Pendiente / programado |
|---|---|---|---|
| 1. Automatizada y cálculo | Aritmética racional, diccionario, Worker, convergencia, cifrado, vocabulario y Edge | 5 casos + diagnóstico (E-013); 74 pruebas compartidas, 100 del Worker y 178 de la app en Vitest al pasar la revisión de cierre, más 3 de Node sobre configuración de exportación web y 2 añadidas en las correcciones (Barboza Espinoza, 2026u). También se probaron 16 escenarios en Edge (E-015) | Pruebas de pedidos, reglas, agenda y reportes (#56–#60, #66, #93–#97) |
| 2. Dispositivo y despliegue | Cifrado local, sincronización, consumo del servidor, compatibilidad con Android, restauración y seguridad | Prototipos de prueba (E-006 y E-009); cotizador integrado: S21 con dos dispositivos, WhatsApp, hápticos, movimiento, SQLCipher 10/10 y lectura del árbol de accesibilidad; cuatro campos corregidos (buscadores medidos en Edge; falta repetir en el teléfono) (E-015) | Tres pruebas de vinculación rechazada sin ejecutar; web sin conexión en iPhone; desalojo real del navegador; navegador de escritorio persistente; fusión y anonimización en dos dispositivos; restauración sobre base desplegada; instalador interno para Android; iPhone nativo condicionado a cuenta Apple; pruebas que dependen de cuentas definitivas |
| 3. Usuarias finales (MACA) | Mediana del tiempo frente a hoja base, toques, comprensión y autonomía | Protocolo y catálogo de demostración listos (ninguna medición ejecutada aún) | Sesión 2–3 dic (CA-SES-01/02), piloto (~1 semana) y capacitación (~15 dic, #70, CA-CAP-01/02, CA-ENT-01) |

Fuente: elaboración propia a partir de *Criterios de aceptación* y E-006, E-009, E-012 a E-015 (Barboza Espinoza, 2026b, 2026k, 2026n, 2026o, 2026p, 2026q, 2026s).

## 4.8 Actividades realizadas y actividades programadas

### 4.8.1 Actividades realizadas

Se documentó el proceso de cotización y pedidos a partir de la evidencia de MACA sin datos privados (E-007). Se definieron el modelo de datos, los criterios de aceptación y el plan de cierre (E-011). Se implementaron el catálogo, las recetas, la importación y el motor de cálculo; este reprodujo al centavo cinco casos y un diagnóstico (E-012, E-013). Se aprobó la dirección visual B, se incorporaron el vocabulario de florería y las fotografías, y se corrigió la interfaz inicial (E-014). Se construyeron y verificaron el cotizador, su tarjeta compartible, el historial y los recorridos en Edge y Galaxy S21 (E-015).

La bitácora registra después el editor de cotización, clientes, precios y descuentos, detalle y conversión de pedidos, comprobantes, recuperación de pagos, fechas especiales, filtros, ficha del ramo, carga desde Excel y ajustes de la pantalla inicial, entre el 1 y el 4 de diciembre de 2026. Esos trabajos se respaldan en catorce cambios archivados en esas fechas (bitácora del 1 al 4 de diciembre). El 8 de diciembre se archivaron el catálogo con pestañas, la lectura con texto al 200 % sin palabras partidas y las confirmaciones junto al control, y se publicó la versión de prueba 0.5.0 como publicación privada en GitHub.

### 4.8.2 Actividades programadas

La medición de tiempos ya no requiere una sesión presencial: desde el 4 de diciembre de 2026 cada florista cronometra sus casos y los registra en un formulario (#23); el 7 de diciembre D-050 fijó qué tramo se cronometra. Al 7 de diciembre se habían recibido dos tiempos de la línea base con la hoja de cálculo; faltan los demás casos y la tanda con el sistema. También permanecen programados el piloto, la capacitación, el despliegue en las cuentas de la empresa, la carga del catálogo real, los manuales y la entrega institucional. No se cuenta aún con la comparación de tiempos ni con mediciones de autonomía, olvidos o impacto; esas afirmaciones quedan como [PENDIENTE: medición con MACA] (D-043, D-048, D-049, D-050; CA-SES, CA-CAP y CA-ENT).

## 4.9 Conclusiones

La metodología combina el desarrollo guiado por especificaciones con OpenSpec (requisitos escritos, escenarios verificables, revisiones de preparación y de cierre, integración continua y revisión independiente) con el diseño centrado en las usuarias de MACA D'tallitos. El rechazo de la interfaz inicial de C4 mostró la necesidad de una referencia visual verificable, dando origen al *Plan de experiencia MACA* (D-045), la dirección B (D-046), la prueba automática de vocabulario (E-014) y el contrato visual del cotizador (E-015). Al 28 de noviembre de 2026, las evidencias E-001 a E-015 estaban integradas en la rama principal; los capítulos I (#108, PR #109), II (#113, PR #114) y III (#115, PR #117) están aprobados e integrados (Barboza Espinoza, 2026d, 2026t). Las horas reales de bitácora quedan pendientes de consolidación y la validación empírica con las floristas permanece programada para diciembre. Estos resultados preparan la transición hacia el desarrollo técnico del capítulo V y los resultados finales del capítulo VI.
