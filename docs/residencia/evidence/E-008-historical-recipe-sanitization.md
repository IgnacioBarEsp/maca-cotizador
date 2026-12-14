# E-008 — Sanitización de la receta del README histórico

- **Estado:** archivado en `openspec/changes/archive/2026-09-30-sanitize-historical-recipe/`, con el gate de archivo en 15 PASS y 0 FAIL. Falta integrarlo por PR.
- **Fecha:** 30 de septiembre de 2026.
- **Issue / Project:** [#100](https://github.com/IgnacioBarEsp/maca-cotizador/issues/100) / [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
- **Cambio OpenSpec:** `sanitize-historical-recipe`, que actualizó la spec principal `residency-document-maintenance`.
- **Objetivo:** quitar de un archivo histórico versionado la receta completa de un modelo de MACA (D-007), sin reescribir el historial de Git (D-031).
- **Datos privados:** esta nota no reproduce la receta, el nombre del modelo ni sus cantidades.

## Hallazgo

- **Origen:** la revisión adversarial independiente de #90, el 29 de septiembre de 2026.
- **Archivo:** [`history/README-pre-bootstrap.md`](../history/README-pre-bootstrap.md), sección "La solución".
- **Contenido:** un ejemplo con la receta de un modelo. Sus cantidades coinciden en valor y en orden con la transcripción privada de los audios recibidos el 10 de agosto de 2026 (fuente F11 de [E-007](E-007-maca-process-reconciliation.md)). El modelo no tiene ficha técnica.
- **Clasificación:** información comercial confidencial, no datos personales.
- **Antigüedad:** versionado desde el 17 de agosto de 2026, primero en la raíz y después en `history/`. Los identificadores de esos commits no se citan, para no dejar el texto anterior a un clic (D-031).

## Cambio

- Se sustituyó el paréntesis del ejemplo por una descripción genérica y se agregó una nota visible de sanitización. El resto del documento no cambió: el diff tiene 4 líneas agregadas y 2 eliminadas.
- [D-031](../03-decisions.md#sanitización-de-archivos-históricos-30-de-septiembre-de-2026) define el procedimiento, y [04-history](../04-history.md) registra la sustitución.
- El requisito *Private source boundary* extiende la frontera a los archivos conservados como historia y agrega su escenario.

## Verificación

- **Barrido privado de firmas de receta.**
  - Método: compara cada ventana de tres líneas de los archivos del repositorio, rastreados y nuevos, con los pares cantidad-material de las 22 fichas técnicas y de la receta del audio recibido el 10 de agosto. Reporta una ventana cuando comparte al menos dos pares con una misma receta.
  - Controles: tiene un control positivo y uno negativo, y los dos pasan.
  - Antes: 3 ventanas en 244 archivos rastreados, todas en el pasaje sanitizado.
  - Después: 0 coincidencias.
  - Ubicación: el barrido vive fuera del repositorio, porque sus firmas se derivan de fuentes privadas.
- **Búsqueda de datos privados por patrones** (nombres de las fuentes, términos de salud, teléfonos, montos, correos y códigos postales): 0 coincidencias.

## Validaciones (30 de septiembre de 2026)

| Validación | Comando | Resultado |
|---|---|---|
| OpenSpec estricto | `npm run openspec:validate` | PASS: 7 passed, 0 failed |
| Pruebas del validador de residencia | `npm run residency:state:test` | PASS: 16/16 |
| Revisión de guías y fuentes privadas | `npm run residency:state:check` | PASS `residency-state-review` y PASS `private-sources` |
| Constructor: sync, OPSX y deuda | `npm run project-os:check` | `IN_SYNC`; deuda PASS |
| Doctor | `npm run project-os:doctor:json` | 14 PASS, 0 FAIL, 13 SKIP (perfiles inactivos) y 2 WARN esperados: árbol de trabajo con el change en curso, y el doctor no sincroniza GitHub |
| Enlaces relativos y dos saltos | Comprobador Markdown de solo lectura | 0 enlaces rotos. El índice de residencia enlaza E-008 directamente |
| Barrido privado de firmas de receta | Script fuera del repositorio | 0 coincidencias en 264 archivos, rastreados y nuevos; controles positivo y negativo en OK |
| Búsqueda de datos privados por patrones | Script fuera del repositorio | 0 coincidencias en los archivos del change, en 53 issues y en #100 |

## Revisión adversarial independiente (30 de septiembre de 2026)

Un revisor independiente revisó el change en solo lectura. Hizo su propio barrido: pares cantidad-material de las 22 fichas y de la receta del audio, sobre 265 archivos rastreados y nuevos, más los 85 issues con sus comentarios, los PRs y los mensajes de commit. Encontró 0 coincidencias. También confirmó que el sentido histórico del README se conserva. El resultado fue **0 Blockers, 0 Majors, 4 Minors y 1 Question**:

| ID | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| m1 | Minor | El rollback "revertir el PR" restauraría la receta. | El rollback revierte las demás ediciones sin deshacer la sustitución; cualquier corrección de redacción va en un change nuevo. Quedó en el proposal, el design, `readiness.json` y D-031. |
| m2 | Minor | La guía 03 y `00-context` resumían de forma incompleta lo que se revisa en la prueba del prototipo. Era deriva de #90. | Las dos listas se alinearon con la guía 02 y E-007: supuestos de precio, estados, turnos y reglas, envío y cancelación, alcance con lo que no incluye, y acciones sin conexión. |
| m3 | Minor | El riesgo aceptado dependía de que el repositorio fuera privado, sin un disparador. | D-031, la spec y esta evidencia agregan el disparador: antes de hacer público el repositorio o de dar acceso a terceros, Ignacio decide si se sanea el historial o si se entrega una copia sin historial. La frontera aplica al árbol vigente. |
| m4 | Minor | La superficie declarada omitía las ediciones hechas después del merge de #90. | Se listaron en el proposal y en el baseline. |
| Q1 | Question | Citar los identificadores de los commits dejaba el texto anterior a un clic. | Se quitaron de esta evidencia. En #100 se retiran al cerrar, con aprobación de Ignacio. |

La revisión queda **aprobada con 0 Blockers y 0 Majors**.

## Riesgo aceptado

El texto anterior sigue en commits previos del historial de Git. No se reescribe: haría falta un force-push, que los permisos del proyecto prohíben, y el repositorio es privado.

**Disparador:** antes de hacer público el repositorio o de dar acceso a terceros, Ignacio decide si se sanea el historial o si se entrega una copia sin historial (D-031). El rollback de este change no restaura el pasaje sustituido.

## Límites

- Esta evidencia no reproduce el valor sustituido.
- El barrido detecta recetas escritas como pares cantidad-material. Una receta descrita de otra forma depende de la búsqueda por patrones y de la revisión adversarial.
