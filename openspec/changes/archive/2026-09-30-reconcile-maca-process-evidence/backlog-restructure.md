# Plan de reestructura del backlog y del Project #2

- **Estado:** **aprobada por Ignacio el 29 de septiembre de 2026, completa (A–F)**, incluida la actualización de fechas objetivo. La sección A se ejecuta al integrarse el change; B a F se ejecutan en la tarea 5.3. La sección H, derivada de D-027, se aprobó por separado y se ejecutó en la tarea 6.3.
- **Reglas:**
  - un issue vigente se reescribe conservando su texto original bajo `## Historia Original` y agregando `## Enriquecida`;
  - un issue obsoleto se cierra como *not planned*, con un comentario que enlaza su reemplazo o su motivo, y se archiva en el Project;
  - ningún issue se borra;
  - las tareas hoja suman 500 horas oficiales y las épicas valen 0 (D-006, D-025).
- **Fuente de las decisiones:** [03-decisions](../../../../docs/residencia/03-decisions.md) (D-012 a D-030) y [E-007](../../../../docs/residencia/evidence/E-007-maca-process-reconciliation.md).

## A. Cerrar como completados al integrarse este change

| Issue | Motivo y evidencia |
|---|---|
| #22 Visita: observar una cotización completa de principio a fin | Los videos de MACA muestran una cotización completa de principio a fin, en lugar de la visita (E-007 H1). |
| #29 Documentar el proceso actual (AS-IS) | El AS-IS queda documentado en E-007 H1 y en los journeys de `docs/residencia/ux/03-journeys.md`. |
| #30 Entregables de UX: personas, mapa de empatía, journey e historias | Se completa en `docs/residencia/ux/`, incluidos los clientes de la florería. |

Estado final en el Project: **Completado**. Sus horas oficiales se conservan: son trabajo hecho.

## B. Cerrar como *not planned*

| Issue | Comentario de cierre |
|---|---|
| #9 Revisar el reporte preliminar con la asesora externa | Obsoleto: el reporte preliminar ya se entregó el 18 de agosto (#10). Su hora oficial se redistribuye (sección E). |

Estado final en el Project: **Archivado**.

## C. Reutilizar con sección Enriquecida

Se conserva el texto actual como Historia Original y se agrega lo siguiente:

| Issue | Enriquecida (resumen que se agregará) | Estado en el Project |
|---|---|---|
| #15 Registro diario de horas | Bitácora privada fuera de Git (fecha, actividad, horas, issue); a la evidencia solo van totales por change (D-025). Reconstruir julio–septiembre con apoyo de commits, issues y calendario. | En progreso |
| #21 Agendar la primera visita a MACA | La visita se sustituye por la validación escrita: Google Form con las preguntas de E-007, el resumen de alcance y la solicitud de acceso de solo lectura al Sheet del cotizador. Las respuestas se guardan en la carpeta privada. | En progreso |
| #23 Cronometrar cinco cotizaciones (línea base) | Sigue vigente para #66. Pedir a MACA que cronometre sus próximas cotizaciones; el historial de versiones del Sheet sirve de apoyo. | Pendiente |
| #24 Cinco cotizaciones históricas | Reconstruirlas desde el historial de versiones del Sheet, con acceso de lectura. Por ahora hay un caso con costo reproducible (E-007 H2). Criterio de D-012: reproducir costo y referencias; el precio cobrado se compara. | Bloqueado (acceso al Sheet) |
| #25 Confirmar fórmulas de precio | Semántica aclarada: margen sobre costo y precio final humano (D-012). Falta confirmar ×2.6 frente a ×2.5, la pestaña auxiliar y el redondeo (Google Form). | Bloqueado (Form) |
| #26 Fracciones, mano de obra, merma, envío y temporada | Fracciones confirmadas. El envío es por zona y se cobra aparte. Falta confirmar mano de obra, merma, adicionales, redondeo y la columna de temporada (Form). | Bloqueado (Form) |
| #27 Validar el flujo de pedidos | Flujo documentado (E-007 H1, H5, H6). Falta confirmar los estados (incluido "en camino"), los turnos vigentes y la política de reembolso (Form). | Bloqueado (Form) |
| #32 Modelo y diccionario de datos | Insumos de E-007 y D-012 a D-022: material con unidades y adicionales; modelo con variantes y alternativas; cliente; cotización con snapshot, factor efectivo e imagen; pedido con folio, origen y entrega; pago con fecha efectiva; dispositivo; ajustes de reglas; auditoría. | Pendiente |
| #34 Prototipo responsivo | Incluir teléfono, **tablet** (hoy cotizan en tablet) y web; reutilizar el prototipo alfa y cubrir los flujos de las historias HU-01 a HU-12. | Pendiente |
| #36 Criterios de aceptación por módulo | Partir de los criterios de `docs/residencia/ux/04-historias-de-usuario.md`. | Pendiente |
| #37 Congelar el alcance | Se quita la referencia a "E10", que no existe. Regla: toda necesidad nueva entra solo mediante una decisión numerada y un change; las posibilidades condicionadas no reservan horas. | Pendiente |
| #40 Catálogo interno | Incluir adicionales (regalos) y la tabla de equivalencias de nombres (E-007 H4). | Pendiente |
| #41 Insumos fraccionarios | Unidades: pieza, fracción de paquete, pliego, cuadro y metro (E-007 H4). | Pendiente |
| #42 Modelos y recetas | Alternativas entre materiales, variante de tamaño (duplica cantidades), técnica y empapelado (E-007 H4). | Pendiente |
| #43 Normalizar insumos de MACA | Tabla de equivalencias sin alterar los originales; insumos de recetas ausentes del cotizador; modelo mencionado sin ficha. | Pendiente |
| #45 Motor de costo | Costo = Σ cantidad × precio unitario, con fracciones de paquete; el cálculo debe reproducir la hoja al centavo (D-012). | Pendiente |
| #46 Reglas de precio | Se reescribe según D-012: referencias por factores editables, precio final humano con factor efectivo y motivo, snapshot con aviso de precios desactualizados y recálculo de modelos relacionados. Se mantiene "bloqueante" hasta las respuestas del Form. | Bloqueado (Form) |
| #47 Cotización desde modelo | Historia HU-01. | Pendiente |
| #48 Cotización por presupuesto | Candidatos por rango de referencias (D-012, HU-04). | Pendiente |
| #49 Cotización desde cero | Imagen de referencia del cliente (D-022, HU-03). | Pendiente |
| #50 Historial y estados | Cotización ligada a la ficha de cliente (D-013); ya no aplica "sin CRM separado"; snapshot (HU-05). | Pendiente |
| #51 Validar cinco cotizaciones históricas | Criterio de D-012; depende de #24. | Pendiente |
| #53 Cotización compartible | La salida excluye costos, márgenes e imagen de referencia salvo elección; la plantilla se comparte con el comprobante (HU-14). | Pendiente |
| #54 Compartir por varios formatos | Aplica también al comprobante del pedido (D-016). | Pendiente |
| #56 Convertir cotización en pedido | Origen externo sin cotización (D-017) y venta de mostrador en un paso (HU-11). | Pendiente |
| #57 Estados del pedido | Estados por confirmar ("en camino"), folio (D-016) y aviso de saldo antes de enviar (D-018). | Pendiente |
| #58 Fecha, turno y modalidad | Turnos, zonas con costo sugerido, regla de los lunes y corte de cambio de turno como ajustes (D-018). | Pendiente |
| #59 Pagos informativos | Métodos: efectivo, transferencia, depósito y tarjeta; fecha efectiva; quién capturó (D-014, HU-07). | Pendiente |
| #60 Agenda y resumen de materiales | Agenda Hoy/Mañana/Semana como fuente de verdad; los avisos van en su propio issue (D-015). Incluye pedidos de canal externo. | Pendiente |
| #64 Seguridad, roles y respaldos | Bloqueo con PIN o biometría, sesión con caducidad y revocación de dispositivos, con caso negativo (D-020). | Pendiente |
| #65 Despliegue | Cuentas y costos a nombre de MACA; bajo costo y bajo mantenimiento (D-023). | Pendiente |
| #66 Medición y reportes de temporada | Temporadas identificadas: San Valentín, Día de las Madres y flores amarillas; línea base de #23. | Pendiente |
| #69 Manual técnico | Runbook de respaldo y restauración y entrega de cuentas a MACA (D-023). | Pendiente |
| #88 ADR | Agregar los insumos de `07-technical-discovery.md` ("Insumos nuevos para el ADR") y los gates 8 a 10. | En progreso |

**Épicas** (#8, #17, #31, #38, #44, #52, #55, #61, #67): su Enriquecida actualiza la lista "Contiene" con los hijos vigentes, incluidos los nuevos issues de la sección D. Siguen en 0 h.

## D. Crear

| Nuevo issue | Etiquetas | Fase | Horas oficiales | Decisión |
|---|---|---|---:|---|
| Ficha mínima de cliente, historial y fusión por teléfono | desarrollo | 4 Cotizador | 10 | D-013 |
| Imagen de referencia en cotización y pedido | desarrollo | 4 Cotizador | 4 | D-022 |
| Folio de pedido y comprobante compartible | desarrollo | 5 Nota al cliente | 8 | D-016 |
| Pedidos de canal externo | desarrollo | 6 Pedidos | 4 | D-017 |
| Reglas operativas configurables y avisos | desarrollo | 6 Pedidos | 6 | D-018 |
| Avisos locales y resumen diario de la agenda | desarrollo | 6 Pedidos | 8 | D-015 |
| Retención, anonimización y borrado de datos personales | calidad | 7 Calidad y despliegue | 6 | D-019 |
| Posibilidad condicionada: enlace público de seguimiento del pedido | trabajo-futuro | 9 Trabajo futuro | 0 | D-016 |

Cada issue nuevo nace con Historia Original y Enriquecida (alcance, criterios observables, dependencias y no objetivos), sin datos privados. Su estado inicial es **Pendiente**.

## E. Redistribución de horas oficiales (total: 500)

Lo nuevo suma 46 h. Salen de estas tareas:

| Tarea | Antes | Después | Motivo |
|---|---:|---:|---|
| #9 | 1 | 0 | Obsoleta (sección B) |
| #29 | 10 | 6 | Transcripciones y videos ya documentan el proceso |
| #30 | 22 | 14 | Personas y journey salen del material recolectado |
| #34 | 18 | 14 | Reutiliza las pantallas del prototipo alfa |
| #36 | 6 | 4 | Criterios derivados de las historias de usuario |
| #41 | 8 | 5 | Las fracciones son aritmética simple |
| #45 | 20 | 16 | Unidades y fracciones ya definidas |
| #46 | 20 | 12 | Ya no hay motor de reglas: referencias más precio humano |
| #53 | 15 | 12 | Comparte plantilla con el comprobante |
| #54 | 15 | 10 | Usa la función de compartir del sistema |
| #57 | 8 | 6 | Estados definidos en el material |
| #60 | 10 | 8 | Los avisos pasan a su propio issue |
| **Total liberado** | | **46** | |

Totales por fase después del cambio: 0 → 32 · 1 → 36 · 2 → 47 · 3 → 77 · 4 → 102 · 5 → 30 · 6 → 64 · 7 → 64 · 8 → 48 = **500**.

Es una redistribución de la estimación oficial, no un compromiso de esfuerzo real. Las horas reales se registran aparte (D-025).

## F. Fechas objetivo según el orden de dependencias (aprobada y ejecutada)

Muchas fechas objetivo estaban vencidas y las de las fases 3 a 6 ya no eran alcanzables en el orden change 1 → ADR → diseño → módulos. Ignacio aprobó esta sección junto con el resto, y las fechas se actualizaron así:

| Grupo | Nueva fecha objetivo |
|---|---|
| #21 (Form y acceso al Sheet) | 2026-10-02 |
| Trámite ITESZ pendiente (#11 a #14, #78) | 2026-10-09 |
| Confirmaciones con MACA (#24 a #27) | 2026-10-09 |
| #23 línea base | 2026-10-16 |
| #88 ADR | 2026-10-16 |
| #32 y #36 | 2026-10-23 |
| #34, #35 y #37 | 2026-10-30 |
| #40 y #41 | 2026-11-06 |
| #42 y #43 | 2026-11-13 |
| #45, #46, ficha de cliente e imagen de referencia | 2026-11-20 |
| #47 a #51 | 2026-11-27 |
| #53, #54, folio y comprobante | 2026-11-27 |
| #56 a #60, canal externo, reglas y avisos | 2026-12-04 |
| #62 a #66 y retención | 2026-12-11 |
| #68 a #70 | 2026-12-15 |
| #15, #16, #71 y #72 | 2026-12-18 (sin cambio) |

Esto no recorta alcance ni crea puntos de control. Solo hace que el Project refleje el orden real. D-024 sigue vigente: todas las promesas se mantienen y el riesgo de calendario está aceptado.

## Resultado de la ejecución (29 de septiembre de 2026)

- **Operaciones:** 158 con `gh`, todas correctas (B: 2 · C: 46 · D: 55 · E: 12 · F: 43).
- **Issues creados:** #91 ficha mínima de cliente · #92 imagen de referencia · #93 folio y comprobante · #94 pedidos de canal externo · #95 reglas operativas · #96 avisos locales · #97 retención y borrado · #98 enlace de seguimiento (condicionado).
- **Verificación:** tareas hoja 500 h y épicas 0 h. Historia Original preservada en 43 de 43 issues reutilizados. #9 quedó `CLOSED / NOT_PLANNED` y Archivado.
- **Pendiente para el cierre del change (sección A):** #22, #29 y #30.
- **Decisiones posteriores de Ignacio (29 de septiembre de 2026), fuera de la lista A–F:**
  - #91 a #97 recibieron el milestone de su fase: M5 para #91 a #93, M6 para #94 a #96 y M7 para #97. #98 queda sin milestone, como las demás posibilidades condicionadas.
  - La hora estimada de #18 se deja como está.
  - La aprobación y su resultado quedaron en un comentario de #90.

## G. Verificación posterior (tarea 5.4)

- `gh project item-list` confirma que las tareas hoja suman 500 y las épicas 0. La suma incluye todas las tareas hoja, cualquiera que sea su estado. Los issues cerrados como *not planned* por este change (#9) y las posibilidades condicionadas (#74, #75 y #98) valen 0. #18, cerrado como *not planned* en la conciliación de #79, conserva su hora estimada original. No estaba en la lista aprobada, e Ignacio decidió dejarla así.
- Todo issue reutilizado conserva su Historia Original.
- Cada cierre tiene su comentario con motivo o reemplazo.
- El resultado se registra en E-007.

## H. Ajustes derivados de D-027 (preguntas mínimas a MACA)

- **Estado:** **aprobada por Ignacio y ejecutada el 29 de septiembre de 2026** (tarea 6.3). Fueron 27 operaciones con `gh`, todas correctas, y la verificación posterior pasó completa. El resultado está en E-007 y en un comentario de #90.
- **Origen:** el 29 de septiembre de 2026, Ignacio decidió no enviar el Google Form ni pedir acceso al Sheet. También eligió la evidencia de entrega (D-028), los plazos propuestos (D-029) y la validación con cinco casos (D-030). La resolución de cada pregunta está en E-007, sección "Resolución de las preguntas sin MACA".
- **Horas:** una hora pasa de #21 a #24. Las tareas hoja siguen sumando 500 y la fase 1, 36.

### H1. Cerrar como *not planned*

| Issue | Comentario de cierre | Project |
|---|---|---|
| #21 Agendar la primera visita a MACA | Sustituido por D-027: no se envía el Google Form ni se pide acceso al Sheet. La visita ya la habían sustituido los videos (#22). Su hora pasa a #24. | Archivado, 0 h |

### H2. Cerrar como completados, resueltos sin MACA

Cada uno recibe un comentario con su resolución y el enlace a la tabla de E-007. Conservan sus horas porque el análisis ya se hizo en este change. La revisión con ellas ocurre en la prueba del prototipo (#35).

| Issue | Resolución (D-027) | Project |
|---|---|---|
| #25 Confirmar fórmulas de precio | ×2.6 vigente según la fórmula de su hoja en vivo y el libro. El ×2.5 de la pestaña copia no tiene impacto porque los factores son editables y se pueden mandar varias opciones. `CALCULO PRECIO` se trata como histórica. Sin redondeo. | Completado |
| #26 Fracciones, mano de obra, merma, envío y temporada | Fracciones y unidad de compra por material. Sin mano de obra ni merma, como su hoja. Adicionales con opción de factor. Envío cobrado por pedido. Precio de temporada opcional. Las dos usuarias pueden cambiar precios. | Completado |
| #27 Validar el flujo de pedidos | Flujo documentado con evidencia (E-007 H1, H5 y H6). Estados definidos. Turnos precargados. Resultado registrado al cancelar. No hay minuta porque no hubo reunión. | Completado |

### H3. Reescribir y desbloquear

Se conserva la Historia Original y se agrega una actualización a la Enriquecida.

| Issue | Cambio | Project |
|---|---|---|
| #24 | Título: "Armar cinco casos de validación con el libro exportado y las fichas". Actualización (D-030): dos cotizaciones reales del libro y tres armadas con fichas. El libro sirve de calculadora de referencia y los datos quedan fuera de Git. Se quita la etiqueta `maca`. | Bloqueado → Pendiente; 1 → 2 h; fecha 2026-10-09 → 2026-11-13 |
| #46 | Actualización: ya no espera respuestas de MACA (D-027). Los valores se resolvieron con evidencia y por diseño. | Bloqueado → Pendiente |
| #51 | Título: "Validar el motor con cinco casos: dos reales y tres de fichas". Actualización (D-030); depende de #24. Se quita la etiqueta `maca`. | Sin cambio |

### H4. Agregar una actualización a la Enriquecida

A #35 y #70 no se les dio este formato en la sección C: su texto actual pasa a Historia Original.

| Issue | Actualización | Project |
|---|---|---|
| #23 | Se mide en la misma sesión que la prueba del prototipo (#35): cotizan como siempre mientras Ignacio mide el tiempo, sin preguntas (D-027). | Fecha 2026-10-16 → 2026-10-30 |
| #35 | Además de las tareas con el prototipo: revisar lo precargado (estados, turnos, reglas y alcance) y medir la línea base de #23. Se registra qué supuestos se confirman o corrigen. | Sin cambio |
| #40 | Unidad de compra por material, adicionales con opción de factor y precio de temporada opcional (D-027). | Sin cambio |
| #57 | Estados definidos: pendiente de anticipo, confirmado, en producción, listo, entregado (envío o recolección) y cancelado. Al cancelar se registra el resultado. Evidencia de entrega según D-028. | Sin cambio |
| #58 | Evidencia de entrega (D-028). Envío cobrado por pedido con tabla de zonas opcional. Turnos precargados de sus publicaciones (D-027). | Sin cambio |
| #70 | Confirmar con MACA los plazos de retención propuestos (D-029) antes de cargar datos reales, y revisar los ajustes precargados. | Sin cambio |
| #95 | Los valores ya no dependen del Form: se precargan con sus publicaciones y se revisan en #35 (D-027). | Sin cambio |
| #97 | Plazos propuestos (D-029): 24 meses para clientes sin compras y 30 días después de la entrega para destinatarios. MACA los confirma en #70. Ya no depende del Form. | Sin cambio |

### H5. Registro

- Un comentario en #90 resume D-027 a D-030 y el resultado verificado de esta sección.
- La verificación posterior confirma: tareas hoja en 500 h y épicas en 0, Historia Original intacta en los issues editados, y los estados, fechas y etiquetas de esta lista.
- Antes de ejecutar se toma un snapshot privado de los issues afectados, para el rollback.

### H6. Correcciones tras la revisión adversarial de D-027

- **Estado:** aprobada por Ignacio y ejecutada el 29 de septiembre de 2026: 9 llamadas a la API, todas correctas y verificadas (E-007).
- **Origen:** la revisión adversarial del cambio de rumbo encontró 1 Major (MD1) y 8 Minors. Su resolución está en E-007, sección "Revisión adversarial del cambio de rumbo D-027". No cambian horas ni estados.

| Issue | Corrección | Hallazgo |
|---|---|---|
| #24 | Título: "Armar los casos de validación del cálculo con el video, el libro y las fichas". Nota nueva: la cotización del video, la cargada en el libro y tres armadas con fichas se validan al centavo, y la pestaña copia es un caso de diagnóstico. Si alguna cantidad del caso del video no se puede leer, se documenta y el caso se sustituye por otra ficha. | MD1 |
| #51 | Título: "Validar el motor con cinco casos y un caso de diagnóstico". Nota nueva: criterio al centavo en los cinco casos; el precio cobrado solo se compara en el caso del video; en el caso de diagnóstico se documenta la diferencia. | MD1 |
| #35 | Nota nueva con todo lo que se revisa: supuestos de precio, estados, turnos y reglas, envío y cancelación, alcance con lo que no incluye, y acciones sin conexión (gate 2). La línea base usa el mismo protocolo que la medición posterior. | md1, Q1 |
| #57 | Nota nueva: los estados incluyen "listo (para recoger o en espera de envío)" y "en camino (solo envíos)", palabras de MACA en sus audios (F3). | md6 |
| #70 | Nota nueva: entregar por escrito la recomendación sobre el aviso de privacidad (D-019). La retención propuesta incluye a quien recibe. | md4, md7 |
| #97 | Nota nueva: la anonimización incluye el nombre y el parentesco de quien recibe (D-028, D-029). | md7 |
| #23 | Nota nueva: la medición posterior (#63, #66) repite el mismo protocolo, para que la comparación antes y después sea válida. | Q1 |
| #27 (Project) | Campo "Evidencia que produce": de "Minuta de requisitos de pedidos" a "Resolución sin MACA en E-007 (D-027)". | md3 |
| #90 | Comentario de corrección: son 17 de 20 preguntas, no 19; la frase sobre la confianza de MACA es de Ignacio; D-030 queda redefinida; y se registra el resultado de la revisión. | md2, MD1 |
