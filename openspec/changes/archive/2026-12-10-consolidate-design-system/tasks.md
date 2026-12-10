Originating issue: #216.

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Gate de propuesta. Evidencia: `npm run sdd:ready:propose -- --issue 216`, 13 PASS y 0 FAIL (9 dic 2026).
- [x] 1.2 #214 y el PR #215 cerrados sin fusionar (decisión 4). Evidencia: el PR #215 está cerrado; su worktree salió en #217.

## 2. El sistema

- [x] 2.1 08 reescrito: 104 líneas, 10 reglas y tabla de patrones con «Sí» y «No». Evidencia: E-043.
- [x] 2.2 Aviso de histórico en 07 y 09, y en `REGLAS.md` privado; `docs/residencia/ux/README.md` al día. Evidencia: la primera línea de cada archivo.
- [x] 2.3 «Design gate» en 5 líneas, `ui-design` en 3 instrucciones y la skill de revisión sin la prueba en frío; espejos regenerados. Evidencia: `project-os sync --check` IN_SYNC.

## 3. Herramientas

- [x] 3.1 Hook: `GATE` de 5 líneas, sin `onStop` ni bloqueo, aviso de edición sin prueba en frío y `DESIGN_WORDS` más estrecho y con acentos, sin archivo de estado. Evidencia: `npm run design:test`, 19 de 19.
- [x] 3.2 Gate de archivo: la tabla «Revisión visual» para los changes `ui` nuevos, leída celda por celda; los anteriores sin cambio y la fecha que falta como error. Evidencia: `npm run residency:state:test`, 32 de 32.

## 4. Spec y auditoría

- [x] 4.1 Delta de `product-experience`: tres requisitos citan 08 y quitan el papel y el panel crema dorado; un cuarto quita los botones llenos, las líneas de las filas de acción y los avisos dorados. Evidencia: `npm run openspec:validate`.
- [x] 4.2 Auditoría de `designContract.test.ts` sin cambiar pruebas ni pantallas. Evidencia: E-043, seis puntos.

## 5. Prueba y punteros

- [x] 5.1 Ronda 1 de la Agenda: tres estructuras capturadas a 360 × 800 y la tabla de las cuatro preguntas. Evidencia: E-043; prototipos en la carpeta privada.
- [x] 5.2 Comentarios en #144 y #127: 08 es la única fuente. Evidencia: comentarios 7572334022 (#144) y 7572334465 (#127).

## 6. Cierre

- [x] 6.1 Validaciones locales. Evidencia: `readiness.json`; openspec 20 de 20, sync IN_SYNC, debt PASS, design:test 19 de 19, residency:state:test 32 de 32 y 0 enlaces rotos.
- [x] 6.2 Revisión adversarial independiente, con las mitades de código y diseño, sin Blockers ni Majors abiertos. Evidencia: E-043, «Revisión adversarial»: 0 Blockers y 3 Majors, corregidos con los 9 minors.

El PR, la CI, la fusión y el cierre de #216 se registran en el issue después del archivo.
