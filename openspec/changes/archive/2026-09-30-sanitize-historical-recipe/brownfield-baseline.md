# Brownfield baseline — sanitización de la receta del README histórico

## 1. Estado actual

- [`docs/residencia/history/README-pre-bootstrap.md`](../../../../docs/residencia/history/README-pre-bootstrap.md) es el README original anterior al bootstrap, versionado desde el 17 de agosto de 2026. Dos de sus líneas describen la receta de un modelo de MACA con sus cantidades.
- [`04-history.md`](../../../../docs/residencia/04-history.md) presenta ese README como antecedente que se conserva.
- D-007 y la regla de archivos originales de [`00-context-and-sources.md`](../../../../docs/residencia/00-context-and-sources.md) prohíben versionar recetas completas.
- [`03-decisions.md`](../../../../docs/residencia/03-decisions.md) llega hasta D-030. No existe una regla para sanitizar archivos históricos.
- El requisito *Private source boundary* no menciona los archivos conservados como historia.

## 2. Superficie tocada

- `openspec/changes/sanitize-historical-recipe/`: artefactos, readiness, revisión de guías y deuda.
- `docs/residencia/history/README-pre-bootstrap.md`, `03-decisions.md` y `04-history.md`.
- `docs/residencia/evidence/E-008-...`, el índice de evidencia y el índice de residencia.
- Por la deriva que dejó la integración de #90: las guías 00, 03, 04 y 05, `00-context-and-sources.md`, `05-backlog-and-hours.md` y el estado de E-007.
- La spec principal `residency-document-maintenance`, al archivar.
- #100 y su item del Project, mediante el PR y con aprobación.

## 3. Comportamiento actual

- Un archivo rastreado contiene la receta completa de un modelo.
- No hay procedimiento para sanitizar un archivo histórico sin perder su trazabilidad.

## 4. Comportamiento objetivo

- Ningún archivo rastreado contiene recetas de MACA; el barrido privado da 0 coincidencias.
- El README histórico muestra una descripción genérica y una nota de sanitización, y el resto de su texto no cambia.
- D-031 define el procedimiento, y `04-history.md` registra la sustitución sin valores.

## 5. Fuera de alcance

- Reescribir el historial de Git o hacer force-push.
- Otros contenidos del README histórico.
- Versionar el barrido de firmas, porque se deriva de fuentes privadas.
