Originating issue: [#103](https://github.com/IgnacioBarEsp/maca-cotizador/issues/103)

Cada tarea se marca solo cuando su evidencia existe. Las validaciones omitidas, canceladas o sin ejecutar no cuentan como éxito.

## 1. Preparación del change

- [x] 1.1 Enriquecer #103 sin tocar la Historia Original, con el plan aprobado y el bloque de readiness, y mover su item del Project a `En progreso`. El gate de propose dio 13 PASS y 0 FAIL el 4 de octubre de 2026 (registrado en E-010).
- [x] 1.2 Probar en copias aisladas la actualización, la secuencia con `engines` primero y el rollback completo de la transacción (E-010).
- [x] 1.3 Crear los artefactos del change: propuesta, diseño, delta de la spec, tareas, TLDR, línea base y readiness.

## 2. Actualización del constructor

- [x] 2.1 Alinear `engines` de `package.json` al rango del constructor 1.0.0: `^22.22.0 || ^24.18.0`.
- [x] 2.2 Instalar `create-project-engineering-os@1.0.0` con versión exacta.
- [x] 2.3 Guardar el plan de `project-os upgrade --check` y revisarlo: 14 creaciones, 16 actualizaciones, 0 conflictos y ningún archivo del proyecto fuera de lo esperado.
- [x] 2.4 Aplicar `project-os upgrade --apply` (transacción `29c5c0d8`). Después, el sync da IN_SYNC y un segundo `upgrade --check` no encuentra deriva.
- [x] 2.5 Confirmar que `.project-os/profiles.json` y `.project-constructor/config.json` no cambiaron.
- [x] 2.6 Migrar a la semilla 1.0.0 las celdas `pathRules` de Claude, Cursor y Copilot en `.project-os/harness-capabilities.json` y regenerar los espejos con `sync` (transacción `c9550355`).
- [x] 2.7 Agregar `product-surface-review` a `requiredEvidenceIds` de `.project-os/readiness-policy.json` (misma transacción).
- [x] 2.8 Corregir en `.project-os/instructions.md` el párrafo que decía que el repositorio estaba en bootstrap, y regenerar los espejos con `sync` (transacción `08fd5c72`).
- [x] 2.9 Agregar el workflow `supply-chain-signatures.yml`, con `npm ci --ignore-scripts`, `npm audit signatures` y la comparación del constructor instalado con su tarball publicado. Probarlo en una copia, incluida una alteración que debe detectar (E-010). Su ejecución en el CI del PR queda en el cierre del repositorio.
- [x] 2.10 Hacer que el validador de residencia exija la superficie `documentation` en el change activo (D-042). Tiene tres pruebas negativas nuevas (19 de 19) y un control de mutación: sin la comprobación, esas tres fallan.

## 3. Deudas que la actualización hace visibles

- [x] 3.1 Redactar el Purpose de las seis specs con texto sembrado. opsx-check queda sin FAIL.
- [x] 3.2 Regenerar el recibo de CI local ejecutando los seis pasos del workflow. El doctor queda en PASS sin FAIL.
- [x] 3.3 Corregir la fila mal formada de `04-history.md` y revisar la estructura de todas las tablas Markdown rastreadas.

## 4. Decisión, documentación y seguimiento

- [x] 4.1 Registrar D-042 en `03-decisions.md`, marcar D-038 como sustituida en parte y corregir la lista de D-041.
- [x] 4.2 Actualizar el ADR-001 (secciones 8 y 12) y el contexto de `openspec/config.yaml`.
- [x] 4.3 Actualizar el backlog, la historia y los índices de residencia y de evidencia.
- [x] 4.4 Redactar E-010 con las pruebas aisladas, las transacciones, los casos del gate, el archive de prueba, el rollback ensayado, las validaciones y la revisión.
- [x] 4.5 Revisar las seis guías y registrar el resultado en `residency-state-review.json`.
- [x] 4.6 Abrir [#104](https://github.com/IgnacioBarEsp/maca-cotizador/issues/104) para la activación global diferida y retitular #103 según su alcance real.

## 5. Calidad, revisión y gate de archivo

- [x] 5.1 Validar la documentación: OpenSpec estricto, `residency:state:check`, enlaces relativos, dos saltos, neutralidad y tablas Markdown.
- [x] 5.2 Validar el harness: sync check, opsx check, doctor JSON, debt check y segunda ejecución de bootstrap sin deriva.
- [x] 5.3 Probar el mecanismo de D-042 en una copia con changes ficticios: casos negativos y positivos del gate, incluida `product-surface-review`.
- [x] 5.4 Ensayar en una copia del árbol final el archive del change y el rollback de todas sus transacciones.
- [x] 5.5 Barrer datos privados y secretos en los archivos nuevos y modificados, en #103, en #104 y en los mensajes de commit.
- [x] 5.6 Hacer una revisión adversarial independiente, corregir sus Blockers y Majors y re-verificar. Hubo tres pasadas; la última dio 0 Blockers y 0 Majors, y su único Minor se corrigió (E-010).
- [x] 5.7 Capturar la deuda, completar el readiness y pasar `npm run sdd:ready:archive -- --change upgrade-constructor-profile-evidence --run-local` sin FAIL.

## Cierre del repositorio

Como en los changes anteriores, estos pasos quedan fuera de la lista de tareas:
1. archivar con la CLI local y comprobar que la spec `production-architecture-decision` conserva su Purpose;
2. commits por rutas explícitas, sin los archivos ajenos al change;
3. PR con `Closes #103`;
4. CI, incluido el workflow advisory del constructor con Node 22.22.0 y 24.x en Ubuntu, Windows y macOS;
5. merge y #103 en `Completado` en el Project.

Cada mutación remota se hace con la autorización de Ignacio.
