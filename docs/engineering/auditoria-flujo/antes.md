# Auditoría del flujo: línea base (antes)

Medida el 14 de diciembre de 2026 sobre `main` en `ee6a7dfc`, en la PC de Ignacio (Windows 11, Node 24). El informe
está en [README.md](README.md) y la comparación en [despues.md](despues.md). Las mediciones locales se repiten con
`node docs/engineering/auditoria-flujo/medir.mjs`.

## CI: últimos 30 días (14 nov a 14 dic, 400 corridas)

Duración de reloj de cada corrida, leída el 14 de diciembre hacia las 19:30 UTC con
`gh run list --limit 400 --created ">=2026-11-14" --json workflowName,conclusion,event,createdAt,updatedAt,headBranch`.
El tope de 400 corta las corridas más viejas del periodo, y la cifra crece con cada PR nuevo: compara tendencias,
no números exactos. El repositorio es público: los
runners estándar de GitHub no cobran minutos.

| Workflow | Disparo | Corridas | Mediana | p90 | Minutos totales | Fallidas |
|---|---|---:|---:|---:|---:|---:|
| Product | pull request | 150 | 2.6 min | 3.1 min | 376 | 7 |
| Project constructor advisory (3 jobs: 2 Ubuntu y 1 Windows) | pull request | 151 | 0.8 min | 1.0 min | 176 | 5 |
| Desplegar QA | push a `main` con `product/**` | 88 | 1.4 min | 1.9 min | 125 | 1 |
| Publicar APK de vista previa | etiqueta `v*` (4) o a mano (2) | 6 | 10.9 min | 21.1 min | 73 | 2 |
| Supply chain signatures | pull request | 5 | 0.3 min | 0.4 min | 2 | 0 |
| Desplegar producción | a mano, con confirmación | **0** | | | | |
| Publicar APK de producción | a mano, con confirmación | **0** | | | | |
| Vigilar respaldo de producción | cron diario | **0** | | | | |

Los tres workflows de producción llegaron a `main` hoy, 14 de diciembre, con el PR #310 (#65). Todavía no han
corrido ni una vez, a dos días del piloto. El cron del respaldo (14:17 UTC) ya debió correr hoy, porque #310 se
fusionó a las 12:44 UTC.

- Product corrió en 90 ramas. 35 ramas tuvieron más de una corrida y **9 corridas se traslaparon** con una más nueva
  de la misma rama: 12.5 minutos que ya no eran evidencia de nada. Ninguna se canceló, porque el workflow no tenía
  `concurrency`.
- Ritmo del repo: 1 163 commits, 170 PR fusionados y 75 changes de OpenSpec archivados en 30 días.

## Pruebas y comprobaciones locales

| Comprobación | Salida | Segundos | Pruebas |
|---|---|---:|---|
| `npm run project-os:check` | 0 | 2.5 | sync, opsx y deuda: PASS |
| `npm run design:test` | 0 | 0.4 | 19 |
| `npm run openspec:validate` | 0 | 0.8 | |
| `npm run residency:state:check` (sin `--change`) | 1 | | **FAIL esperado:** hay 20 changes activos y pide uno solo |
| `tsc` shared | 0 | 1.8 | |
| `npm test` shared | 0 | 2.2 | 328 (vitest) |
| `tsc` server | 0 | 3.2 | |
| `npm test` server | **1** | 118.2 | 290 (vitest) + 127 (node), **4 fallan** y 1 se omite |
| `tsc` app | 0 | 5.7 | |
| `npm test` app | 0 | 22.3 | 1 320 (vitest) + 24 (node) |

- **Las 4 fallas del servidor son del entorno, no del código.** `product/server/scripts/produccion-codex.test.mjs`
  llama a `keytool` (de Java), que no está en esta PC. En la CI de Ubuntu sí está y pasa. Se clasifican como
  **WARN de entorno**.
- **Aviso en el log del servidor**, clasificado como esperado: un `uncaught exception` de workerd dice «Worker's code
  had hung». Sale de una prueba que cuelga el Worker a propósito, y el resultado de vitest es 290/290.
- **Total:** unas 2 100 pruebas automáticas.
- **Cobertura:** no hay. Ningún `vitest.config` ni `package.json` configura `coverage`.
- **Recorridos de Edge:** 40 guiones `product/app/scripts/test-*.mjs`. Ningún workflow los corre; se lanzan a mano.

## Contexto que carga cada sesión

Tokens estimados como caracteres ÷ 4. Es una aproximación, no la cuenta del tokenizador.

| Fuente | Caracteres | Tokens ≈ | ¿Cuándo entra? |
|---|---:|---:|---|
| `CLAUDE.md` (251 líneas) | 20 405 | 5 100 | cada sesión y cada subagente de Claude Code |
| … de ella, la matriz de harnesses y sus fuentes (desde la línea 173) | ≈ 9 100 | 2 280 | siempre, aunque ninguna tarea la usa |
| `.claude/rules/project-os.md` + `universal` | 1 142 | 290 | siempre (`**/*`) |
| Reglas por ruta (documentación, gobernanza, pruebas, ui-design) | 2 853 | 710 | al tocar sus rutas |
| `MEMORY.md` (índice de memorias, 37 archivos) | 7 631 | 1 900 | cada sesión de Claude Code |
| Descripciones de skills del repo (6) | ~1 000 | 250 | cada sesión |
| Descripciones de skills de usuario (8) | ~3 300 | 830 | cada sesión, también fuera de MACA |
| `.mcp.json` | 18 | 0 | sin servidores |
| Hook de diseño (`UserPromptSubmit`) | ~650 | 160 | cuando el pedido nombra palabras de diseño |
| `docs/residencia/README.md` («Empieza aquí», lectura obligatoria) | 13 637 | 3 400 | al empezar |
| `08-protocolo-de-diseno.md` | 18 269 | 4 570 | en cada cambio visible |
| **Base de una sesión de Claude Code antes de trabajar** | | **≈ 11 900** | |

- **Espejos:** `AGENTS.md` (23 227), `OPENCODE.md` (22 504), `.github/copilot-instructions.md` (20 435) y
  `.cursor/rules/project-os.mdc` (20 364). Cada uno lleva la misma matriz de harnesses.
- **Un change archivado** pesa en promedio 33 879 bytes (≈ 8 500 tokens). Lleva 6 archivos obligatorios más specs,
  `readiness.json` y la revisión adversarial.
- **Hook de diseño:** en esta misma sesión se disparó **dos veces en turnos automáticos**: el fin de una tarea de
  fondo y un aviso del sistema. No había ningún pedido de diseño.

## Seguridad del flujo

- **`main` no tiene protección de rama ni rulesets** (`gh api …/branches/main/protection` devuelve «Branch not
  protected», y hay 0 rulesets).
- Los agentes tienen permiso de fusionar con la CI en verde (D-051). Nada técnico impide fusionar en rojo.
- **Los permisos «deny»** (`git push --force`, `reset --hard`, `clean -f`) solo están escritos en `AGENTS.md`. El
  constructor genera `.claude/settings.json` como `{}` y la matriz los marca `documented`: no se hacen cumplir.
