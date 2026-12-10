Originating issue: [#217](https://github.com/IgnacioBarEsp/maca-cotizador/issues/217).

Dependencias: ninguna. Los issues #216, #218 y #219 parten del `main` que deja este change.

## Why

Al 9 de diciembre de 2026 había trabajo repartido fuera de `main`:

- 31 worktrees, 71 ramas locales, 56 ramas remotas más `main` y 1 stash;
- 22 carpetas `maca-*` junto al repositorio;
- un checkout principal parado en una rama ya fusionada, con la regla «Research library» sin commit y 31 entradas sin seguimiento.

Un agente nuevo no sabía qué era vigente, y los archivos privados de algunos worktrees solo existían ahí.

## What Changes

- La regla «Research library» de `.project-os/instructions.md` entra al repositorio con sus espejos regenerados por `project-os sync`. Estaba sin commit en el checkout principal.
- `.gitignore` ignora `/.codex/hooks.json` (hooks locales de Codex, como `.claude/settings.local.json`) y las copias de las skills de OpenSpec que Codex genera en `.agents/skills/` a partir de `.claude/skills/` y `.claude/commands/opsx/`.
- La tabla «Estructura de la carpeta MACA» del README nombra el dueño de `spikes/`, `scripts/`, las carpetas de los arneses y `onboarding-answers.json`. Dice dónde viven los worktrees de los agentes y cómo se crea y se quita un checkout corto para compilar el APK.
- Requisito nuevo en `residency-source-of-truth`: cada entrada de la carpeta tiene dueño y nada sin seguimiento queda fuera de `.gitignore`.

Fuera de Git, y registrado en #217:

- el rescate (`rescate/stash-2026-12-09` y `rescate/issue-167-list-title-filters`);
- la copia sin sobrescribir de los privados de cada worktree;
- el retiro de worktrees y ramas fusionadas;
- la cuarentena en `Documents/Projects/_MACA-cuarentena-2026-12-09/`.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `residency-source-of-truth`: la carpeta del proyecto queda sin entradas sin dueño.

## Impact

- **Archivos:** `.project-os/instructions.md` y sus espejos generados, `.project-constructor/state.json`, `.gitignore`, `README.md` y `docs/residencia/04-history.md`.
- **Riesgos:**
  - ignorar algo que sí debía versionarse; por eso las reglas nuevas nombran rutas exactas;
  - que un espejo se edite a mano; por eso se regeneran con `project-os sync`.
- **Rollback:** revertir el PR. Lo retirado fuera de Git sigue en `origin`, en las ramas `rescate/*` o en la cuarentena.
- **No objetivos:**
  - terminar #62 o #208;
  - reescribir historia;
  - tocar carpetas de otros proyectos;
  - borrar la cuarentena;
  - decidir el destino final de las skills (#218).
