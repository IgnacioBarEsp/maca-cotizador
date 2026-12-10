# Línea base: repositorio y carpeta al 9 de diciembre de 2026

Fuente: el inventario del comentario 7571606534 de #217, tomado con `git worktree list`, `git for-each-ref`, `git stash list`, `gh pr list` y el listado de `Documents/Projects`.

| Elemento | Antes | Después |
|---|---|---|
| Worktrees | 31 | 3: el checkout principal; el de #208, porque su sesión sigue viva; y el de #214, hasta cerrar su PR |
| Ramas locales | 71 (64 fusionadas) | 5 |
| Ramas remotas | 57 más `main` | 4 de trabajo abierto (#208, #214, #62 y #97) y 2 de rescate |
| Stash | 1 | 0 (ahora es `rescate/stash-2026-12-09`) |
| Carpetas `maca-*` junto al repositorio | 22 | 0 |
| Privados del checkout principal | 20 968 archivos | 22 034 (se copiaron 1066 sin sobrescribir) |
| Checkout principal | En la rama fusionada de #195, con 8 archivos modificados y 31 sin seguimiento | En la rama de este change |

## Derivas registradas

1. **Espejos «editados a mano».** #218 dice que la rama de #195 tenía 8 líneas agregadas a mano en cada espejo. No fue así: la fuente `.project-os/instructions.md` tenía la sección «Research library» y `state.json` registraba la regeneración. Al regenerar desde `main` con `project-os sync`, los espejos salen idénticos al parche guardado en la cuarentena.
2. **`maca-tesis6`.** #217 decía que no era worktree, pero `git worktree list` sí lo listaba. Se retiró como los demás, después de copiar su evidencia privada del constructor.
3. **Ramas fusionadas por squash.** #121, #134 y #167 no aparecían como fusionadas.
   - La punta de #121 y la de #134 eran la cabeza de los PR #162 y #163.
   - El commit de #167 es el mismo cambio que `f2cf57b` en `main`.
   - Se borraron con `git branch -d`: la de #167 contra su rama de rescate y las otras dos contra `refs/pull/*/head`.
