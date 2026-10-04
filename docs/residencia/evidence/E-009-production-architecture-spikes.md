# E-009 — Micro-spikes de la arquitectura de producción (ADR #88)

- **Estado:** spikes terminados el 1 de octubre de 2026. Las correcciones de la revisión adversarial independiente se integraron del 1 al 3 de octubre (sección final). Pasan:
  - **backend:** en local y contra el despliegue, incluidas la guarda y el presupuesto de D1 en D1 real;
  - **web:** completa en el Chromium del panel. En Chrome Android pasan el vínculo, la sincronización, la captura sin conexión y el arranque en frío sin red (prueba de Ignacio del 3 de octubre);
  - **Android:** en el Galaxy S21, incluido el reinicio en frío con datos cifrados (3 de octubre).

  Las comprobaciones que no se ejecutaron están en su tabla. Son gates del ADR (sección 12) y ninguna cuenta como aprobada.
- **Fechas:** del 30 de septiembre al 3 de octubre de 2026.
- **Issue / Project:** [#88](https://github.com/IgnacioBarEsp/maca-cotizador/issues/88) / [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
- **Cambio OpenSpec:** `select-universal-production-architecture`.
- **Código:** `spikes/production-architecture/`, con datos ficticios. No es código de producto ([README](../../../spikes/production-architecture/README.md)).
- **Datos privados:** esta nota no contiene datos de MACA, secretos, identificadores de cuentas ni URLs de recursos de desarrollo.

## Spike de backend en local (30 de septiembre de 2026)

### Entorno y versiones exactas

| Pieza | Versión | Licencia |
|---|---|---|
| Node.js local (Windows 11) | 24.18.0, con npm 11.16.0 | — |
| Node.js en CI | 22.22.0 | — |
| `wrangler` | 4.145.0 | MIT o Apache-2.0 |
| `@cloudflare/vitest-pool-workers` | 0.22.0. Trae `wrangler` 4.124.0, `miniflare` 5.20260815.0-alpha y `workerd` 1.20260815.1 | MIT; `workerd`, Apache-2.0 |
| `vitest` | 4.1.11 | MIT |
| `jose` | 6.2.12 | MIT |
| `typescript` | 5.9.3 | Apache-2.0 |
| `@cloudflare/workers-types` | 5.20261001.1 | MIT o Apache-2.0 |

**Licencias de las dependencias transitivas** (199 entradas del lockfile, de todas las plataformas):
- casi todas son MIT, Apache-2.0, ISC, BSD o CC0;
- 28 llevan LGPL-3.0-or-later: 20 son `@img/sharp-libvips-*` y 8 son `@img/sharp-*` de Windows y WebAssembly, que combinan LGPL con Apache-2.0 o MIT;
- 12 son MPL-2.0 (`lightningcss`).

Esos 40 paquetes son dependencias opcionales y solo de desarrollo, de `miniflare` y Vite. No entran en el bundle del Worker ni se distribuyen. (Corregido el 1 de octubre: antes decía 20 LGPL; revisión adversarial, A13.)

### Resultado

`npm run typecheck` (TypeScript estricto con `noUncheckedIndexedAccess`) pasa sin errores. `npm test` da 52 de 52 pruebas, todas en `workerd` local, sin cuenta y sin red:

| Archivo | Pruebas | Qué demuestra |
|---|---:|---|
| `atomicity.test.ts` | 4/4 | Un `db.batch()` de D1 es atómico:<ul><li>la guarda `INSERT ... SELECT NULL WHERE changes() = 0` aborta el lote cuando un `UPDATE` condicional no cambia filas;</li><li>un `op_id` duplicado también aborta el lote;</li><li>en ambos casos se deshacen `applied_ops` y `change_log`;</li><li>`last_insert_rowid()` del `change_log` asigna `seq` dentro del mismo lote.</li></ul>**No hace falta el Durable Object de respaldo.** |
| `link.test.ts` | 11/11 | Una cuenta del allowlist se vincula y recibe una credencial que solo se guarda como SHA-256. Los códigos de dispositivo no se reutilizan.<br>Se rechazan:<ul><li>una cuenta fuera del allowlist, sin crear dispositivo;</li><li>tokens de una llave desconocida, de otro proyecto (`aud` o `iss`), vencidos, con contraseña de hace más de 5 minutos o mal formados.</li></ul>Un secreto equivocado no revela si el dispositivo está revocado. Una cuenta que sale del allowlist recibe `device_revoked` en sus dispositivos, que borran sus datos locales, incluido lo que no se sincronizó (revisión A18). |
| `sync.test.ts` | 9/9 | <ul><li>Fusión por campo.</li><li>Ediciones encadenadas sin conflicto consigo mismas.</li><li>Conflicto ante el cambio de otra cuenta.</li><li>Reintento idempotente tras perder la respuesta.</li><li>`UNIQUE(order.quote_id)`.</li><li>Dos anticipos en cuentas distintas, y rechazo de una doble reversa.</li><li>El borrado gana sobre ediciones y pagos posteriores.</li><li>Fusión de clientes en sentidos opuestos hacia el registro más antiguo.</li><li>Registro de borrados en KV con solo `entity`, `id` y `at`.</li><li>Folio repetido aceptado con sufijo `-B` y `folioReview`.</li></ul> |
| `session.test.ts` | 6/6 | <ul><li>Un dispositivo revocado borra sus datos locales, y revocar exige una contraseña reciente.</li><li>Un dispositivo caducado conserva su outbox, pide la contraseña y sincroniza al volver a vincularse; la credencial anterior deja de servir.</li><li>Tras una restauración, lo confirmado después del punto restaurado queda como "recuperados" y el dispositivo vuelve a converger.</li><li>Una versión de protocolo no soportada responde 426 sin perder el outbox.</li></ul> |
| `contract.test.ts` | 8/8 | La suite de contrato de `RecordStore` sobre el adaptador en memoria. Incluye el caso negativo de un id de operación repetido, que no cambia el registro ni los metadatos. |
| `simulator.test.ts` | 14/14 | <ul><li>12 semillas de 150 pasos con 3 clientes de 2 cuentas, 15 % de fallas antes de enviar y 15 % de respuestas perdidas.</li><li>Una prueba de cobertura mínima.</li><li>El caso negativo.</li></ul> |

Estos son los números del 30 de septiembre. Después, `link.test.ts` llegó a 15 pruebas con el vínculo idempotente, y la suite a 56; con las correcciones de la revisión adversarial llegó a 68 (sección final).

### Simulador de convergencia

- **Invariantes que verifica tras la quietud:**
  - cada cliente converge al estado del servidor;
  - ningún registro borrado o fusionado revive;
  - ningún pago se duplica ni se pierde en silencio;
  - los folios son únicos;
  - ninguna operación queda atascada.
- **Cobertura de una corrida de medición con 6 semillas** (la suite de CI corre 12 y exige que cada contador sea mayor que cero):
  - 11 conflictos;
  - 15 rechazos por registro borrado;
  - 29 fusiones de clientes;
  - 80 sincronizaciones sin red;
  - 42 reinicios del contador de folio;
  - 20 reversas de pago.

  Una prueba exige que esta cobertura siga siendo mayor que cero, para que el simulador no deje de ejercitar los casos difíciles sin que nadie lo note.
- **Caso negativo:** un cliente defectuoso reenvía un pago con ids nuevos. El simulador lo detecta como "pago duplicado".
- **Hallazgo que corrigió el simulador (semilla 1):**
  - **El error:** cuando la usuaria descartaba una operación rechazada como inválida, por ejemplo un anticipo para un pedido que nunca se creó porque la otra cuenta ya había convertido la cotización, el registro local seguía "vivo" y ese dispositivo no convergía.
  - **La corrección:** se agregó `discardFailed` al motor, de modo que un registro que el servidor nunca guardó queda como tombstone local.
  - **Contrato:** la suite de contrato cubre el reemplazo.
- **Primer intento del caso negativo:** pasaba por la razón equivocada. El pago duplicado era una reversa, y el servidor la rechazaba con razón (`already_reversed`). Ahora el caso solo duplica pagos normales.
- **Tiempo:** la suite completa tarda entre uno y dos minutos en local (64 s en la última corrida).

### Avisos clasificados

- **Scripts de instalación:** npm 11 local bloqueó los `postinstall` de `esbuild` y `workerd` (política `allow-scripts`), y aun así las pruebas corren porque los binarios llegan como dependencias opcionales. Es **esperado**: no se aprobaron scripts adicionales, y en CI npm 10 sí los ejecuta.
- **`SELF` de `cloudflare:test`:** está marcado como obsoleto en sus tipos, en favor de `exports` de `cloudflare:workers`. No emite avisos en ejecución. Se conserva en el spike y se reemplaza en el código de producto.
- **`npm audit`:** reporta 5 vulnerabilidades altas, todas en la cadena de pruebas.
  - **Origen:** `@cloudflare/vitest-pool-workers` 0.22.0 fija su propio `miniflare` 5.20260815.0-alpha, que trae `sharp` 0.35.2 (`libheif`) y `undici` 7.29.0 (denegación de servicio en WebSocket).
  - **Lo que se despliega:** el `wrangler` 4.145.0 del despliegue usa `sharp` 0.35.4 y `undici` 7.29.1, que no están marcados. Nada de esto entra en el bundle del Worker.
  - **Clasificación:** riesgo aceptado mientras sea un spike. No se aplica `npm audit fix --force`, porque propone bajar el pool a 0.8.30.
  - **Producción:** se revisa al actualizar el pool.

### Lo que este resultado no demuestra todavía

- **D1 remoto:** la misma atomicidad en D1 remoto, que se valida en la tarea 5.1.
- **Firebase real:** el vínculo con un proyecto Firebase real y su registro deshabilitado (tareas 4.2 y 5.2).
- **Dos dispositivos:** la revisión con dos dispositivos físicos (tarea 5.3).
- **Tiempo acotado:** el tiempo de Ignacio dedicado a este spike todavía no se registra; va a su bitácora privada y aquí solo se anotará el total.

**Qué pasó después:**
- **D1 remoto:** la primera prueba remota solo ejercitó los rechazos previos al lote. La guarda se probó en D1 real hasta el 1 de octubre (sección final).
- **Firebase real:** el vínculo pasó, pero el registro deshabilitado quedó como gate.
- **Dos dispositivos:** se probaron con dispositivos reales.
- **Tiempo:** Ignacio no tiene un total registrado de horas para los spikes; queda sin dato y no se estima.

## Spike web en local (30 de septiembre de 2026)

### Entorno y versiones exactas

| Pieza | Versión | Licencia |
|---|---|---|
| `expo` | 57.0.26, desde el template `blank-typescript` de SDK 57 | MIT |
| `react-native` / `react` / `react-dom` | 0.86.3 / 19.2.3 / 19.2.3 | MIT |
| `react-native-web` | 0.21.3 | MIT |
| `@expo/metro-runtime` / `expo-crypto` / `expo-status-bar` | 57.0.16 / 57.0.3 / 57.0.1 | MIT |
| `typescript` / `@types/react` | 6.0.3 / 19.2.18 | Apache-2.0 / MIT |
| `vitest` / `fake-indexeddb` / `workbox-build` | 4.1.11 / 6.2.5 / 7.4.1 | MIT / Apache-2.0 / MIT |

**Licencias:**
- **Dependencias transitivas** (796 entradas del lockfile; corregido el 1 de octubre, antes decía 782): casi todas son MIT, ISC, BSD, Apache-2.0 o BlueOak, más algunas CC0, Unlicense y una Python-2.0 (PSF), todas permisivas.
- **Avisos:**
  - `caniuse-lite` es CC-BY-4.0 y son datos;
  - `lightningcss` es MPL-2.0;
  - `node-forge` permite elegir entre BSD-3-Clause y GPL-2.0; se toma BSD.

  Son herramientas de compilación de Expo y no entran en el bundle web.

**Plantilla de Expo:** el template creó una carpeta `.claude/` (activaba un plugin de Expo en el harness) y un `AGENTS.md` propios. Se quitaron para que el repositorio conserve una sola fuente de instrucciones. Su `LICENSE` (MIT, del template) se conserva.

### Resultado

- **Typecheck:** `npm run typecheck` (estricto, con el protocolo compartido) pasa.
- **Pruebas:** `npm test` pasa 10 de 10. Incluye la suite de contrato sobre IndexedDB en Node, con `fake-indexeddb`, y una prueba de que los datos sobreviven a cerrar y reabrir la base.
- **Exportación:** `npm run export:web` hace `expo export` en modo `single` y genera el service worker con Workbox. El resultado es:
  - un bundle de 414 KB con el script externo, así que la CSP `script-src 'self'` funciona sin excepciones;
  - un service worker que precarga 6 archivos (805 KB);
  - las API e imágenes quedan fuera de la caché.
- **Servido por el Worker local:** `wrangler dev` con Workers Static Assets sirve la web en el mismo origen que `/api/v1`.

**Prueba en el Chromium del panel de escritorio** (`localhost:8787`, modo local sin vincular, datos ficticios):

| Prueba | Resultado |
|---|---|
| Service worker | Activo; la página queda controlada por él. |
| Captura sin conexión | 2 cotizaciones nuevas y 1 edición dejan 3 operaciones pendientes. |
| Suite de contrato sobre IndexedDB real del navegador | 8 de 8. |
| Recarga con el servidor encendido | Se conservan las 3 operaciones pendientes y los valores. |
| Arranque sin red | Con el servidor detenido, la API da falla de red y la app arranca desde la precarga de Workbox, con los datos intactos. |
| Captura y recarga sin red | Una cotización más deja 4 pendientes, que siguen ahí después de recargar. |
| Segunda pestaña | Muestra "MACA está abierta en otra pestaña" y no abre la base. |
| Consola | Sin errores ni avisos de CSP. |
| `navigator.storage.persist()` | **No concedido.** Es un comportamiento esperado de Chromium para un sitio no instalado y de poco uso; la app lo muestra. Recomendación para el ADR: instalar la web como app también en las computadoras de MACA, además de los avisos de pendientes. |

**Avisos clasificados:**
- **Vite:** el primer `vitest.config.ts` se cargaba como CommonJS. Se corrigió renombrándolo a `.mts`, sin silenciar el aviso.
- **`npm audit`:** reporta 10 vulnerabilidades moderadas.
  - **Origen:** todas vienen de `uuid` (GHSA-w5hq-g745-h8pq), por medio de `xcode`, que `@expo/config-plugins` usa al compilar.
  - **Clasificación:** son herramientas de compilación y no entran en la app. Se acepta en el spike.
  - **Corrección propuesta:** `npm audit fix --force` bajaría Expo a la versión 46, así que no se aplica.

### Lo que falta del spike web

- **Pruebas de Ignacio:** Chrome en Android y el iPhone en modo de pantalla de inicio (tarea 6.4). Requieren el Worker desplegado, porque un teléfono no puede usar `localhost`, y la cuenta de Cloudflare.
- **Vínculo real y sincronización desde la web:** dependen del proyecto Firebase de desarrollo.
- **Desalojo:** **no se ejecutó** la prueba de desalojo que pide D-021. Un desalojo real del navegador no se puede acelerar (Safari borra a los 7 días sin visitar un sitio no instalado). Se mitiga con el modo de pantalla de inicio, `persist()` y el aviso de pendientes, y queda como gate (sección final y ADR, sección 12). Lo que sí está probado es la recuperación después de perder los datos locales: volver a vincular y hacer un pull completo (reinstalación en Android, sección final). (Corregido el 1 de octubre: antes decía que quedaba cubierto; revisión A6.)

## Cuentas de desarrollo y despliegue remoto (30 de septiembre de 2026)

### Cuentas (tarea 4.1)

- **Cuentas creadas por Ignacio:** Cloudflare, Firebase (proyecto de desarrollo) y Expo, todas en plan gratuito y sin tarjeta. Él aceptó sus términos e inició sesión en `wrangler` y `eas`.
- **Identificadores:** las cuentas, los recursos, el subdominio y el proyecto no se registran aquí.
  - Los de Cloudflare y Firebase viven en `server/wrangler.deploy.jsonc` y `client/.env.local`, ambos ignorados por Git.
  - El `owner` y el `projectId` que `eas init` agregó a `app.json` se quedan en la copia local y no se versionan.
- **Permisos de esta sesión del asistente:**
  - Bloquearon leer un prompt de configuración que Cloudflare sugirió pegar en el asistente. No se ejecutó ni se instaló nada de él; el ADR pospone los MCP (sección 9).
  - Bloquearon ejecutar `eas-cli` descargado desde npm, así que Ignacio corre los comandos de EAS en su terminal.

### Recursos y despliegue (tarea 5.1)

- **Recursos creados:** una base D1 y un espacio KV de desarrollo, con la migración `0001_init.sql` aplicada en remoto. El allowlist tiene las 2 usuarias de prueba de Firebase; sus UID se leyeron de `.env.local` y se validaron, sin quedar en archivos versionados.
- **Despliegue:** Worker con la web estática, con `wrangler` 4.145.0, en `workers.dev`. La cuenta no tenía subdominio, así que Ignacio lo registró y desplegó desde su terminal.
- **Aviso clasificado:** la primera exportación web salió sin la llave pública de Firebase porque Metro usó una caché anterior a `.env.local`. Se corrigió con `--clear`, y `export:web` ahora siempre limpia la caché.

### Pruebas remotas contra el Worker desplegado (`test-remote/`, 6 de 6)

**Cómo se probó sin contraseñas:** se sembraron 2 dispositivos de prueba ficticios directamente en la D1 de desarrollo, con credenciales guardadas fuera del repositorio. Al terminar se revocaron (0 activos), y el allowlist volvió a tener solo las 2 usuarias.

| Prueba | Resultado |
|---|---|
| Web estática | 200, con la CSP `default-src 'self'` y `sw.js` sin caché. |
| Vínculo | Rechaza un token mal formado y uno firmado por una llave desconocida (401). |
| Acceso | Sin credencial, o con un secreto equivocado, la API responde 401. |
| Rechazos previos al lote en D1 real | Un `op_id` repetido devuelve `duplicate`, con una sola fila en `applied_ops`. Un conflicto no deja escrituras: 0 filas en `applied_ops` y la revisión intacta. **Los dos se detienen antes del lote**, así que esta prueba no ejercitó la guarda ni una reversión. (Corregido el 1 de octubre: antes decía que la atomicidad quedaba confirmada en D1 real; revisión A1. La guarda en D1 real se probó después, en la sección final.) |
| Dos dispositivos | <ul><li>Conflicto ante el cambio del otro dispositivo (los dos sembrados son de la misma cuenta de prueba).</li><li>Folio con el código del dispositivo.</li><li>Dos anticipos que se conservan.</li><li>El borrado gana sobre un pago posterior.</li></ul> |
| Sesión | Un dispositivo caducado pide la contraseña y conserva su pendiente. Uno revocado recibe `device_revoked` y borra sus datos locales. |

### Inspección del paquete de EAS (tarea 7.1)

- **Primera inspección:** `eas build:inspect --stage archive` generó un paquete **vacío**. Las reglas de carpetas de `.easignore` terminaban en `/`, y EAS evalúa las carpetas sin la barra, así que la reinclusión no aplicaba.
- **Comprobación:** se reprodujo con la librería `ignore` 5.3.2, que implementa la semántica de `.gitignore`.
- **Corrección:** las reglas van sin la barra final. Con ellas se incluyen el cliente y el protocolo, y quedan fuera el servidor, `.env.local`, `node_modules`, la documentación y el `package.json` de la raíz.
- **Pendiente:** una segunda inspección, antes del primer build.
- **Segunda inspección:** el paquete ya trae solo el cliente y el protocolo, sin la documentación, el servidor ni `.env.local`. Pero todavía incluía tres cosas que no deben subirse:
  - `dist` y `.expo`: sus reglas también terminaban en `/`;
  - una copia local `.env copy.local`, con la llave pública de Firebase y los identificadores del proyecto. La regla `.env.*` no la cubría, por el espacio después de `.env`. Git ya la ignoraba (`client/.gitignore`, `.env*.local`).

  Se corrigió con `**/.env*` y con las reglas de carpetas sin barra. Se agregó `client/scripts/check-eas-archive.mjs`, que revisa la carpeta de `build:inspect` antes de compilar:
  - contra el paquete #2 falla y señala las tres cosas;
  - se niega a revisar carpetas dentro del repositorio;
  - pasa con un paquete correcto.

### Prueba web de Ignacio en dispositivos (30 de septiembre de 2026)

**Dispositivos:** Chrome de escritorio, vinculado como D3, y Chrome en el Galaxy S21, vinculado como D4. Cada uno con una usuaria de prueba del Firebase de desarrollo, por el vínculo real: contraseña, token de Google y credencial de dispositivo.

| Prueba | Resultado | Fuente |
|---|---|---|
| Vínculo real | Las dos usuarias se vincularon por el flujo completo. | Capturas |
| Sincronización entre dispositivos | Cada dispositivo recibió y modificó los registros del otro: D3 borró las cotizaciones de prueba, y D4 editó y borró las de D3. | Estado de D1 |
| Tombstones | Quedaron sin campos. | Estado de D1 |
| Sin conexión en el Galaxy S21 | Con "No internet connection", la sincronización reporta `offline`, y una cotización nueva queda en "Pendientes: 1". Al reconectar, se sincroniza (rev. 1, pendientes 0). | Capturas |
| Edición concurrente sin conexión | Ignacio reporta que el conflicto apareció como se esperaba. | Reporte de Ignacio |
| `navigator.storage.persist()` | "No concedido" en Chrome de escritorio y en Chrome Android: el comportamiento esperado de un sitio no instalado. | Capturas |
| Modo de pantalla de inicio | "No" en los dos dispositivos, que son navegadores normales. | Capturas |
| Folio con dos dispositivos | La pantalla del spike no crea pedidos, así que el folio se cubre con la prueba remota de dos dispositivos. | Prueba remota |

**Lo que no se probó en Chrome Android** (precisado el 1 de octubre; revisión A5). Estas cuatro pruebas solo constan en el Chromium del panel, en `localhost`:
- la suite de contrato sobre IndexedDB;
- el arranque en frío sin red (cerrar Chrome y abrir la app sin conexión);
- la recarga con pendientes;
- la pestaña única.

En el Galaxy S21, la captura sin conexión se hizo con la página ya abierta. El arranque sin red en Chrome Android, criterio observable de #88, pasó en la prueba de Ignacio del 3 de octubre (sección final).

## Build de desarrollo de Android: primera prueba en el Galaxy S21 (30 de septiembre de 2026)

**Cómo se instaló:** Ignacio compiló el build de desarrollo en EAS y lo instaló en el Galaxy S21. Cargó la app desde Metro, en su computadora.

**Versiones nativas:**
- `expo-sqlite` 57.0.3 y `expo-secure-store` 57.0.4;
- `expo-local-authentication` 57.0.3 y `expo-notifications` 57.0.21;
- `expo-crypto` 57.0.3 y `expo-dev-client` 57.0.19.

La versión de Android del teléfono y la de Chrome no se capturaron. Se declara como limitación, conforme a la deuda debt-a8ae49a63472 (revisión A13).

| Prueba | Resultado |
|---|---|
| Bloqueo al abrir | Pidió la huella. |
| Almacenamiento | La app muestra "SQLite con SQLCipher (llave de 256 bits en SecureStore)". Es una etiqueta fija del código: por sí sola no prueba que la llave abra la base (revisión A16). |
| Aviso de prueba | Llegó con texto genérico ("Tienes 1 cotizaciones por revisar"), sin datos de clientes. Se corrigió el plural. |
| **Suite de contrato sobre SQLCipher** | **0 de 8.** Todas fallaron con `file is not a database`. |
| **Vínculo** | **Falló con el mismo error.** Una contraseña equivocada mostraba bien el error de Firebase. |

**Causa, confirmada en el código de `expo-sqlite` 57.0.3:**
- `withExclusiveTransactionAsync` abre una **segunda conexión** (`useNewConnection: true`).
- Esa conexión no recibe el `PRAGMA key` de SQLCipher, y las opciones de apertura no permiten pasar la llave.
- Las lecturas en la conexión con llave funcionaban, por eso la app abría. Toda escritura transaccional fallaba.

**Corrección:** `SqliteRecordStore` usa una sola conexión, la que tiene la llave, con una cola que serializa cada acceso y transacciones explícitas (`BEGIN IMMEDIATE`, `COMMIT` o `ROLLBACK`). El typecheck pasa. **Falta la segunda prueba en el dispositivo**: es un cambio de JavaScript, no requiere recompilar.

**Otros ajustes:**
- **Fondo:** la app fija un fondo claro. El tema oscuro del teléfono dejaba texto oscuro sobre fondo oscuro.
- **Lección para el código de producto:** la integración con SQLCipher se prueba en el dispositivo antes de construir encima. Las pruebas en Node no ejercitan `expo-sqlite`.

## Revisión del motor de sincronización de PlanearIA (1 de octubre de 2026)

**Qué es:** Ignacio ofreció reutilizar el motor de su proyecto PlanearIA, que es código propio. Se revisaron:
- `src/sync/services` (motor, sincronización por entidad, eventos, cola y conectividad);
- `src/context/SyncContext.tsx`;
- `backend/routes/sync.js`.

**Por qué se siente instantáneo:** sube cada cambio en cuanto ocurre y consulta el servidor cada 12 s mientras la app está activa. No usa WebSockets.

**Se adopta** su orquestación:
- subida inmediata tras cada cambio;
- sondeo cada 12 s solo en primer plano;
- sincronización al volver al frente y al reconectar;
- ejecuciones concurrentes compartidas.

Para el código de producto quedan también su clasificación de errores, su módulo de conectividad y su bus de eventos, con avisos de estado que no saturan.

**No se adopta** su capa de datos:
- descarga la lista completa de cada entidad en cada ciclo, lo que con 12 s superaría el límite diario de lecturas de D1 Free;
- resuelve conflictos con la hora del dispositivo y reemplaza documentos completos (contra D-010);
- su cola en AsyncStorage no es atómica con el dato.

Nuestro protocolo v1 ya cubre esas partes, con pruebas.

**Spike actualizado:** la web se recompiló y se volvió a desplegar en el Worker de desarrollo, que ya sirve el bundle nuevo. El ADR documenta el costo: unas 12 mil peticiones y 60 mil filas leídas al día con 4 dispositivos, alrededor del 12 % y el 1.2 % de los límites gratuitos.

## Build de Android: tercera inspección y segunda prueba en el Galaxy S21 (1 de octubre de 2026)

### Paquete enviado a EAS (tareas 7.1 y 7.2)

La tercera inspección (`build:inspect --stage archive`) **pasa** el verificador `check-eas-archive.mjs`:
- 43 archivos, solo del cliente y del protocolo;
- sin `.env*`, `dist`, `.expo`, `node_modules` ni la documentación del repositorio;
- ningún archivo contiene la llave de Firebase.

Con ese paquete, Ignacio compiló el build de desarrollo en EAS (perfil `development`, APK interno, cuota gratuita) y lo instaló en el Galaxy S21. Las inspecciones anteriores se borraron de su equipo.

### Resultados después de la corrección de SQLCipher

La corrección es solo de JavaScript, así que la app se recargó sin recompilar.

| Prueba | Resultado |
|---|---|
| Suite de contrato sobre SQLCipher | **8 de 8.** |
| Vínculo | Con la usuaria de prueba 1, por el flujo completo: contraseña, token de Google y credencial en SecureStore. |
| Sincronización entre la web y la app nativa | La app recibió las cotizaciones que se habían creado desde Chrome. |
| Avisos | Se recalcularon después de sincronizar ("1 aviso programado en 60 s"). |

### Hallazgo: el vínculo no era idempotente

- **Lo que se vio en D1:**
  - D5 a D8 se crearon la noche anterior, cuando el teléfono no podía guardar la credencial por el error de SQLCipher;
  - D9 y D10 se crearon con un segundo de diferencia, por un doble toque. El teléfono quedó con D10.

  Eran dispositivos huérfanos: activos en el servidor, pero sin credencial en ningún equipo.
- **Corrección:**
  - cada instalación genera un `installId` aleatorio y lo guarda antes de vincular;
  - el servidor reutiliza el dispositivo de esa instalación y rota su credencial;
  - un índice único parcial (`uid`, `install_id`) entre dispositivos no revocados cubre la carrera de dos vínculos simultáneos;
  - el botón se bloquea mientras vincula.

  Al reinstalar o después de una revocación se genera un `installId` nuevo, así que el código de dispositivo nunca se reutiliza (D-016).
- **Evidencia:**
  - 4 pruebas nuevas: reintento, vínculos simultáneos, otra instalación o una revocada, e `installId` inválido;
  - suite del servidor en 56 de 56;
  - migración `0002_device_install_id.sql` aplicada en la D1 remota, con la columna y el índice verificados;
  - Worker y web desplegados de nuevo;
  - D5 a D9 revocados.

### Hallazgo: la web de la computadora perdió su vínculo

- **Lo que se vio:** la web en la computadora apareció en "modo local sin vincular" y con "Service worker: error", aunque D3 sigue activo en el servidor.
- **Posibles causas:** el navegador perdió sus datos locales (su almacenamiento no es persistente), o es otro contexto: otro perfil, otro navegador o una ventana privada, que bloquean el service worker.
- **Cambio en la app:** la pantalla ahora muestra el nombre del error del service worker para diagnosticarlo.
- **Lección para el producto:** lo mitiga lo que ya prevé el ADR: instalar la web como app, mostrar el aviso de pendientes y, en el web, cerrar sesión solo con el outbox vacío.

## Cierre de las pruebas en dispositivos (1 de octubre de 2026)

### Android: tercera prueba en el Galaxy S21, con el vínculo idempotente

| Prueba | Resultado |
|---|---|
| Reinstalación | Al desinstalar y reinstalar el APK, la app pidió desbloquear con huella y después vincular. El vínculo entregó un código nuevo, D11, y un pull completo de 13 registros. |
| Suite de contrato sobre SQLCipher | 8 de 8. |
| Sincronización | Las cotizaciones nuevas se envían y se reciben (`enviadas 1, recibidas 1`). |
| Avisos | Se recalculan después de sincronizar ("1 aviso programado en 60 s"). |
| Gestor de contraseñas | Samsung Pass ofreció guardar el usuario y la contraseña. Es compatible con el gestor de contraseñas que se recomienda a MACA (D-011). |

### Web en la computadora

- **Lo que se vio:** después de recargar, la web siguió en "modo local sin vincular", con `Service worker: error: SecurityError` y el almacenamiento persistente no concedido.
- **Causa probable, no determinada:** Chrome lanza `SecurityError` al registrar un service worker cuando el navegador o su configuración no permiten que el sitio guarde datos, por ejemplo con los datos del sitio bloqueados o en un contexto restringido. En el servidor, D3 sigue activo, así que el problema está en el navegador, no en el protocolo. No se confirmó cuál de esas causas fue.
- **Decisión:** la app de producción detecta ese caso y avisa antes de vincular, para no perder trabajo sin conexión. Queda como gate en la sección 12 del ADR.

### Comprobaciones que no se ejecutaron

Son gates del ADR (sección 12); ninguna cuenta como aprobada.

| Comprobación | Por qué no se ejecutó |
|---|---|
| Web sin conexión en el iPhone en modo de pantalla de inicio | Ignacio decidió avanzar sin ella el 1 de octubre de 2026. |
| Cuenta nueva fuera del allowlist, y token auténtico de otro proyecto, contra el despliegue | No se hicieron. Las cubren las pruebas locales. |
| Registro y borrado deshabilitados, y protección contra enumeración, en Firebase | No se confirmaron en el proyecto de desarrollo. |
| Alineación de 16 KB | El APK de desarrollo no estaba en la computadora. El verificador `check-16kb-alignment.mjs` está listo y su autoprueba pasa (un caso correcto y dos fallas). |
| Navegador de escritorio que bloquea el service worker | Se observó el `SecurityError`, pero la detección y el aviso antes de vincular son trabajo de la app de producción. |
| Ensayo de respaldo y restauración con dos dispositivos | El pipeline de respaldo (ADR, sección 5.5) no forma parte de los spikes; el ensayo se hace en las cuentas de producción de MACA, antes de cargar datos reales. |
| Desalojo real del navegador (D-021) | No se puede acelerar. Se mitiga con el modo de pantalla de inicio, `persist()` y el aviso de pendientes; la recuperación al volver a vincular sí está probada. |
| Suite de contrato de 10 casos en SQLCipher | La suite creció de 8 a 10 casos después de la prueba en el dispositivo. Los casos nuevos pasan en memoria, en IndexedDB (con y sin cifrado) y en la lógica SQL del adaptador en Node; en SQLCipher se repiten con el primer build de producción. |
| Fusión de clientes y anonimización con dos dispositivos físicos | La fusión se probó en local y con el simulador; la anonimización por retención es código de producto. Las dos se prueban con dos dispositivos antes de cargar datos personales reales. |

## Revisión adversarial independiente y correcciones (1 al 3 de octubre de 2026)

**Cómo se hizo:** un revisor con contexto limpio, en solo lectura, intentó refutar el change:
- ejecutó las validaciones y las pruebas locales;
- reprodujo cada hallazgo en una copia aislada, que después borró.

Primera pasada: **3 Blockers, 6 Majors, 14 Minors y 1 pregunta.**

### Hallazgos y correcciones

| ID | Severidad | Hallazgo | Corrección |
|---|---|---|---|
| A1 | Blocker | La "atomicidad confirmada en D1 real" no tenía prueba. La prueba remota se detenía antes del lote, y quitar las guardas no rompía ninguna prueba local. | `guard.test.ts` prueba la ruta de la app con un escritor concurrente justo antes del lote. Además hubo ráfagas concurrentes contra D1 real (abajo). |
| A2 | Blocker | Las fuentes se contradecían sobre cuándo confirma MACA la retención (#35 o #70). | D-027 y el contexto remiten a D-039. Las guías la presentan como propuesta hasta que se apruebe el ADR. |
| A3 | Blocker | La web no tenía cifrado ni bloqueo, y se citaba un "límite declarado de D-020" que no existe. | La promesa se cumple. En la web, los campos y metadatos se cifran con una llave derivada de una frase de acceso (PBKDF2 de 600 000 iteraciones y AES-GCM), que se pide al abrir la app. Prototipo en `web-crypto.ts`. La primera corrección usaba un PIN de 6 caracteres; la re-verificación lo cambió a frase (N5). |
| A4 | Major | Un push de 20 operaciones pasaba de las 50 consultas a D1 por invocación del plan gratuito. | El servidor cuenta su presupuesto: cada intento reserva 12 sentencias y, si no alcanzan, responde un prefijo; el cliente envía el resto en el siguiente push. El folio se resuelve en una sola consulta. |
| A5 | Major | El ADR atribuía a Chrome Android pruebas hechas solo en el Chromium del panel. | El texto se acota. El arranque sin red en Chrome Android queda pendiente de Ignacio. |
| A6 | Major | La prueba de desalojo de D-021 no se ejecutó ni se declaró. | Se declara como no ejecutada y como gate, y se agrega la tabla de gates del discovery. |
| A7 | Major | El diseño hablaba de copias cifradas por exportación REST, y el ADR elegía otro respaldo sin cifrado. | Copias cifradas para MACA: AES-256-GCM por copia, con la llave envuelta con la llave pública RSA-OAEP de MACA. El Worker no puede leerlas. Se alinearon `design.md` y el TLDR. |
| A8 | Major | Tras una restauración, una edición pendiente de un registro posterior al punto restaurado lo dejaba vivo solo en el dispositivo. | El cambio de época manda esos registros a recuperados, con sus ediciones, y quita sus operaciones. Descartar un `unknown_record` deja un tombstone. |
| A9 | Major | Los conflictos, los fallidos y los recuperados conservaban datos personales después de un borrado. | Un tombstone purga, en la misma transacción, los conflictos y fallidos del registro y su copia en recuperados. |
| A10 | Minor | Purgar `applied_ops` a los 30 días rompería la idempotencia de un outbox que vuelve después. | `applied_ops` no se purga durante el proyecto. |
| A11 | Minor | Un rechazo por validación dejaba la vista local distinta de la del servidor. | El rechazo trae el registro actual, y descartarlo lo restaura. |
| A12 | Minor | Cifras de costo y fuentes incompletas. | <ul><li>Una consulta vacía lee 8 filas: 96 mil al día, el 1.9 %.</li><li>Se agregan los límites diarios de filas de D1 y las fuentes que faltaban.</li><li>Se retira la "alerta al 50 % y al 80 %", que no tiene fuente oficial.</li></ul> |
| A13 | Minor | Imprecisiones en esta evidencia. | Corregidas en su lugar, con nota. |
| A14 | Minor | Las listas de gates no coincidían. | El ADR y D-041 incluyen el token de otro proyecto y el borrado deshabilitado. |
| A15 | Minor | Fechas inconsistentes. | Corregidas en el ADR y en la historia. |
| A16 | Minor | Tareas marcadas sin su evidencia registrada. | <ul><li>Se registra `git check-ignore`.</li><li>Se aclara la etiqueta de SQLCipher.</li><li>El reinicio en frío queda pendiente.</li><li>La concurrencia con dispositivos se identifica como reporte de Ignacio.</li></ul> |
| A17 | Minor | En un teléfono sin bloqueo, la app abre sin PIN; revocar conserva el archivo cifrado y su llave. | Requisito de producto: exigir el bloqueo de pantalla para vincular, y borrar archivo y llave al revocar. |
| A18 | Minor | Salir del allowlist borra el outbox sin sincronizar, y no estaba documentado. | Documentado, con el procedimiento: sincronizar los dispositivos antes de quitar una cuenta. |
| A19 | Minor | El plan para `app.json` dejaba un riesgo recurrente. | El archivo se publica sin `owner` ni `projectId`, y la copia local queda igual a la publicada. Los dos valores se guardan en un archivo ignorado. |
| A20 | Minor | El workflow no tenía límite de tiempo. | `timeout-minutes: 15` en cada job. |
| A21 | Minor | El README raíz decía que no había arquitectura, y la migración de perfiles no tenía issue. | README actualizado. La migración tendrá su issue y #32 la registrará como dependencia, con la aprobación de Ignacio. |
| A22 | Minor | El caso de atomicidad de la suite de contrato no inyectaba fallas, y una escritura local espera a que termine la sincronización. | Un caso nuevo fuerza el aborto de una confirmación. El requisito de que las escrituras locales nunca esperen a la red queda para el motor de producto. |
| A23 | Minor | Faltaba el riesgo de que un tercero agote la cuota diaria con peticiones a la URL pública. | Riesgo aceptado, con mitigación y ruta de escalamiento. |
| Q1 | Pregunta | ¿La tablet será personal o compartida? | Se pregunta en la sesión del prototipo (#35). La propuesta inicial, una tercera cuenta "tienda", fue reemplazada en la re-verificación (N8). |

### Pruebas locales después de las correcciones

- **Servidor:** typecheck y **68 de 68** en `workerd` local. Las 12 nuevas son:
  - 4 de la guarda;
  - 2 del presupuesto;
  - 3 de sesión;
  - 1 de validación;
  - 2 casos de contrato.
- **Cliente:** typecheck y **37 de 37**:
  - la suite de contrato de 10 casos sobre IndexedDB;
  - la misma suite sobre IndexedDB cifrado, más 4 pruebas de cifrado: sin texto legible, frase equivocada, otra llave, y frase corta o solo de dígitos con 600 000 iteraciones;
  - la lógica SQL del adaptador de SQLCipher, en Node con `node:sqlite`: la suite más una prueba de reversión.

  Sin avisos en Node 24.
- **Sentencias de D1 medidas por operación** (la reserva por intento es 12):

  | Operación | Sentencias |
  |---|---:|
  | Crear un pedido, también con folio repetido | 12 |
  | Fusionar clientes | 11 |
  | Reversa de pago | 10 |
  | Borrar un pedido | 9 |
  | Editar, o borrar un cliente | 8 |
  | Anexar un pago | 7 |
  | Crear | 6 |
  | Duplicado | 2 |
  | Rechazo por validación | 1 |
- **Controles negativos** (los dos archivos se restauraron con hash idéntico):
  - sin las tres guardas de `sync.ts`, fallan las 4 pruebas de la guarda;
  - sin el corte del presupuesto, un push de 20 pedidos prepara 242 sentencias en una sola petición y la prueba falla.

### Contra D1 real (redespliegue del 1 de octubre)

El Worker y la web se volvieron a desplegar en el entorno de desarrollo, con datos ficticios. Se sembraron 2 dispositivos de prueba, con credenciales fuera del repositorio, y al terminar se revocaron (0 activos).

**Pruebas remotas: 8 de 8.** Las nuevas son:
- **La guarda:** en ráfagas de 6 ediciones concurrentes de la misma cotización, desde 2 dispositivos, se aplica exactamente una y las otras cinco quedan en conflicto. `applied_ops`, `change_log` y la revisión quedan exactos, y al menos un lote es deshecho por la guarda.
- **El presupuesto:** un push de 20 pedidos nunca pasa de 50 sentencias por petición.

**Medición aparte, con dispositivos recién sembrados:**

| Ráfaga | Aplicadas | Conflictos | Lotes deshechos por la guarda |
|---|---:|---:|---:|
| 1 | 1 | 5 | 0 |
| 2 | 1 | 5 | 0 |
| 3 | 1 | 5 | 1 |
| 4 | 1 | 5 | 2 |
| 5 | 1 | 5 | 1 |

- **La guarda:** deshizo en D1 real 4 lotes que perdieron la carrera después de su verificación previa.
- **El presupuesto:** los 20 pedidos se procesaron en 5 peticiones de 4 pedidos cada una, con 50 sentencias y respuesta 200 en todas.

Esto confirma en D1 real lo que el ADR afirma de `db.batch()`, en línea con la documentación de D1 ("batched statements are SQL transactions"). Sigue sin hacer falta el Durable Object.

### Validaciones del change (3 de octubre de 2026)

| Validación | Herramienta | Resultado |
|---|---|---|
| OpenSpec estricto | `npm run openspec:validate` | 7 de 7 |
| Estado de residencia | `residency:state:check` y sus pruebas | PASS en la revisión de las guías y en las carpetas privadas; 16 de 16 pruebas |
| Enlaces relativos y anclas | Comprobador Markdown de solo lectura | 248 enlaces en 165 archivos, 0 rotos |
| Dos saltos | El mismo comprobador | El README raíz llega al ADR-001 y a E-009 en 1 salto, y a la ruta de escalamiento y las guías en 2. `AGENTS.md`, un espejo generado que solo enlaza la documentación de ingeniería, no llega en 2: es una condición previa, registrada como deuda menor. |
| Constructor | `project-os:check`, `sync --check` y `opsx-check` | IN_SYNC; 21 PASS en opsx; deuda PASS |
| Doctor | `project-os:doctor:json` | Veredicto PASS: 14 PASS, 0 FAIL, 13 SKIP de perfiles inactivos y 2 WARN esperados (árbol de trabajo con el change en curso; el doctor no sincroniza GitHub) |
| Segunda ejecución | `project-os:bootstrap` | IN_SYNC, sin mutación |
| Deuda | `project-os debt capture` y `debt check` | Nueva: debt-bf0200baa373 (AGENTS.md no llega en dos saltos; su corrección depende del constructor). Reaparece: debt-a8ae49a63472 (builds sin capturar). El presupuesto llegó a 6/5 y pausó el plan; Ignacio aprobó una excepción de 90 días para debt-bf0200baa373, que vence el 1 de enero de 2027 ([#88](https://github.com/IgnacioBarEsp/maca-cotizador/issues/88#issuecomment-5976333683)). El plan volvió a 4/5 y `debt check` da PASS. |
| Ensayo de recuperación de una transacción | `project-os rollback` sobre la transacción que sincronizó el hash del README | Restauró 1 archivo; el sync detectó la deriva; al reaplicar volvió a IN_SYNC |
| Pasos del workflow de CI, en local (1 de octubre, Node 24) | `npm ci`, typecheck, pruebas y exportación web | Pasan en el servidor y en el cliente. Dos avisos esperados: el bloqueo del `postinstall` de `workerd` por la política de npm 11, y `glob` 11.1.0 marcado como obsoleto, una herramienta de compilación de Expo que no entra en la app |
| Datos privados y secretos | Dos barridos de solo lectura fuera del repositorio | <ul><li>Se buscaron los valores reales de los archivos ignorados en 354 archivos: 0 coincidencias.</li><li>Datos personales: 114 archivos y 53 issues; solo falsos positivos clasificados (versiones, teléfonos 555 ficticios y la cuenta pública del JWKS de Google).</li><li>#88: 0.</li></ul> |

### Gates del discovery (07) y su evidencia

| Gate | Estado | Dónde |
|---|---|---|
| 1. Conservar #85 y capturar los builds exactos | #85 se conserva. Los builds de Android y Chrome de este spike tampoco se capturaron (deuda debt-a8ae49a63472). | E-006 y esta evidencia |
| 2. Definir por diseño las acciones sin conexión y la latencia | Cumplido: todas las acciones esenciales funcionan sin conexión (D-002), con unos 12 s de latencia (D-035). | ADR, sección 5.2 |
| 3. Persistencia al cerrar la app, en Android e iPhone | <ul><li>Android: cumplido con el reinicio en frío del 3 de octubre.</li><li>iPhone: gate posterior a la cuenta Apple.</li></ul> | Comprobaciones no ejecutadas |
| 4. Política con dos dispositivos y un servicio remoto real | Cumplido. | Pruebas remotas y en dispositivos |
| 5. Propiedad, identidad, respaldo, retención y exportación | Diseñado. El respaldo se ensaya antes de cargar datos reales. | ADR, secciones 5.4 y 5.5 |
| 6. Costos, límites, licencias y rollback | Cumplido. | ADR, secciones 4 y 6, y la ruta de escalamiento |
| 7. Spike sin datos privados ni proveedores contratados | Cumplido. | Esta evidencia |
| 8. Avisos recalculados en Android e iPhone, y desalojo en la web | <ul><li>Android: cumplido.</li><li>iPhone: gate.</li><li>Desalojo: no ejecutado; es gate.</li></ul> | Comprobaciones no ejecutadas |
| 9. Fusión, tombstones y folio tras reinstalar, con dos dispositivos | <ul><li>Tombstones y folio tras reinstalar: cumplido, con el código nuevo D11.</li><li>Fusión y anonimización: solo en local y en el simulador; es gate.</li></ul> | Pruebas locales y en dispositivos |
| 10. Cuentas y runbook a nombre de MACA; sin datos reales antes de la retención | Diseñado (D-023, D-039). Se hace en la sesión de cuentas. | ADR, secciones 12 y 13 |
| 11. Aprobar el ADR y los perfiles | ADR aprobado el 3 de octubre ([#88](https://github.com/IgnacioBarEsp/maca-cotizador/issues/88#issuecomment-5976333683)). La migración de perfiles (D-038) es el siguiente change. | ADR, sección 8 |

### Evidencia de la tarea 1.2 (revisión A16)

`git check-ignore -v` se corrió sobre 13 rutas, y todas quedan ignoradas:
- `.dev.vars`, `.dev.vars.production`, `.wrangler/` y `wrangler.deploy.jsonc`;
- `dist`, `.expo`, `android` e `ios`;
- `.env`, `.env.local`, `.env.production` y `.env copy.local`;
- un archivo `*.pem`.

Caso negativo: `server/src/sync.ts`, `server/wrangler.jsonc` y `client/app.json` siguen rastreables.

### Re-verificación (3 de octubre de 2026)

El mismo revisor, con contexto limpio y en solo lectura, verificó cada corrección. Repitió los dos controles negativos y escribió pruebas exploratorias en una copia aislada, que después borró.

- **Resultado de la primera pasada de re-verificación:**
  - 18 hallazgos confirmados y 6 parciales; ninguno sin resolver;
  - 0 Blockers abiertos;
  - **2 Majors nuevos**, los dos regresiones de las correcciones (N1 y N2), y 6 Minors (N3 a N8), más los residuales de A15 y A21.

| ID | Severidad | Hallazgo | Corrección |
|---|---|---|---|
| N1 | Major | La purga de A9 borraba el conflicto de una creación que el servidor nunca guardó, como la segunda conversión de una cotización o una doble reversa, porque su tombstone local entra en el mismo commit. | Cada adaptador purga antes de agregar los conflictos y fallidos del propio commit. La suite de contrato y las pruebas de `UNIQUE(order.quote_id)` y de la doble reversa revisan `listConflicts()`. |
| N2 | Major | Descartar un rechazo restauraba la copia del momento del rechazo, aunque un pull ya hubiera traído una versión más nueva. | Descartar ya no restaura: la vista toma el estado del servidor cuando llega el rechazo, y los pulls la mantienen al día. Prueba nueva con dos cuentas. |
| N3 | Minor | Tras una restauración sobrevivían los fallidos y conflictos de los registros perdidos. | `replaceRecords` quita del outbox, de los fallidos y de los conflictos los ids indicados, y el cambio de época los incluye. Hay un caso de contrato y una prueba de sesión. |
| N4 | Minor | El folio pedido iba a un `LIKE` sin validar su forma; D1 limita los patrones a 50 bytes. | El servidor exige la forma exacta `D<código>-<número>`. Hay una prueba con un folio de 60 dígitos y con `%` o `_`. |
| N5 | Minor | Un PIN de 6 dígitos con PBKDF2 de 600 000 iteraciones cae en minutos con una GPU actual (del orden de 10^4 claves por segundo). | Frase de acceso de al menos 10 caracteres con letras. El riesgo residual se declara a MACA con su orden de magnitud. |
| N6 | Minor | Con la web bloqueada se detenía la sincronización, y no se declaraba. | El bloqueo por inactividad es de pantalla: la llave sigue en memoria y la sincronización continúa. Al cerrar la pestaña, la llave se borra. |
| N7 | Minor | Afirmaciones por encima del código: la web "ya cifra", un comentario viejo y la purga de recuperados "en la misma transacción" en un borrado local. | Las guías dicen "se decidió", con prototipo. Se actualizó el comentario. El borrado en el dispositivo ahora purga los recuperados en la misma transacción, con prueba de sesión. |
| N8 | Minor | La cuenta "tienda" no cumple el "quién capturó" de D-014 y cambia D-003. | En #35 se recomienda una tablet personal y se explican los dos caminos con su costo. |
| A15, A21 | Residuales | La fecha del discovery y la migración de perfiles fuera del cierre. | Se corrigió la fecha en 07, y el cierre del repositorio incluye el issue de la migración y su dependencia en #32. |

**Pruebas después de la re-verificación:**
- **Antes de corregir, fallaron 4 pruebas:**
  - las aserciones nuevas de N1 en dos pruebas existentes: `listConflicts()` daba 0 en la conversión duplicada y en la doble reversa;
  - la prueba nueva de N2: descartar dejaba la versión "Original";
  - la prueba nueva de N4: el folio largo pasaba la validación.

  Las pruebas de N3 y N7 se agregaron junto con su corrección. Las cuatro pruebas nuevas (N2, N3, N4 y N7) llevan el servidor de 68 a 72.
- **Servidor:** typecheck y **72 de 72**.
- **Cliente:** typecheck y **37 de 37**.
- **Contra el Worker redesplegado el 3 de octubre:** **8 de 8**, con 0 dispositivos de prueba activos al terminar.

**Tercera pasada (3 de octubre de 2026): 0 Blockers y 0 Majors abiertos.**
- **Correcciones:** el revisor confirmó N1 a N8 y los residuales de A2, A15 y A21.
- **Controles negativos:** aplicó 5 mutaciones en una copia aislada, y cada una hizo fallar su prueba:
  - purgar después de insertar;
  - volver a restaurar la copia del rechazo;
  - conservar los fallidos en el cambio de época;
  - quitar la validación del folio;
  - no purgar los recuperados al borrar.
- **Redacción:** encontró un Minor en esta evidencia, que se corrigió: la fila de Q1 y el conteo de pruebas que fallaron antes de corregir.

### Pruebas de Ignacio en el Galaxy S21 (3 de octubre de 2026)

| Prueba | Resultado | Fuente |
|---|---|---|
| Reinicio en frío de la app de Android | Ignacio cerró la app por completo y, al volver a abrirla, arrancó directamente con sus datos, sin pedir volver a vincular: la llave de SecureStore abre la base cifrada después de reiniciar. | Captura (D11) y reporte de Ignacio |
| Arranque sin red en Chrome Android | Con la web vinculada, en modo avión y después de cerrar Chrome, la app arrancó sin red. | Reporte de Ignacio |

**Datos que aparecieron en la lista.** Ignacio vio muchas cotizaciones nuevas al sincronizar. No fue una falla:
- `remoto-*` son registros de las pruebas remotas automatizadas;
- `medicion-*` son registros de la medición de la guarda y del presupuesto de D1.

Los dos son ficticios, se crearon en la misma base de desarrollo que usan sus dispositivos, y la app los recibió al sincronizar, como debe hacerlo.

**Lección para el producto** (ADR, sección 12): las pruebas remotas usan un Worker y una base D1 de pruebas aparte, nunca la base de MACA.

**Horas:** Ignacio no tiene un total registrado de horas para los spikes. Queda sin dato y no se estima.

**Aprobación:** Ignacio aprobó el ADR-001 y una excepción de deuda de 90 días el 3 de octubre de 2026 ([#88](https://github.com/IgnacioBarEsp/maca-cotizador/issues/88#issuecomment-5976333683)).
