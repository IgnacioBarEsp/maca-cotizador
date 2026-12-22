# Mapa de contexto del agente

Issue [#218](https://github.com/IgnacioBarEsp/maca-cotizador/issues/218), 9 de diciembre de 2026. La tabla lista las fuentes que un agente carga al empezar una sesión o un artefacto SDD en MACA, y las que lo detienen. Para cada una da el dueño y el veredicto. La precedencia ante una contradicción es la de [SOURCES_OF_TRUTH.md](SOURCES_OF_TRUTH.md): el código y las pruebas que pasan describen el estado real, y las specs activas, el comportamiento esperado. Un change que agrega una fuente así agrega su fila.

Dueños:
- **constructor:** `project-os sync` lo genera o lo gestiona (`state.json`, `owner: constructor`); no se edita a mano;
- **proyecto, sembrado:** el constructor lo creó una vez y desde entonces es del proyecto (`owner: project`); se edita aquí, y `project-os sync` regenera sus espejos con el generador del constructor;
- **OpenSpec:** lo genera `npm run openspec:init` o `openspec:update`;
- **proyecto:** se edita en el repositorio;
- **local:** vive en una PC y Git lo ignora.

## 1. Fuentes y veredictos

| Fuente | Dueño | Tamaño | Cuándo se carga | Para qué | Veredicto |
|---|---|---|---|---|---|
| `.project-os/instructions.md` | proyecto, sembrado | 108 → 76 líneas | Fuente de los espejos | Reglas de trabajo | Se queda, más corta. Salen la secuencia de bootstrap, los modos NORMAL y CAVEMAN, la guía de arquitectura de antes del ADR, «un change grande activo a la vez» y la sección «Context engineering», que sigue en `TOOLS_POLICY.md` |
| `AGENTS.md`, `CLAUDE.md`, `OPENCODE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project-os.mdc`, `.opencode/project-os.md` | constructor | 258 a 316 líneas antes; 226 a 284 después | Al iniciar cada sesión del arnés | Espejo de las instrucciones, skills, permisos, perfiles y matriz | Se quedan. La matriz de 30 filas «no verificado» y las fuentes oficiales (unas 80 líneas) salen de `.project-os/harness-capabilities.json`, del proyecto, con el formato fijo del generador: límite anotado (sección 5) |
| `openspec/config.yaml` | proyecto | 50 líneas | OpenSpec lo inyecta en cada artefacto que genera | Contexto y reglas de los artefactos | Se corrige (contradicción 11) |
| `.project-os/path-rules.json` y sus reglas por ruta (`.claude/rules/`, `.cursor/rules/`, `.github/instructions/`) | proyecto, sembrado; los espejos son del constructor | 5 reglas | Al tocar un archivo que coincide | Reglas por tipo de archivo | Se quedan; `ui-design` ya bajó a 3 instrucciones en #216, y la regla universal deja de decir «el perfil activo» |
| `.project-os/skills.json` y `SKILL.md` de project-os | proyecto, sembrado; los espejos son del constructor | 4 skills | Cuando el arnés invoca la skill | Revisión adversarial, evidencia, enriquecimiento y, desde #219, diseño de flujos | Se activan: el proceso las usa en cada change (contradicción 2); `flow-design` entra activa con #219 |
| Skills y comandos de OpenSpec en `.claude/`, `.codex/`, `.cursor/`, `.github/` y `.opencode/` | OpenSpec | 5 skills por arnés; 5 comandos donde el arnés los admite (`.codex/` no tiene) | Al invocar `/opsx` | Proponer, aplicar, archivar y sincronizar | Se quedan: cada arnés lee su copia, generada por su dueño |
| `.agents/skills/openspec-*` y `source-command-opsx-*` (10) | local (Codex) | 10 carpetas | Codex | Copias que Codex generó el 29 de septiembre desde `.claude/` | Se quedan ignoradas (#217): las genera el arnés que las lee |
| Skills ajenas (9: ngrok, túneles, webhooks y sandbox) y `skills-lock.json` | local | — | — | Otro uso, sin relación con MACA | Fuera: en la cuarentena de #217 |
| `scripts/design/hooks.mjs`, registrado en `.claude/settings.local.json` y `.codex/hooks.json` | proyecto (registro local) | 2 modos | Al pedir algo visible y al editar un prototipo | Recordar el sistema de diseño | Se queda. Desde #216, el modo `stop` de `main` no hace nada. La worktree de alma v2 (`.claude/worktrees/interesting-kepler-95acd5`) es anterior a #216 y su `stop` todavía bloquea; se actualiza o se retira cuando esa sesión cierre |
| `.project-os/mcp.json` → `.mcp.json`, `.codex/config.toml`, `.cursor/mcp.json`, `opencode.json` | proyecto, sembrado; los espejos son del constructor | 0 servidores universales | Al iniciar el arnés | Servidores MCP del proyecto | Se queda; no hay servidores que quitar |
| `.project-os/permissions.json` | proyecto, sembrado | 79 líneas | Se copia a las instrucciones | Permitir, preguntar o negar acciones | Se queda |
| `.project-os/profiles.json` | proyecto, sembrado | 9 perfiles, 2 activos | Doctor y readiness | Validaciones automáticas por perfil | Se queda; las instrucciones aclaran perfiles contra superficies (contradicción 1) |
| `docs/engineering/` (16 documentos y 2 plantillas, 780 líneas) | constructor, salvo `ACTIVAR_DESPLIEGUE_Y_RELEASES.md`, `DESARROLLO.md` y este mapa, que son del proyecto | — | A demanda | Flujo SDD, gates, rollback, herramientas | Se quedan. Su `README.md` es del constructor, así que este mapa se enlaza desde el `README.md` raíz y desde «Empieza aquí». `PROMPT_00_BOOTSTRAP_ENTORNO.md`, `PROMPT_01_DISCOVERY_PROYECTO.md`, `PROMPT_ROUTER_INICIO.md` y `RUNBOOK_BOOTSTRAP.md` describen etapas cerradas: son historia, pero los gestiona el constructor y no se mueven (sección 5) |
| `docs/engineering/MAPA_DE_CONTEXTO.md` | proyecto | este archivo | A demanda | Mapa y registro de contradicciones | Nuevo |
| `docs/residencia/README.md` | proyecto | 111 líneas | Primero, en cada sesión | «Empieza aquí»: estado, fuentes y qué sigue | Se queda, con «Empieza aquí» arriba y el resto como índice completo |
| `docs/residencia/guia/` (6 guías de Ignacio) | proyecto | — | Cuando Ignacio o un agente revisan la residencia | Entrada práctica de Ignacio | Se quedan. La 00 y la 03 abren con un aviso hacia «Empieza aquí» (contradicción 10) |
| `docs/residencia/ux/08-protocolo-de-diseno.md` | proyecto | 105 líneas | Antes de cualquier cambio visible | Única fuente de diseño | Se queda (#216) |
| `docs/residencia/ux/11-galeria.md` | proyecto | Una fila por pantalla (P-NN) | Al elegir o cambiar una variante; el gate de archivo pide su P-NN | Galería de variantes: quién eligió y por qué | Nuevo (#227) |
| `docs/residencia/ux/10-flujos.md` y `product/app/src/flows/` | proyecto | 19 flujos, 24 pantallas y 35 acciones | Antes de diseñar una pantalla de la app; la prueba, en la CI de producto | Mapa de tareas y contrato de flujo | Nuevos (#219) |
| `docs/residencia/ux/07` y `09` | proyecto | 130 y 124 líneas | No se cargan | Historia del diseño | Historia (#216) |
| `openspec/specs/` | OpenSpec y proyecto | 18 capacidades | Al proponer o revisar | Comportamiento esperado | Se quedan; ver sección 4 |
| `product/app/src/ui/designContract.test.ts` | proyecto | 1045 líneas | CI (`product.yml`) | Contrato visual automático | Se queda; 7 puntos chocan con 08 y van a #127 ([E-043](../residencia/evidence/E-043-consolidate-design-system.md)) |
| `product/app/src/ui/vocabulary.test.ts` | proyecto | 123 líneas | CI | Palabras de florista | Se queda |
| `scripts/check-residency-state.mjs` | proyecto | 500 líneas | `sdd:ready:archive`, local | Guías, privados y auditoría visual | Se queda; corre en el gate de archivo, no en la CI (#224) |
| `project-os readiness-check` y `debt check` | constructor | — | Gates de propuesta y archivo; deuda también en la CI | DoR, DoD y deuda | Se quedan |
| Issues #144 (11 400 caracteres) y #127 (37 200) | GitHub | — | Al arrancar un chat nuevo | Contexto de arranque y prompt maestro | El cuerpo de #144 es historia, y su título ya no dice «léeme primero». El prompt maestro v2 de #127 («flujos primero») sigue siendo el plan del rediseño de la app, y «Empieza aquí» lo enlaza. Los dos tienen un comentario que apunta a «Empieza aquí» |
| Memoria de Claude Code | local | 31 entradas | Cada sesión | Preferencias de Ignacio | Consolidada: 6 memorias de diseño pasan a 1 que apunta a 08, y las 6 van a la cuarentena de #217. Un archivo sin entrada en el índice también va a la cuarentena, y el estado apunta a «Empieza aquí» y ya no a #144 |

## 2. Contradicciones

| # | Tema | Fuente A | Fuente B | Gana | Acción |
|---|---|---|---|---|---|
| 1 | Perfiles | Las instrucciones dicen `ui: inactivo` y «los perfiles condicionales siguen inactivos» | 30 changes archivados declaran la superficie `ui`, y 12 de ellos también `backend-api` u otras | D-042: la evidencia de cada perfil se exige por change, y el perfil se activa en todo el repositorio cuando una versión publicada del constructor verifique sus expedientes | Las instrucciones lo dicen; la regla universal y la skill de evidencia dejan de decir «el perfil activo». Los perfiles no se activan aquí: `ui` exigiría pruebas automáticas de accesibilidad, visuales y responsivas que el constructor instalado no verifica |
| 2 | Skills | `adversarial-review`, `evidence-capture` e `issue-enrichment` «inactivas» | El flujo SDD exige revisión adversarial, evidencia y enriquecimiento en cada change | El proceso | `enabled: true` en `.project-os/skills.json`; los espejos se regeneran |
| 3 | Lista de revisión | La skill dice «usa la lista adversarial de AGENTS.md» | `AGENTS.md` no tiene esa lista; la lista son las instrucciones de la skill | El archivo | La skill remite a sus propias instrucciones |
| 4 | Etapas | «Required sequence»: bootstrap, discovery y perfil técnico, pasos 1 a 7 | Las tres etapas cerraron (ADR-001, 3 oct 2026) | El estado real | Se quita la secuencia; queda una línea con el estado |
| 5 | Modos de trabajo | NORMAL y CAVEMAN | Ningún mecanismo ni change reciente los usa | El uso | Se quitan de las instrucciones y de `openspec/config.yaml` |
| 6 | Arquitectura | «Modelado de dominio solo si el discovery lo justifica» | El ADR-001 y el modelo de datos ya existen | El ADR | Se quita la guía |
| 7 | Espejos | #218 dice que la rama de #195 tenía 8 líneas editadas a mano en cada espejo | Eran regeneradas: la fuente tenía la sección y `state.json` la registraba | El repositorio | Registrado en #217 (deriva 1); nada que hacer |
| 8 | Diseño | 7 capas de reglas de diseño | — | 08 | Resuelto en #216 ([E-043](../residencia/evidence/E-043-consolidate-design-system.md)) |
| 9 | Entrada | Las instrucciones mandan a `docs/residencia/README.md`; los chats nuevos arrancaban con #144 y #127 | — | El repositorio | «Empieza aquí», comentarios en #144 y #127 y el título de #144 |
| 10 | Verdad visual | La spec «Visual ground truth» y la de las pantallas de pedidos piden comparar con el deck y la dirección B; D-045 sigue «vigente»; las guías 00, 03 y 05 y `ux/05` lo repiten | 08 es la única fuente de diseño desde #216 | La spec activa, hasta que este change la modifique; después, 08 | Delta MODIFIED de los dos requisitos de `product-experience`; nota en D-045; aviso en las guías 00 y 03 y en `ux/05`; una línea en la guía 05 |
| 11 | Contexto de OpenSpec | `openspec/config.yaml` decía «No product code exists yet», pedía los modos NORMAL y CAVEMAN y «un change grande activo», y mandaba a leer primero AGENTS.md | Hay código en `product/`, los modos y la regla salieron de las instrucciones, y la entrada es «Empieza aquí» | El estado real y las instrucciones | Se corrige el `context` y la regla de tareas «active-profile validations» |
| 12 | Puertas de entrada del constructor | `docs/engineering/README.md` se presenta como «operational entry point… before product discovery»; `CONTEXT_ENGINEERING.md` ordena entrar por AGENTS.md | Las instrucciones dicen entrar por «Empieza aquí» | Las instrucciones, que son del proyecto | Los dos archivos son del constructor y no se editan: límite en la sección 5 y en #224 |

## 3. Reglas y mecanismos

| Regla | Mecanismo | Veredicto |
|---|---|---|
| Issue y elemento del Project antes de proponer | `sdd:ready:propose` revisa el issue; el Project, nadie | Se queda; el tablero es manual |
| Historia original del issue intacta | `sdd:ready:propose` busca el bloque pre-propose | Se queda |
| Un change grande activo a la vez | Ninguno; conviven changes chicos, como el de la tesis | Se quita: sin mecanismo y sin uso |
| OpenSpec local y fijo | `.project-constructor/openspec.mjs` y `openspec-lock.json` | Se queda |
| SHALL y WHEN/THEN | `openspec validate --strict`, en la CI | Se queda |
| TLDR, línea base, tareas, readiness | `readiness-check --phase archive` | Se queda |
| Tarea marcada solo con evidencia | El gate de archivo falla con tareas abiertas; la evidencia la revisa la revisión adversarial | Se queda |
| Guías revisadas y privados sin rastrear | `check-residency-state.mjs`, local en `sdd:ready:archive` | Se queda. Sus pruebas y las de los hooks corren solo en local; llevarlas a la CI está en #224 |
| Nunca subir `docs/residencia/private/` | `.gitignore` y la verificación de privados del mismo script | Mecanismo sin regla escrita en las instrucciones: se agrega una línea |
| Sistema de diseño en cada cambio visible | Hook de aviso y fila «Revisión visual» en el gate (#216) | Se queda |
| Prueba en frío | `npm run design:cold-open` y `cold-open.test.mjs` | Mecanismo sin regla: #216 la dejó como herramienta opcional y ninguna regla la exige. Se queda opcional |
| Índice estructural de código, herramientas por línea y lecturas directas | El doctor da SKIP en `code-intelligence`: `codeIndexable` sigue en false aunque ya hay código | Sale de las instrucciones y sigue en `TOOLS_POLICY.md`; `codeIndexable` está en #224 |
| Dos enlaces desde `README.md` y `AGENTS.md` | `findability-two-hop-check` del readiness | Se queda; `AGENTS.md` sigue en la excepción debt-bf0200baa373 |
| Biblioteca de investigaciones | Ninguno; vive solo en la PC de Ignacio | Se queda como guía para esa PC |
| Revisores externos sin imágenes ni carpetas privadas | Ninguno en el repositorio; vive en la memoria y en las tareas que se les dan | Se queda en la memoria del agente |

## 4. Specs contra código

Se buscaron en `openspec/specs/` las piezas que el código ya retiró: `AmountPanel`, `RamoCard`, `ListItem`, `recipeCard`, `softGold`, `Eyebrow`, la prueba en frío y el contrato 07. Después de #216 ninguna de esas piezas está exigida; las menciones que quedan son prohibiciones («no vuelve») o historia.

Dos requisitos de `product-experience` todavía pedían comparar las pantallas con el deck o con la dirección B: «Visual ground truth» y «Order screens follow the visual contract and the pilot boundary». Este change los modifica para que apunten a 08 (contradicción 10). El propósito de esa spec todavía nombra el deck, porque OpenSpec no lo cambia con una delta; el requisito modificado manda sobre él.

Lo que `designContract.test.ts` exige y 08 contradice cambia pantallas, así que va a #127 y no aquí.

## 5. Límites del constructor

- La matriz de arneses (30 filas «no verificado») y la tabla de fuentes oficiales ocupan cerca de la mitad de cada espejo. Salen de `.project-os/harness-capabilities.json`, que es del proyecto. Su forma la fija el generador del constructor.
- Los prompts de bootstrap y discovery de `docs/engineering/` están en `state.json` como archivos gestionados. Moverlos crearía deriva, así que se quedan y este mapa los marca como historia.
- `docs/engineering/README.md` y `CONTEXT_ENGINEERING.md` proponen otra puerta de entrada (contradicción 12).
- `codeIndexable` sigue en false, así que el doctor no mira el código.
- La etapa `environment-bootstrap` es la única que acepta el constructor instalado.

Estos puntos se reportan al constructor en [#224](https://github.com/IgnacioBarEsp/maca-cotizador/issues/224); no se corrigen aquí.
