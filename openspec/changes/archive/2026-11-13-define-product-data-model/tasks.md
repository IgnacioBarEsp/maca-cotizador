Originating issue: [#32](https://github.com/IgnacioBarEsp/maca-cotizador/issues/32), que también resuelve [#36](https://github.com/IgnacioBarEsp/maca-cotizador/issues/36).

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Enriquecer #32 sin tocar la Historia Original, con el plan de cierre y el bloque de readiness; mover #32 y #36 a `En progreso`. Gate de propose: 13 PASS y 0 FAIL (13 de noviembre de 2026).
- [x] 1.2 Ajustar las fechas objetivo del Project al plan de cierre, con respaldo privado de las anteriores.

## 2. Diseño

- [x] 2.1 Redactar `10-data-model.md`: tipos, clases de sincronización, entidades, estados, retención y datos derivados.
- [x] 2.2 Redactar `11-acceptance-criteria.md` con criterios medibles por módulo y su trazabilidad.
- [x] 2.3 Registrar D-043 y D-044, y anotar D-039.

## 3. Documentación

- [x] 3.1 Actualizar el backlog, la historia, los índices y el contexto de OpenSpec.
- [x] 3.2 Revisar las seis guías y registrar el resultado en `residency-state-review.json`.

## 4. Calidad y cierre

- [x] 4.1 Comprobar la trazabilidad: cada requisito funcional y cada historia de usuario tiene al menos un criterio.
- [x] 4.2 Validar la documentación y el harness: OpenSpec estricto, `residency:state:check`, enlaces, tablas, sync, opsx y doctor.
- [x] 4.3 Barrer datos privados y secretos en los archivos del change y en #32.
- [x] 4.4 Hacer una revisión adversarial independiente y corregir sus Blockers y Majors.
- [x] 4.5 Capturar la deuda, completar el readiness y pasar `npm run sdd:ready:archive -- --change define-product-data-model --run-local` sin FAIL.

## Cierre del repositorio

Fuera de la lista de tareas: archivar, redactar el Purpose de las dos specs nuevas, commits por rutas explícitas, PR que cierre #32 y #36, CI y merge.
