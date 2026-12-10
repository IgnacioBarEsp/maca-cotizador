Originating issue: #218.

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Gate de propuesta. Evidencia: `npm run sdd:ready:propose -- --issue 218`, 13 PASS y 0 FAIL (9 dic 2026).

## 2. Mapa e instrucciones

- [x] 2.1 `docs/engineering/MAPA_DE_CONTEXTO.md`: fuentes con dueño, tamaño, uso y veredicto; contradicciones; reglas y mecanismos; specs contra código; límites del constructor. Evidencia: E-044.
- [x] 2.2 `.project-os/instructions.md` de 108 a 76 líneas, con la etapa, D-042, el mapa y la carpeta privada. Evidencia: `wc -l` y E-044.
- [x] 2.3 Las tres skills con `enabled: true`; la revisión remite a sus propias instrucciones. Evidencia: `.project-os/skills.json` y los espejos con «Estado: activa».
- [x] 2.4 Espejos regenerados. Evidencia: `npm run project-os:sync:check`, IN_SYNC; `AGENTS.md` de 316 a 284 líneas y `CLAUDE.md` de 260 a 228.
- [x] 2.5 `openspec/config.yaml` sin «No product code exists yet», sin modos y con la entrada por «Empieza aquí»; regla universal y skill de evidencia sin «el perfil activo». Evidencia: `npm run project-os:sync:check`, IN_SYNC.

## 3. Entrada

- [x] 3.1 «Empieza aquí» al inicio de `docs/residencia/README.md`, y el mapa enlazado desde el `README.md` raíz. Evidencia: los dos archivos.
- [x] 3.2 La guía `00 EMPIEZA AQUI.md` apunta a «Empieza aquí» y a 08. Evidencia: su línea de aviso y `residency-state-review.json`.
- [x] 3.3 Comentarios en #144 y #127 que apuntan a «Empieza aquí», la precisión sobre el prompt v2 de #127 y el título nuevo de #144. Evidencia: E-044.
- [x] 3.4 Aviso en la guía 03, línea de D-045 en la guía 05, aviso en `ux/05` y nota de sustitución en D-045. Evidencia: los archivos y `residency-state-review.json`.

## 4. Spec y evidencia

- [x] 4.1 Delta de `residency-source-of-truth` con dos requisitos y delta MODIFIED de `product-experience` con dos. Evidencia: `npm run openspec:validate`.
- [x] 4.2 E-044, la fila de la historia y la del índice de evidencias. Evidencia: los tres archivos.
- [x] 4.3 Issue #224 con los límites del constructor y las pruebas solo locales, en el tablero como Pendiente. Evidencia: el issue.

## 5. Cierre

- [x] 5.1 Validaciones locales. Evidencia: `readiness.json`; openspec 20 de 20, sync IN_SYNC, doctor sin FAIL, residency:state:test 32 de 32 y design:test 19 de 19.
- [x] 5.2 Revisión adversarial independiente, sin Blockers ni Majors abiertos. Evidencia: E-044, «Revisión adversarial»: 0 Blockers y 4 Majors, corregidos con los 12 minors.

El PR, la CI, la fusión y el cierre de #218 se registran en el issue después del archivo.
