## 1. Consolidar las guías vigentes

- [x] 1.1 Crear las seis guías versionadas con estado actual, propósito y fuentes canónicas explícitas.
- [x] 1.2 Enlazar las guías desde los índices y registrar la relación histórica con los documentos del Desktop.
- [x] 1.3 Actualizar decisiones, historia y sistema de evidencia con la política de mantenimiento documental.

## 2. Implementar el contrato pre-archive

- [x] 2.1 Implementar el validador Node del artefacto `residency-state-review.json` sin añadir dependencias.
- [x] 2.2 Añadir pruebas positivas y negativas para ausencia, rutas, estados, duplicados, justificaciones, fuentes y evidencia.
- [x] 2.3 Encadenar la revisión documental antes del archive readiness original y documentar su uso.
- [x] 2.4 Crear y validar el artefacto de revisión documental de este change.

## 3. Evidencia y cierre SDD

- [x] 3.1 Crear E-005 con deriva detectada, implementación, resultados, privacidad, horas reales pendientes y rollback.
- [x] 3.2 Ejecutar OpenSpec estricto, pruebas, enlaces, Project OS, doctor e idempotencia y registrar resultados reales.
- [x] 3.3 Realizar revisión adversarial; resolver todos los Blockers y Majors y completar readiness.
- [x] 3.4 Ejecutar `npm run sdd:ready:archive -- --change keep-residency-guides-current --run-local` sin FAIL y archivar con OpenSpec local.

## 4. Cierre del repositorio

Después del archivo, abrir PR, verificar CI, integrar, marcar #83 como completado y cerrarlo. Estas acciones quedan fuera del gate pre-archive porque su evidencia remota aún no existe antes del archivo.
