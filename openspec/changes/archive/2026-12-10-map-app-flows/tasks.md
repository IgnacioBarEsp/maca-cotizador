Originating issue: #219.

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Gate de propuesta. Evidencia: `npm run sdd:ready:propose -- --issue 219`.
- [x] 1.2 Recorrido automatizado repetido sobre la exportación web de `main` (noche del 9 dic): 100 pasos, 0 errores y los mismos toques que en la mañana. Evidencia: E-045; capturas en la carpeta privada ignorada.

## 2. Mapa y contrato

- [x] 2.1 `docs/residencia/ux/10-flujos.md`: 19 flujos, sus pasos, toques, lo que viaja de un paso al siguiente, la salida y el estado final. Evidencia: el archivo.
- [x] 2.2 `product/app/src/flows/`: registro, contrato y prueba con tres casos negativos (pantalla sin flujo, paso roto y acción sin declarar). Evidencia: `npx vitest run src/flows`, 8 de 8, con registros sintéticos y una pantalla escrita como función flecha.
- [x] 2.3 Las 35 acciones que borran o mueven dinero, con su vuelta atrás; las 4 sin vuelta atrás nombran #141. Evidencia: el registro y `10-flujos.md`.

## 3. Auditoría y entrega

- [x] 3.1 La auditoría por flujo y los 5 flujos que más cuestan, con la recomendación. Evidencia: `10-flujos.md`.
- [x] 3.2 El comentario en #127 con los 5 flujos. Evidencia: [el comentario](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127#issuecomment-7573118009) y E-045.

## 4. Skill y 08

- [x] 4.1 La skill `flow-design` en `.project-os/skills.json`, con los espejos regenerados. Evidencia: `npm run project-os:sync:check`, IN_SYNC.
- [x] 4.2 Una línea en el paso 0 de 08; el archivo sigue en 120 líneas o menos. Evidencia: `wc -l`, 105.
- [x] 4.3 Filas nuevas en el mapa de contexto y en el índice de `ux/`, y «Empieza aquí» enlaza 10 Flujos. Evidencia: los archivos.

## 5. Cierre

- [x] 5.1 Validaciones locales y la suite de `product/app`. Evidencia: `readiness.json`; vitest 601 de 601, `node --test` 9 de 9 y `tsc` sin errores.
- [x] 5.2 Revisión adversarial independiente, sin Blockers ni Majors abiertos. Evidencia: E-045, «Revisión adversarial»: 0 Blockers y 2 Majors, corregidos con los 8 minors.
- [x] 5.3 Ensayo de rollback en una worktree temporal: el árbol revertido es igual a `main` y está IN_SYNC. Evidencia: E-045.

El PR, la CI, la fusión y el cierre de #219 se registran en el issue después del archivo.
