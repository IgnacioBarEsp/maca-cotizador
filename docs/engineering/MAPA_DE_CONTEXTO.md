# Mapa de contexto del agente

Issue [#218](https://github.com/IgnacioBarEsp/maca-cotizador/issues/218), 9 de diciembre de 2026. Lista todo lo que un agente carga al trabajar en MACA, o lo que lo detiene, con su dueño y su veredicto. La precedencia ante una contradicción es la de [SOURCES_OF_TRUTH.md](SOURCES_OF_TRUTH.md): el código y las pruebas que pasan describen el estado real.

Dueños:
- **constructor:** `project-os sync` lo genera desde `.project-os/`; no se edita a mano;
- **OpenSpec:** lo genera `npm run openspec:init` o `openspec:update`;
- **proyecto:** se edita en el repositorio;
- **local:** vive en una PC y Git lo ignora.

## 1. Fuentes y veredictos

| Fuente | Dueño | Tamaño | Cuándo se carga | Para qué | Veredicto |
|---|---|---|---|---|---|
| `.project-os/instructions.md` | proyecto | 108 → 76 líneas | Fuente de los espejos | Reglas de trabajo | Se queda, más corta: salen la secuencia de bootstrap, los modos NORMAL y CAVEMAN y la guía de arquitectura de antes del ADR |
| `AGENTS.md`, `CLAUDE.md`, `OPENCODE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project-os.mdc`, `.opencode/project-os.md` | constructor | 258 a 316 líneas antes; 226 a 284 después | Al iniciar cada sesión del arnés | Espejo de las instrucciones, skills, permisos, perfiles y matriz | Se quedan. La matriz de 30 filas «no verificado» y las fuentes oficiales (unas 80 líneas) las genera el constructor: límite anotado (sección 5) |
| `.project-os/path-rules.json` y sus reglas por ruta (`.claude/rules/`, `.cursor/rules/`, `.github/instructions/`) | constructor | 5 reglas | Al tocar un archivo que coincide | Reglas por tipo de archivo | Se quedan; `ui-design` ya bajó a 3 instrucciones en #216 |
| `.project-os/skills.json` y `SKILL.md` de project-os | constructor | 3 skills | Cuando el arnés invoca la skill | Revisión adversarial, evidencia y enriquecimiento | Se activan: el proceso las usa en cada change (contradicción 2) |
| Skills y comandos de OpenSpec en `.claude/`, `.codex/`, `.cursor/`, `.github/` y `.opencode/` | OpenSpec | 5 skills y 5 comandos por arnés | Al invocar `/opsx` | Proponer, aplicar, archivar y sincronizar | Se quedan: cada arnés lee su copia, generada por su dueño |
| `.agents/skills/openspec-*` y `source-command-opsx-*` (10) | local (Codex) | 10 carpetas | Codex | Copias que Codex generó el 29 de septiembre desde `.claude/` | Se quedan ignoradas (#217): las genera el arnés que las lee |
| Skills ajenas (9: ngrok, túneles, webhooks y sandbox) y `skills-lock.json` | local | — | — | Otro uso, sin relación con MACA | Fuera: en la cuarentena de #217 |
| `scripts/design/hooks.mjs`, registrado en `.claude/settings.local.json` y `.codex/hooks.json` | proyecto (registro local) | 2 modos | Al pedir algo visible y al editar un prototipo | Recordar el sistema de diseño | Se queda; el modo `stop` se retiró en #216 y su entrada local no hace nada |
| `.project-os/mcp.json` → `.mcp.json`, `.codex/config.toml`, `.cursor/mcp.json`, `opencode.json` | constructor | 0 servidores universales | Al iniciar el arnés | Servidores MCP del proyecto | Se queda; no hay servidores que quitar |
| `.project-os/permissions.json` | constructor | 79 líneas | Se copia a las instrucciones | Permitir, preguntar o negar acciones | Se queda |
| `.project-os/profiles.json` | constructor | 9 perfiles, 2 activos | Doctor y readiness | Validaciones automáticas por perfil | Se queda; las instrucciones aclaran perfiles contra superficies (contradicción 1) |
| `docs/engineering/` (16 documentos y 2 plantillas, 780 líneas) | constructor | — | A demanda | Flujo SDD, gates, rollback, herramientas | Se quedan. Su `README.md` también es del constructor, así que este mapa se enlaza desde el `README.md` raíz y desde «Empieza aquí». `PROMPT_00_BOOTSTRAP_ENTORNO.md`, `PROMPT_01_DISCOVERY_PROYECTO.md`, `PROMPT_ROUTER_INICIO.md` y `RUNBOOK_BOOTSTRAP.md` describen etapas cerradas: son historia, pero los gestiona el constructor y no se mueven (sección 5) |
| `docs/engineering/MAPA_DE_CONTEXTO.md` | proyecto | este archivo | A demanda | Mapa y registro de contradicciones | Nuevo |
| `docs/residencia/README.md` | proyecto | 112 líneas | Primero, en cada sesión | «Empieza aquí»: estado, fuentes y qué sigue | Se queda, con «Empieza aquí» arriba |
| `docs/residencia/ux/08-protocolo-de-diseno.md` | proyecto | 104 líneas | Antes de cualquier cambio visible | Única fuente de diseño | Se queda (#216) |
| `docs/residencia/ux/07` y `09` | proyecto | 130 y 124 líneas | No se cargan | Historia del diseño | Historia (#216) |
| `openspec/specs/` | OpenSpec y proyecto | 18 capacidades | Al proponer o revisar | Comportamiento esperado | Se quedan; ver sección 4 |
| `product/app/src/ui/designContract.test.ts` | proyecto | 1045 líneas | CI (`product.yml`) | Contrato visual automático | Se queda; 7 puntos chocan con 08 y van a #127 ([E-043](../residencia/evidence/E-043-consolidate-design-system.md)) |
| `product/app/src/ui/vocabulary.test.ts` | proyecto | 123 líneas | CI | Palabras de florista | Se queda |
| `scripts/check-residency-state.mjs` | proyecto | 500 líneas | `sdd:ready:archive`, local | Guías, privados y auditoría visual | Se queda; corre en el gate de archivo, no en la CI (sección 3) |
| `project-os readiness-check` y `debt check` | constructor | — | Gates de propuesta y archivo; deuda también en la CI | DoR, DoD y deuda | Se quedan |
| Issues #144 (11 400 caracteres) y #127 (37 200) | GitHub | — | Al arrancar un chat nuevo | Contexto de arranque y prompt maestro | Dejan de ser la entrada: «Empieza aquí» los reemplaza. Su texto no se toca; un comentario apunta ahí |
| Memoria de Claude Code | local | 31 entradas | Cada sesión | Preferencias de Ignacio | Consolidada: 6 memorias de diseño pasan a 1 que apunta a 08; las 6 van a la cuarentena de #217 |

## 2. Contradicciones

| # | Tema | Fuente A | Fuente B | Gana | Acción |
|---|---|---|---|---|---|
| 1 | Perfiles | Las instrucciones dicen `ui: inactivo` y «los perfiles condicionales siguen inactivos» | 30 changes archivados declaran la superficie `ui`, y 12 de ellos también `backend-api` u otras | D-042: la evidencia de cada perfil se exige por change, y el perfil se activa en todo el repositorio cuando una versión publicada del constructor verifique sus expedientes | Las instrucciones lo dicen. Los perfiles no se activan aquí: `ui` exigiría pruebas automáticas de accesibilidad, visuales y responsivas que el constructor instalado no verifica |
| 2 | Skills | `adversarial-review`, `evidence-capture` e `issue-enrichment` «inactivas» | El flujo SDD exige revisión adversarial, evidencia y enriquecimiento en cada change | El proceso | `enabled: true` en `.project-os/skills.json`; los espejos se regeneran |
| 3 | Lista de revisión | La skill dice «usa la lista adversarial de AGENTS.md» | `AGENTS.md` no tiene esa lista; la lista son las instrucciones de la skill | El archivo | La skill remite a sus propias instrucciones |
| 4 | Etapas | «Required sequence»: bootstrap, discovery y perfil técnico, pasos 1 a 7 | Las tres etapas cerraron (ADR-001, 3 oct 2026) | El estado real | Se quita la secuencia; queda una línea con el estado |
| 5 | Modos de trabajo | NORMAL y CAVEMAN | Ningún mecanismo ni change reciente los usa | El uso | Se quitan |
| 6 | Arquitectura | «Modelado de dominio solo si el discovery lo justifica» | El ADR-001 y el modelo de datos ya existen | El ADR | Se quita la guía |
| 7 | Espejos | #218 dice que la rama de #195 tenía 8 líneas editadas a mano en cada espejo | Eran regeneradas: la fuente tenía la sección y `state.json` la registraba | El repositorio | Registrado en #217 (deriva 1); nada que hacer |
| 8 | Diseño | 7 capas de reglas de diseño | — | 08 | Resuelto en #216 ([E-043](../residencia/evidence/E-043-consolidate-design-system.md)) |
| 9 | Entrada | Las instrucciones mandan a `docs/residencia/README.md`; los chats nuevos arrancaban con #144 y #127 | — | El repositorio | «Empieza aquí» y comentarios en #144 y #127 |
| 10 | Guía de Ignacio | `guia/00 EMPIEZA AQUI.md`, al 27 de noviembre, llama al deck y al prototipo alfa «verdad visual» (D-045) | 08 es la única fuente de diseño desde #216 | 08 | La guía abre con un aviso que apunta a «Empieza aquí» y a 08; su cuerpo es de Ignacio y no se reescribe |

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
| Guías revisadas y privados sin rastrear | `check-residency-state.mjs`, local en `sdd:ready:archive` | Se queda. Sus pruebas y las de los hooks corren solo en local; llevarlas a la CI queda como mejora, sin issue porque no bloquea nada |
| Nunca subir `docs/residencia/private/` | `.gitignore` y la verificación de privados del mismo script | Mecanismo sin regla escrita en las instrucciones: se agrega una línea |
| Sistema de diseño en cada cambio visible | Hook de aviso y fila «Revisión visual» en el gate (#216) | Se queda |
| Dos enlaces desde `README.md` y `AGENTS.md` | `findability-two-hop-check` del readiness | Se queda; `AGENTS.md` sigue en la excepción debt-bf0200baa373 |
| Biblioteca de investigaciones | Ninguno; vive solo en la PC de Ignacio | Se queda como guía para esa PC |
| Revisores externos sin imágenes ni carpetas privadas | Ninguno en el repositorio; vive en la memoria y en las tareas que se les dan | Se queda en la memoria del agente |

## 4. Specs contra código

Se buscaron en `openspec/specs/` las piezas que el código ya retiró: `AmountPanel`, `RamoCard`, `ListItem`, `recipeCard`, `softGold`, `Eyebrow`, la prueba en frío y el contrato 07. Después de #216 no queda ninguna exigida por un requisito activo; las menciones restantes son prohibiciones («no vuelve») o historia. Lo que `designContract.test.ts` exige y 08 contradice cambia pantallas, así que va a #127 y no aquí.

## 5. Límites del constructor

- La matriz de arneses (30 filas «no verificado») y la tabla de fuentes oficiales salen de `.project-os/harness-capabilities.json` y del constructor; ocupan cerca de la mitad de cada espejo. No se editan a mano.
- Los prompts de bootstrap y discovery de `docs/engineering/` están en `state.json` como archivos gestionados. Moverlos crearía deriva; se quedan y este mapa los marca como historia.
- La etapa `environment-bootstrap` es la única que acepta el constructor instalado.

Estos tres puntos son para reportarlos al constructor, no para corregirlos aquí.
