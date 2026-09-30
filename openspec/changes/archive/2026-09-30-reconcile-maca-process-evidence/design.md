## Context

El bounded context afectado es **gobierno y evidencia de la residencia**. Abarca documentación, decisiones, backlog, entregables de UX y la validación documental. No toca ningún contexto de producto, porque todavía no existe código de producto. El owner es Ignacio Barboza Espinoza.

El contrato de este contexto tiene cuatro partes:
- convertir material privado de MACA en hallazgos sanitizados y decisiones numeradas;
- mantener una sola lectura del alcance: promesa, condicionado o fuera de alcance;
- conservar 500 horas oficiales en tareas hoja;
- no ejecutar mutaciones remotas sin aprobación.

**Estado actual**
- La visión versionada (D-001 a D-011, promesas, requisitos, backlog y discovery) es de finales de agosto.
- Entre el 1 y el 28 de septiembre de 2026 llegó material nuevo: videos y audios del proceso, capturas de políticas de Instagram, la hoja de un pedido de plataforma, y las transcripciones e interpretación de Ignacio. Vive en `docs/Residencia documentos tal cual/`, ignorada por Git en local.
- El 29 de septiembre una entrevista estructurada, con red team, dejó un spec privado aprobado en `docs/residencia/private/` (también ignorado) con 33 decisiones.
- El issue #90 pasó el gate de readiness (13/13) e incluye la ampliación de entregables UX de #30.

**Actores:**
- Ignacio aprueba, ejecuta las intervenciones manuales y aporta las horas reales.
- MACA no recibe cuestionarios (D-027). Revisa lo precargado en la prueba del prototipo (#35) y confirma los plazos de retención en la capacitación (#70); nada de eso bloquea el cierre.
- El asistente redacta, valida y ejecuta las mutaciones que Ignacio apruebe.

**Invariantes:**
1. Ningún dato personal, de salud, bancario ni precio por material entra a Git.
2. Las tareas hoja suman 500 horas oficiales y las épicas valen 0.
3. Todo cambio de alcance es una decisión numerada; las sustituidas se conservan como historia.
4. Promesa, condicionado y fuera de alcance son categorías explícitas y excluyentes.
5. Ninguna mutación en GitHub ocurre sin aprobación de la lista exacta.

## Goals / Non-Goals

**Goals:**

- Publicar la evidencia E-007 sanitizada del proceso real, la semántica de precios, las políticas y los hallazgos de la hoja de cálculo.
- Versionar las decisiones D-012 a D-030 y reflejarlas en promesas, requisitos, historia, discovery, backlog y las seis guías.
- Resolver sin MACA, con evidencia o por diseño, cada duda que no dependa de una decisión que solo ella puede tomar (D-027).
- Crear los entregables UX basados en evidencia (protopersonas, mapas de empatía, journeys e historias), incluyendo a los clientes de la florería.
- Proteger la carpeta privada dentro del repositorio con una regla de ignorado y una validación negativa probada.
- Reestructurar issues y Project conforme a una lista aprobada y verificar la suma de 500 horas.

**Non-Goals:**

- Seleccionar arquitectura, proveedor, identidad, backend o hosting, que corresponde al ADR #88.
- Escribir código de producto o activar perfiles técnicos (ui, auth-security, data-migration-sync, backend-api, infra-deploy).
- Cargar datos reales de MACA, versionar sus fuentes o redactar un aviso de privacidad legal.
- Integrarse con plataformas externas o automatizar fidelidad y créditos.
- Enviar cuestionarios a MACA o esperar respuestas suyas para cerrar el change.

## Decisions

### Dos niveles de documentación: spec privado completo y artefactos versionados sanitizados

El spec privado conserva montos de ejemplo y el detalle de la entrevista. Los artefactos versionados (E-007, decisiones y UX) usan solo conclusiones sanitizadas y citan la fuente privada por descripción y fecha.

Alternativas descartadas:
- **Versionar el spec completo:** viola D-007, porque contiene montos y referencias a clientes.
- **Mantener todo privado:** rompe la trazabilidad que exige el reporte final (D-008).

El costo es mantener dos textos coherentes. Se mitiga con un mapa explícito de decisiones.

### Mapa de decisiones del spec privado a decisiones versionadas

Solo las decisiones de alcance y comportamiento reciben número versionado. Las decisiones del proceso de la entrevista, como la ubicación del spec o la vista previa, quedan en el spec privado.

| Versionada | Contenido | Spec privado |
|---|---|---|
| D-012 | Precio con referencias por factores editables y precio final humano, con factor efectivo y motivo; validación que reproduce costo y referencias; snapshot con aviso de precios desactualizados; presupuesto por rango de referencias | D1, D2, D23, D28, D29 |
| D-013 | Ficha mínima de cliente (sustituye D-004), con límites, fusión por teléfono y descuento manual con motivo | D3, D4, D5 |
| D-014 | D-003 se mantiene, con auditoría de captura y fecha efectiva en pagos y entregas | D6, D30 |
| D-015 | Agenda Hoy/Mañana/Semana con avisos locales; la agenda es la fuente de verdad | D7, D22 |
| D-016 | Folio de dispositivo con consecutivo y comprobante compartible; enlace público condicionado | D8, D9, D24 |
| D-017 | Pedidos de canal externo capturados a mano; venta de mostrador en un paso | D10 |
| D-018 | Reglas operativas como avisos configurables con motivo | D11 |
| D-019 | Privacidad y retención: minimizar, anonimizar inactivos y borrar a petición; sin datos reales hasta que haya plazos; recomendación escrita del aviso | D12, D25 |
| D-020 | Seguridad del dispositivo: bloqueo, sesión con caducidad y revocación con borrado local | D26 |
| D-021 | Web sin conexión acotada, con aviso de pendientes y gate de desalojo | D21 |
| D-022 | Imagen de referencia interna, comprimida y limitada | D20, D30 |
| D-023 | Operación después de la residencia: cuentas y costos a nombre de MACA | D27 |
| D-024 | Calendario: se mantienen todas las promesas, el riesgo queda aceptado y no hay revisión formal (se registran ambas perspectivas) | D13, D14, D15 |
| D-025 | Gobierno del backlog y validación: reconciliación y luego ADR; issues reutilizados o cerrados sin borrar; Google Form; bitácora privada | D16–D19 |
| D-026 | Protección de fuentes privadas dentro del repositorio | D33 |

Alternativa descartada: numerar las 33 decisiones una por una. Fragmentaría el registro y mezclaría el proceso con el producto.

Durante el apply, Ignacio tomó cuatro decisiones más, que no vienen del spec privado sino de su respuesta directa del 29 de septiembre de 2026:

| Versionada | Contenido | Origen |
|---|---|---|
| D-027 | Preguntas mínimas: no se envía el Google Form ni se pide acceso al Sheet; cada duda se resuelve con evidencia o por diseño; sustituye la parte de D-025 sobre el Form | Pedido de Ignacio de no cargar a MACA con preguntas |
| D-028 | Evidencia de entrega: nombre, parentesco, fecha y hora, sin fotos ni firmas | Elección entre tres opciones |
| D-029 | Plazos de retención propuestos: 24 meses y 30 días, confirmados por MACA en la capacitación | Elección entre tres opciones |
| D-030 | Validación del cálculo con cinco casos al centavo (la cotización del video, la cargada en el libro y tres armadas con fichas) y un caso de diagnóstico (la pestaña copia). La definición se precisó por el hallazgo MD1 de la revisión adversarial | Elección entre dos opciones |

### E-007 como matriz de hallazgos y no como narración

E-007 organiza los hallazgos por tema: flujo AS-IS, precios, hoja de cálculo, recetas, pedidos, políticas y canales. Cada hallazgo indica su clase de fuente privada, su fecha y su estado: confirmado, contradictorio, pendiente de MACA o resuelto sin MACA. Además incluye el mapa D-012 a D-030 y la tabla de resolución de las preguntas sin MACA.

Alternativa descartada: una narración libre. Se lee mejor, pero oculta qué está confirmado y qué no.

### Entregables UX en Markdown con estructura académica adaptada

Viven en `docs/residencia/ux/` y siguen la estructura del curso de IHC:
- protopersona: cita, objetivos, historia y frustraciones;
- mapa de empatía: dice, piensa, hace y siente;
- journey: fases, tareas, emociones y oportunidades;
- historias: "Como… quiero… para…".

No se copian nombres, personajes ni contenido del ejemplo.

Se adaptan cuatro cosas:
1. La persona primaria representa el rol que comparten Mayra y Stephanie, sin edad, familia ni datos personales. La investigación no muestra diferencias relevantes entre ellas.
2. Los clientes son arquetipos de comportamiento, sin datos identificables.
3. Cada afirmación cita evidencia o se marca como supuesto.
4. Cada historia enlaza el requisito o la decisión que respalda.

Alternativas descartadas:
- **Diseñarlos en Canva o PDF:** son visualmente fieles al curso, pero no se pueden comparar ni revisar en PR. Se podrán exportar para el reporte después.
- **Personas ficticias con biografía inventada:** agregan ficción sin respaldo.

### Validación negativa de la carpeta privada en el validador existente

`scripts/check-residency-state.mjs` gana una comprobación basada en Git con dos condiciones:
- una ruta centinela dentro de cada carpeta privada designada debe resultar ignorada (`git check-ignore`);
- `git ls-files` no debe listar ningún archivo bajo ella.

Funciona aunque la carpeta no exista, como ocurre en CI o en otra computadora. La prueba crea un repositorio temporal para cubrir tres casos: regla presente y pasa; regla ausente y falla; archivo rastreado y falla.

Alternativas descartadas:
- **Un hook pre-commit:** no se versiona por defecto y se puede saltar.
- **Una comprobación solo en CI:** no protege el trabajo local.
- **Mover la carpeta fuera del repositorio:** Ignacio prefirió conservar la ubicación y resolverlo con el ignorado.

### Reestructura del backlog como plan versionado y aprobado

La lista exacta de issues a reutilizar, cerrar y crear, junto con la redistribución de horas, se guarda en `openspec/changes/reconcile-maca-process-evidence/backlog-restructure.md` antes de tocar GitHub. Ignacio la aprueba y después se ejecuta con `gh`. Una verificación posterior suma las horas del Project (tareas hoja = 500, épicas = 0) y el resultado se registra en E-007.

Alternativas descartadas:
- **Editar a mano en la interfaz:** propenso a errores y sin rastro.
- **Construir una herramienta nueva:** excesivo para una ejecución única.

### Preguntas mínimas: resolución con evidencia y por diseño (D-027)

Primero se preparó un Google Form con 20 preguntas cerradas y un resumen de alcance (tarea 6.1). Antes de enviarlo, Ignacio pidió resolver todo lo posible sin cargar a MACA, porque, según él, ellas confían en que él proponga lo óptimo. Cada pregunta se clasificó así:
- **Evidencia:** la respuesta ya está en sus fuentes. Por ejemplo, el factor ×2.6 aparece en la fórmula de la hoja en vivo y los estados, en el flujo del video.
- **Diseño:** la respuesta deja de importar si el valor es un ajuste editable precargado con sus publicaciones o una opción por artículo. Así pasa con los adicionales, la temporada, los turnos, las zonas y la cancelación.
- **Innecesaria:** la respuesta no cambia el sistema. Así pasa con el redondeo, porque el precio final lo escribe la usuaria, y con el volumen de la plataforma.
- **Solo MACA:** los plazos de retención, porque ella es la responsable de los datos. Se proponen valores (D-029) y los confirma en la capacitación.

Todo lo resuelto así es un supuesto reversible: se registra en E-007, se revisa con ellas en la prueba del prototipo (#35) y no se presenta como regla confirmada por MACA. El borrador del Form se conserva en `maca-form-draft.md` como antecedente.

Alternativas descartadas:
- **Enviar el Form de todos modos:** carga a MACA con 20 preguntas cuyas respuestas no cambian el diseño.
- **Mini-Form con 2 o 3 preguntas:** sigue siendo una carga y no desbloquea nada que el diseño no resuelva.
- **Pedir acceso de lectura al Sheet:** el libro exportado coincide fila por fila con la hoja en vivo del 31 de agosto. Además, la hoja no guarda historial y un lector no ve el historial de versiones.

## Risks / Trade-offs

- [Se filtra a la evidencia o a la UX un nombre, teléfono, dato de salud o precio] → Búsqueda dirigida con patrones y con la lista de nombres de las fuentes privadas antes del archivo; revisión adversarial independiente; rollback del archivo afectado.
- [Se interpretan mal los audios, porque el asistente no escucha audio] → Se usan las transcripciones de Ignacio, que cubren la duración completa y se contrastaron con fotogramas del video; las interpretaciones se marcan como tales y Ignacio revisa E-007.
- [Las personas estereotipan o inventan] → Cada afirmación cita evidencia o se marca como supuesto; los supuestos se validan en las pruebas de usabilidad (#35, #63).
- [El ADR #88 se aprueba antes de la prueba del prototipo (#35) donde se revisa el gate 2 de operación sin conexión] → El ADR toma el supuesto más exigente, con todas las acciones esenciales sin conexión (D-002). Así, la revisión solo puede relajarlo.
- [Un supuesto resuelto sin MACA resulta incorrecto] → Todos son ajustes editables o decisiones reversibles, registrados en E-007. Se revisan con ellas en la prueba del prototipo (#35), antes de construir los módulos, y se corrigen con un ajuste o con una decisión nueva.
- [La reestructura rompe la suma de 500 o pierde historia] → Plan versionado, aprobación previa, verificación automática de la suma y rollback desde el historial de ediciones de GitHub.
- [Se promete alcance nuevo como si estuviera terminado] → Las categorías promesa, condicionado y fuera de alcance son explícitas; E-007 y la historia distinguen decisión de implementación.
- [El riesgo de calendario aceptado se materializa] → Queda registrado en D-024 con ambas perspectivas. Por decisión de Ignacio no hay revisión formal.
- [El agente de revisión adversarial no está disponible] → Se reintenta con contexto limpio. Si falla, se aplica el checklist de AGENTS.md y el recurso usado queda declarado, como en #85.

## Migration Plan

1. Confirmar que `.gitignore` y `.project-constructor/state.json` pertenecen a este change y crear TLDR, baseline y readiness.
2. Implementar la validación de fuentes privadas y su prueba negativa. Verificar que `residency:state:test` pasa y que la prueba falla si se quita la regla.
3. Redactar E-007 y actualizar `docs/residencia/00` a `07` con las decisiones D-012 a D-030.
4. Crear `docs/residencia/ux/` y enlazarlo desde el índice de residencia.
5. Versionar `backlog-restructure.md`, obtener la aprobación de Ignacio, ejecutarlo en GitHub y verificar las horas.
6. Preparar el texto del Google Form. Por D-027 no se envía: cada pregunta se resuelve con evidencia o por diseño y queda en E-007. Los ajustes de issues que se derivan se ejecutan con aprobación de la lista exacta.
7. Revisar las guías, correr las validaciones, hacer la revisión adversarial, completar readiness y deuda, archivar, abrir el PR y cerrar #90, #22, #29 y #30.

**Rollback:**
- Revertir el PR, que es solo documentación, validación, `.gitignore` y `state.json`.
- Si ya se ejecutó la reestructura, restaurar desde el snapshot privado tomado antes de ejecutarla: cuerpos de issues, estados, horas y fechas objetivo, y reabrir los issues cerrados. El historial de ediciones de GitHub sirve de respaldo para los cuerpos. El restore se ensayó en dry-run y enumeró exactamente las operaciones ejecutadas (E-007).
- Retirar los issues nuevos cerrándolos como *not planned* con referencia al rollback.
- Para los ajustes de D-027 (sección H), restaurar desde su propio snapshot privado: reabrir #21, #25, #26 y #27, y restaurar cuerpos, títulos, etiquetas, estados, horas y fechas. El ensayo en dry-run enumeró exactamente lo ejecutado (E-007).
- Las fuentes privadas y el spec privado no se modifican.

## Open Questions

- Factores, pestañas auxiliares, zonas, turnos, reembolsos, volumen de la plataforma y dispositivo: **cerradas por D-027**. Se resolvieron con evidencia o por diseño y quedan en E-007.
- ¿MACA acepta los plazos de retención propuestos en D-029? Se confirma en la capacitación (#70) y es gate de D-019 antes de cargar datos reales.
- ¿`.project-os/debt/config.json` necesita `docs/plan-maestro.md` o es solo una etiqueta? Hay que verificarlo antes de corregir la ruta.
