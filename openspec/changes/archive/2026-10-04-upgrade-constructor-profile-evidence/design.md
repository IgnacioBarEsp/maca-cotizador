## Context

- **El issue:** [#103](https://github.com/IgnacioBarEsp/maca-cotizador/issues/103) registra la migración que pide D-038 antes del primer change de producto (#32). La revisión adversarial de #88 lo pidió como dependencia de #32 (hallazgo A21).
- **El plan:** Ignacio eligió la opción recomendada el 3 de octubre de 2026 ([comentario en #103](https://github.com/IgnacioBarEsp/maca-cotizador/issues/103#issuecomment-5976615184)): actualizar el constructor a 1.0.0 y exigir la evidencia de los perfiles por change, hasta que el constructor pueda verificar expedientes por perfil.
- **Lo que hacen las versiones del constructor:**

| Versión | Readiness | Doctor con un perfil técnico activo |
|---|---|---|
| 0.2.0 (instalada antes) | Exige que los perfiles activos sean exactamente `documentation` y `harness-tooling` | No aplica: el readiness falla antes |
| 1.0.0 (última publicada, 23 de septiembre de 2026) | Exige esos dos perfiles y acepta otros con `activationDecision` | FAIL por perfil: "sin probe de Ola 0" |
| Rama principal, sin publicar ([PR #194](https://github.com/IgnacioBarEsp/project-engineering-os/pull/194) y #195) | Igual que 1.0.0 | Pide un expediente por perfil, con hashes de configuración y de perfil, validaciones, evidencia manual, casos negativos, rollback, gate de cierre y una vigencia de 30 días como máximo |

- **El mecanismo que ya existe en las dos versiones:** las funciones que calculan la evidencia del gate de archivo son iguales en 0.2.0 y en 1.0.0. Las superficies de un change pueden ser cualquier perfil conocido, activo o no, y el gate suma:
  - las validaciones del catálogo de `.project-os/readiness-policy.json` que pertenecen a esos perfiles;
  - las `automaticValidations` de esos perfiles;
  - su `manualEvidence`.

  Cada validación debe quedar `passed` con evidencia, o no aplicable con una condición que el propio perfil permita. Faltar, quedar pendiente u omitirse es FAIL. Cada perfil técnico tiene una sola condición de "no aplica", que niega todo el perfil.
- **Pruebas en copias aisladas** (3 y 4 de octubre de 2026): la actualización, la secuencia, el rollback, el archive de prueba y los casos del gate están en [E-010](../../../../docs/residencia/evidence/E-010-constructor-upgrade-profile-evidence.md).

**Restricciones:**
- el doctor es de solo lectura;
- no se activan perfiles sin evidencia real;
- no hay código de producto en este change;
- la etapa `environment-bootstrap` no cambia;
- el entorno local usa Node 24.18.0 y npm 11.16.0.

**Contexto acotado afectado:**

| Contexto | Dueño | Invariantes | Contrato con los demás |
|---|---|---|---|
| Gobierno del repositorio (constructor, OpenSpec y gates) | Ignacio | Las validaciones faltantes, omitidas o canceladas nunca cuentan como éxito; los archivos del constructor solo cambian por sus transacciones; los perfiles activos coinciden en `profiles.json` y `config.json` | Readiness de propose y archive, doctor, sync y CI advisory |

## Goals / Non-Goals

**Goals:**
- Dejar el constructor en la última versión publicada, con sus transacciones registradas y reversibles.
- Hacer que un change de producto no pueda archivarse sin la evidencia de los perfiles que declara, y que todo change deje registrada su revisión de superficies.
- Escribir las condiciones exactas para activar globalmente cada perfil, y rastrearlas en #104.
- Resolver las deudas que la actualización hace visibles: el Purpose de las specs, el recibo de CI local y la matriz de capacidades desactualizada.

**Non-Goals:**
- Activar perfiles técnicos, cambiar la etapa del constructor o publicar una versión nueva del constructor.
- Código o dependencias de producto, y cambios en los spikes.
- Habilitar herramientas o servidores MCP del catálogo nuevo.

## Decisions

### 1. Actualizar a 1.0.0 y no quedarse en 0.2.0

| Opción | Resultado | Decisión |
|---|---|---|
| Quedarse en 0.2.0 y declarar superficies | Funciona, pero mantiene Node 20 (sin soporte desde abril de 2026) y pierde el gate de Purpose y las reglas por archivo | Descartada |
| **1.0.0 publicada** | Readiness compatible con perfiles condicionales, Node 22 y 24, Purpose verificado y 0 conflictos en la prueba | **Elegida** |
| Rama principal sin publicar, por dependencia de Git | Tendría los expedientes, pero sin versión publicada, firma ni CHANGELOG; contradice las versiones exactas | Descartada |
| Esperar la versión siguiente | Bloquea #32 sin fecha | Descartada |

El constructor es un paquete propio con licencia MIT y sin costo. La actualización usa `--save-exact`.

### 2. Evidencia por change en lugar de activación global (D-042)

- Activar los cinco perfiles con 1.0.0 haría fallar el doctor en el CI y en el gate de archivo, porque cada perfil técnico activo da FAIL sin probe.
- Mantenerlos inactivos sin otra regla dejaría a #32 y a los módulos sin exigencia de evidencia.
- **Definiciones:**
  - un **change de producto** agrega o modifica algo que corre o se distribuye para MACA: código, dependencias o configuración de producto, esquemas o migraciones en código, contratos del servidor, builds o despliegues;
  - un **change de diseño**, como un diagrama, un diccionario de datos, criterios de aceptación o un prototipo que no es código de producto, no es de producto;
  - un change **toca** un perfil cuando la condición de `profiles.json` que excluye al perfil completo es falsa para él. Así la regla usa el texto que ya trae el catálogo, en lugar de una lista propia. Las condiciones más estrechas, si un change gobernado las agrega, solo eximen validaciones o evidencias concretas de un perfil declarado.
- **Superficies y gate:** cada change de producto declara en `surfaces` los perfiles que toca, y el gate de archivo exige su evidencia. Como cada perfil tiene una sola condición de "no aplica", declarar un perfil exige toda su evidencia. Si un perfil necesita una condición más estrecha, primero se agrega a `profiles.json` (archivo del proyecto) con un change gobernado.
- **Revisión de superficies (`product-surface-review`):** se agrega a `requiredEvidenceIds` de la política de readiness. Todo change registra qué perfiles toca y por qué no aplican los demás; un change de diseño, los que declarará su implementación. El perfil `documentation` no admite "no aplica", así que el gate exige esa evidencia verificada siempre que el change declare `documentation`. Por eso todo change declara esa superficie, y el validador de residencia, que corre en el gate de archivo, lo comprueba con tres pruebas negativas y un control de mutación. Sin esa regla, un change que solo declara `ui` podría marcar "no aplica" en `product-surface-review` con la condición de `ui` y pasar el gate.
- **Límite del gate:** verifica la estructura de la evidencia, no su veracidad. Un "no aplica" con la condición exacta de un perfil declarado pasa el gate, igual que una evidencia falsa. Por eso la revisión adversarial trata como Blocker una superficie omitida o un "no aplica" contradictorio.
- **Validaciones automáticas de producto:** el catálogo no tiene un runner local para ellas, así que su evidencia cita una ejecución de CI o el comando local y su salida.
- **Activación global (#104):** un perfil se activa en un change acotado cuando una versión publicada del constructor verifica sus expedientes y el perfil tiene evidencia real. El change agrega `activationDecision` y el expediente, y comprueba que el doctor, el sync y el readiness pasen.
- **Comprobación automática por rutas:** se descarta por ahora, porque todavía no existen rutas de producto. La revisión de superficies y la revisión adversarial la sustituyen.

**Caso de #32:** si solo produce el diagrama ER y el diccionario, es un change de diseño. No declara perfiles técnicos, y su revisión de superficies anota que el change que implemente el esquema declarará `data-migration-sync`, y probablemente `auth-security` por los datos personales de clientes. Así #32 puede cerrar con honestidad, y el ensayo de restauración queda donde lo pone el ADR-001 (sección 12, paso 4), antes de los módulos.

### 3. Secuencia de la actualización y transacciones

1. Fijar `engines` en `^22.22.0 || ^24.18.0`, el rango del constructor 1.0.0 y de su blueprint.
2. `npm install --save-dev --save-exact create-project-engineering-os@1.0.0`.
3. `project-os upgrade --check` para guardar el plan, y revisar que no haya conflictos ni archivos del proyecto fuera de los esperados.
4. `project-os upgrade --apply`: transacción `29c5c0d8`, que también normaliza el lockfile.
5. Cada edición posterior de un archivo del proyecto que el constructor registra (el contexto de OpenSpec, la matriz de capacidades, la política de readiness, las instrucciones y el registro de deuda) se cierra con un `project-os sync`, que crea su propia transacción y regenera los espejos que correspondan. La lista completa y su orden están en E-010.

Hacer el paso 1 antes del 2 evita una transacción extra solo para el lockfile, como mostró la prueba.

### 4. Purpose de las specs

Cada una de las seis specs recibe una o dos frases sobre el contrato observable que posee. El texto se escribe en las specs vigentes durante el apply, porque las deltas de OpenSpec solo cambian requisitos. Un archive de prueba en una copia confirmó que la spec `production-architecture-decision` conserva su Purpose.

La delta MODIFIED conserva los nombres de los dos escenarios vigentes, porque OpenSpec 1.6.0 no archiva un bloque modificado que pierde escenarios. Ni `validate --strict` ni el readiness lo detectan, así que el archive de prueba en una copia queda como validación del change.

### 5. Recibo de CI local

El doctor compara `configHash` con el SHA-256 del workflow con saltos de línea LF. El recibo viejo no corresponde al workflow nuevo, y un recibo inválido da FAIL, mientras que uno ausente da WARN. Para no fabricar evidencia:
1. se retira el recibo viejo de la carpeta de trabajo;
2. se ejecutan los seis pasos del workflow (`npm ci`, sync, opsx, doctor JSON, debt y OpenSpec) y se guardan sus códigos de salida;
3. el recibo nuevo registra el hash, el runner local, los pasos, los códigos y el veredicto del doctor de esa ejecución;
4. una ejecución posterior del doctor confirma que el recibo es válido.

### 6. Matriz de capacidades de los harness

`.project-os/harness-capabilities.json` pertenece al proyecto, y la actualización no lo toca. Sus celdas `pathRules` de Claude, Cursor y Copilot todavía decían que el constructor escribía un archivo agregado, sin selección por ruta, y eso dejó de ser cierto con 1.0.0. Se copian esas tres celdas de la semilla 1.0.0, verificadas por el autor del constructor el 5 de septiembre de 2026, y el `sync` regenera los espejos. La celda de Copilot de la semilla excluía el cloud agent y la revisión de código; la tabla oficial de soporte, consultada el 4 de octubre de 2026, dice que los dos leen `.github/instructions`, así que sus superficies se corrigen según esa fuente. Codex y OpenCode siguen leyendo las reglas por ruta desde `AGENTS.md`.

### 7. Degradaciones declaradas

- **Node 24.x en el CI:** el workflow, que pertenece al constructor, usa `24.x` flotante, contra la regla de versiones exactas. Editarlo produciría deriva. Cada ejecución del CI registra la versión exacta, y el entorno local usa 24.18.0.
- **Etapa del constructor:** el valor `stage` sigue en `environment-bootstrap` porque 1.0.0 no admite otro. El texto que pedía no elegir framework vive en `.project-os/instructions.md`, que es del proyecto, así que se corrige en la fuente: dice que la arquitectura está aprobada y que el producto entra por changes SDD con sus superficies. Un `sync` regenera los seis espejos (transacción `08fd5c72`). El texto no lleva enlaces, porque los espejos viven en carpetas distintas y un enlace relativo se rompería en tres de ellos.
- **Lockfile:** la entrada del constructor no lleva `integrity`, porque la normalización del constructor (`exactPackageEntry`) la quita, como ya pasaba con 0.2.0. Editar el lockfile a mano produce deriva. Para que `npm ci` no instale el constructor sin una verificación, un workflow nuevo del proyecto, `supply-chain-signatures.yml`, corre en cada PR que toca `package.json` o el lockfile. Hace dos cosas:
  - `npm audit signatures` verifica la firma del registro sobre el integrity publicado de cada paquete y las atestaciones de procedencia, incluida la del constructor 1.0.0. No revisa los archivos instalados;
  - descarga el tarball publicado del constructor, comprueba que su sha512 sea ese integrity firmado y compara su contenido con `node_modules/create-project-engineering-os`. En una copia, una alteración de prueba se detectó.

  Conservar `integrity` queda como mejora sugerida al constructor.

### 8. Defectos heredados del cierre de #88

- Una fila de la historia empezaba con `$1|`, un reemplazo de regex que no se interpoló, y la tabla se desalineaba.
- D-041 seguía listando como pendientes dos gates que pasaron el 3 de octubre.

Se corrigen los dos. A las validaciones del change se agrega una revisión de la estructura de las tablas Markdown rastreadas.

## Risks / Trade-offs

- **[Cambio incompatible de Node]** → El entorno local usa 24.18.0 y el workflow de los spikes usa 22.22.0; `engines` se alinea y el CI cubre 22.22.0 y 24.x en tres sistemas operativos.
- **[Que la actualización sobrescriba archivos del proyecto]** → Plan revisado antes de aplicar, con 0 conflictos. Del proyecto solo cambian el lockfile, que se normaliza, y la semilla `tool-catalog.json`, que no activa nada.
- **[Que un change omita una superficie o use un "no aplica" contradictorio]** → La revisión de superficies es obligatoria en el gate, la revisión adversarial lo trata como Blocker y la guía del plan de acción lo recuerda.
- **[Que declarar un perfil exija evidencia que todavía no se puede producir]** → La definición de change de diseño evita exigirla a #32. Si un change de producto necesita una condición más estrecha, se agrega con un change gobernado; nunca con la condición de todo el perfil.
- **[Que la versión con expedientes no se publique durante la residencia]** → La evidencia por change cubre los gates sin activación global, y #104 se cierra como no aplicable si no llega.
- **[Fecha de revisión de la política de Node del constructor, 28 de octubre de 2026]** → Es una revisión del autor del constructor y no cambia este repositorio; se anota en E-010.

## Migration Plan

1. Probar la secuencia en copias aisladas. Ya está hecho y queda en E-010.
2. Aplicar la secuencia de la decisión 3 en la rama del change.
3. Redactar los Purpose, regenerar el recibo de CI local, migrar la matriz y agregar `product-surface-review`.
4. Registrar D-042, la spec y la documentación.
5. Validar, ensayar el archive y el rollback en una copia del árbol final, revisar de forma adversarial y archivar.

**Rollback:**
- **antes del merge, en esta copia:** los journals de las transacciones viven solo aquí, porque `.project-constructor/transactions/` está ignorado. Se revierten las transacciones en orden inverso, desde la última hasta `29c5c0d8`. Después se restauran desde `main` los archivos del proyecto que cambiaron (`package.json`, `package-lock.json`, el recibo, `openspec/config.yaml`, `harness-capabilities.json`, `readiness-policy.json`, `instructions.md` y el registro de deuda), se ejecuta `npm ci` y se verifica que el sync dé IN_SYNC y el doctor PASS. La documentación, las specs, el validador de residencia y el workflow nuevo se revierten con Git;
- **después del merge:** revertir el PR con `git revert -m 1`, que devuelve el constructor a 0.2.0, sus archivos, el recibo anterior y la documentación;
- no hay datos ni servicios externos que restaurar.

## Open Questions

- Ninguna que bloquee. #104 decide qué perfiles activar cuando se publique la versión del constructor con expedientes.
