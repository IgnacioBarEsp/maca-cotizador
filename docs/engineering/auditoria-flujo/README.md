# Auditoría del flujo de trabajo (14 de diciembre de 2026)

Esta auditoría revisa cómo se trabaja en el repo, no la app. Compara el método con la práctica de la industria en
2026 y con lo que le conviene a un desarrollador solo que trabaja con varias IA y entrega el 18 de diciembre.

- **Línea base:** [antes.md](antes.md)
- **Después de los cambios:** [despues.md](despues.md)
- **Medidor reproducible:** [medir.mjs](medir.mjs) para lo local. La CI se mide con el comando que trae
  [antes.md](antes.md).
- **Fuentes:** al final de este documento y en la biblioteca de investigaciones de Ignacio.

**Clases:**

- **Blocker:** impide entregar.
- **Major:** riesgo real o costo alto.
- **Minor:** mejora menor.
- **Question:** lo decide Ignacio.

**Decisiones:**

- **Adoptar:** se aplica ya.
- **Adaptar:** se aplica con cambios.
- **Descartar:** no se aplica, con su razón.
- **Aplazar:** queda para después del 18 de diciembre.

## Resumen en cinco líneas

1. El método es sólido y está bien medido. CI corta (2.6 min de mediana), unas 2 100 pruebas, red team con evidencia
   obligatoria y CD prudente: el APK sale solo por etiqueta y producción solo a mano.
2. Los riesgos reales están en la seguridad del flujo, no en la herramienta. `main` no tiene protección y los agentes
   pueden fusionar. Los workflows de producción nunca han corrido, a dos días del piloto. Hay 20 changes de OpenSpec
   abiertos a la vez.
3. El costo de tokens no viene de los gates. Viene de los textos que se cargan siempre: la matriz de harnesses ocupa el
   45 % de `CLAUDE.md` en cada sesión y en cada subagente. Además, cada change archivado pesa unos 8 500 tokens de
   proceso.
4. No conviene TDD estricto con agentes, ni grafos de código, ni packs de skills que traen su propio método. Sí
   conviene adaptar ideas sueltas de ellos.
5. Esta auditoría aplica 3 cambios seguros y reversibles. Lo demás queda como recomendación o en «Te espera a ti».

## Hallazgos

### M1 · `main` sin protección mientras los agentes fusionan — Major

- **Evidencia:**
  - `gh api repos/IgnacioBarEsp/maca-cotizador/branches/main/protection` responde «Branch not protected», y hay
    0 rulesets.
  - D-051 delega en los agentes «merge on green CI», pero nada técnico exige el verde.
  - 1 163 commits en 30 días, con varias sesiones en paralelo.
- **Riesgo:** un agente con prisa, o un error de herramienta, fusiona con la CI en rojo o sin PR justo antes del
  piloto.
- **Recomendación: adoptar, con el sí de Ignacio** (está en «Te espera a ti»). Un ruleset en `main` que:
  - exija un pull request;
  - exija los checks de Product (`shared`, `server` y `app`);
  - bloquee el force-push y el borrado de la rama.
- **Cuidado:** Product usa filtro de `paths`. Un check requerido que no corre se queda «Pending» y bloquea los PR de
  solo documentación. Hay dos salidas:
  - agregar a Product un job que siempre corre y resume el estado de los demás;
  - o quitar el filtro de `paths` de Product, que corre en unos 3 minutos y en un repo público no cuesta.
- **Plan:** propongo el job de resumen después del piloto, y por ahora un ruleset sin checks requeridos (PR
  obligatorio y sin force-push), que ya cierra lo más grave.

### M2 · Los workflows de producción nunca han corrido — Major

- **Evidencia:**
  - `Desplegar producción`, `Publicar APK de PRODUCCIÓN` y `Vigilar respaldo de producción` llegaron a `main` hoy,
    con el PR #310.
  - `gh run list` muestra 0 corridas de cada uno.
  - El cron de `Vigilar respaldo` (`17 14 * * *`, 14:17 UTC) ya debió correr hoy: #310 se fusionó a las 12:44 UTC.
    Que no haya corrida puede ser un retraso normal del primer cron de GitHub o un horario que no quedó registrado.
- **Riesgo:** el primer despliegue real será el ensayo. Un secreto que falta o una huella mal copiada aparece el 16 con
  la florista esperando.
- **Recomendación: adoptar.**
  - Correr hoy o mañana `Desplegar producción` en modo `primer_despliegue` y `Publicar APK de PRODUCCIÓN` con una
    etiqueta de prueba.
  - Disparar a mano `Vigilar respaldo` con `probar_aviso`. Si mañana a las 14:17 UTC tampoco corre solo, revisar
    que el cron esté registrado.
  - Todo esto cambia infraestructura y necesita a Ignacio o a la sesión de #65. No se hizo en este PR.

### M3 · Demasiado trabajo en curso: 20 changes de OpenSpec abiertos — Major

- **Evidencia:**
  - `openspec/changes/` tiene 20 changes activos, cada uno con 1 a 5 tareas abiertas, casi siempre la evidencia, la
    QA o el archivo.
  - `npm run residency:state:check` sin `--change` falla porque espera uno solo.
- **Riesgo:**
  - Cada change abierto es contexto que otra sesión tiene que leer.
  - Las tareas de cierre se acumulan para el final, justo cuando falta tiempo.
  - Por la Ley de Little, con este ritmo de llegada, más WIP significa más días por change.
- **Recomendación: adoptar.**
  - Límite de 5 changes activos.
  - Antes del 16, una barrida de cierre: archivar lo que ya tiene evidencia y declarar «aplazado» lo demás.
  - Después del 18, que `project-os` avise cuando se pase el límite (llevarlo al constructor).

### M4 · El SDD completo se usa también para cambios chicos — Major

- **Evidencia:**
  - En 30 días se archivaron 75 changes, con un promedio de 33 879 bytes (≈ 8 500 tokens) de proceso cada uno.
  - Cada uno pide `proposal`, `design`, `tasks`, `TLDR`, `brownfield-baseline`, `readiness.json`, specs y revisión
    adversarial.
  - Hubo 170 PR en el mismo periodo, así que casi la mitad pasó por el ciclo completo.
- **Industria:**
  - Thoughtworks deja OpenSpec y Spec Kit en «Assess»: vale explorarlos, pero aún no adoptarlos en todo.
  - La advertencia práctica: si revisar la spec tarda más que revisar el código, el proceso trabaja en contra.
- **Recomendación: adaptar, aplazado al 19 de diciembre.**
  - Cambiar ahora los gates del archivo, a mitad de la entrega, rompería a las sesiones que ya están en ciclo.
  - Después del 18, dos carriles:
    - **Carril ligero:** issue y PR con plantilla, que lleva TLDR, evidencia, rollback y una revisión. Sirve para un
      cambio de una sola superficie, sin datos, dinero, auth ni sync, y de menos de unas 150 líneas.
    - **Carril completo:** lo de hoy, para todo lo demás.
  - La regla «gana el carril completo si hay duda» mantiene la seguridad.
  - Esto se diseña en el constructor (`project-engineering-os`) para que sirva a otros repos.

### M5 · La matriz de harnesses se carga en cada sesión y en cada subagente — Major (tokens)

- **Evidencia:**
  - `CLAUDE.md` tiene 251 líneas y 20 405 caracteres.
  - Desde la línea 173, unos 9 100 caracteres (≈ 2 300 tokens, cerca del 45 %) son la matriz de capacidades de 5 harnesses y su
    tabla de fuentes. Ninguna tarea del producto la usa.
  - La misma matriz va en `AGENTS.md`, `OPENCODE.md`, `copilot-instructions.md` y `project-os.mdc`.
  - La documentación de Claude Code recomienda menos de 200 líneas por `CLAUDE.md`, porque más texto baja la adherencia.
- **Recomendación: adaptar.**
  - El constructor la escribe siempre: `markdownCapabilityMatrix` en `src/harness.mjs`, y el paquete es de Ignacio.
  - Agregar una opción para llevar la matriz a `docs/engineering/` y dejar en las instrucciones una sola línea con
    el enlace.
  - Ahorro: unos 2 300 tokens por sesión y por subagente, unos 30 000 en una tarde con 12 subagentes.
  - No se editó a mano porque es un archivo generado. Va en una versión nueva del constructor, después del 18.

### M6 · Los 40 recorridos de Edge no corren en la CI — Major (aplazado)

- **Evidencia:** `product/app/scripts/test-*.mjs` tiene 40 guiones y ningún workflow los llama. La CI corre vitest,
  `tsc` y la exportación web, no recorridos de la app viva.
- **Riesgo:** una regresión de flujo que vitest no ve pasa en verde.
- **Recomendación:**
  - **Antes del piloto:** correr los 40 una vez a mano sobre `main`.
  - **Aplazado al 19 de diciembre:** un job opcional con etiqueta (`e2e`) que corra un subconjunto de humo con
    Chromium. Se recomienda por etiqueta y no en cada PR, porque son lentos y dependen del navegador.

### m1 · El hook de diseño se dispara en turnos automáticos — Minor — **aplicado**

- **Evidencia:** en esta sesión, el aviso del 08 (≈ 160 tokens) llegó dos veces con avisos automáticos (fin de una
  tarea de fondo y aviso del sistema). Ninguno era un pedido de Ignacio ni hablaba de diseño.
- **Cambio:** `scripts/design/hooks.mjs` ignora los prompts que empiezan con `[SYSTEM NOTIFICATION`,
  `<task-notification>`, `<side-sessions-event>` o `<ci-monitor-event>`. Tiene una prueba nueva y un pedido real que
  cita esas palabras sigue disparando el aviso.

### m2 · Product no cancelaba corridas viejas — Minor — **aplicado**

- **Evidencia:** 9 corridas de Product se traslaparon con una más nueva del mismo PR (12.5 minutos en 30 días).
- **Cambio:** `concurrency` con `cancel-in-progress` solo en `pull_request`. Cuando lo llama otro workflow, el grupo es
  su `run_id`, así que nunca se cancela ni choca con el grupo de quien lo llama. Producción y APK no cambian.
- **Por qué es menor:** el ahorro es pequeño, pero da una señal más clara: el check del PR siempre es el del último
  commit.

### m3 · Los permisos «deny» solo están escritos — Minor

- **Evidencia:**
  - `git push --force`, `reset --hard` y `clean -f` están en `.project-os/permissions.json`.
  - El constructor fuerza `.claude/settings.json = {}` (`jsonPermissions` devuelve `{}` para Claude).
  - La matriz los marca `documented`.
  - Claude Code sí admite `permissions.deny` nativo.
- **Recomendación: adaptar, aplazado.** Que el constructor escriba `permissions.deny` en `.claude/settings.json` para
  las reglas `deny`. Mientras tanto, Ignacio puede agregarlas a su `.claude/settings.local.json` («Te espera a ti»).

### m4 · Cuatro pruebas del servidor fallan en Windows — Minor

- **Evidencia:** `produccion-codex.test.mjs` llama a `keytool`. En esta PC no hay Java, así que la prueba falla con
  `status null`. En la CI de Ubuntu pasa.
- **Riesgo:** un agente local ve «4 fail» y pierde tiempo, o se acostumbra a ignorar fallas.
- **Recomendación: adoptar, sin aplicar aquí.** Marcar esas pruebas con `skip: 'SKIP: falta keytool'` solo fuera de
  CI (`process.env.CI !== 'true'`), para que en la CI sigan siendo obligatorias.
  - No se tocó porque el archivo se cambió hoy en el trabajo de #65 y otra sesión lo está editando.

### m5 · Cobertura sin medir — Minor (aplazado)

- **Evidencia:** no hay configuración `coverage` en vitest.
- **Recomendación:** después del 18, `vitest --coverage` solo como reporte, sin umbral. Para la lógica de precios y
  dinero de `product/shared`, mutation testing con Stryker, que mide si las pruebas detectan errores y no solo si
  tocan líneas.

### m6 · Índice de memorias largo — Minor (aplazado)

- **Evidencia:** `MEMORY.md` tiene 7 631 caracteres (≈ 1 900 tokens por sesión). Está dentro del límite de 25 KB, pero
  algunas líneas son párrafos: la de «Estado» tiene unos 900 caracteres.
- **Recomendación:** después del 18, una pasada de `consolidate-memory`: una línea corta por memoria, con el detalle
  dentro de cada archivo.

### m7 · Skills de usuario ajenas a MACA en cada sesión — Minor

- **Evidencia:** `comfyui-assets`, `pinokio` y `gepeto` cargan su descripción (≈ 830 tokens entre las 8 skills de
  usuario) también en MACA.
- **Recomendación:** marcar con `disable-model-invocation: true` las que se invocan a mano. Siguen a mano con
  `/nombre` y dejan de costar contexto. Es configuración de usuario: «Te espera a ti».

### Q1 · La configuración de usuario de Claude Code en la PC cambia el proveedor y los modelos — Question

- **Evidencia:** la configuración global de Claude Code de la PC de Ignacio redirige el proveedor y asigna el mismo
  modelo pequeño a los tres niveles (Opus, Sonnet y Haiku). El detalle se le entregó a Ignacio fuera del repo, porque es
  configuración personal y este repo es público.
- **Riesgo:** una sesión de terminal o un subagente que use esa configuración no corre con el modelo que el método
  supone para ese nivel, y el texto del repo pasa por otro proveedor. Esta sesión de escritorio sí corrió en Opus.
- **Pregunta para Ignacio:** ¿es a propósito? Si no, conviene moverla a un perfil aparte.

### Q2 · ¿Cinco harnesses o tres? — Question

- **Evidencia:** según la memoria de sillas, Cursor y GitHub Copilot casi no se usan, y OpenCode se usa poco. Cada uno
  lleva su espejo de unos 20 KB, más skills y comandos.
- **Recomendación:** no tocar antes del 18, porque quitar harnesses cambia `.project-os/` y la CI del constructor.
  Después, decidir si Cursor y Copilot salen de `harness-capabilities.json`. Eso quita unos 40 KB generados y filas de
  la matriz.

## Respuestas a las preguntas de Ignacio

### 1. ¿TDD u otras metodologías?

**Hoy:** las pruebas se escriben junto con el código y se exigen como evidencia antes del archivo. No es TDD estricto,
y está bien.

- **TDD estricto con agentes: descartar.**
  - El experimento de Birgitta Böckeler (martinfowler.com, 2026) no encontró mejor calidad con TDD.
  - Su mutation score fue parecido: 81 y 77 % con TDD, contra 84 y 90 % sin él.
  - Costó de 3 a 8.5 veces más tokens, y los agentes se saltaban el paso rojo.
- **Adaptar:** prueba primero solo en dos casos:
  - un bug, con la prueba de regresión antes del arreglo;
  - la lógica pura de dinero y precios.
- **Spec-driven (OpenSpec): mantener, más ligero** (ver M4).
- **Aplazar:** mutation testing en `product/shared`; escenarios aprobados (approval tests) para los recibos.

### 2. RAG y grafos de código (codegraph, GitNexus y graphify)

**Descartar por ahora.**

- El repo tiene 310 archivos de código en `product/*/src`. Claude Code dejó el índice vectorial por la búsqueda
  agéntica (grep y glob) por frescura y simplicidad, y en este tamaño basta.
- **codegraph** (MIT):
  - Es el menos invasivo.
  - Su propio benchmark da casi el mismo costo en un repo de unos 110 archivos (Gin), y el ahorro grande solo aparece
    en repos de miles.
  - No es una medición independiente.
- **GitNexus:**
  - Tiene licencia PolyForm **Noncommercial**, que no encaja con una app que se vende a una florista.
  - Su `analyze` escribe `AGENTS.md` y `CLAUDE.md`, instala skills y registra hooks: chocaría con los espejos del
    constructor.
- **graphify:** agrega un hook `PreToolUse` que puede negar `Read` y `Grep`, y manda documentos a un LLM.
- **Revisar** si el repo pasa de unos 2 000 archivos de código, o si los agentes empiezan a perderse buscando. Eso se
  mide en llamadas por tarea.

### 3. Skills famosas (Impeccable y otras)

- **Impeccable** (Apache-2.0): **mantener la decisión del 26 de noviembre**, que usa su método sin instalarlo.
  - Sus comandos `init`, `document` y su modo en vivo escriben `PRODUCT.md`, `DESIGN.md` y variantes en el código.
    Competirían con el 08 y con la galería 11.
  - Si se usa, que sea solo `audit` o `critique`, por proyecto, sin invocación automática, y sobre capturas.
- **frontend-design** de Anthropic: **descartar para la app.** Empuja estéticas atrevidas y distintas en cada
  proyecto, que choca con los mínimos medibles del 08. Puede servir para la landing.
- **superpowers** (obra): **descartar el pack.** Declara sus flujos «obligatorios»: TDD siempre y su propio plan y spec,
  que duplicarían OpenSpec.
  - Como ideas sueltas sí sirven `systematic-debugging` y `verification-before-completion`, que ya están cubiertas por
    la evidencia del DoD.
- **Regla general:** una skill que escribe archivos de método por su cuenta no entra al repo. Una skill de revisión
  que solo lee puede entrar.

### 4. ¿El harness es muy flojo o muy apretado?

**Es apretado en proceso y flojo en lo técnico.**

- **Apretado:**
  - el SDD completo en cambios chicos (M4);
  - 20 changes abiertos (M3);
  - la matriz en cada sesión (M5);
  - 5 harnesses con espejos de 20 KB cuando se usan 2 o 3 (Q2).
- **Flojo:**
  - `main` sin protección (M1);
  - permisos `deny` solo escritos (m3);
  - recorridos fuera de la CI (M6);
  - producción sin ensayo (M2).
- **Lo que gasta tokens:** el contexto fijo de unos 11 900 tokens por sesión (≈ 5 100 por subagente), la lectura del
  08 en cada cambio visible (4 600) y los 8 500 tokens de cada change completo.
- **Lo que no gasta tokens:** `project-os:check` tarda 2.5 s y no es un problema. Los gates no obligan a leer mucho;
  lo que pesa es lo que se escribe para pasarlos.

### 5. CD: ¿APK y despliegues en cada cambio?

**No, y está bien diseñado.**

- El APK de vista previa sale **solo con una etiqueta `v*`**: 6 corridas en 30 días.
- El APK y el despliegue de producción salen **solo a mano**, con la palabra de confirmación.
- QA se despliega en cada push a `main` con `product/**`: 88 corridas, 1.4 min cada una, sin costo en un repo público.
  Es entrega continua a un entorno de prueba, lo normal en la industria. **Mantener.**
- **Aplazar:** EAS Update, para mandar a la florista arreglos solo de JavaScript sin un APK nuevo. Es útil después del
  piloto, pero hoy agrega una pieza nueva justo antes de entregar.

### 6. Red team

**Está bien incorporado.** `readiness-policy.json` exige `adversarial-review` en el archivo, la skill pide contexto
limpio y clases, y el 08 pide las dos mitades. Le faltan tres cosas:

- **Otra familia de modelo para los riesgos altos.**
  - Los jueces LLM prefieren el texto parecido al suyo (arXiv 2504.03846).
  - Claude revisando a Claude comparte puntos ciegos.
  - Para dinero, datos y auth: Codex o Gemini. Para lo demás basta un subagente limpio. Hoy ya se hace a veces; se
    propone volverlo regla para esas tres superficies.
- **Revisar la verdad externa, no la narración.** El revisor recibe el diff, las pruebas y las capturas, no el
  resumen del autor. Ya está implícito; se recomienda escribirlo en la skill `adversarial-review`.
- **Más ligero:** en el carril ligero (M4), una sola pasada de revisión con una lista corta, sin archivo
  `adversarial-review.md` propio.
- **Normas al repo general:** M3, M4, M5 y m3 se resuelven mejor en el constructor (`project-engineering-os`), para
  que sirvan a cualquier repo. Se proponen ahí después del 18.

### 7. Variables que no se estaban considerando

- **Ensayo de producción** (M2): el riesgo más inmediato del piloto.
- **Factor bus y entrega:** quién mantiene el Worker, Firebase y las llaves cuando termine la residencia. Hace falta un
  runbook de una página para MACA.
- **Rotación de secretos y caducidad:** las llaves de firma del APK y los tokens de Cloudflare no tienen fecha de
  revisión.
- **Dependencias:** no hay Dependabot. Activarlo hoy llenaría la cola de PR antes de entregar. **Aplazar** al 19, con
  agrupación semanal.
- **Cuotas como recurso del método:** Claude Max (5 h y semanal), OpenCode Go y Antigravity. El método no pone un
  presupuesto por change; un change completo cuesta unos 8 500 tokens solo de escritura.
- **Historia para la tesis:** 1 163 commits en 30 días hacen difícil leer la evolución. Las etiquetas por hito y los
  changes archivados son el mejor índice, así que conviene citarlos en la tesis y no el log.
- **Pruebas que dependen de la máquina** (m4): el método asume que las pruebas locales y las de la CI dan lo mismo, y
  no siempre es cierto.

## Cambios aplicados en este PR

| Cambio | Archivo | Reversión |
|---|---|---|
| Informe, línea base, después y medidor | `docs/engineering/auditoria-flujo/` | borrar la carpeta |
| `concurrency` en Product, solo para PR | `.github/workflows/product.yml` | quitar el bloque `concurrency` |
| El hook de diseño ignora los turnos automáticos, con prueba | `scripts/design/hooks.mjs` y `hooks.test.mjs` | revertir el commit |

Es un cambio de herramientas y documentación, fuera de las superficies de producto: como el PR #391, va por issue
(#395) y PR sin change de OpenSpec. Ninguno toca `product/app/src`, `.project-os/` ni los archivos generados, y ninguno cambia lo que ve el piloto.

## Te espera a ti

1. **Ruleset en `main` (M1):** PR obligatorio y sin force-push ni borrado. Los checks requeridos quedan para después
   del job de resumen. Por defecto lo dejo propuesto y no lo aplico.
2. **Ensayo de producción (M2):** disparar `Desplegar producción` (`primer_despliegue`), `Publicar APK de
   PRODUCCIÓN` y `Vigilar respaldo` (`probar_aviso`), o pedírselo a la sesión de #65. Comprobar que el cron del
   respaldo quedó registrado.
3. **Configuración de usuario de Claude Code (Q1):** confirmar si el cambio de proveedor y de modelos es a propósito.
4. **Permisos locales (m3):** agregar `permissions.deny` para `Bash(git push --force*)`, `Bash(git reset --hard*)` y
   `Bash(git clean -f*)` en tu `.claude/settings.local.json`.
5. **En el mismo archivo:** quitar la entrada `Stop` de los hooks, que llama a un modo retirado (#216).
6. **Skills de usuario (m7):** `disable-model-invocation: true` en las que solo usas a mano.
7. **Después del 18:**
   - versión del constructor con la matriz fuera de las instrucciones (M5), `deny` nativo (m3), carril ligero (M4) y
     límite de WIP (M3);
   - decidir los harnesses (Q2).

## Fuentes consultadas (14 de diciembre de 2026)

- Böckeler, *TDD in the agent loop*: <https://martinfowler.com/articles/exploring-gen-ai/tdd-in-the-agent-loop.html>
- Thoughtworks Radar, OpenSpec: <https://www.thoughtworks.com/radar/tools/openspec>
- Comparación de herramientas SDD: <https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html>
- codegraph: <https://github.com/colbymchenry/codegraph>
- GitNexus: <https://github.com/abhigyanpatwari/GitNexus>
- graphify: <https://github.com/safishamsi/graphify>
- Impeccable: <https://github.com/pbakaus/impeccable>
- frontend-design: <https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md>
- superpowers: <https://github.com/obra/superpowers>
- Memoria de Claude Code: <https://code.claude.com/docs/en/memory>
- Skills de Claude Code: <https://code.claude.com/docs/en/skills>
- AGENTS.md: <https://agents.md>
- Facturación de GitHub Actions: <https://docs.github.com/en/actions/concepts/billing-and-usage>
- Concurrencia de GitHub Actions: <https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency>
- Disparo de workflows: <https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow>
- EAS Update: <https://docs.expo.dev/eas-update/introduction/>
- Precios de Expo: <https://expo.dev/pricing>
- Anthropic, *Harness design for long-running apps*: <https://www.anthropic.com/engineering/harness-design-long-running-apps>
- Sesgo de autopreferencia en jueces LLM: <https://arxiv.org/html/2504.03846v3>
