# E-044: un arnés que dice la verdad

Issue: [#218](https://github.com/IgnacioBarEsp/maca-cotizador/issues/218). Change: `audit-harness-and-context`. Fecha: 9 de diciembre de 2026.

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
| Guías `00 EMPIEZA AQUI.md` y `03 PLAN DE ACCION.md` | Estado al 27 de noviembre; el deck como «verdad visual» | Un aviso arriba que apunta a «Empieza aquí» y a 08 |
| `openspec/config.yaml` | «No product code exists yet», modos NORMAL y CAVEMAN, «un change grande activo», entrada por AGENTS.md | Código en `product/`, entrada por «Empieza aquí» y el mapa, sin modos |
| Spec `product-experience` | «Visual ground truth» y las pantallas de pedidos comparan con el deck y la dirección B | Apuntan a 08 y a la «Revisión visual» (delta MODIFIED); D-045 dice que #216 la sustituye |
| Título de #144 | «(léeme primero)» | «(historia de arranque; la entrada es «Empieza aquí»)» |

Salen de las instrucciones:
- la secuencia de bootstrap de 7 pasos, porque las etapas cerraron con el ADR-001;
- los modos NORMAL y CAVEMAN, sin uso;
- la guía de modelado previa al ADR;
- «un change grande activo a la vez», sin mecanismo y con changes chicos conviviendo;
- la sección «Context engineering», que sigue en `TOOLS_POLICY.md`.

Entran a las instrucciones:
- la etapa real;
- perfiles contra superficies según D-042: «inactivo» nunca vuelve opcional la evidencia del change;
- el mapa de contexto;
- la regla de la carpeta privada, que ya tenía mecanismo en `check-residency-state.mjs` y no estaba escrita.

## Contradicciones

El mapa registra 12. Diez quedan resueltas en este change o en #216 y #217, y dos son límites del constructor que siguen en [#224](https://github.com/IgnacioBarEsp/maca-cotizador/issues/224):
1. perfiles;
2. skills inactivas;
3. la «lista adversarial de AGENTS.md», que no existía;
4. etapas cerradas;
5. modos de trabajo;
6. guía de arquitectura;
7. espejos «a mano», que eran regenerados (#217);
8. diseño (#216);
9. entrada;
10. la verdad visual: dos requisitos de la spec, D-045 y cuatro guías;
11. el contexto de OpenSpec;
12. las puertas de entrada que proponen `docs/engineering/README.md` y `CONTEXT_ENGINEERING.md` (#224).

## Lo que se quedó y por qué

- La matriz de arneses (30 filas «no verificado») y la tabla de fuentes oficiales ocupan cerca de la mitad de cada espejo. Las genera el constructor desde `.project-os/harness-capabilities.json`.
- Los prompts de bootstrap y discovery y el `README.md` de `docs/engineering/` son archivos que gestiona el constructor. El mapa los marca como historia; el mapa se enlaza desde el `README.md` raíz.
- Los perfiles del constructor no se activan: `ui` pediría pruebas automáticas que el constructor instalado no verifica (D-042).
- Las pruebas de `check-residency-state.mjs` y de los hooks corren solo en local.
- `codeIndexable` sigue en false, así que el doctor da SKIP en `code-intelligence`.

Todo esto queda en [#224](https://github.com/IgnacioBarEsp/maca-cotizador/issues/224).

## Fuera del repositorio

- La memoria de Claude Code pasó de 6 memorias de diseño a 1, que apunta a 08. Las 6 están en la cuarentena de #217 (`memoria-reemplazada-216/`). Un archivo sin entrada en el índice fue a `memoria-huerfana-218/`, y el estado ya no manda a #144.
- La worktree de alma v2 es anterior a #216 y su hook `stop` todavía bloquea. Se actualiza o se retira cuando esa sesión cierre.
- Las 9 skills ajenas (ngrok, túneles, webhooks y sandbox) y `skills-lock.json` ya estaban en la cuarentena desde #217.
- Las entradas `stop` del hook en `.claude/settings.local.json` y `.codex/hooks.json` son locales y ya no hacen nada desde #216. Quitarlas es decisión de Ignacio.

## Comentarios

- [#144](https://github.com/IgnacioBarEsp/maca-cotizador/issues/144#issuecomment-7572789290) y [#127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127#issuecomment-7572789758) apuntan a «Empieza aquí».
- [Una precisión en #127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127#issuecomment-7573037070): su prompt maestro v2 sigue siendo el plan del rediseño; lo que pasa a historia es el contexto de arranque.

## Validaciones

| Comprobación | Resultado |
|---|---|
| `npm run project-os:sync:check` | IN_SYNC |
| `npm run project-os:doctor` | PASS 14, FAIL 0, WARN 2 (árbol en curso y deuda de GitHub), SKIP 13 (7 perfiles inactivos, MCP sin servidores y `code-intelligence`) |
| `npm run openspec:validate` | 20 de 20 |
| `npm run residency:state:test` y `npm run design:test` | 32 de 32 y 19 de 19 |

## Revisión adversarial

Se hizo en un contexto limpio, sobre el commit `de850a8`. Encontró 0 Blockers, 4 Majors, 12 minors y 3 preguntas. Todo se corrigió en este change:

| Hallazgo | Corrección |
|---|---|
| M1 · `openspec/config.yaml` repetía lo que se quitó de las instrucciones | `context` corregido, fila en el mapa y contradicción 11 |
| M2 · La spec y D-045 seguían pidiendo el deck como verdad visual | Delta MODIFIED de «Visual ground truth» y de las pantallas de pedidos, nota en D-045 y avisos en las guías 03 y 05 y en `ux/05` |
| M3 · #127 pasaba a historia, pero su prompt v2 es el plan vigente | «Empieza aquí» separa el cuerpo de #144 del prompt v2 de #127, con una precisión publicada en #127 |
| M4 · El mapa daba al constructor archivos que son del proyecto | Dueño «proyecto, sembrado» para `path-rules`, `skills`, `mcp`, `permissions`, `profiles` y `harness-capabilities` |
| m1 a m12 | Aviso en la guía 03, contradicción 12, «Context engineering» declarada, la prueba en frío opcional en la sección 3, SKIP del doctor, #224, delta en dos requisitos acotados, «perfil activo» fuera de la regla universal y de la skill, datos del mapa, fechas al 9 de diciembre, la worktree de alma v2 anotada y la memoria sin #144 |
| Preguntas | #144 cambió de título; «Lectura recomendada» ahora se llama «Índice completo»; `product/app/src/flows/` es el trabajo de #219, sin seguimiento hasta su rama |
