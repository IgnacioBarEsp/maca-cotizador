## 1. Preparación y control del change

- [x] 1.1 Crear TLDR, baseline y readiness pendiente del change, y confirmar con `git status` que las únicas modificaciones previas (`.gitignore` y `.project-constructor/state.json`) pertenecen a este change.
- [x] 1.2 Registrar en el change la fuente privada aprobada (spec del 29 de septiembre) sin copiar su contenido, y el mapa de decisiones D-012 a D-026 del design.

## 2. Protección de fuentes privadas

- [x] 2.1 Extender `scripts/check-residency-state.mjs` con la comprobación basada en Git de las carpetas privadas designadas: ruta centinela ignorada y ningún archivo rastreado. Debe funcionar aunque la carpeta no exista.
- [x] 2.2 Agregar a `scripts/check-residency-state.test.mjs` los casos de regla presente (pasa), regla ausente (falla) y archivo rastreado (falla), y ejecutar `npm run residency:state:test` con resultado registrado.

## 3. Evidencia y decisiones

- [x] 3.1 Redactar `docs/residencia/evidence/E-007-maca-process-reconciliation.md`:
  - hallazgos sanitizados por tema, con clase de fuente, fecha y estado;
  - contradicciones pendientes;
  - preguntas del Google Form;
  - mapa D-012 a D-026;
  - espacio para las horas reales que proporcione Ignacio.
- [x] 3.2 Actualizar `docs/residencia/03-decisions.md` con D-012 a D-026 y marcar D-004 como sustituida sin borrar su texto; mover las decisiones pendientes que se resuelven.
- [x] 3.3 Actualizar el registro de promesas y los requisitos:
  - `docs/residencia/01-promise-registry.md`: promesas nuevas, posibilidades condicionadas y fuera de alcance;
  - `docs/residencia/02-requirements.md`: requisitos de producto derivados, sin seleccionar tecnología.
- [x] 3.4 Actualizar el resto de la documentación de residencia:
  - `00-context-and-sources.md`: ubicación de las fuentes privadas y corrección de la ruta de la laptop;
  - `04-history.md`;
  - `06-report-evidence-system.md`: bitácora privada con totales;
  - `07-technical-discovery.md`: insumos del ADR #88.
- [x] 3.5 Actualizar `docs/residencia/05-backlog-and-hours.md` con la redistribución de 46 horas oficiales (total 500, épicas en 0) y la siguiente ola de trabajo.

## 4. Entregables UX basados en evidencia

- [x] 4.1 Crear `docs/residencia/ux/README.md` con método, fuentes sanitizadas, reglas de privacidad, formato adaptado del curso de IHC y la decisión de diseño que respalda cada entregable.
- [x] 4.2 Crear las protopersonas:
  - primaria: rol compartido de Mayra y Stephanie, sin datos personales;
  - arquetipos de clientes: compradora con diseño de referencia, clientela que necesita certeza, cliente recurrente, remitente a distancia con destinatario;
  - la persona de tienda como actor que no usa el sistema.
- [x] 4.3 Crear los mapas de empatía: uno general y uno por arquetipo (dice, piensa, hace, siente) con citas de evidencia o supuestos marcados.
- [x] 4.4 Crear los journeys AS-IS de la usuaria primaria, de la compradora y del remitente a distancia, con fases, tareas, emociones, oportunidades y la decisión o requisito que atiende cada oportunidad.
- [x] 4.5 Crear las historias de usuario con criterios de aceptación, enlazadas a requisitos y decisiones, e incluir historias de clientes que se atienden mediante salidas compartidas.
- [x] 4.6 Enlazar `docs/residencia/ux/` desde `docs/residencia/README.md` (a dos saltos del README raíz) y verificar enlaces relativos.

## 5. Reestructura del backlog y del Project (gate humano)

- [x] 5.1 Versionar `openspec/changes/reconcile-maca-process-evidence/backlog-restructure.md` con la lista exacta: issues a reutilizar (texto Enriquecida propuesto), a cerrar (motivo y reemplazo) y a crear (fase y horas), y la tabla de redistribución de horas.
- [x] 5.2 Obtener la aprobación explícita de Ignacio a la lista exacta y registrar fecha y alcance de la aprobación en E-007.
- [x] 5.3 Ejecutar la lista aprobada con `gh`, preservando Historia Original, cerrando sin borrar y creando los issues nuevos en el Project #2 con sus campos.
- [x] 5.4 Verificar con `gh project item-list` que las tareas hoja suman 500 horas oficiales y las épicas 0, y registrar el resultado en E-007.

## 6. Validación con MACA (preguntas mínimas, D-027)

- [x] 6.1 Preparar el texto sanitizado del Google Form, con las preguntas y el resumen de alcance (qué entra y qué queda condicionado), y actualizar la guía `02 PREGUNTAS PARA MACA`.
- [x] 6.2 Por la decisión D-027, no enviar el Form. Resolver cada pregunta con evidencia o por diseño y registrar la tabla de resolución en E-007. Versionar D-027 a D-030. Conservar el borrador en `maca-form-draft.md` y reducir la guía 02 a lo que solo MACA puede decidir.
- [x] 6.3 Ejecutar en GitHub los ajustes derivados de D-027 (sección H de `backlog-restructure.md`) después de que Ignacio apruebe la lista exacta. Verificar que las tareas hoja siguen sumando 500 horas y registrar el resultado en E-007.
- [x] 6.4 Corregir los hallazgos de la revisión adversarial de D-027 (1 Major y 8 Minors) en la documentación. Ejecutar en GitHub la sección H6 después de que Ignacio apruebe la lista exacta, y registrar el resultado en E-007.

## 7. Guías, calidad y cierre

- [x] 7.1 Revisar las seis guías, actualizar las que cambian y crear `residency-state-review.json` con un resultado justificado por guía.
- [x] 7.2 Ejecutar las validaciones del perfil activo y registrar cada resultado; resolver todo `FAIL`:
  - `openspec:validate`;
  - `residency:state:test` y `residency:state:check`;
  - enlaces relativos y hallazgo a dos saltos;
  - `project-os:check`;
  - `project-os:doctor:json`;
  - idempotencia de una segunda ejecución.
- [x] 7.3 Ejecutar la búsqueda dirigida de datos privados sobre todos los archivos versionados del change (patrones de teléfono y montos, y la lista de nombres de las fuentes privadas) con resultado 0 coincidencias.
- [x] 7.4 Realizar la revisión adversarial independiente (contexto limpio; si no está disponible, el checklist de AGENTS.md declarado), resolver Blockers y Majors y crear `debt-assessment.json`.
- [x] 7.5 Completar `readiness.json`, pasar `npm run sdd:ready:archive -- --change reconcile-maca-process-evidence --run-local` sin `FAIL` y archivar con el OpenSpec local.

## 8. Cierre del repositorio

Después del archivo y con aprobación de Ignacio:
- crear commits por rutas explícitas;
- abrir el PR, confirmar el CI y hacer el merge;
- cerrar #90, cerrar como completados #22, #29 y #30, y actualizar el Project.

Estas acciones quedan fuera del gate pre-archive porque su evidencia remota todavía no existe al archivar; el change anterior lo resolvió igual.
