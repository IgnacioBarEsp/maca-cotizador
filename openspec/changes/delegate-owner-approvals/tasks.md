Originating issue: #227.

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Gate de propuesta. Evidencia: `npm run sdd:ready:propose -- --issue 227`, PASS.
- [x] 1.2 Inventario de las reglas que esperaban a Ignacio. Evidencia: `brownfield-baseline.md` y la búsqueda de E-046.

## 2. Diseño

- [x] 2.1 `docs/residencia/ux/11-galeria.md` y su fila en el índice de `ux/`. Evidencia: los archivos.
- [x] 2.2 08: «Gana la mejor variante», los pasos 3, 4 y 6 y las capturas de ejemplo; 120 líneas o menos. Evidencia: `wc -l`, 115.

## 3. Gate, arneses y permisos

- [x] 3.1 El gate de archivo acepta la delegación con número de galería. Evidencia: `npm run residency:state:test`, 33 de 33, con la prueba nueva.
- [x] 3.2 Instrucciones, regla `ui-design` y hook, con los espejos regenerados. Evidencia: `npm run project-os:sync:check`, IN_SYNC; `npm run design:test`, 19 de 19.
- [x] 3.3 `permissions.json`: `allow-delegated-delivery`. Evidencia: el archivo y `.codex/config.toml` regenerado.

## 4. Specs y registro

- [x] 4.1 Deltas de `product-experience` y `residency-source-of-truth`. Evidencia: `npm run openspec:validate`.
- [x] 4.2 El pendiente 1 de la landing, D-051, E-046, la fila de la historia y la del mapa de contexto. Evidencia: los archivos.

## 5. Cierre

- [x] 5.1 Validaciones locales. Evidencia: `readiness.json`.
- [x] 5.2 Revisión adversarial independiente, sin Blockers ni Majors abiertos. Evidencia: E-046, «Revisión adversarial».

El PR, la CI, la fusión y el cierre de #227 se registran en el issue después del archivo.
