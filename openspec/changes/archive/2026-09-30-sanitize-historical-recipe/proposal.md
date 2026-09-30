## Why

El README histórico anterior al bootstrap (`docs/residencia/history/README-pre-bootstrap.md`) está versionado desde el 17 de agosto de 2026 y contiene la receta completa de un modelo de MACA. Eso contradice D-007 y la regla de no versionar recetas completas. La revisión adversarial de #90 lo detectó, y un barrido privado de firmas de receta confirmó que es el único pasaje afectado entre los archivos rastreados.

Este change ejecuta el issue [#100](https://github.com/IgnacioBarEsp/maca-cotizador/issues/100).

## What Changes

- Sustituir en el README histórico el pasaje con las cantidades de la receta por una descripción genérica, con una nota visible de sanitización. El resto del texto histórico no cambia.
- Registrar la decisión **D-031, sanitización de archivos históricos versionados**:
  - los valores privados de MACA en un archivo histórico se sustituyen, con una nota;
  - la sustitución se registra en la historia;
  - el historial de Git no se reescribe.
- Actualizar `docs/residencia/04-history.md`: el README histórico se conserva, salvo el pasaje sanitizado.
- Agregar al requisito *Private source boundary* un escenario para archivos históricos versionados.
- Registrar la evidencia E-008, sin valores privados.

No hay código de producto, dependencias, proveedores, costos, licencias ni secretos. No se reescribe el historial de Git ni se hace force-push.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `residency-document-maintenance`: el requisito *Private source boundary* extiende la frontera a los archivos conservados como historia y agrega un escenario. Si uno de ellos contiene un valor privado de MACA, se sanitiza con nota y registro, sin reescribir el historial de Git.

## Impact

- **Documentación:**
  - `docs/residencia/history/README-pre-bootstrap.md`, `03-decisions.md` y `04-history.md`;
  - la evidencia E-008, el índice de evidencia y el índice de residencia;
  - por la deriva que dejó la integración de #90: las guías 00, 03, 04 y 05, `00-context-and-sources.md`, `05-backlog-and-hours.md` y el estado de E-007.
- **GitHub:** #100, que se cierra por PR con aprobación de Ignacio.
- **Riesgos:** reproducir los valores en otro artefacto, o alterar el sentido del documento histórico. Se mitigan con descripciones genéricas, el barrido privado y una revisión adversarial independiente.
- **Riesgo aceptado:** el historial de Git todavía guarda el texto anterior. El repositorio es privado y reescribir el historial sería desproporcionado. Antes de hacerlo público o de dar acceso a terceros, Ignacio decide si se sanea el historial o si se entrega una copia sin historial (D-031).
- **Rollback:** revertir las demás ediciones documentales del PR **sin deshacer la sustitución del pasaje**, porque revertirla restauraría la receta (D-007, D-031). Si la redacción genérica o la nota tuvieran un problema, se corrigen en un change nuevo.
