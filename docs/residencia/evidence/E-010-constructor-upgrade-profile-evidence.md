# E-010 — Constructor 1.0.0 y evidencia de perfiles por change

- **Estado:** archivado en `openspec/changes/archive/2026-10-04-upgrade-constructor-profile-evidence/`, con el gate de archivo en 20 PASS y 0 FAIL. Ignacio aprobó las ampliaciones de D-042 y el merge el 4 de octubre ([aprobación en #103](https://github.com/IgnacioBarEsp/maca-cotizador/issues/103#issuecomment-5986867782)). Se integra por el PR #105.
- **Fecha:** 3 y 4 de octubre de 2026.
- **Issue / Project:** [#103](https://github.com/IgnacioBarEsp/maca-cotizador/issues/103) / [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
  - #103 se retituló el 4 de octubre según su alcance real, y su cuerpo tiene una adenda con las ampliaciones del alcance.
  - La activación global diferida se rastrea en [#104](https://github.com/IgnacioBarEsp/maca-cotizador/issues/104).
- **Cambio OpenSpec:** `upgrade-constructor-profile-evidence`, que modifica el requisito de perfiles de evidencia de la spec `production-architecture-decision`.
- **Objetivo:** resolver D-038 antes del primer change de producto (#32) sin romper los gates. El constructor pasa a 1.0.0 y la evidencia de los perfiles se exige por change; [D-042](../03-decisions.md#evidencia-de-perfiles-por-change-103-4-de-octubre-de-2026) sustituye en parte a D-038.
- **Datos privados:** esta nota no contiene datos de MACA, secretos ni identificadores de cuentas.
- **Horas:**
  - **oficiales:** #103 no tiene; el Project registra 0 horas estimadas;
  - **reales:** sin dato, porque Ignacio no ha proporcionado el total. Cuando lo dé, se agrega aquí, como pide la spec `residency-source-of-truth`.

## Decisión

El análisis está en el [comentario del plan en #103](https://github.com/IgnacioBarEsp/maca-cotizador/issues/103#issuecomment-5976615184).

| Versión del constructor | Qué pasa con los perfiles técnicos |
|---|---|
| 0.2.0 (la instalada antes) | El readiness exige que los perfiles activos sean exactamente `documentation` y `harness-tooling`. |
| 1.0.0 (publicada el 23 de septiembre de 2026) | El readiness acepta perfiles condicionales con `activationDecision`, pero el doctor marca FAIL en cada perfil técnico activo: "sin probe de Ola 0". |
| Rama principal, sin publicar | El doctor pide un expediente por perfil ([PR #194](https://github.com/IgnacioBarEsp/project-engineering-os/pull/194), integrado el 24 de septiembre de 2026). |

El 3 de octubre de 2026, Ignacio eligió la opción recomendada: actualizar a 1.0.0 y activar por evidencia. Después de la revisión adversarial, el 4 de octubre, D-042 agregó:
- las definiciones de change de producto, de change de diseño y de cuándo un change toca un perfil;
- la regla de citar el CI o el comando de cada validación automática;
- la evidencia `product-surface-review`.

**Por qué funciona sin activar:** las funciones del gate de archivo que calculan la evidencia son iguales en 0.2.0 y 1.0.0. Las superficies de un change pueden ser perfiles inactivos, y el gate suma:
- las validaciones del catálogo de `readiness-policy.json` que pertenecen a esas superficies;
- las `automaticValidations` de esos perfiles;
- su `manualEvidence`.

**Gate de propose (4 de octubre de 2026):** `npm run sdd:ready:propose -- --issue 103` dio 13 PASS y 0 FAIL con 0.2.0. Antes lo pasó una prueba en seco con el mismo código. Después lo reprodujo el revisor independiente, y volvió a dar 13 PASS con 1.0.0 y la política nueva.

## Pruebas en copias aisladas (3 y 4 de octubre de 2026)

Se usaron clones del repositorio en `main` (0b2e956), en la carpeta temporal de la sesión, con Node 24.18.0 y npm 11.16.0.

| Prueba | Resultado |
|---|---|
| `npm install` de 1.0.0 y `project-os upgrade --check` | 14 creaciones, 16 actualizaciones, 59 preservaciones y 0 conflictos. Del proyecto solo cambian el lockfile, que se normaliza, y la semilla nueva `.project-os/tool-catalog.json`. |
| `upgrade --apply` y comprobaciones | El sync dio IN_SYNC. opsx-check marcó FAIL solo en el Purpose de seis specs, y el doctor solo en el recibo de CI local, por el hash nuevo del workflow. El debt check dio PASS, OpenSpec 7 de 7 y las pruebas del validador de residencia 16 de 16. |
| `engines` cambiado después de la actualización | npm reescribe el lockfile en su propio orden y el sync marca DRIFT. Un segundo `upgrade --apply` lo normaliza y vuelve a IN_SYNC. |
| `engines` cambiado antes de instalar | Una sola transacción de actualización, y después IN_SYNC en el sync y en un segundo `upgrade --check`. Es la secuencia que se usó. |
| Rollback de la actualización sola | `project-os rollback` de la transacción restauró 31 archivos: 30 operaciones más `state.json`. Después `package.json` y `package-lock.json` vuelven a su versión de Git y `npm ci` instala 0.2.0. El sync de 0.2.0 dio IN_SYNC y el árbol quedó sin cambios. |

El ensayo de rollback del árbol final, con todas las transacciones del change, está en la sección [Ensayo final de rollback y archive](#ensayo-final-de-rollback-y-archive-4-de-octubre-de-2026).

## Actualización aplicada (4 de octubre de 2026)

1. `engines` de `package.json` pasó a `^22.22.0 || ^24.18.0`, el rango del constructor 1.0.0 y de su blueprint.
2. `npm install --save-dev --save-exact create-project-engineering-os@1.0.0`.
3. El plan de `project-os upgrade --check` fue igual, operación por operación, al de la copia de prueba:
   - 14 creaciones: reglas por archivo para Claude, Cursor y Copilot, `.project-constructor/toolchain.mjs` y `.project-os/tool-catalog.json`;
   - 16 actualizaciones: instrucciones generadas, el workflow, el manifiesto, el envoltorio de OpenSpec, cuatro schemas, `CLAUDE.md`, tres documentos de `docs/engineering/` y el lockfile;
   - 0 conflictos.
4. `.project-os/profiles.json` y `.project-constructor/config.json` no cambiaron: `documentation` y `harness-tooling` siguen siendo los únicos perfiles activos.

**Transacciones del constructor en este change.** Sus journals viven solo en esta copia, porque `.project-constructor/transactions/` está ignorado.

| Transacción | Qué hizo |
|---|---|
| `tx-2026-10-04T17-36-30-165Z-29c5c0d8` | La actualización: 30 operaciones (14 creaciones y 16 actualizaciones) más `state.json`. |
| `tx-2026-10-04T17-44-23-035Z-71b66bd2` | `sync` que registró en `state.json` el hash nuevo de `openspec/config.yaml`. |
| `tx-2026-10-04T18-19-50-588Z-c9550355` | `sync` de la matriz de capacidades y la política de readiness: siete espejos regenerados. |
| `tx-2026-10-04T18-25-37-096Z-d6d50ac4` | `sync` del hash de `openspec/config.yaml`, después de agregar las definiciones de D-042. |
| `tx-2026-10-04T18-27-25-401Z-08fd5c72` | `sync` del texto corregido de `.project-os/instructions.md`: seis espejos regenerados. |
| `tx-2026-10-04T18-27-54-411Z-30393e85` | `sync` del hash de `openspec/config.yaml`, después de corregir la frase sobre la etapa. |
| `tx-2026-10-04T22-33-51-912Z-258e6f1e` | `sync` de la matriz con las superficies de Copilot corregidas: siete espejos regenerados. |
| `tx-2026-10-04T22-34-40-344Z-b74bca66` | `sync` del texto de las instrucciones ("technical discovery") y del contexto de OpenSpec: seis espejos regenerados. |
| `tx-2026-10-04T22-44-43-555Z-a87a2d18` | `sync` de la celda de Copilot ajustada a la tabla oficial completa: siete espejos regenerados. |
| `tx-2026-10-04T22-45-18-154Z-2fc0f100` | `sync` del hash del registro de deuda, después de capturar la evaluación del change. |

**Qué cambia para quien trabaja en el repositorio:**
- **Node:** se requiere Node 22.22 o posterior, o 24.18 o posterior; se recomienda 24.
- **CI advisory:** el workflow del constructor corre con Node 22.22.0 y 24.x en Ubuntu, Windows y macOS.
- **Reglas por ruta:** Claude, Cursor y Copilot reciben un archivo por regla, que conserva sus globs. Son 3 de los 5 harness; Codex y OpenCode siguen leyéndolas en `AGENTS.md`.
- **Superficie `documentation`:** todo change la declara (D-042), y el validador de residencia lo comprueba en el gate de archivo.
- **Purpose de las specs:** opsx-check falla si una spec conserva el texto que siembra el archive. Cada change que cree una spec debe redactar su Purpose después del archivo.
- **Catálogo de herramientas:** `.project-os/tool-catalog.json` describe cuatro herramientas, todas sin habilitar. Solo lo lee el comando de solo lectura `tool-catalog`, y su política dice que registrar no activa.
- **Instrucciones de los agentes:** el párrafo que decía que el repositorio estaba en bootstrap y pedía no elegir framework ahora dice que la arquitectura está aprobada. Vive en `.project-os/instructions.md`, que es del proyecto. El valor `stage` sigue en `environment-bootstrap` porque 1.0.0 no admite otro.

## Deudas que la actualización hizo visibles

- **Purpose de las specs:** seis specs tenían el texto que siembra el archive. Cada una tiene ahora una o dos frases sobre el contrato que posee; dos se ajustaron después de la revisión (m10). opsx-check pasó de 6 FAIL a 0, con 28 PASS.
- **Recibo de CI local:** el recibo del 1 de septiembre correspondía al workflow de 0.2.0, y el doctor 1.0.0 lo marcaba como inválido. Para no fabricar evidencia:
  1. se retiró el recibo viejo, y el doctor pasó de FAIL a WARN por recibo ausente;
  2. se ejecutaron los seis pasos del workflow (`npm ci`, sync, opsx, doctor JSON, debt y OpenSpec), todos con código 0. El doctor dio PASS con 13 PASS, 0 FAIL, 3 WARN y 13 SKIP, y OpenSpec, 8 de 8;
  3. el recibo nuevo registra el hash del workflow (`cf4de34d…`), el runner local, los pasos y sus códigos;
  4. el doctor posterior da PASS con 14 PASS, 0 FAIL y 2 WARN esperados.

  Los 13 SKIP son 7 perfiles inactivos, 3 señales de MCP y 3 de code-intelligence.
- **Matriz de capacidades:** las celdas `pathRules` de Claude, Cursor y Copilot en `.project-os/harness-capabilities.json`, que es del proyecto, todavía decían que el constructor escribía un archivo agregado sin selección por ruta. Se copiaron de la semilla 1.0.0, verificadas por el autor del constructor el 5 de septiembre de 2026, y el `sync` regeneró los espejos. La re-verificación encontró que la celda de Copilot de la semilla excluía el cloud agent y la revisión de código. La [tabla oficial de soporte](https://docs.github.com/en/copilot/reference/custom-instructions-support), consultada el 4 de octubre de 2026, dice que los dos leen `.github/instructions`, así que se corrigieron sus superficies. La verificación final, leyendo el artículo oficial completo, precisó la celda:
  - **leen las reglas por ruta:** en GitHub.com, el cloud agent y la revisión de código; la CLI; en VS Code, el Chat y el cloud agent; en Visual Studio, el Chat; y en JetBrains y Xcode, Chat, cloud agent y revisión;
  - **no las leen:** el Chat de GitHub.com, el Chat de Eclipse ni la revisión de código de VS Code y Visual Studio, que solo usan las instrucciones de todo el repositorio. También se quitó de las tres celdas una frase de la semilla que ya no aplicaba después de migrar.

## Mecanismo de D-042 probado con changes ficticios

En una copia del árbol del change, un script llamó al gate de archivo de 1.0.0 con un change ficticio y siete variantes de su readiness:

| Caso | `readiness.validations` | `readiness.evidence` |
|---|---|---|
| A. `data-migration-sync` declarado sin su evidencia | FAIL: faltan sus 4 validaciones | FAIL: faltan sus 3 evidencias manuales |
| B. Sus validaciones "no aplica" con una condición inventada | FAIL | PASS |
| C. "No aplica" con la condición exacta del perfil | PASS | PASS |
| D. Con toda su evidencia | PASS | PASS |
| E. Política con `product-surface-review`, sin esa evidencia | PASS | FAIL: falta `product-surface-review` |
| F. Con `product-surface-review` verificada | PASS | PASS |
| G. `product-surface-review` "no aplica" | PASS | FAIL: `documentation` no admite "no aplica" |

**Conclusión:** el gate exige la evidencia de cada superficie declarada y la revisión de superficies. Verifica la estructura, no la veracidad: el caso C pasa aunque contradiga la superficie declarada, igual que pasaría una evidencia falsa. Por eso D-042 hace que la revisión adversarial trate esa contradicción, o una superficie omitida, como Blocker.

## Archive de prueba

La primera delta quitaba los dos escenarios vigentes del requisito, y OpenSpec 1.6.0 se niega a archivar un bloque modificado que pierde escenarios. Ni `validate --strict` ni el readiness lo detectan; lo encontró la revisión adversarial (B1). La delta corregida conserva los dos nombres con contenido nuevo. En una copia, el archive terminó con "Specs updated successfully", la spec conservó su Purpose, opsx-check quedó en 28 PASS y OpenSpec en 7 de 7.

**Lección:** antes de archivar un change con una delta MODIFIED, ensayar el archive en una copia.

## Ensayo final de rollback y archive (4 de octubre de 2026)

Se hicieron dos copias del árbol final, con los diez journals de las transacciones.

**Rollback antes del merge.**
1. `project-os rollback` de las diez transacciones en orden inverso, desde `2fc0f100` hasta `29c5c0d8`: todas quedaron `ROLLED_BACK`, con 1, 8, 7, 8, 1, 7, 1, 8, 1 y 31 restauraciones.
2. Se restauraron desde `main` `package.json`, `package-lock.json`, el recibo de CI, `openspec/config.yaml`, `harness-capabilities.json`, `readiness-policy.json`, `instructions.md` y el registro de deuda, y `npm ci` instaló 0.2.0. El sync dio IN_SYNC.
3. En ese punto el doctor de 0.2.0 marcó FAIL en `debt.health`, porque la evaluación de este change seguía en el árbol sin su registro. Es el estado intermedio esperado: se resuelve con el paso siguiente.
4. Se revirtieron la documentación, las specs, el validador y los archivos nuevos (el workflow, la evaluación de deuda, esta nota y el change). La copia quedó **idéntica a `main`**, sin cambios en `git status`, con sync IN_SYNC, doctor PASS (15 PASS, 1 WARN y 13 SKIP), deuda 4/5 y OpenSpec 7 de 7.

**Rollback después del merge:** el revisor simuló el merge y `git revert -m 1`. El árbol quedó igual a `main`, con 0.2.0, sync IN_SYNC y doctor PASS.

**Archive:** en la otra copia, el archive terminó con "Specs updated successfully". La spec conservó su Purpose y sus 31 escenarios, opsx-check dio 28 PASS, OpenSpec 7 de 7 y el sync IN_SYNC.

## Validaciones (4 de octubre de 2026, estado final antes del archivo)

| Validación | Comando o método | Resultado |
|---|---|---|
| OpenSpec estricto | `npm run openspec:validate` | PASS: 8 de 8 (7 specs y el change) |
| Revisión de guías y fuentes privadas | `npm run residency:state:check` | PASS en `residency-state-review` y en `private-sources` |
| Pruebas del validador de residencia | `npm run residency:state:test` | PASS: 19 de 19, con 3 pruebas negativas nuevas y su control de mutación |
| Enlaces relativos y dos saltos | Comprobador Markdown de solo lectura | 286 enlaces en 181 archivos, 0 rotos. El README raíz llega a E-010 y a las decisiones en 2 saltos; AGENTS.md sigue sin llegar, como registra debt-bf0200baa373 |
| Estructura de tablas | Revisión de solo lectura de las tablas Markdown | 144 tablas, 0 problemas |
| Constructor: sync, OPSX y deuda | `npm run project-os:check` | `IN_SYNC`; opsx-check 28 PASS y 0 FAIL; deuda PASS, con el plan en 4/5 unidades y 7 ítems |
| Segunda ejecución | `npm run project-os:bootstrap` | `IN_SYNC`, sin mutación ni transacción |
| Doctor | `npm run project-os:doctor:json` | PASS: 14 PASS, 0 FAIL, 2 WARN esperados (árbol de trabajo con el change en curso; el doctor no sincroniza GitHub) y 13 SKIP |
| Gate de propose con 1.0.0 | `npm run sdd:ready:propose -- --issue 103` | 13 PASS, 0 FAIL |
| Workflow de firmas | `npm ci --ignore-scripts`, `npm audit signatures` y la comparación con el tarball, en una copia | Código 0 en limpio; código 1 con una alteración; código 0 después de reinstalar |
| Barrido de secretos | Script fuera del repositorio, con los 12 valores reales de los archivos ignorados | 0 valores reales en 385 fuentes; 3 patrones que son falsos positivos conocidos: el slug de una URL del foro de Cloudflare en el ADR y el valor de prueba `no-es-un-jwt` en dos pruebas del spike |
| Barrido de datos privados | Script fuera del repositorio, sobre los archivos del change, #103 y #104 | Solo falsos positivos: el literal `$1` leído como monto |

## Deuda capturada (4 de octubre de 2026)

La evaluación del change tiene resultado `debt` solo con mejoras opcionales, que no consumen presupuesto. El plan `product-roadmap` sigue en 4/5 unidades, sin pausa:

| Ítem | Mejora |
|---|---|
| `debt-1fd047d35b49` | Que el constructor conserve `integrity` en su entrada del lockfile. Hoy lo compensa el workflow de firmas. |
| `debt-61f49cf703c0` | Que el workflow del constructor fije una versión exacta de Node 24. |
| `debt-43b880ec91b2` | Comprobar automáticamente las superficies de producto por rutas, cuando existan rutas de producto. |
| `debt-43b753fcac7d` | Corregir en la semilla del constructor las superficies de Copilot para las reglas por ruta. |

Las notas de la evaluación reanclan debt-822796e64295 a la instalación de las dependencias Expo de producto, y confirman que la excepción de debt-bf0200baa373 sigue siendo válida.

## Defectos heredados del cierre de #88

Se encontraron al preparar este change y se corrigieron en él:

| Defecto | Causa | Corrección |
|---|---|---|
| Una fila de [04-history](../04-history.md) empezaba con `$1\|`, así que la tabla tenía una columna de más y perdía el efecto. | Un script de edición usó `$1` en un reemplazo que no lo interpola. | Se quitó el prefijo. Una revisión de solo lectura de las 131 tablas Markdown rastreadas en `main` encontró solo esa fila, y después ninguna. |
| D-041 seguía listando como pendientes el arranque en frío sin red en Chrome Android y el reinicio en frío de la app, que pasaron el 3 de octubre. | El cierre actualizó el ADR, E-009 y la historia, pero no la lista de D-041. | Se retiraron de la lista, con una nota de corrección en D-041. |

**Lección:** después de una edición con script, revisar también la estructura de las tablas, no solo los enlaces.

## Observaciones clasificadas

- **Lockfile sin `integrity` para el constructor.** La entrada `node_modules/create-project-engineering-os` no trae `integrity`: hay 81 entradas `resolved` y 80 `integrity`. Ya pasaba con 0.2.0.
  - **Causa:** el lockfile es del proyecto, pero la actualización del constructor lo normaliza y su función `exactPackageEntry` quita el `integrity` que npm había grabado. Si se edita a mano, el sync marca deriva.
  - **Riesgo:** bajo pero activo, porque `npm ci` no compara el tarball del constructor con un hash fijado.
  - **Compensación:** el workflow nuevo `supply-chain-signatures.yml` corre en cada PR que toca `package.json` o el lockfile:
    - `npm audit signatures` verifica la firma del registro sobre el integrity publicado de cada paquete, y las atestaciones de procedencia. Localmente dio 81 firmas y 10 atestaciones, entre ellas la del constructor 1.0.0, con 0 inválidas. No revisa los archivos instalados: la re-verificación mostró que una alteración en `node_modules` no cambia su resultado (M3);
    - por eso un segundo paso descarga el tarball publicado del constructor, comprueba que su sha512 sea el integrity firmado y compara su contenido con `node_modules/create-project-engineering-os`. En una copia coincidió y detectó una línea agregada a `src/doctor.mjs`; después de reinstalar volvió a coincidir.
  - **Mejora sugerida:** que el constructor conserve `integrity`. Se registra como mejora opcional en la deuda; abrir el issue en el repositorio del constructor queda a decisión de Ignacio.
- **Node 24.x flotante en el CI del constructor.** El workflow pertenece al constructor, y fijarlo aquí produciría deriva. Cada ejecución registra la versión exacta. Se registra como mejora opcional para el constructor.
- **Revisión de la política de Node del constructor (28 de octubre de 2026).** Es una revisión programada por el autor del constructor en su `COMPATIBILITY_MATRIX.md`. No cambia este repositorio.
- **Deuda debt-822796e64295.** Su remediación decía "antes de activar perfiles de producción". Con D-042, eso puede no ocurrir antes de instalar Expo en el producto, así que se atiende antes de instalar las dependencias Expo de producto (D-042).
- **Deuda debt-bf0200baa373.** Su excepción sigue siendo correcta. Se probó en una copia que un enlace en `.project-os/instructions.md` se copia tal cual a los espejos de `.cursor/rules/`, `.github/` y `.opencode/`, donde el enlace relativo se rompe.
- **Archivos sin rastrear ajenos al change.** Diez `SKILL.md` de OpenSpec en `.agents/skills/`, del 29 de septiembre, y `.claude/launch.json`, del 30 de septiembre. No se commitean ni se borran. En la copia local hacen crecer el WARN `git.working-tree`; el CI no los tiene.

## Revisión adversarial independiente (4 de octubre de 2026)

Un revisor con contexto limpio revisó el change en solo lectura. Hizo sus experimentos en clones propios (`npm ci`, rollback, archive, merge y revert simulados). Un `grep` suyo listó por nombre un archivo de la carpeta privada, sin abrirlo.

Resultado: **1 Blocker, 2 Majors, 10 Minors y 3 Questions.**

| ID | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| B1 | Blocker | La delta MODIFIED quitaba los dos escenarios vigentes y OpenSpec abortaría el archive. | Se conservan los dos nombres con contenido nuevo. Archive de prueba exitoso en una copia; se agrega como validación (tarea 5.4). |
| M1 | Major | Se documentaba "una sola transacción", pero había una segunda, y el rollback descrito fallaba con `ROLLBACK_CONFLICT`. | Se documentan todas las transacciones y el rollback en orden inverso, con los archivos del proyecto que se restauran desde `main`. Se ensaya sobre una copia del árbol final. |
| M2 | Major | D-042 no definía "change de producto" ni "toca", y #32, que es de diseño, no podía cerrar con honestidad. | D-042, el ADR y la spec definen change de producto y change de diseño, y usan la condición de "no aplica" de cada perfil como criterio. Una condición más estrecha se agrega con un change gobernado. Se explica el caso de #32. |
| m1 | Minor | Se exageraba el control: ningún gate detecta una superficie omitida, y el CI no ejecuta las validaciones de producto. | `product-surface-review` pasa a ser evidencia exigida por el gate (casos E a G). Los textos dicen que el gate verifica estructura, no veracidad, y D-042 pide citar el CI o el comando de cada validación automática. |
| m2 | Minor | La delta afirmaba que la migración hacía exigible el mecanismo, cuando existe igual en 0.2.0. Además agregaba una obligación sobre los perfiles de bootstrap, tenía un escenario tautológico y sugería un change por perfil. | Se reescribió la delta: la condición es que #103 se archive y se cierre, el escenario es verificable con el gate de propose y la activación no exige un change por perfil. |
| m3 | Minor | D-038 quedaba "precisada" aunque su texto ya no se cumple, y los resúmenes omitían la segunda condición. | D-038 queda sustituida en parte, siguiendo la convención de D-025. Las guías, la historia y esta nota incluyen las dos condiciones. |
| m4 | Minor | Cifras imprecisas: los SKIP, las pruebas del validador, el dueño del lockfile y su `integrity`, los 31 cambios y la segunda ejecución. | Se corrigieron en esta nota. El `integrity` se clasifica como riesgo bajo pero activo, con compensación en el CI. |
| m5 | Minor | La matriz de capacidades seguía describiendo 0.2.0, el CI usa `24.x` flotante y se exageraba "para cada harness". | Se migraron las tres celdas, se declara la degradación del CI y se precisan los 3 de 5 harness. |
| m6 | Minor | El backlog listaba menos cambios sin horas que la guía 05, y el índice tenía la fecha vieja. | Se alinearon. |
| m7 | Minor | El gate de propose no tenía registro persistente y faltaban las horas reales. | Se registran en esta nota: 13 PASS, y horas reales sin dato. |
| m8 | Minor | Archivos sin rastrear ajenos al change. | Se clasifican arriba. Los commits usan rutas explícitas. |
| m9 | Minor | La sección Why de la propuesta pasaba de 1000 caracteres. | Se acortó a 572. |
| m10 | Minor | Dos Purpose: uno omitía los spikes aislados, y el otro se leía como condición suficiente. | Se ajustaron. |
| Q1 | Question | ¿Dónde se rastrea la activación global diferida? | Se abrió #104, bloqueado hasta una versión publicada con expedientes, y #103 se retituló. |
| Q2 | Question | ¿Reanclar debt-822796e64295? | Se atiende antes de instalar las dependencias Expo de producto (D-042 y la nota de la deuda). |
| Q3 | Question | Las instrucciones seguían diciendo "no elijas framework". | Se corrigió el texto en su fuente, `.project-os/instructions.md`, que es del proyecto. |

**Hallazgo propio durante las correcciones:** el texto de la etapa vive en `.project-os/instructions.md`, que es del proyecto, así que la deriva de Q3 se corrigió en la fuente en lugar de solo registrarla.

## Re-verificación (4 de octubre de 2026)

El mismo revisor re-verificó las correcciones en clones propios, con un archive real, el rollback en orden inverso de las seis transacciones de ese momento y un merge con revert simulados. Resultado: **0 Blockers, 1 Major, 4 Minors y 1 Question.** Tres hallazgos fueron regresiones de las correcciones, dos de ellas de sugerencias de la primera revisión.

| ID | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| M3 | Major (regresión) | `npm audit signatures` no compensa el `integrity` faltante: verifica lo publicado, no lo instalado. | El workflow agrega la comparación con el tarball publicado, probada con una alteración. Los textos dicen qué verifica cada paso. |
| m11 | Minor | El rollback del readiness omitía `instructions.md` y el workflow nuevo, el diseño y la propuesta no nombraban todas las transacciones, y el ensayo del árbol final faltaba. | El readiness lista todos los archivos. El diseño y la propuesta remiten a la lista completa de esta nota, y el ensayo final se hace antes del archivo. |
| m12 | Minor (regresión) | La celda de Copilot de la semilla excluía superficies que sí leen las reglas, y las tres celdas tenían una frase que ya no aplicaba. | Se corrigió según la tabla oficial de soporte (transacción `258e6f1e`). |
| m13 | Minor (regresión) | Sin la superficie `documentation` obligatoria, un change podía marcar "no aplica" en `product-surface-review` con la condición de otro perfil y pasar el gate. Además, "toca" era ambiguo frente a condiciones más estrechas. | D-042, el ADR, la delta y el contexto de OpenSpec exigen `documentation` en todo change, y "toca" se refiere a la condición que excluye el perfil completo. El validador de residencia lo comprueba: 19 de 19 pruebas, con 3 negativas nuevas que fallan si se quita la comprobación. |
| m14 | Minor | El ADR y la guía 04 decían "precisa", las instrucciones decían "product discovery" aunque #35 y #37 siguen abiertos, y había una errata en esta nota. | Se unificó a "sustituye en parte", y las instrucciones y el contexto dicen "technical discovery" (transacción `b74bca66`). |
| Q4 | Question | Las ampliaciones del 4 de octubre cambian el gate de todos los changes futuros, pero Ignacio solo aprobó el camino el 3 de octubre. | D-042 distingue el camino aprobado de las ampliaciones del change. #103 tiene una adenda que las lista, e Ignacio las aprobó el 4 de octubre ([aprobación en #103](https://github.com/IgnacioBarEsp/maca-cotizador/issues/103#issuecomment-5986867782)). |

## Verificación final (4 de octubre de 2026)

El revisor verificó las correcciones de la re-verificación y no encontró regresiones nuevas. Resultado: **0 Blockers, 0 Majors, 1 Minor y 0 Questions.**

En clones propios repitió:
- el archive real, sin regresión de B1;
- el paso nuevo del workflow: código 0 en limpio y 1 con una línea agregada o con un archivo extra;
- el control de mutación del validador;
- el rollback de las ocho transacciones de ese momento.

| ID | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| m15 | Minor | La celda de Copilot todavía no coincidía del todo con la tabla oficial: el Chat de GitHub.com no lee las reglas por ruta, faltaban VS Code y JetBrains, y la revisión de código de VS Code y Visual Studio solo usa las instrucciones de todo el repositorio. | Se leyó el artículo oficial completo y la celda se ajustó superficie por superficie (transacción `a87a2d18`). |
