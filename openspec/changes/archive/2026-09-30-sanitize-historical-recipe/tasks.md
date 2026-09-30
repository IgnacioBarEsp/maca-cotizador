## 1. Preparación

- [x] 1.1 Crear `TLDR.md`, `brownfield-baseline.md` acotado y `readiness.json` del change.

## 2. Sanitización

- [x] 2.1 Sustituir en el README histórico el pasaje con las cantidades de la receta por una descripción genérica y una nota visible de sanitización, sin cambiar el resto del texto.
- [x] 2.2 Registrar D-031 en `03-decisions.md` y la sustitución en `04-history.md`, sin reproducir los valores.
- [x] 2.3 Crear la evidencia E-008, sin valores, y enlazarla desde el índice de evidencia.

## 3. Calidad y archivo

- [x] 3.1 Ejecutar el barrido privado de firmas de receta sobre los archivos rastreados (0 coincidencias) y la búsqueda de datos privados por patrones.
- [x] 3.2 Ejecutar las validaciones del perfil `documentation` y registrar sus resultados: `openspec:validate`, `residency:state:test` y `residency:state:check`, enlaces relativos y dos saltos, `project-os:check` y sync.
- [x] 3.3 Revisar las seis guías y crear `residency-state-review.json` con un resultado justificado por guía.
- [x] 3.4 Realizar la revisión adversarial independiente, resolver Blockers y Majors y crear `debt-assessment.json`.
- [x] 3.5 Completar `readiness.json`, pasar `npm run sdd:ready:archive -- --change sanitize-historical-recipe --run-local` sin `FAIL` y archivar con el OpenSpec local.

## 4. Cierre del repositorio

Después del archivo y con aprobación de Ignacio:
- crear commits por rutas explícitas;
- abrir el PR, confirmar el CI y hacer el merge;
- cerrar #100 y actualizar el Project.

Estas acciones quedan fuera del gate pre-archive porque su evidencia remota todavía no existe al archivar.
