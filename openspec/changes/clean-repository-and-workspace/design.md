## Contexto

La regla de oro de #217 es: primero se rescata y después se quita. No se usa `--force`, `-D`, `reset --hard` ni `clean`.

## Decisiones

1. **La regla «Research library» se regenera.** Se guardó el parche completo en la cuarentena y se descartaron los espejos. Después se aplicó solo el cambio de la fuente sobre `main` y se corrió `project-os sync`. Así ningún espejo queda editado a mano.
2. **Se ignoran las copias de skills de Codex, no se borran.** Codex las generó el 29 de septiembre a partir de `.claude/skills/` y `.claude/commands/opsx/`, que sí están versionadas. Ignorarlas deja a Codex funcionando y a `git status` limpio. #218 decide si se quedan.
3. **Las skills de ngrok y `skills-lock.json` van a la cuarentena.** Son de otro uso: el túnel de la landing. Ningún script del repositorio las lee.
4. **Los worktrees con cambios en archivos versionados se mueven completos a la cuarentena.** Son `m164qa`, `checkout-459884a` y `maca-166-on-181`. Así no hace falta descartar nada. Su contenido se comparó antes con `main`: solo `package.json` de `checkout-459884a` era único.
5. **Las carpetas restantes se borran.** `git worktree remove` falló por rutas largas a mitad del borrado. Lo que quedaba era contenido versionado y `node_modules`, y se borró con rutas `\?\`. La protección de rutas del sistema impidió borrar `C:\mqa-112`, así que se movió a la cuarentena.
6. **Dos worktrees se quedan.**
   - El de #208 tiene una sesión viva que espera a Ignacio.
   - El de #214 sale al cerrar el PR #215 en #216.
