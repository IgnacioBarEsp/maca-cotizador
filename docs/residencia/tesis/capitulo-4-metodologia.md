# CAPÍTULO IV. METODOLOGÍA

> **Pendiente de aprobación de Ignacio (#122).** Corresponde al rubro 11 del Anexo XXVIII (procedimiento y descripción de las actividades realizadas). Las citas remiten a [referencias.md](referencias.md#referencias-del-capítulo-iv). Las personas de la empresa se mencionan por su rol.

## 4.1 Introducción

En este capítulo se describe la metodología seguida para especificar, diseñar, construir y validar el proyecto «Análisis, diseño e implementación de un sistema web para la gestión de cotizaciones y pedidos en MACA D'tallitos», título registrado de la residencia. Se propone conservar la denominación institucional «sistema web», aunque la solución tenga alcance multiplataforma; la propuesta está pendiente de confirmación del asesor interno (D-001; Barboza Espinoza, 2026c, 2026t). La residencia profesional se desarrolla del 14 de julio al 18 de diciembre de 2026, con 500 horas oficiales estimadas (Barboza Espinoza, 2026d). En correspondencia con el rubro 11 del Anexo XXVIII, se exponen el enfoque de ingeniería, el diseño centrado en el usuario (capítulo III), aplicado aquí a las usuarias de MACA, el procedimiento operativo, las herramientas de control, el cronograma y la estrategia de validación.

Las condiciones de la florería impiden adoptar un esquema improvisado o una entrega única al cierre. MACA D'tallitos opera con dos usuarias no técnicas, la titular y la socia (en adelante, las floristas), que trabajan desde teléfonos y tablet, en tienda y en casa, sin conexión garantizada y con datos personales de clientes y destinatarios. La computadora se contempla como plataforma para la solución, pero no se afirma como dispositivo de uso actual observado (D-002, D-003, D-019 y D-020; Barboza Espinoza, 2026a, 2026c). Además, la entrega institucional del 18 de diciembre de 2026 es fija y el proyecto registró una pausa operativa del 5 de octubre al 13 de noviembre (D-043; Barboza Espinoza, 2026c, 2026d).

Por ello, la metodología articula dos ejes: primero, un enfoque iterativo e incremental de desarrollo guiado por especificaciones (SDD) sobre OpenSpec, con requisitos `SHALL`, escenarios `WHEN/THEN`, compuertas (*gates*) de solo lectura y revisión adversarial independiente (D-008 y D-042; Barboza Espinoza, 2026c, 2026h); segundo, un diseño centrado en el usuario, aplicado a las usuarias de MACA, basado en evidencia de la empresa, evaluación heurística, pruebas iterativas con pocos participantes y un sistema visual alineado con la marca (D-027, D-045 y D-046; Barboza Espinoza, 2026c, 2026j). Las secciones 4.2 a 4.7 documentan el estado integrado en `main` al 28 de noviembre de 2026: las quince evidencias, de `E-001` a `E-015`, están en esa rama. La sección 4.8 añade las actividades realizadas hasta el 4 de diciembre de 2026 y las que permanecen programadas. Los capítulos I (#108, PR #109), II (#113, PR #114) y III (#115, PR #117) están aprobados e integrados en `main` (Barboza Espinoza, 2026d, 2026t).

## 4.2 Enfoque: desarrollo guiado por especificaciones (SDD)

### 4.2.1 Desarrollo iterativo e incremental y deuda técnica

El sistema se construye de manera iterativa e incremental por bloques ordenados según su valor operativo para la florería. Larman y Basili (2003) reseñan la historia del desarrollo iterativo e incremental. Cunningham (1992), en su informe sobre el sistema WyCash, describe el crecimiento incremental de un programa a partir de un prototipo funcional y la revisión de sus secciones maduras. Tras la pausa de octubre y la reanudación del 13 de noviembre de 2026 (D-043), esta organización permitió entregar en secuencia capacidades utilizables: el modelo de datos, el catálogo con sus recetas y el cotizador. Los pedidos, la calidad y el despliegue quedan programados para diciembre (Barboza Espinoza, 2026c, 2026d).

El crecimiento incremental a partir de prototipos y exploraciones tempranas (*spikes*) exige controlar la deuda técnica. Cunningham (1992) comparó el código inicial no consolidado con adquirir una deuda. Una deuda pequeña acelera el desarrollo si se paga pronto con una reescritura. El tiempo dedicado a código no consolidado es el «interés», y la deuda no pagada puede frenar a una organización entera. Para evitar deuda oculta, el repositorio mantiene un registro estructurado (`.project-os/debt/registry.json`) que se evalúa en cada cambio, con un umbral de cinco unidades (Barboza Espinoza, 2026p, 2026r).

Al 28 de noviembre de 2026, el registro contiene trece elementos: cuatro resueltos, uno con excepción vigente y ocho abiertos. Entre los resueltos están la auditoría de dependencias Expo y la captura de las versiones exactas de compilación (Barboza Espinoza, 2026p, 2026q). La excepción de 90 días corresponde a los enlaces de `AGENTS.md` y vence el 1 de enero de 2027 (Barboza Espinoza, 2026o, 2026r). Los ocho elementos abiertos son menores. Cuatro son deudas técnicas y cuentan una unidad cada una para el umbral. Los otros cuatro son mejoras opcionales y quedan fuera de ese cálculo. Entre las deudas técnicas están limpiar las fotos huérfanas en Workers KV y avisar en los borradores abiertos cuando cambian «Mis precios» (Barboza Espinoza, 2026k, 2026q, 2026u).

Durante el cierre del cotizador, la compuerta `debt:check` pausó el plan del producto en seis de cinco unidades. Dos deudas menores se resolvieron con pruebas antes de la fusión. El plan quedó en cuatro de cinco unidades (Barboza Espinoza, 2026u).

### 4.2.2 OpenSpec, requisitos `SHALL` y escenarios `WHEN/THEN`

El proyecto adopta el desarrollo guiado por especificaciones (SDD) con OpenSpec (versión `1.6.0` fijada en `package.json`, esquema `spec-driven`) por mandato de la decisión D-008 (Barboza Espinoza, 2026c, 2026h). OpenSpec es un *framework* para mantener especificaciones revisables. Su ciclo comprende explorar, proponer y revisar, aplicar, verificar y archivar; al final se contrasta la implementación con lo acordado. Sus ejemplos incluyen requisitos `SHALL` y escenarios `WHEN/THEN` (Fission AI, s. f.-a, s. f.-b, s. f.-c).

Su formulación normativa integra dos prácticas verificadas:

- **Palabras clave normativas (RFC 2119 y RFC 8174).** El RFC 2119 establece que `MUST`, `REQUIRED` y `SHALL` expresan un requisito absoluto, mientras que `SHOULD` permite excepciones justificadas (Bradner, 1997, secciones 1 y 3). El RFC 8174 actualiza al RFC 2119 y precisa que ese valor normativo aplica solo cuando dichas palabras aparecen en mayúsculas (Leiba, 2017, secciones 1–2). Las especificaciones del repositorio emplean `SHALL` y `SHALL NOT` en mayúsculas para fijar obligaciones comprobables.
- **Escenarios concretos `WHEN/THEN` inspirados en BDD y Gherkin.** El desarrollo guiado por comportamiento (BDD) organiza la colaboración en iteraciones pequeñas mediante ejemplos concretos en lenguaje del dominio y tres prácticas: *discovery*, *formulation* y *automation* (Cucumber Open, s. f.-a). En Gherkin, cada ejemplo sigue el patrón de contexto (`Given`), evento (`When`) y resultado esperado (`Then`) (Cucumber Open, s. f.-b).

El repositorio retoma la estructura evento-resultado (`WHEN/THEN`) de BDD/Gherkin en especificaciones Markdown, pero **no ejecuta archivos `.feature` mediante Cucumber**. Cada escenario se verifica con pruebas TypeScript en Vitest, recorridos automatizados en navegador o pruebas manuales documentadas (Barboza Espinoza, 2026n, 2026p).

### 4.2.3 Fuentes de verdad y perfiles de evidencia

Para resolver contradicciones entre documentos históricos, especificaciones y código, el repositorio aplica la jerarquía de siete niveles definida en `docs/engineering/SOURCES_OF_TRUTH.md` (Barboza Espinoza, 2026i), mostrada en la Tabla 4.1.

**Tabla 4.1.** Jerarquía de fuentes de verdad del repositorio y criterio de resolución de deriva.

| Orden | Fuente de verdad | Qué responde dentro del proyecto |
|---:|---|---|
| 1 | Código actual, entorno de ejecución y pruebas | Qué hace realmente el sistema ahora |
| 2 | Especificaciones activas de OpenSpec (`openspec/specs/`) | Qué comportamiento observable se espera |
| 3 | `AGENTS.md`, `.project-os/` y configuración OpenSpec | Cómo debe realizarse el trabajo en el repositorio |
| 4 | Tablero GitHub Project («Residencia MACA 2026») | Qué está activo, bloqueado, listo o completado hoy |
| 5 | GitHub Actions (`.github/workflows/`) | Qué comprobaciones automáticas corrieron y su resultado |
| 6 | *Issues*, *pull requests*, aprobaciones y reportes (`E-0xx`) | Qué evidencia manual y decisiones aprobadas existen |
| 7 | Cambios archivados de OpenSpec (`openspec/changes/archive/`) | Por qué se hicieron cambios anteriores |

Fuente: elaboración propia a partir de *Sources of truth and drift* (Barboza Espinoza, 2026i).

Ante una contradicción, el protocolo de deriva exige nombrar ambas fuentes, clasificar el impacto, aplicar la precedencia de la Tabla 4.1 y registrar una decisión o *issue* corrector. Una prueba en verde solo demuestra sus aserciones; una verificación omitida nunca prueba éxito (Barboza Espinoza, 2026i). De los nueve perfiles de evidencia, dos se aplican a todo el repositorio: documentación y herramientas de los asistentes. Los cinco perfiles técnicos (interfaz, seguridad, servidor, datos y despliegue) se declaran en cada cambio de producto, que además registra por qué no aplican los demás (D-042). Los perfiles de inteligencia artificial y de biblioteca no aplican (Barboza Espinoza, 2026r).

## 4.3 Diseño centrado en el usuario

### 4.3.1 Inspección heurística, pruebas iterativas y mínimas preguntas

El diseño responde a una premisa práctica: si la aplicación exige más esfuerzo o usa lenguaje extraño, las floristas volverán a la hoja de cálculo (Barboza Espinoza, 2026j). Se emplean dos métodos de evaluación. La evaluación heurística, atribuida a Nielsen y Molich (1990), consiste en que cada evaluador inspeccione por separado la interfaz con pautas de usabilidad y después consolide los hallazgos; no sustituye la investigación con usuarios (Moran y Gordon, 2023). Para las pruebas iterativas con pocos participantes, Nielsen (2000), a partir del modelo matemático de Nielsen y Landauer (1993) sobre el hallazgo de problemas de usabilidad, explica los rendimientos decrecientes al agregar participantes y recomienda rondas pequeñas e iterativas. El enfoque se enmarca en el diseño centrado en el ser humano para sistemas interactivos, objeto de la norma ISO 9241-210:2019, citada solo por su título y objeto (ISO, 2019; véase el capítulo III).

En investigación y diseño se elaboraron cuatro entregables en `docs/residencia/ux/`: protopersonas (`01-protopersonas.md`), mapas de empatía (`02-mapas-de-empatia.md`), recorridos *as-is* (`03-journeys.md`) e historias `HU-01` a `HU-18` (`04-historias-de-usuario.md`) a partir de `E-007`, separando hechos observados (`H1`–`H9`) de supuestos marcados (Barboza Espinoza, 2026a, 2026e). Con base en ello, la decisión de «preguntas mínimas» (`D-027`) sustituyó el cuestionario previsto (`D-025`) al resolver 17 de 20 dudas mediante el material de MACA o supuestos editables precargados, dejando para las sesiones de diciembre solo decisiones exclusivas de la florería como la retención de datos (`D-029` y `D-039`; Barboza Espinoza, 2026c).

### 4.3.2 Rechazo del bloque C4 y Plan de experiencia MACA (`D-045`)

El 14 de noviembre de 2026 se produjo un ajuste metodológico determinante: tras implementar la base del catálogo (`E-012`), se rechazó la interfaz inicial del bloque C4 (Barboza Espinoza, 2026c, 2026j, 2026k). Aunque el cálculo exacto, el cifrado y la sincronización pasaban sus pruebas, la interfaz ignoraba la propuesta de 15 diapositivas entregada en agosto: carecía de logotipo, colores y tipografías de MACA; empleaba términos de sistema («factor», «multiplicador», «unidad de receta», «vínculo», «dispositivo»); abría en materiales en lugar de cotizar; no mostraba fotos; y requería formularios en vez de botones táctiles `−` y `+` (Barboza Espinoza, 2026j).

La causa radicó en que, al sustituir el prototipo separado por la aplicación en incrementos (`D-043`), las listas verificaron función y accesibilidad sin comparar contra una verdad visual explícita. La decisión `D-045` aprobó entonces el *Plan de experiencia MACA* (`05-plan-de-experiencia-maca.md`) en doce planes operativos, conservando intacta toda la lógica validada y rehaciendo por completo las pantallas, la navegación y los textos (Barboza Espinoza, 2026c, 2026j).

### 4.3.3 Dirección de diseño B (`D-046`), lenguaje y controles de experiencia

Se prototiparon seis pantallas clave en tamaño 360 × 800 px bajo dos direcciones visuales: A («Editorial del deck») y B («Marca del logo»). El 26 de noviembre el residente eligió la **dirección B** (`D-046`), con encabezado azul del logotipo (`#7997B3`) y marca dorada, fondo crema (`#F7F3EC`), tarjetas papel (`#FFFDF9`), tinta (`#2E4A63`), azul MACA (`#4A6D8C`), verde salvia (`#7A8B6F`) y tipografías OFL-1.1 *Libre Caslon Text* y *Plus Jakarta Sans* empaquetadas sin conexión (Barboza Espinoza, 2026c, 2026j). Se exigió contraste AA (dorado oscuro `#755B00` en lugar de `#C9A227` para texto pequeño), controles de al menos 48 px (botones principales de 56 px), mensajes comprensibles de guardado y reglas de movimiento refinadas en `D-047`: respuesta instantánea en `−` y `+`, avisos que entran en 200 ms y salen en 150 ms y, con movimiento reducido, solo un cambio de opacidad de 150 ms o menos (Barboza Espinoza, 2026c, 2026j, 2026k). El glosario de florería quedó protegido por `vocabulary.test.ts` y por los ocho controles de terminado resumidos en la Tabla 4.2.

**Tabla 4.2.** Controles de calidad de experiencia incorporados tras el rediseño (`D-045` a `D-047`).

| Control de experiencia | Meta o criterio operativo | Verificación y estado |
|---|---|---|
| 1. Verdad visual | Fidelidad al deck, prototipo alfa y dirección B | Capturas en el S21 junto a la referencia; si una pantalla se ve genérica, se corrige antes de justificar la diferencia; contrato visual vigilado por `designContract.test.ts` (D-045; Barboza Espinoza, 2026q) |
| 2. Lenguaje de florería | Tuteo cálido y cero términos prohibidos | Prueba automática `vocabulary.test.ts` (27 archivos + caso negativo) |
| 3. Meta de toques | ≤ 3 toques al precio; +2 al compartir; `−`/`+` sin teclado | Conteo en recorridos capturados y en dispositivo |
| 4. Accesibilidad | Contraste AA, controles ≥ 48 px y nombres accesibles | Auditoría DOM y árbol de accesibilidad en Galaxy S21 |
| 5. Prueba breve («prueba de pasillo») | Guion de 3 minutos anotando dudas sin ayuda | Programada para la sesión del 2 o 3 de diciembre (plan 10) |
| 6. Revisión con mirada de florista | Refutar pasos sobrantes o palabras técnicas | Revisión adversarial en solo lectura previa al archivo |
| 7. Evaluación heurística | 10 heurísticas de Nielsen y reglas internas del plan | Inspección independiente con severidades; el efecto de las pautas internas se observará en las tareas de la sesión |
| 8. Movimiento | `−`/`+` instantáneo, avisos ≤ 200 ms y movimiento reducido | Revisión estática, Edge y medición cuadro por cuadro en el Galaxy S21 (D-047). La prueba con red lenta del plan 9 no se ha ejecutado |

Fuente: elaboración propia a partir de *Plan de experiencia MACA*, `E-014` y `E-015` (Barboza Espinoza, 2026j, 2026k, 2026q).

«Prueba de pasillo» es un rótulo informal interno, sustentado en pruebas iterativas con pocos participantes (Nielsen, 2000; Barboza Espinoza, 2026j). Las leyes de UX del Plan 9 son pautas internas; su efecto en las tareas se observará en la sesión de diciembre (sección 4.7.3).

El 28 de noviembre, al revisar la cotización en el Galaxy S21, el residente la encontró genérica: los botones − y + estaban apilados, el precio final era un campo de formulario y los ramos dejaban un hueco. La comparación con la dirección B había justificado esas diferencias en lugar de corregirlas. El residente rediseñó la pantalla tomando como norma la tarjeta que recibe el cliente. También dejó el hallazgo como regla verificable antes de integrar nuevos cambios de interfaz y agregó la prueba automática `designContract.test.ts`. Sus siete comprobaciones fallan con el diseño anterior y pasan con el corregido (Barboza Espinoza, 2026q). Hasta el 28 de noviembre las floristas no han evaluado directamente ninguna pantalla. Su participación se apoya en el material que compartieron (E-007) y se concentra en la sesión de diciembre.

## 4.4 Procedimiento de desarrollo y ejemplo real de cambio archivado

### 4.4.1 Ciclo operativo de un cambio SDD

Todo cambio no trivial del repositorio recorre un flujo gobernado de nueve etapas desde el *issue* hasta el cierre en el tablero (Barboza Espinoza, 2026h, 2026l), ilustrado en la Figura 4.1.

```text
+-------------------+     +---------------------------+     +--------------------------+
| 1. Issue en       | --> | 2. Enriquecimiento        | --> | 3. Compuerta DoR (solo   |
|    GitHub +       |     |    Historia Original +    |     |    lectura):             |
|    GitHub Project |     |    Enriquecida + metadata |     |    sdd:ready:propose     |
+-------------------+     +---------------------------+     +--------------------------+
                                                                         |
                                                                   [PASS / EXCEPTION]
                                                                         v
+-------------------+     +---------------------------+     +--------------------------+
| 6. QA por         | <-- | 5. Aplicación incremental | <-- | 4. Propuesta OpenSpec    |
|    superficies    |     |    tarea por tarea        |     |    proposal, design,     |
|    D-042 + E-0xx  |     |    (solo con evidencia)   |     |    specs SHALL/WHEN/THEN |
+-------------------+     +---------------------------+     +--------------------------+
         |
         v
+-------------------+     +---------------------------+     +--------------------------+
| 7. Revisión       | --> | 8. Compuerta DoD y estado| --> | 9. Archivo OpenSpec +    |
|    adversarial    |     |    residency:state:check  |     |    PR / CI / Merge /     |
|    (0 Blocker/Maj)|     |    + sdd:ready:archive    |     |    Cierre en Project     |
+-------------------+     +---------------------------+     +--------------------------+
```

**Figura 4.1.** Ciclo operativo de desarrollo guiado por especificaciones en el repositorio.
Fuente: elaboración propia a partir de *SDD, readiness and closure* y *Sistema de evidencia* (Barboza Espinoza, 2026h, 2026l).

1. **Registro, enriquecimiento y compuerta DoR.** El *issue* conserva intacta `## Historia Original`, añade `## Enriquecida` (alcance, no-objetivos, criterios, *rollback*) y un bloque JSON evaluado por `npm run sdd:ready:propose -- --issue <n>`, que solo emite `PASS`, `FAIL` o `EXCEPTION` visible y acotada en tiempo (Barboza Espinoza, 2026v).
2. **Propuesta y aplicación incremental.** Se crean los artefactos de `openspec/changes/<nombre>/` (`proposal.md`, `design.md`, `specs/*/spec.md`, `tasks.md`, `TLDR.md`, `brownfield-baseline.md` y `readiness.json`). Las tareas se marcan completadas solo cuando existe evidencia. Las reglas de operación del repositorio (`AGENTS.md` y `.project-os/`) determinan los permisos: `allow`, `ask` para aprobaciones o costos y `deny` para historial destructivo o secretos.
3. **QA y revisión adversarial independiente.** Se ejecutan las comprobaciones de los perfiles declarados (`D-042`) y se registra la ficha `E-0xx`. Luego se realiza una revisión en solo lectura con contexto limpio basada en los beneficios de la revisión moderna de código —detección de defectos, transferencia de conocimiento y comprensión de cambios (Bacchelli y Bird, 2013)— bajo un enfoque propio de refutación denominado «revisión adversarial» (término del repositorio, no del artículo citado). Todo *Blocker* o *Major* debe resolverse y re-verificarse bajo gobernanza proporcional (`D-043`) antes de archivar (Barboza Espinoza, 2026c, 2026h).
4. **Compuerta DoD, archivo e integración.** Se revisan las seis guías en `residency-state-review.json` (`D-011`), se evalúa la deuda (`debt-assessment.json`) y se ejecuta `npm run sdd:ready:archive -- --change <nombre> --run-local`, el cual valida primero `residency:state:check` (incluyendo exclusión de rutas privadas conforme a D-026) y después `readiness.json`. El binario fijado de OpenSpec archiva y sincroniza `openspec/specs/` antes del PR, CI, *merge* y cierre (Barboza Espinoza, 2026l, 2026r).

### 4.4.2 Ejemplo real archivado: `establish-maca-experience` (`#110` / PR `#111`)

El ciclo completo se ilustra con el cambio `establish-maca-experience` (issue #110, que también cerró #42). Se archivó el 26 de noviembre de 2026; la carpeta del archivo lleva la fecha UTC del 27. Se integró en `main` mediante el PR #111. El *issue* superó la compuerta DoR con 13 `PASS` y 0 `FAIL`, declaró cinco superficies D-042 (`documentation`, `ui`, `auth-security`, `backend-api` y `data-migration-sync`), creó `product-experience` y amplió `product-catalog` para fotos de ramos en Workers KV (`PUT`/`GET /api/v1/images/:key`, hasta 400 KB). Como muestra auténtica de las especificaciones redactadas en inglés en OpenSpec, `specs/product-experience/spec.md` establece:

```text
### Requirement: Florist language

Every text the user can see SHALL use the florist's words of the glossary.
An automated test over the interface sources SHALL fail when a visible text
uses a banned system word.

#### Scenario: A screen uses a system word
- **WHEN** a visible text in the interface sources contains a banned word such as
  «material», «factor», «multiplicador», «sincronizar», «vincular», «dispositivo»
  or «registro»
- **THEN** the vocabulary test fails and names the text and the word to use instead.
```

**Traducción:** Cada texto visible para la persona usuaria debe emplear las palabras del glosario de floristería. Una prueba automatizada sobre los textos de la interfaz debe fallar si encuentra una palabra del sistema prohibida.

**Escenario, traducido:** Cuando un texto visible de la interfaz contiene una palabra prohibida, la prueba de vocabulario falla e indica el texto y la palabra que debe usarse en su lugar.

Tras implementar la dirección B y la cola cifrada de fotos, las suites finalizaron en verde (`shared` 47/47, `server` 88/88 y `app` 97/97, incluyendo `vocabulary.test.ts` en 27 archivos con caso negativo), el recorrido en Microsoft Edge a 360 × 800 px auditó 83 controles en 9 pantallas con capturas comparativas y dejó explícito que TalkBack en Galaxy S21 pasaba al bloque del cotizador (Barboza Espinoza, 2026k). La revisión adversarial independiente halló **0 *Blockers*, 6 *Majors* (`M1`–`M6`)** —como pérdida de foto en cola concurrente, barra «Todo guardado» inexacta ante sesión vencida, botones `−`/`+` de 40 px y fallo WebP en Safari de iPhone—, todos corregidos y confirmados en 0 *Blockers*/0 *Majors* al re-verificar; una segunda revisión sobre modelo local (`qwen3-coder-30b`) fue refutada contra código sin cambios necesarios (Barboza Espinoza, 2026k). Se capturaron dos deudas menores, se revisaron las seis guías y se cerró en `main` mediante PR `#111` (Tabla 4.3).

**Tabla 4.3.** Trazabilidad del ciclo SDD en el cambio archivado `2026-11-27-establish-maca-experience` (`#110` / PR `#111`).

| Etapa del ciclo | Evidencia y resultado verificado |
|---|---|
| 1–3. *Issue*, enriquecimiento y DoR | `#110` (cierra `#42`); `sdd:ready:propose` con 13 `PASS` y 0 `FAIL` (26 nov 2026) |
| 4. Propuesta y especificaciones | `proposal.md`, `design.md`, specs `product-experience` y `product-catalog`, `tasks.md`, `TLDR.md`, `brownfield-baseline.md` |
| 5–6. Aplicación, QA y `E-014` | `shared` 47/47, `server` 88/88, `app` 97/97, `tsc` limpio, exportación web `PASS`; 83 controles auditados a 360 × 800 px |
| 7. Revisión adversarial | Independiente: 0 *Blockers*, 6 *Majors* corregidos y re-verificados (0/0); segunda pasada local refutada |
| 8. DoD y revisión documental | 21 validaciones `passed`, 17 evidencias `verified`, 6 guías en `residency-state-review.json`, 2 deudas menores |
| 9. Archivo, PR y cierre | Archivado por OpenSpec `1.6.0`, integrado en `main` vía PR `#111` (`1021eb9`) y ligado a `E-014` |

Fuente: elaboración propia a partir de los artefactos archivados de `#110` y `E-014` (Barboza Espinoza, 2026k).

## 4.5 Herramientas de gestión, integración continua y sistema de evidencia

### 4.5.1 GitHub Project, constructores y flujo de CI

La gestión diaria se lleva en GitHub Issues y en el tablero **Residencia MACA 2026**, con cinco estados (`Pendiente`, `Bloqueado`, `En progreso`, `Completado` y `Archivado`), contabilizando horas solo en tareas hoja (`D-006`) y prohibiendo borrar *issues* (`D-025`; Barboza Espinoza, 2026c, 2026m). La consistencia del entorno multi-asistente y las políticas se verifica con `create-project-engineering-os` `1.0.0` (`npm run project-os:check`; Barboza Espinoza, 2026r).

La integración continua (CI) aplica la práctica descrita por Fowler (2024) —integrar cambios frecuentes y validarlos mediante compilación y pruebas automatizadas— implementada en flujos YAML activados por eventos en GitHub Actions (GitHub, s. f.-b). La Tabla 4.4 resume los cuatro flujos de `.github/workflows/`. Conviene resaltar que `main` no posee *branch protection* habilitado en GitHub, por lo que exigir los tres trabajos de `product.yml` en verde antes de fusionar constituye una **regla procedimental** verificada en cada PR (`D-043`; Barboza Espinoza, 2026p).

**Tabla 4.4.** Flujos de integración continua configurados en el repositorio (`.github/workflows/`).

| Archivo de flujo | Disparador | Comprobaciones principales | Carácter |
|---|---|---|---|
| `product.yml` | PR en `product/**` | Tres trabajos en Ubuntu (Node `24.18.0`): `shared`, `server` y `app` (`npm ci`, `typecheck`, `test` y `export:web:local`) | Regla procedimental de fusión (`D-043`; sin *branch protection*) |
| `project-constructor.yml` | PR en gobernanza/raíz | Matriz de 6 celdas (Ubuntu/Windows/macOS × Node `22.22.0` y `24.x`): `sync:check`, `opsx:check`, `doctor:json`, `debt:check`, `openspec:validate` | Consultivo (*advisory*) |
| `supply-chain-signatures.yml` | PR en `package*.json` | `npm audit signatures` y verificación SHA-512/`diff` del constructor `1.0.0` contra su *tarball* publicado | Consultivo (*advisory*; `E-010`) |
| `spikes-production-architecture.yml` | PR en `spikes/production-architecture/**` | `typecheck`, `test`, simulador y `export:web` en Node `22.22.0` | Consultivo (*advisory*; legado ADR `#88`) |

Fuente: elaboración propia a partir de `.github/workflows/`, `E-010` y `E-012` (Barboza Espinoza, 2026p, 2026r).

### 4.5.2 Sistema de evidencia (`E-001` a `E-015`) y confidencialidad

Para construir la tesis de manera incremental (`D-008`), cada hito genera una ficha Markdown en `docs/residencia/evidence/` con un registro mínimo: fecha, *issue*, cambio, resultado, pruebas, horas reales y datos privados. El reporte final se compone desde cinco capas: necesidad y alcance, experiencia de usuario, método, resultados y administración (Barboza Espinoza, 2026l). Conforme a `D-007`, `D-026` y `D-031`, ninguna fuente privada de MACA entra a Git (`residency:state:check` falla si una ruta privada es rastreable). La Tabla 4.5 registra las quince evidencias disponibles al 28 de noviembre de 2026. Todas están integradas en `main`; `E-015` corresponde al cambio `#112`, archivado e integrado mediante el PR `#119`.

**Tabla 4.5.** Registro de evidencias verificables generadas en el proyecto (`E-001` a `E-015`).

| ID | Fecha | *Issue* / Cambio | Alcance verificado | Estado |
|---|---|---|---|---|
| `E-001` | 28 ago 2026 | `#79` / `establish-maca-project-source-of-truth` | Fuente de verdad, Project a 500 h y *rollback* | En `main` (PR `#80`) |
| `E-002` | 28 ago 2026 | `#79` / `establish-maca-project-source-of-truth` | Revisión adversarial de fuente de verdad | En `main` (PR `#80`) |
| `E-003` | 28 ago 2026 | `#39` / `discover-universal-product-architecture` | *Discovery* técnico y autorización de *spike* | En `main` (PR `#81`) |
| `E-004` | 28 ago 2026 | `#33` / `spike-expo-universal-sync` | *Spike* Expo web escritorio (SQLite/outbox/conflictos) | En `main` (PR `#82`) |
| `E-005` | 28 ago 2026 | `#83` / `keep-residency-guides-current` | Actualización de 6 guías vigentes | En `main` (PR `#84`) |
| `E-006` | 30 ago 2026 | `#85` / `validate-expo-physical-platforms` | Validación física en Galaxy S21 e iPhone 16 Pro | En `main` (PR `#86`, `#87`) |
| `E-007` | 29–30 sep 2026 | `#90` / `reconcile-maca-process-evidence` | Reconciliación sanitizada del proceso real (`D-012`–`D-030`) | En `main` (PR `#99`) |
| `E-008` | 30 sep 2026 | `#100` / `sanitize-historical-recipe` | Sanitización de receta histórica (`D-031`) | En `main` (PR `#101`) |
| `E-009` | 30 sep–3 oct 2026 | `#88` / `select-universal-production-architecture` | *Micro-spikes* de producción y ADR-001 | En `main` (PR `#102`) |
| `E-010` | 3–4 oct 2026 | `#103` / `upgrade-constructor-profile-evidence` | Constructor `1.0.0`, `D-042` y ensayo *rollback* | En `main` (PR `#105`) |
| `E-011` | 13 nov 2026 | `#32`, `#36` / `define-product-data-model` | Modelo de datos (`D-044`), criterios y plan de cierre | En `main` (PR `#106`) |
| `E-012` | 13 nov 2026 | `#40`–`#43` / `build-product-base-and-catalog` | Código compartido, Worker y app Expo de catálogo | En `main` (PR `#107`) |
| `E-013` | 13 nov 2026 | `#24` / validación de cálculo | 5 casos al centavo + 1 diagnóstico | En `main` (PR `#107`) |
| `E-014` | 26 nov 2026 | `#110`, `#42` / `establish-maca-experience` | Diseño B (`D-046`), vocabulario y fotos en KV | En `main` (PR `#111`) |
| `E-015` | 26–28 nov 2026 | `#112` / `build-quoter` | Cotizador desde ramo, QA remoto, contrato visual y pruebas S21 | En `main` (PR `#119`; cambio archivado) |

Fuente: elaboración propia a partir de `docs/residencia/evidence/README.md`, `04-history.md` y evidencias `E-001` a `E-015` (Barboza Espinoza, 2026d, 2026l, 2026q).

## 4.6 Cronograma y distribución de horas

El plan oficial conserva **500 horas estimadas** asignadas únicamente a tareas hoja para evitar doble conteo con las épicas (`D-006`; Barboza Espinoza, 2026c, 2026m). Las horas reales trabajadas se llevan aparte en bitácora privada (`D-025`) y permanecen pendientes de consolidación numérica en las evidencias para no fabricar estimaciones posteriores (Barboza Espinoza, 2026l, 2026r). El 29 de septiembre de 2026 (`#90`), se redistribuyeron 46 horas entre tareas hoja para agregar siete funcionalidades reconciliadas (`#91`–`#97`) sin exceder las 500 horas (Tabla 4.6).

**Tabla 4.6.** Distribución oficial de las 500 horas estimadas por fase del *backlog*.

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

Tras el levantamiento inicial (julio–agosto), la evidencia audiovisual (`E-007`), el ADR-001 (`E-009`) y el constructor `1.0.0` (`E-010`), el proyecto estuvo detenido del **5 de octubre al 13 de noviembre de 2026**, restando 439 horas estimadas en cinco semanas hacia el 18 de diciembre (`D-024`, `D-043`; Barboza Espinoza, 2026c, 2026d). El plan de cierre `D-043` conservó todo el alcance, sustituyó el prototipo separado por la app incremental (`#34`) y ordenó los bloques por valor como muestra la Tabla 4.7.

**Tabla 4.7.** Semanas del plan de cierre por bloques de valor (`D-043`) y fechas reales o estado al 28 de noviembre de 2026.

| Semana del plan (D-043) | Bloque y alcance resumido | *Issues* | Fecha real y estado al 28 de noviembre de 2026 |
|---|---|---|---|
| 13–17 nov | Modelo de datos y criterios (`define-product-data-model`) | `#32`, `#36` | Integrado el 13 nov (PR `#106`, E-011) |
| 17–24 nov | Base del producto, catálogo, importación y casos de cálculo | `#40`–`#43`, `#24` | Integrado el 14 nov (PR `#107`; E-012 y E-013 del 13 nov) |
| 26 nov | Plan de experiencia, dirección B, fotos KV y vocabulario | `#110`, `#42` | Rediseño del 14 al 26 nov; integrado el 26 nov (PR `#111`, E-014) |
| 27 nov–1 dic | Cotizador desde ramo, ficha mínima, compartir, historial y S21 | `#112` (cierra `#45`, `#47`, `#50`, `#51` y `#53`; avanza `#46`, `#54` y `#91`) | Integrado el 28 nov (PR `#119`, cambio archivado y E-015) |
| 2 o 3 dic | Sesión con MACA: medición comparativa, ajustes y cuentas | `#35`, `#23`, `#37`, `#34` | No ejecutado; programado (llamada de respaldo antes del 5 dic) |
| 3–8 dic | Pedidos, pagos, comprobante, agenda, reglas y avisos | `#56`–`#60`, `#93`–`#96` | No ejecutado; programado |
| 8–11 dic | Seguridad, reportes, despliegue definitivo, compuertas abiertas de D-041, ensayo de restauración, carga real y arranque del piloto | `#62`, `#64`, `#65`, `#66`, `#97`, `#43` | No ejecutado; programado |
| 11–18 dic | Piloto (~1 semana), manuales, capacitación con medición posterior y entrega | `#63`, `#66`, `#68`–`#72` | No ejecutado; programado |

Fuente: elaboración propia a partir de las semanas de *Backlog y horas oficiales* y las fechas reales de *Historia verificable* y de las fusiones (Barboza Espinoza, 2026d, 2026m).

## 4.7 Estrategia de validación

La validación se apoya en los 60 criterios observables de `11-acceptance-criteria.md`, organizados en nueve grupos (`CA-CAT`, `CA-COT`, `CA-NOT`, `CA-PED`, `CA-SEG`, `CA-SES`, `CA-CAL`, `CA-CAP` y `CA-ENT`), donde ningún criterio se da por cumplido sin evidencia registrada (Barboza Espinoza, 2026n). Se distinguen tres niveles según lo ejecutado al 28 de noviembre de 2026.

### 4.7.1 Pruebas automatizadas y validación numérica

En el primer nivel, el motor de aritmética racional (`pricing.ts`) reprodujo al centavo el costo y las tres referencias de cinco casos privados de MACA y calculó correctamente un caso de diagnóstico cuyo error pertenecía a una pestaña copia de la hoja (`#24`, `D-030`, `E-013`; Barboza Espinoza, 2026b). Al pasar la compuerta de archivo del cotizador se registraron 74 pruebas del dominio compartido, 100 del Worker y 178 de la aplicación en Vitest. También pasaron tres pruebas de Node que verifican que la exportación web exige la configuración de cuenta. La remediación previa a la fusión añadió otras dos pruebas (Barboza Espinoza, 2026u). El recorrido de 16 escenarios en Edge terminó sin errores de consola. La prueba de la tarjeta compartida también verificó que no aparecieran datos internos mediante valores centinela (Barboza Espinoza, 2026q).

### 4.7.2 Pruebas en dispositivo físico, navegador y entorno desplegado

En el segundo nivel se validaron inicialmente los *spikes* en Samsung Galaxy S21 (Android 15) e iPhone 16 Pro (iOS 26.6.1) (`E-006`; Barboza Espinoza, 2026s), así como reinicio en frío con SQLCipher en S21, arranque sin red en Chrome Android y ráfagas concurrentes sobre D1 remoto que confirmaron la guarda atómica de `db.batch()` dentro del límite de 50 sentencias (`E-009`; Barboza Espinoza, 2026o).

La validación física del cotizador en el Galaxy S21 se cerró con dos dispositivos, sincronización, uso sin conexión, compartición real por WhatsApp, hápticos, movimiento medido cuadro por cuadro, almacenamiento cifrado con resultado `10/10` y lectura del árbol de accesibilidad. Esta revisión se hizo leyendo el árbol, no mediante un recorrido manual de TalkBack. Cuatro campos medían menos de 48 dp: dos de la cotización y dos buscadores de las pantallas de `#110`. Se corrigieron; los buscadores midieron 48 px en Edge y queda repetir esa medición en el teléfono. En el despliegue de QA se deshabilitaron el registro y el borrado de cuentas por las propias usuarias, confirmado mediante consultas de solo lectura. El Worker de QA registró de `3` a `4 ms` de CPU. En la prueba de *rollback* se restauró al 100 % la versión anterior y sus comprobaciones de salud volvieron a responder como antes (Barboza Espinoza, 2026q).

Siguen abiertos, y no cuentan como aprobados:

- tres pruebas negativas de vínculo contra el despliegue que quedaron en `SKIP`: una cuenta válida fuera de la lista permitida, un token auténtico de otro proyecto y un token auténtico vencido;
- la web sin conexión en iPhone;
- el desalojo real del navegador;
- el navegador de escritorio que guarda datos;
- la fusión de clientes y la anonimización con dos dispositivos;
- el ensayo de restauración sobre la base desplegada;
- el APK interno de EAS;
- el iPhone nativo, condicionado a la cuenta Apple;
- las pruebas que dependen de las cuentas definitivas.

### 4.7.3 Sesión de medición con las floristas, piloto y capacitación (programados)

Al 28 de noviembre de 2026 **no se ha ejecutado todavía** ninguna prueba cronometrada ni capacitación con las floristas reales; se documenta únicamente el protocolo diseñado:

- **Sesión del 2 o 3 de diciembre (`#35`, `#23`, `#37`, `CA-SES-01` y `CA-SES-02`).** Con un catálogo ficticio (`D-039`), las floristas resolverán cinco encargos estandarizados, repartidos entre ellas o resueltos por una sola según su tiempo: una cotización habitual; un ajuste que conserva el original; una variante de tamaño; una actualización por temporada; y un descuento con motivo, cliente ficticio y tarjeta lista para compartir. Primero usarán la hoja de cálculo como línea base y luego la app, sin ayuda. Se registrarán quién resolvió cada encargo, duración, toques, errores, dudas y finalización (meta: 5/5) (Barboza Espinoza, 2026j, 2026n). Después revisarán los valores precargados, confirmarán los plazos de retención propuestos (`D-029`, compuerta de `D-019`) y congelarán el alcance.
- **Piloto y capacitación (~8 al 18 de diciembre).** Tras cargar el catálogo real (`CA-CAL-16`) después del ensayo de restauración, se prevé un piloto aproximado de una semana (`D-043`), seguido alrededor del 15 de diciembre por la capacitación con medición posterior (`#70` y `#66`, `CA-CAP-01`), prueba de tareas reales (`#63`, `CA-CAP-02`) y demostración autónoma sin ayuda (`CA-ENT-01`; Barboza Espinoza, 2026c, 2026n).

El diseño de medición es provisional al corte. La sesión con MACA confirmará el catálogo, los casos y el entorno de cada medición: CA-SES-01 prevé un catálogo ficticio y D-048 abrió la posibilidad de comparar con los ramos reales cargados en QA. El protocolo acordado se registrará en el capítulo VI.

Estas mediciones ponen a prueba la hipótesis del capítulo I (sección 1.4). La variable dependiente es la mediana del tiempo de elaboración de una cotización. La regla descriptiva compara la mediana con el sistema con la mitad de la mediana con la hoja de cálculo, sin prueba estadística inferencial. Si la mediana del sistema es igual o menor que esa mitad, se cumple la hipótesis de investigación; si es mayor que la mitad pero menor que la mediana de la hoja, corresponde a la hipótesis alternativa; si es igual o mayor que la mediana de la hoja, corresponde a la hipótesis nula. La medición de la sesión, con el catálogo de demostración, se reporta como intermedia; la que decide es la medición posterior en la capacitación, con el catálogo real (CA-CAP-01). Para la sesión, el residente decidió adoptar los extremos del plan 10 como definición operativa de la medición del capítulo I. El cronómetro empieza al terminar de leer el encargo y se detiene al anotar el precio final. Se aplica el mismo inicio y final con la hoja de cálculo y con la app. En el quinto encargo, dejar el mensaje listo se registra como parte de la tarea.

**Actualización posterior al corte (4 y 7 de diciembre de 2026).** Esta sección y la Tabla 4.8 conservan el estado al 28 de noviembre. Después, el protocolo de `#23` sustituyó la sesión presencial de medición: cada florista cronometra sus casos y los registra en un formulario, en dos tandas, con los extremos descritos arriba (D-050). La sección 1.4 del capítulo I describe ese protocolo y la sección 4.8.2 registra su avance.

La Tabla 4.8 sintetiza el estado real de los tres niveles.

**Tabla 4.8.** Matriz de niveles de validación: estado ejecutado frente a actividades programadas (al 28 de noviembre de 2026).

| Nivel | Qué verifica | Evidencia ejecutada | Pendiente / programado |
|---|---|---|---|
| 1. Automatizada y cálculo | Aritmética racional, diccionario, Worker, convergencia, cifrado, vocabulario y Edge | 5 casos + diagnóstico (`E-013`); 74 pruebas compartidas, 100 del Worker y 178 de la app en Vitest al pasar la compuerta de archivo, más 3 de Node sobre configuración de exportación web y 2 añadidas en la remediación (Barboza Espinoza, 2026u). También se probaron 16 escenarios en Edge (`E-015`) | Suites de pedidos, reglas, agenda y reportes (`#56`–`#60`, `#66`, `#93`–`#97`) |
| 2. Dispositivo y despliegue | SQLCipher, sincronización, CPU D1/Worker, 16 KB, *rollback* y seguridad | *Spikes* (`E-006`, `E-009`); cotizador integrado: S21 con dos dispositivos, WhatsApp, hápticos, movimiento, SQLCipher `10/10` y lectura del árbol de accesibilidad; cuatro campos corregidos (buscadores medidos en Edge; falta repetir en el teléfono) (`E-015`) | Tres negativos de vínculo `SKIP`; web sin conexión en iPhone; desalojo real del navegador; navegador de escritorio persistente; fusión y anonimización en dos dispositivos; restauración sobre base desplegada; APK interno EAS; iPhone nativo condicionado a cuenta Apple; pruebas que dependen de cuentas definitivas |
| 3. Usuarias finales (MACA) | Mediana del tiempo frente a hoja base, toques, comprensión y autonomía | Protocolo y catálogo demo listos (ninguna medición ejecutada aún) | Sesión 2–3 dic (`CA-SES-01`/`02`), piloto (~1 semana) y capacitación (~15 dic, `#70`, `CA-CAP-01`/`02`, `CA-ENT-01`) |

Fuente: elaboración propia a partir de *Criterios de aceptación* y `E-006`, `E-009`, `E-012` a `E-015` (Barboza Espinoza, 2026b, 2026k, 2026n, 2026o, 2026p, 2026q, 2026s).

## 4.8 Actividades realizadas y actividades programadas

### 4.8.1 Actividades realizadas

Se documentó el proceso de cotización y pedidos a partir de la evidencia sanitizada de MACA (`E-007`). Se definieron el modelo de datos, los criterios de aceptación y el plan de cierre (`E-011`). Se implementaron el catálogo, las recetas, la importación y el motor de cálculo; este reprodujo al centavo cinco casos y un diagnóstico (`E-012`, `E-013`). Se aprobó la dirección visual B, se incorporaron el vocabulario de florería y las fotografías, y se corrigió la interfaz inicial (`E-014`). Se construyeron y verificaron el cotizador, su tarjeta compartible, el historial y los recorridos en Edge y Galaxy S21 (`E-015`; `2026-11-28-build-quoter`).

La bitácora registra después el editor de cotización, clientes, precios y descuentos, detalle y conversión de pedidos, comprobantes, recuperación de pagos, fechas especiales, filtros, ficha del ramo, carga desde Excel y ajustes de la pantalla inicial, entre el 1 y el 4 de diciembre de 2026. Esos trabajos se respaldan en los changes archivados `2026-12-01-client-relationships`, `2026-12-01-prices-and-discounts`, `2026-12-02-quote-editor-in-place`, `2026-12-03-order-detail-in-place`, `2026-12-03-order-receipt-fixed-share`, `2026-12-03-show-original-order-on-payment-recovery`, `2026-12-03-special-dates-reminders`, `2026-12-03-list-title-filters`, `2026-12-03-bouquet-sheet-in-place`, `2026-12-03-protect-excel-import-source`, `2026-12-03-quote-preview-share-next-to-card`, `2026-12-03-quote-entry-without-brand-banner`, `2026-12-03-keep-quote-size-price-consistent` y `2026-12-04-order-conversion-single-screen` (bitácora del 1 al 4 de diciembre). El 8 de diciembre se archivaron el Catálogo B, el texto al 200 % sin palabras partidas y las confirmaciones de la casa (`2026-12-08-catalog-tabs-grid`, `2026-12-08-large-text-one-line` y `2026-12-08-house-confirmations-and-rows`), y se publicó la versión de prueba 0.5.0 como Release privada.

### 4.8.2 Actividades programadas

La medición de tiempos ya no requiere una sesión presencial: desde el 4 de diciembre de 2026 cada florista cronometra sus casos y los registra en un formulario (`#23`); el 7 de diciembre D-050 fijó qué tramo se cronometra. Al 7 de diciembre se habían recibido dos tiempos de la línea base con la hoja de cálculo; faltan los demás casos y la tanda con el sistema. También permanecen programados el piloto, la capacitación, el despliegue en las cuentas de la empresa, la carga del catálogo real, los manuales y la entrega institucional. No se cuenta aún con la comparación de tiempos ni con mediciones de autonomía, olvidos o impacto; esas afirmaciones quedan como `[PENDIENTE: medición con MACA]` (D-043, D-048, D-049, D-050; `CA-SES`, `CA-CAP` y `CA-ENT`).

## 4.9 Conclusiones

La metodología combina desarrollo guiado por especificaciones (SDD) sobre OpenSpec —con requisitos `SHALL`, escenarios `WHEN/THEN`, compuertas DoR/DoD, integración continua y revisión adversarial independiente— con diseño centrado en el usuario, aplicado a las usuarias de MACA D'tallitos. El rechazo de la interfaz inicial de C4 mostró la necesidad de una referencia visual verificable, dando origen al *Plan de experiencia MACA* (`D-045`), la dirección B (`D-046`), la prueba automática de vocabulario (`E-014`) y el contrato visual del cotizador (`E-015`). Al 28 de noviembre de 2026, todos los hitos de `E-001` a `E-015` están integrados en `main`; los capítulos I (#108, PR #109), II (#113, PR #114) y III (#115, PR #117) están aprobados e integrados (Barboza Espinoza, 2026d, 2026t). Las horas reales de bitácora quedan pendientes de consolidación y la validación empírica con las floristas permanece programada para diciembre. Estos resultados preparan la transición hacia el desarrollo técnico del capítulo V y los resultados finales del capítulo VI.
