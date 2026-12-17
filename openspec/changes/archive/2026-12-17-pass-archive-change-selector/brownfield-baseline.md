# Línea base

En 3380e3d1 ya había 22 cambios activos. El script de npm aplica --change solamente al último comando. Se impide comprobar un cambio por nombre sin tocar el resto.

- `package.json`
- `scripts/check-residency-state.mjs`
- `openspec/specs/residency-document-maintenance/spec.md`

El script de residencia admite selector explícito y valida también fuentes privadas. El manifiesto raíz consta como project, seeded en .project-constructor/state.json. El constructor local es 1.0.0 y OpenSpec 1.6.0. La base falla incluso sin la nueva prueba de #434. La corrección conserva los dos validadores y los 22 expedientes.
