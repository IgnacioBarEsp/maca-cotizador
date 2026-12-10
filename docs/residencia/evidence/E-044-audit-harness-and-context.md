# E-044: un arnés que dice la verdad

Issue: [#218](https://github.com/IgnacioBarEsp/maca-cotizador/issues/218). Change: `audit-harness-and-context`. Fecha: 10 de diciembre de 2026.

## Qué cambió

Un agente que empezaba a trabajar en MACA cargaba instrucciones con seis afirmaciones que el repositorio contradecía. Además, tomaba su contexto de arranque de dos issues largos. Ahora lee instrucciones más cortas y una sola entrada. El [mapa de contexto](../../engineering/MAPA_DE_CONTEXTO.md) dice qué carga, quién es el dueño de cada fuente y qué gana ante un choque.

| Fuente | Antes | Después |
|---|---|---|
| `.project-os/instructions.md` | 108 líneas | 76 líneas |
| `AGENTS.md` | 316 líneas | 284 |
| `CLAUDE.md` | 260 líneas | 228 |
| `OPENCODE.md` y `.opencode/project-os.md` | 293 líneas cada uno | 261 |
| `.github/copilot-instructions.md` | 258 líneas | 226 |
| `.cursor/rules/project-os.mdc` | 263 líneas | 231 |
| Skills `adversarial-review`, `evidence-capture`, `issue-enrichment` | «Estado: inactiva» | «Estado: activa» |
| Entrada de un chat nuevo | Los textos de #144 (11 400 caracteres) y #127 (37 200) | «Empieza aquí» al inicio de [`docs/residencia/README.md`](../README.md) |
| Guía `00 EMPIEZA AQUI.md` | Estado al 27 de noviembre; el deck como «verdad visual» | Un aviso arriba que apunta a «Empieza aquí» y a 08 |

Salen de las instrucciones:
- la secuencia de bootstrap de 7 pasos, porque las etapas cerraron con el ADR-001;
- los modos NORMAL y CAVEMAN, sin uso;
- la guía de modelado previa al ADR;
- «un change grande activo a la vez», sin mecanismo y con changes chicos conviviendo.

Entran a las instrucciones:
- la etapa real;
- perfiles contra superficies según D-042: «inactivo» nunca vuelve opcional la evidencia del change;
- el mapa de contexto;
- la regla de la carpeta privada, que ya tenía mecanismo en `check-residency-state.mjs` y no estaba escrita.

## Contradicciones

El mapa registra 10. Todas quedan resueltas en este change o en #216 y #217:
1. perfiles;
2. skills inactivas;
3. la «lista adversarial de AGENTS.md», que no existía;
4. etapas cerradas;
5. modos de trabajo;
6. guía de arquitectura;
7. espejos «a mano», que eran regenerados (#217);
8. diseño (#216);
9. entrada;
10. la guía 00.

Ninguna queda abierta, así que no hace falta un issue nuevo.

## Lo que se quedó y por qué

- La matriz de arneses (30 filas «no verificado») y la tabla de fuentes oficiales ocupan cerca de la mitad de cada espejo. Las genera el constructor desde `.project-os/harness-capabilities.json`.
- Los prompts de bootstrap y discovery y el `README.md` de `docs/engineering/` son archivos que gestiona el constructor. El mapa los marca como historia; el mapa se enlaza desde el `README.md` raíz.
- Los perfiles del constructor no se activan: `ui` pediría pruebas automáticas que el constructor instalado no verifica (D-042).
- Las pruebas de `check-residency-state.mjs` y de los hooks corren solo en local. Llevarlas a la CI es una mejora que no bloquea nada.

Estos límites son para reportarlos al constructor, no para corregirlos aquí.

## Fuera del repositorio

- La memoria de Claude Code pasó de 6 memorias de diseño a 1, que apunta a 08. Las 6 están en la cuarentena de #217 (`memoria-reemplazada-216/`).
- Las 9 skills ajenas (ngrok, túneles, webhooks y sandbox) y `skills-lock.json` ya estaban en la cuarentena desde #217.
- Las entradas `stop` del hook en `.claude/settings.local.json` y `.codex/hooks.json` son locales y ya no hacen nada desde #216. Quitarlas es decisión de Ignacio.

## Comentarios

- [#144](https://github.com/IgnacioBarEsp/maca-cotizador/issues/144#issuecomment-7572789290) y [#127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127#issuecomment-7572789758) apuntan a «Empieza aquí». Su texto queda como historia de arranque.

## Validaciones

| Comprobación | Resultado |
|---|---|
| `npm run project-os:sync:check` | IN_SYNC |
| `npm run project-os:doctor` | PASS 14, FAIL 0, WARN 2 (árbol en curso y deuda de GitHub) |
| `npm run openspec:validate` | Ver `readiness.json` |
