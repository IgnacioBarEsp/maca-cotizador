# Línea base: contexto del agente al 9 de diciembre de 2026

Fuente: el `main` con #217 (PR #221) y #216 fusionados, antes de este change.

| Fuente | Antes |
|---|---|
| `.project-os/instructions.md` | 108 líneas: secuencia de bootstrap de 7 pasos, modos NORMAL y CAVEMAN, guía de arquitectura previa al ADR |
| `AGENTS.md` y `CLAUDE.md` | 316 y 260 líneas, generadas; la matriz de 30 filas «no verificado» y la tabla de fuentes oficiales ocupan cerca de la mitad |
| `.project-os/skills.json` | Tres skills con `enabled: false`; la revisión remite a una «lista adversarial de AGENTS.md» que no existe |
| `.project-os/profiles.json` | Dos perfiles activos (documentation y harness-tooling); 30 changes archivados declaran la superficie `ui` |
| `docs/engineering/` | 16 documentos y 2 plantillas; todos, incluido su `README.md`, gestionados por el constructor |
| `docs/residencia/README.md` | Abre con «Lectura recomendada» de 16 entradas, actualizado al 27 de noviembre |
| `docs/residencia/guia/00 EMPIEZA AQUI.md` | Estado al 27 de noviembre; llama al deck y al prototipo alfa «verdad visual» (D-045), que #216 dejó en historia |
| Contexto de arranque | Issues #144 (11 400 caracteres) y #127 (37 200) |
| Memoria de Claude Code | 6 memorias de diseño con reglas copiadas |
| `.agents/skills/` | Las 9 de ngrok y `skills-lock.json` ya estaban en la cuarentena (#217); quedan las 10 copias de OpenSpec de Codex, ignoradas |

## Derivas registradas

1. **Las 8 líneas «a mano» de la rama de #195.** Eran regeneradas: la fuente tenía la sección y `state.json` la registraba. Se registró en #217.
2. **Los conteos del issue.** El issue decía 331 y 273 líneas para `AGENTS.md` y `CLAUDE.md`; después de #216 son menos. El antes y el después de este change se miden sobre `main`.
