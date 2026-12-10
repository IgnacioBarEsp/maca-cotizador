Originating issue: #217.

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Inventario de worktrees, ramas, stash, PR y carpetas. Evidencia: comentario 7571606534 de #217.
- [x] 1.2 Gate de propuesta. Evidencia: `npm run sdd:ready:propose -- --issue 217`, 13 PASS y 0 FAIL (9 dic 2026).

## 2. Rescate

- [x] 2.1 Privados de cada worktree copiados sin sobrescribir al checkout principal. Evidencia: el conteo subió de 20 968 a 22 034 archivos, con 0 distintos.
- [x] 2.2 El stash pasó a una rama subida. Evidencia: `rescate/stash-2026-12-09` (`8f6c6e8`), idéntica al stash en `product/app`; `git stash list` está vacío.
- [x] 2.3 El commit sin subir de #167 está en una rama de rescate. Evidencia: `rescate/issue-167-list-title-filters`; el mismo cambio está en `main` como `f2cf57b`.
- [x] 2.4 La regla «Research library» se versionó con sus espejos regenerados. Evidencia: `project-os sync` y `sync --check` IN_SYNC; los espejos son idénticos al parche guardado en la cuarentena.

## 3. Retiro y orden

- [x] 3.1 Worktrees fusionados fuera, y los dudosos en la cuarentena. Evidencia: `git worktree list` pasó de 31 a 3.
- [x] 3.2 Ramas locales borradas con `-d` y ramas remotas fusionadas borradas. Evidencia: 68 locales y 52 remotas borradas; quedan 4 remotas de trabajo y 2 de rescate (tabla de la línea base).
- [x] 3.3 Raíz en orden. Evidencia: `.gitignore` cubre las copias de Codex y `.codex/hooks.json`; el README nombra los dueños de la raíz; `capturas/` pasó a `landing/capturas/` y `.worktrees/` está vacío y fuera.
- [x] 3.4 Índice privado. Evidencia: `docs/residencia/private/LEEME.md`, ignorado por Git.

## 4. Cierre

- [x] 4.1 Validaciones locales. Evidencia: `readiness.json`.
- [x] 4.2 Revisión adversarial independiente sin Blockers ni Majors abiertos. Evidencia: 0 B y 2 M corregidos (`readiness.json`, adversarial-review).

El PR, la CI, la fusión y el comentario final con lo rescatado, lo fusionado, lo cerrado y la cuarentena se registran en #217 después del archivo.
