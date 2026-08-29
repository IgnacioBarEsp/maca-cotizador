# Brownfield baseline — guías vivas de Residencia

## 1. Estado actual

El repositorio tiene ocho documentos canónicos de residencia y cuatro evidencias. Seis guías de consulta siguen en el Desktop con estado del 24 de agosto y no participan en el gate SDD.

## 2. Superficie tocada

- `docs/residencia/` para guías, índices, política, historia, decisiones y E-005.
- `scripts/` y `package.json` para validación pre-archive sin dependencias.
- Change OpenSpec de #83.

## 3. Comportamiento actual

`sdd:ready:archive` comprueba readiness, evidencia y revisión adversarial, pero no puede probar que las vistas de orientación fueron revisadas. Los documentos del Desktop contienen alcance, horas y dirección técnica superados.

## 4. Comportamiento objetivo

Seis guías versionadas resumen el estado vigente y cada change activo presenta una revisión estructurada que se valida antes de ejecutar el gate oficial.

## 5. Compatibilidad y legado

Los archivos del Desktop no se modifican ni eliminan. Se describen como antecedentes y su contenido vigente se migra por significado, no mediante copia literal.

## 6. Owner y fuentes

Owner: Ignacio Barboza Espinoza. Fuentes: issue #83, `docs/residencia`, archivos históricos 00–05 y `openspec/specs/residency-source-of-truth/spec.md`.

## 7. Evidencia prevista

Pruebas Node positivas/negativas, OpenSpec estricto, verificación de links, Project OS, doctor, E-005 y revisión adversarial.

## 8. Exclusiones

No datos privados, cambios de producto, nuevas horas, proveedor, arquitectura, edición destructiva de historia ni dependencia adicional.
