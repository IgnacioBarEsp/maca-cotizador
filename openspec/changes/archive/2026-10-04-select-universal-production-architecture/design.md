## Context

- **El issue:** [#88](https://github.com/IgnacioBarEsp/maca-cotizador/issues/88) pide un ADR que decida plataforma, almacenamiento local, backend, identidad, sincronización, respaldos, hosting, distribución, costos, perfiles y herramientas.
- **Antecedentes:**
  - el discovery ([07](../../../../docs/residencia/07-technical-discovery.md)) recomendó Expo / React Native;
  - el spike #33 validó el núcleo local-first contra un gateway en memoria;
  - #85 lo repitió en un Galaxy S21 y un iPhone 16 Pro.
- **Insumos del ADR:** el change #90 agregó los insumos 1 a 10 y los gates 8 a 10: avisos locales, folio, fusión de clientes, tombstones, imágenes, web sin conexión, seguridad del dispositivo, retención y operación a nombre de MACA.
- **Cambios durante el apply (1 al 3 de octubre de 2026):**
  - el respaldo pasó de la exportación REST a un respaldo lógico por binding, cifrado con la llave pública de MACA;
  - la web cifra sus datos con una llave derivada de una frase de acceso;
  - el servidor respeta un presupuesto de D1 por petición.

  Los tres vienen de los spikes y de la revisión adversarial ([E-009](../../../../docs/residencia/evidence/E-009-production-architecture-spikes.md)).
- **Entrevista y red team (30 de septiembre de 2026):** 13 preguntas y 28 hallazgos, todos resueltos. El spec privado tiene la propuesta completa (decisiones D1 a D37). Ignacio pidió que el asistente decida lo técnico pensando en su situación (planes gratuitos, un constructor nuevo en estas tecnologías, dos usuarias y algún cliente que consulte el catálogo) y que deje documentado cómo escalar.

**Restricciones:**
- 500 horas oficiales y una sola persona, con entrega el 18 de diciembre y el ADR el 16 de octubre;
- D-024 conserva todas las promesas, incluidas Android, iPhone y web sin conexión;
- D-023: cuentas y costos a nombre de MACA;
- D-007: privacidad de costos y recetas;
- D-019 y D-029: retención;
- el constructor 0.2.0 fija los perfiles activos en `documentation` y `harness-tooling`, y `config.json` sigue en `environment-bootstrap`.

**Contextos acotados que afecta la decisión:**

| Contexto | Dueño | Invariantes | Contrato con los demás |
|---|---|---|---|
| Dispositivo (app Expo o navegador) | Cada usuaria, en su dispositivo | Una operación local es durable antes de enviarse; nada local se pierde por cerrar sesión, caducar o fallar la red; los costos no salen en lo que se comparte | Protocolo de sincronización v1 (push y pull) y vínculo de dispositivo |
| Servidor de sincronización (Worker y D1) | Cuenta Cloudflare de MACA | Orden aceptado por el servidor; idempotencia por `opId`; el borrado gana; pagos solo por anexión; folio único o marcado; `seq` monótono entre épocas | Protocolo v1, versión de protocolo y época del dataset |
| Identidad | Firebase de MACA, solo al vincular | Solo las cuentas de MACA del allowlist (dos, o tres si la tablet es compartida); la credencial de dispositivo es revocable y caduca en el servidor | Token de Firebase verificado una sola vez al vincular |
| Respaldo y restauración (Workflows y KV) | Cuenta Cloudflare de MACA; la llave privada de las copias, en el gestor de contraseñas de MACA | Copias cifradas con la llave pública de MACA, que el Worker no puede leer; 12 mensuales sin datos personales; el registro de borrados se reaplica | Formato del respaldo lógico y procedimiento de época |

## Goals / Non-Goals

**Goals:**
- Versionar un ADR aprobado con evidencia, que cumpla los criterios originales de #88 y sostenga la base de USD 0.
- Probar con spikes acotados las cuatro incógnitas que deciden la arquitectura:
  - la atomicidad en D1;
  - el vínculo seguro con Firebase;
  - la web sin conexión;
  - SQLCipher en Android con SDK 57.
- Dejar un simulador de convergencia en CI que se reutilice en el código de producto.
- Entregar el documento de escalamiento que pidió Ignacio.

**Non-Goals:**
- Código de producto.
- Cuentas de producción de MACA o datos reales.
- La compra de la cuenta Apple.
- Publicar en las tiendas.
- Activar perfiles o actualizar el constructor.
- Instalar CodeGraph, GitNexus o MCP.
- Respaldos automáticos funcionando en este change: el pipeline queda diseñado en el ADR, y su ensayo es un gate previo a los datos reales.

## Decisions

### 1. Un solo change con el ADR, los spikes y la documentación

Los spikes son la evidencia de aprobación del mismo ADR, así que viven en el mismo change y en la misma rama. Así se mantiene un solo change grande activo.

**Alternativa:** un change por spike, como #33 y #85. Se descarta porque la aprobación depende de los tres a la vez y porque obligaría a tener varios changes abiertos con dependencias cruzadas.

### 2. La arquitectura propuesta

El detalle está en el ADR; aquí va el resumen:

| Pieza | Decisión | Alternativas descartadas y por qué |
|---|---|---|
| Plataforma | Expo SDK 57 fijado y *development builds* | Capacitor (la app nativa dependería del bundle web) y Flutter (otro lenguaje); ambos ya se descartaron en el discovery. SDK 58 queda para después de la entrega. |
| Distribución | APK en Android, ad hoc en iPhone mediante EAS y web desde el mismo Worker | Tiendas (revisión y aviso de privacidad público) y TestFlight (caduca a los 90 días) |
| Datos locales | SQLCipher en móvil e IndexedDB en web, con los campos cifrados por una llave derivada de una frase de acceso, detrás de `RecordStore` | `expo-sqlite` en web: está en alfa, da acceso exclusivo por pestaña y no funciona aislado en WebKit. WebCrypto con una llave guardada en el navegador daría una falsa sensación de cifrado, porque la llave quedaría junto a los datos. |
| Servidor | Cloudflare Workers, D1 y KV | Supabase Free (pausa los proyectos y no respalda), Vercel Hobby (prohíbe el uso comercial), MongoDB Atlas M0 (sin respaldos; Device Sync y Data API terminaron) y R2 (exige tarjeta y cobra sin tope) |
| Identidad | Firebase Auth solo al vincular, por REST, con credencial de dispositivo y allowlist | SDK de Firebase en la app (sesión persistente y revocación por usuaria) y contraseñas propias en el Worker (10 ms de CPU y más superficie) |
| Sincronización | Protocolo propio v1 que extiende el spike | PowerSync o Electric (PowerSync desactiva los proyectos inactivos, y el plan Pro cuesta USD 49 al mes) y Firestore (otro modelo de datos y reglas complejas) |
| Respaldos | Workflow diario con respaldo lógico por binding hacia KV, cifrado con la llave pública de MACA; plan B en GitHub Actions; restauración en una base nueva con rotación de época | Exportación REST de D1 (exige un token de cuenta dentro del Worker), cron en el Worker (10 ms de CPU) y R2 (pide tarjeta) |

### 3. Estructura de los spikes

```text
spikes/production-architecture/
  README.md     reglas de aislamiento y cómo correr cada parte
  protocol/     TypeScript puro: tipos, motor, store en memoria y suite de contrato
  server/       Worker, D1, KV, vínculo, pruebas y simulador
  client/       app Expo SDK 57 con IndexedDB, SQLCipher, service worker, avisos y bloqueo
```

- **`protocol/`:** no tiene dependencias. `server/` y `client/` lo importan con rutas relativas: Wrangler lo empaqueta y Metro lo incluye con `watchFolders`.
- **Alternativas descartadas:** workspaces de npm o un paquete publicado, por complejidad. También copiar el código, que haría que el simulador y la app divergieran.
- **Dependencias:** cada subproyecto fija versiones exactas y tiene su propio lockfile.
- **`.gitignore`:** agrega `.dev.vars`, `.wrangler/`, `dist/`, las carpetas nativas generadas y las llaves locales.

### 4. Servidor del spike y atomicidad

- **Rutas:** `/api/v1/link`, `/api/v1/push`, `/api/v1/pull` y `/api/v1/devices/:id/revoke`, más los assets estáticos con Workers Static Assets, todo en el mismo origen.
- **Datos:** tablas con `revision`, `last_op_id`, `updated_by`, `seq` y `deleted_at`. `change_log` no guarda contenido, `applied_ops` tiene `UNIQUE(op_id)` y hay tablas `devices`, `allowlist`, `client_alias` y `meta` (con la época).
- **Atomicidad por operación:** cada operación se aplica en un solo `db.batch()`, que corre como transacción:
  1. `INSERT` en `applied_ops`;
  2. un `UPDATE` condicional (`revision = baseRevision` o `last_op_id = prevOpId`);
  3. una sentencia de guarda que inserta `NULL` en una columna `NOT NULL` cuando `changes() = 0`, para abortar el lote;
  4. el `INSERT` en `change_log`.

  Un duplicado o un conflicto deshace el lote completo, y después se distingue el caso releyendo `applied_ops`.
- **Plan B:** si `changes()` o el rollback no se comportan así en D1, se usa un Durable Object respaldado por SQLite, que sí tiene transacciones y existe en el plan gratuito.
- **Pruebas:** con `@cloudflare/vitest-pool-workers`, sobre `workerd` local con D1 y KV reales de Miniflare, sin cuenta. Si el pool falla en Windows, el plan B es la API de Miniflare desde Node.

### 5. Simulador de convergencia

- **Cómo funciona:** corre en el mismo proceso que las pruebas del servidor, con un PRNG con semilla. Usa 2 o 3 clientes del motor de `protocol/`, cada uno con su store en memoria, que llaman al Worker mediante un transporte con fallas inyectadas:
  - sin red antes de enviar;
  - respuesta perdida después de que el servidor aplicó la operación;
  - reintentos.
- **Operaciones que genera:** cambios por campo en materiales, ediciones encadenadas de cotizaciones, conversión a pedido, anticipos, borrados y fusiones de clientes en sentidos opuestos.
- **Al terminar:** espera la quietud y verifica los invariantes de la spec. Si uno falla, reporta la semilla.
- **En CI:** un workflow consultivo nuevo, `spikes-production-architecture.yml`, corre las pruebas y el simulador en cada PR que toque `spikes/production-architecture/**`. El workflow que pertenece al constructor no se modifica.

### 6. Identidad en el spike

- **Verificación del token:** el Worker usa `jose` para verificar RS256, `kid`, `iss`, `aud`, `exp`, `iat` y que `auth_time` sea de los últimos 5 minutos, contra el JWKS de Google. Después revisa el allowlist de UID.
- **Credencial:** el Worker emite una credencial aleatoria de 256 bits y guarda solo su SHA-256. La comparación es de tiempo constante.
- **Pruebas locales:** usan llaves RSA generadas en la prueba y un JWKS simulado; así cubren las pruebas negativas sin cuenta.
- **Prueba real:** después, con el proyecto Firebase de desarrollo (gate manual), se repite el vínculo real y se comprueba que el registro deshabilitado y el allowlist rechazan una cuenta nueva.

### 7. Cliente del spike: una app para la web y Android

- **Una sola app Expo SDK 57.** Tiene una pantalla de pruebas que vincula el dispositivo, crea datos ficticios sin conexión, sincroniza y muestra el estado, los conflictos y el resultado de la suite de contrato.
- **Web:**
  - exportación `single`;
  - service worker generado con `workbox-build`;
  - `navigator.storage.persist()` con su resultado visible;
  - una pestaña activa con `navigator.locks`;
  - detección de `standalone` en iPhone.

  La suite de contrato de IndexedDB corre en Node con `fake-indexeddb`.
- **Android:**
  - *development build* de EAS con `expo-sqlite` (`useSQLCipher`), `expo-secure-store`, `expo-local-authentication`, `expo-notifications` y `expo-crypto`;
  - `android.allowBackup` en false;
  - la suite de contrato de SQLCipher corre en el dispositivo desde la pantalla de pruebas.
- **Subida a EAS:** un `.easignore` en la raíz limita lo que se sube a la carpeta del spike, y se verifica con `eas build:inspect` antes del primer build.

### 8. Evidencia y documentación

- **E-009:** los resultados por spike, con versiones exactas, dispositivos, licencias, fallbacks y lo que no se ejecutó.
- **El ADR:**
  - cita fuentes oficiales con su fecha de consulta;
  - declara el costo, el límite, la licencia, la salida y el rollback de cada componente;
  - declara los perfiles `ui`, `auth-security`, `backend-api`, `data-migration-sync` e `infra-deploy` con sus gates.

  La activación de esos perfiles queda para una migración explícita, por la deriva del constructor.
- **Decisiones D-032 en adelante:** resumen las decisiones aprobadas y apuntan al ADR.
- **El documento de escalamiento:** lista los disparadores medibles, por ejemplo:
  - más de 50 mil peticiones al día;
  - más de 700 MB en KV;
  - más dispositivos;
  - un dominio propio;
  - MFA;
  - tiendas.
- **Las seis guías:** se revisan con `residency-state-review.json`.

## Risks / Trade-offs

- **[El calendario de 40 h de spikes en dos semanas]** → Hay tiempos fijos y fallbacks decididos. Si el backend no termina el 14 de octubre, se aprueba con el simulador y la prueba con dos dispositivos pasa al gate previo a los datos reales.
- **[Tecnologías nuevas para Ignacio]** → El código del spike va acotado y explicado, con un README por parte. Las decisiones se justifican en lenguaje simple en el ADR.
- **[`changes()` o el rollback de `batch()` se comportan distinto en D1]** → Una prueba lo comprueba primero; si falla, se usa el Durable Object con SQLite.
- **[`vitest-pool-workers` falla en Windows o con las versiones fijadas]** → Se usa la API de Miniflare desde Node y se registra la versión.
- **[La subida a EAS incluye documentación del repositorio]** → El `.easignore` la limita a la carpeta del spike, y se verifica con `build:inspect`.
- **[Los planes gratuitos cambian]** → Hechos fechados, salida por componente y documento de escalamiento.
- **[Secretos de desarrollo]** → Solo existen en `.dev.vars`, en los secretos de Wrangler y en variables de EAS. Los archivos locales están ignorados y hay un escaneo antes de cada commit; si algo se filtra, se rota.
- **[La web sin conexión en iPhone]** → Solo se acepta en modo de pantalla de inicio. Si falla, se declara acotada y se recomienda la app nativa.
- **[SQLCipher se bloquea en SDK 57 o por la alineación de 16 KB]** → Queda el cifrado del sistema operativo como límite declarado.
- **[La deriva del constructor]** → Se registra en el ADR y en E-009, y el primer change de producto depende de una migración de perfiles.

## Migration Plan

- **Datos y servicios:** no hay datos ni servicios de producción que migrar.
- **Orden de ejecución:**
  1. el servidor y el simulador en local;
  2. las cuentas de desarrollo, como gate de Ignacio;
  3. el servidor desplegado y el vínculo real;
  4. el cliente web;
  5. el build de Android;
  6. la documentación, la evidencia, la revisión adversarial, la aprobación del ADR y el archivo.
- **Rollback:**
  - revertir el PR, lo que retira la documentación, los spikes, el workflow y las reglas de `.gitignore`;
  - Ignacio borra el Worker, D1 y KV de desarrollo y los proyectos de Firebase y Expo;
  - si una credencial se expuso, se revoca y se rota.

## Open Questions

- **Versiones exactas:** se fijan al instalar y se registran en E-009 (Wrangler, `vitest-pool-workers`, Vitest, `jose` y los módulos de Expo SDK 57).
- **Respaldo automático:** el respaldo lógico cifrado desde un Workflow no se prueba en este change. Su ensayo de restauración con dos dispositivos es un gate previo a los datos reales.
- **Fecha de las cuentas de desarrollo:** depende de Ignacio, y el tiempo acotado de cada spike cuenta desde que las cuentas existen.
