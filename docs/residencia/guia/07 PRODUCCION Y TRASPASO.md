# 07 Producción y traspaso: despliegue en las cuentas de MACA, respaldos, restauración y regreso a la versión anterior

Runbook para #65 y #234, escrito por Claude (nube) a pedido del Orquestador. Base: `main` en `715a1b0` (merge de #257, 10 de diciembre de 2026, 23:41 MX).
Los secretos aparecen solo por nombre. No ejecuta el traspaso: lo describe.

**Fuentes en main:** [`deploy-qa.yml`](../../../.github/workflows/deploy-qa.yml), [`release-apk.yml`](../../../.github/workflows/release-apk.yml), [`wrangler.jsonc`](../../../product/server/wrangler.jsonc), [`wrangler.app.jsonc`](../../../product/server/wrangler.app.jsonc), [`backup.ts`](../../../product/server/src/backup.ts), [`env.ts`](../../../product/server/src/env.ts), [`respaldo.mjs`](../../../product/server/scripts/respaldo.mjs), [06 Respaldo y restauración](06%20RESPALDO%20Y%20RESTAURACION.md), [Activar el despliegue y las Releases](../../engineering/ACTIVAR_DESPLIEGUE_Y_RELEASES.md), [README de la landing](../../../landing/README.md), [ADR-001 §13](../08-architecture-decision.md), [decisiones](../03-decisions.md) D-019, D-023, D-036, D-039, D-041 y D-051, issues #65 y #234.

**Marcas:**
- **[Ignacio]**, **[MACA]**, **[Ignacio + MACA]**: pasos que solo esas personas pueden hacer (cuentas, dinero, términos, llaves, D-023 y D-051).
- **[agente]**: lo puede preparar un agente, con revisión.
- **(inferido)**: no está escrito en main; sale de leer el código o del comportamiento conocido de la herramienta.
- **(propuesta)**: nombre o cambio que no existe todavía en main.

---

## 0. Lo que hay que saber antes de empezar

1. **El flujo de QA no pasa `BACKUP_PUBLIC_JWK`.** `deploy-qa.yml` arma `wrangler.deploy.jsonc` desde `wrangler.app.jsonc` y solo fija `name`, `account_id`, `workers_dev`, D1, KV y `FIREBASE_PROJECT_ID`. Sin la llave, el Workflow `maca-respaldo` escribe `respaldo/estado = sin_llave` y nada más (`backup.ts`, `usablePublicKey`). Así está QA a propósito (runbook 06). Copiar ese flujo para producción deja **producción sin respaldos**.
2. **Nada avisa del fallo.** `/health` responde `ok` sin mirar el respaldo (`src/index.ts`), y la sonda del despliegue solo revisa `/health` y `/`. El único rastro es la llave KV `respaldo/estado`.
3. **Poner la llave en el panel de Cloudflare no sirve.** Según la documentación de Wrangler, `wrangler deploy` reemplaza las variables cambiadas en el panel en el siguiente despliegue, salvo `keep_vars`. La llave tiene que vivir en la configuración que despliega.
4. **`EXPO_PUBLIC_FIREBASE_API_KEY` y `EXPO_PUBLIC_API_URL` son secretos del repositorio, compartidos.** Los usan la web de QA y la compilación del APK (`release-apk.yml`, job `build`, sin entorno). Cambiarlos a producción cambia QA y cualquier APK nuevo. Un APK de producción necesita valores propios (ver 2.4).
5. **El primer despliegue a un Worker nuevo no pasa la compuerta de QA (inferido).** El flujo exige leer una versión activa única antes de migrar (`wrangler deployments list`); un Worker recién creado no la tiene. El primer despliegue de producción se hace a mano (paso 3.3).
6. **Gates que siguen en pie:**
   - D-019 y D-039: sin datos personales reales hasta que MACA confirme los plazos de retención.
   - D-039 y D-036: el catálogo y las recetas reales solo en las cuentas de MACA y después del ensayo de restauración.
   - D-041: el registro y el borrado de cuentas deshabilitados en el Firebase de producción.

---

## 1. Cuentas y llaves (sesión de cuentas, ADR §13.3)

1. **[MACA]** Crear un correo dedicado con verificación en dos pasos y un gestor de contraseñas.
2. **[MACA]** Crear la cuenta de Cloudflare a nombre de MACA, con ese correo y verificación en dos pasos. Plan gratuito, sin tarjeta (D-037).
3. **[MACA]** Crear el proyecto de Firebase de producción a su nombre. **[Ignacio + MACA]** Activar el acceso con correo y contraseña. Deshabilitar el registro y el borrado de cuentas por las usuarias (D-041). Crear las dos cuentas de Mayra y Stephanie y anotar su `uid`.
4. **[Ignacio]** Invitar a Ignacio como miembro temporal de la cuenta de Cloudflare y del proyecto de Firebase, solo durante la entrega (runbook 06, tabla de accesos).
5. **[Ignacio + MACA] Llaves de respaldo.** En `product/server` (requiere `npm ci` en esa carpeta, que instala lo que lista el proyecto):

   ```powershell
   node scripts/respaldo.mjs llaves --privada C:\ruta\privada-respaldo-maca.jwk
   ```

   - El script imprime la **huella** y la **llave pública**. No sobrescribe archivos.
   - **[MACA]** Guardar el contenido del archivo privado en su gestor, con la huella en el nombre. Borrar el archivo.
   - La llave pública no es secreta. La huella se anota fuera del gestor: sirve para comprobar las copias (paso 4.2).
   - Si la llave privada se pierde, las copias no se pueden leer. Quedan Time Travel (7 días) y la exportación desde la app.

---

## 2. Recursos y configuración en la cuenta de MACA

### 2.1 Cloudflare **[Ignacio, con acceso de MACA]**

1. Crear la base D1 y el espacio KV de producción (cualquier nombre; se anotan nombre e ID):

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 create <nombre-base-produccion>
   node node_modules/wrangler/bin/wrangler.js kv namespace create <nombre-kv-produccion>
   ```

   (el segundo comando es inferido: main no lo documenta).
2. Crear un token de API con alcance a **esa cuenta**: Workers Scripts Edit, D1 Edit, Workers KV Edit y Account Read (mismos permisos que QA en `ACTIVAR_DESPLIEGUE_Y_RELEASES.md`). Guardarlo en el gestor de MACA.
3. **Límite de peticiones (inferido):** `wrangler.app.jsonc` trae `ratelimits` con `namespace_id` 2470, que es local de cada cuenta. QA lo aceptó. Si la cuenta nueva rechaza el binding, el propio archivo dice que se quite el bloque; el Worker funciona sin él.
4. **Crons:** el plan gratuito permite cinco por cuenta; el Worker usa uno (`0 9 * * *`). Si MACA aloja otros Workers en esa cuenta, contarlos.

### 2.2 Copia de despliegue `wrangler.deploy.jsonc` (ignorada por Git)

Partir de `product/server/wrangler.app.jsonc` (Worker + web en el mismo origen) y fijar:

| Campo | Valor (solo el origen; nunca en Git) |
|---|---|
| `name` | nombre del Worker de producción |
| `account_id` | ID de la cuenta de MACA |
| `d1_databases[0].database_name` / `database_id` | los del paso 2.1 |
| `kv_namespaces[0].id` | el del paso 2.1 |
| `vars.FIREBASE_PROJECT_ID` | ID del proyecto Firebase de producción |
| `vars.BACKUP_PUBLIC_JWK` | **la llave pública del paso 1.5**, como texto |
| `workers_dev` | `true` mientras no haya dominio (así lo pone QA) |

Antes de desplegar, comprobar que `vars` tiene las dos llaves. Sin `BACKUP_PUBLIC_JWK` el despliegue sale verde y no hay respaldos.

### 2.3 GitHub, si producción se despliega desde Actions (propuesta)

En main no existe un flujo de producción. Si se crea copiando `deploy-qa.yml`, estos son los nombres propuestos, en un entorno nuevo `produccion` limitado a `main` y `v*`:

- `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (mismos nombres que QA, pero en el entorno `produccion`)
- `PROD_WORKER_NAME`, `PROD_D1_DATABASE_NAME`, `PROD_D1_DATABASE_ID`, `PROD_KV_NAMESPACE_ID`, `PROD_FIREBASE_PROJECT_ID`
- `PROD_BACKUP_PUBLIC_JWK` (pública; puede ser variable de entorno en vez de secreto)
- `EXPO_PUBLIC_FIREBASE_API_KEY` y `EXPO_PUBLIC_API_URL` **a nivel del entorno** `produccion`, para no pisar los del repositorio

Cambios que necesitaría esa copia **[agente, por PR con revisión]**:
1. Agregar `PROD_BACKUP_PUBLIC_JWK` a la lista de obligatorios: si falta, **error**, no SKIP. En producción un SKIP silencioso es justo el fallo a evitar.
2. Escribir `config.vars.BACKUP_PUBLIC_JWK` en el bloque de Node que arma `wrangler.deploy.jsonc`, y validar que es JSON con `kty: "RSA"` y sin campo `d` (el Worker rechaza una privada, pero mejor fallar antes).
3. Después del despliegue, avisar si `respaldo/estado` dice `sin_llave` (con `wrangler kv key get respaldo/estado --binding KV --remote`).
4. No crear el flujo de producción en `push` a `main`: solo `workflow_dispatch` o etiqueta, para que QA siga siendo el primer paso.
5. Conservar el rollback automático de QA (restaura el Worker anterior si falla la sonda).

**Decisión pendiente [Ignacio]:** ¿el repositorio y los secretos de producción viven en el repo de Ignacio o se traspasan a MACA? #65 y la tabla de accesos dicen «Ignacio, hasta que MACA decida».

### 2.4 APK de producción **[Ignacio]**

- `release-apk.yml` compila con los `EXPO_PUBLIC_*` del **repositorio** y firma en el entorno `qa` (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`).
- Para que el APK apunte a producción hay dos caminos: cambiar los secretos de repositorio (QA queda apuntando a producción en su web y su APK; no recomendado) o un cambio al flujo para que el job `build` lea un entorno (propuesta).
- **Llave de firma:** si producción usa otra llave, el APK de producción no instala encima del de QA. Hay que desinstalar, y eso borra lo local. Sincronizar antes (inferido del comportamiento de Android; el doc de activación lo advierte para «otra firma»).

### 2.5 Landing (Pages) **[Ignacio + MACA]**

- Hoy: proyecto Pages `maca-floreria` (`maca-floreria.pages.dev`), publicado a mano con `npx wrangler pages deploy . --project-name maca-floreria --branch main` desde el paquete que arma `landing/README.md` y comprueba `landing/qa-paquete.mjs`.
- Para moverlo a la cuenta de MACA: crear el proyecto Pages allí y publicar el mismo paquete. **(inferido)** El subdominio `*.pages.dev` es único en todo Cloudflare: mientras el proyecto de Ignacio exista, el nombre `maca-floreria` puede no estar libre. Decidir antes: dominio propio (cuesta dinero: aprobación de MACA, D-037) o un nombre nuevo de Pages.
- Search Console: la propiedad actual es de la URL `pages.dev`. Una URL o dominio nuevo necesita su propia propiedad (archivo o DNS). Pendiente de Ignacio: pulsar **Verificar** y enviar el sitemap (README de la landing).

---

## 3. Despliegue a producción, paso a paso

1. **[agente]** Confirmar que `main` tiene la CI en verde y que el último despliegue de QA dice **PASS** en Actions → Desplegar QA.
2. **[Ignacio]** Revisar las migraciones pendientes (`product/server/migrations`: hoy 0001 a 0003). Política expand/contract; la compuerta bloquea `DROP TABLE`, `DROP COLUMN`, `RENAME` y `ALTER TABLE ... DROP` sin la primera línea `-- destructiva-aprobada: <motivo>`.
3. **[Ignacio] Primer despliegue, a mano, desde `product/server`, con la web exportada:**

   ```powershell
   npm --prefix ..\app run export:web        # con EXPO_PUBLIC_* de producción en el entorno
   node node_modules/wrangler/bin/wrangler.js deploy --dry-run --config wrangler.deploy.jsonc
   node node_modules/wrangler/bin/wrangler.js d1 migrations apply DB --remote --config wrangler.deploy.jsonc
   node node_modules/wrangler/bin/wrangler.js deploy --config wrangler.deploy.jsonc
   ```

   (Mismos pasos que hace `deploy-qa.yml`. La exportación con variables de entorno locales es inferida.)
4. **[agente o Ignacio] Sondas:** `GET <origen>/health` responde `200` y el texto `ok`; `GET <origen>/` responde `200` y contiene `id="root"`.
5. **[Ignacio]** Anotar la versión activa: `wrangler deployments list --config wrangler.deploy.jsonc`. Es la versión a la que se regresa (sección 6).
6. **[Ignacio] Allowlist (inferido; main no trae script):** la tabla es `allowlist (uid TEXT PRIMARY KEY)`.

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 execute DB --remote --command "INSERT INTO allowlist (uid) VALUES ('<uid-de-la-cuenta>')" --config wrangler.deploy.jsonc
   ```

   Una vez por cada cuenta de MACA. No se agrega ninguna cuenta de prueba en producción.
7. **[Ignacio + MACA]** Vincular un dispositivo de cada persona y comprobar que una cuenta fuera del allowlist recibe rechazo (gate D-041).
8. **[Ignacio]** Publicar el APK de producción (2.4) e instalarlo; comprobar el SHA-256 contra el archivo `.sha256` de la Release.
9. **No cargar datos todavía.** El catálogo real espera el ensayo de restauración (sección 5). Los datos personales esperan la confirmación de retención de MACA.

---

## 4. Confirmar que el respaldo funciona

1. **[agente o Ignacio] Al día siguiente de desplegar** (el cron corre a las 09:00 UTC, de madrugada en México):

   ```powershell
   node node_modules/wrangler/bin/wrangler.js kv key get respaldo/estado --binding KV --remote --config wrangler.deploy.jsonc
   ```

   | Resultado | Qué significa | Qué hacer |
   |---|---|---|
   | `{"estado":"ok","id":"AAAA-MM-DD",...,"filas":N}` | Copia completa con manifiesto | Seguir al paso 2 |
   | `{"estado":"sin_llave",...}` | Falta `BACKUP_PUBLIC_JWK` en el Worker desplegado, o es inválida (privada, corta, mal pegada) | Corregir `wrangler.deploy.jsonc` y desplegar otra vez |
   | `{"estado":"error",...}` | Falló el Workflow | Revisar el Workflow `maca-respaldo` en el panel de Cloudflare |
   | (vacío) | El cron no ha corrido o no arrancó | Esperar a las 09:00 UTC; revisar el cron del Worker |

2. **Comprobar que la copia usa la llave de MACA, sin la llave privada.** El manifiesto se guarda en claro y trae `keyThumbprint` (`backup.ts`):

   ```powershell
   node node_modules/wrangler/bin/wrangler.js kv key get respaldo/AAAA-MM-DD/manifiesto --binding KV --remote --config wrangler.deploy.jsonc
   ```

   `keyThumbprint` debe ser igual a la huella anotada en 1.5. Una copia sin manifiesto está incompleta.

3. **Opcional, para no esperar al cron (inferido, documentación de Wrangler):**

   ```powershell
   node node_modules/wrangler/bin/wrangler.js workflows trigger maca-respaldo '{"id":"AAAA-MM-DD"}' --id respaldo-AAAA-MM-DD --config wrangler.deploy.jsonc
   ```

   Usar la fecha UTC de hoy y el mismo formato de id que el cron: así el cron de ese día se rechaza por id repetido en vez de duplicar la copia.

4. **Cada semana [MACA, con lo que deje la capacitación]:** `respaldo/estado` dice `ok` con fecha de ayer o de hoy. Más de 48 horas o `error`: revisar el Workflow. `retencion/estado` debe decir `ok` (o `incompleto`, que baja solo).

---

## 5. Ensayo de restauración (antes de cargar el catálogo real, D-036 y D-039)

En una **base de pruebas aparte**, nunca en la de MACA. Con datos ficticios.

1. **[Ignacio]** Descargar la copia y el registro de borrados en una carpeta nueva:

   ```powershell
   node scripts/respaldo.mjs descargar --config wrangler.deploy.jsonc --id AAAA-MM-DD --carpeta C:\ruta\copia
   ```

2. **[MACA, o Ignacio con MACA presente]** Sacar la llave privada del gestor a un archivo temporal y armar el SQL:

   ```powershell
   node scripts/respaldo.mjs restaurar --carpeta C:\ruta\copia --id AAAA-MM-DD --llave C:\ruta\privada.jwk --salida C:\ruta\restauracion.sql
   ```

   El script verifica huella, SHA-256 y etiqueta GCM de cada trozo; con otra llave o un trozo dañado se detiene sin escribir. Imprime solo conteos y borra el archivo de la llave al terminar.
3. **[Ignacio]** Crear la base de pruebas, ponerla en una **copia aparte** de la configuración, migrar y cargar:

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 create maca-ensayo-AAAAMMDD
   node node_modules/wrangler/bin/wrangler.js d1 migrations apply DB --remote --config wrangler.ensayo.jsonc
   node node_modules/wrangler/bin/wrangler.js d1 execute DB --remote --file C:\ruta\restauracion.sql --config wrangler.ensayo.jsonc
   ```

   (El nombre `wrangler.ensayo.jsonc` es propuesta: el runbook cambia el `database_id` en la copia de despliegue, y para un ensayo conviene no tocar la de producción.)
4. Borrar `restauracion.sql` en cuanto termine: tiene los datos en claro. La carpeta cifrada puede quedarse.
5. Comparar los conteos impresos con `filas` de `respaldo/estado`. Borrar la base de ensayo.

---

## 6. Regresar a la versión anterior

### 6.1 Worker y web (mismo Worker)

1. **[Ignacio]** Ver las versiones: `wrangler deployments list --config wrangler.deploy.jsonc`.
2. Regresar: `wrangler rollback <version-id> --message "<motivo>" --config wrangler.deploy.jsonc` (el mismo comando que usa `deploy-qa.yml`).
3. Repetir las sondas de 3.4.
4. **El rollback del Worker no revierte D1.** Si la versión nueva aplicó una migración, el código anterior tiene que convivir con el esquema nuevo (por eso expand/contract). No dar el esquema por recuperado solo porque el Worker volvió.

### 6.2 Datos: deshacer hasta 7 días con Time Travel

1. `wrangler d1 time-travel restore DB --timestamp <instante ISO> --config wrangler.deploy.jsonc`
2. `node scripts/respaldo.mjs descargar --config wrangler.deploy.jsonc --carpeta C:\ruta\borrados`
3. `node scripts/respaldo.mjs tras-time-travel --carpeta C:\ruta\borrados --salida C:\ruta\tras-time-travel.sql`
4. `wrangler d1 execute DB --remote --file C:\ruta\tras-time-travel.sql --config wrangler.deploy.jsonc`

El paso 4 es obligatorio: vuelve a borrar lo borrado después del instante, fija el corte y rota la época. Sin él, los teléfonos divergen del servidor.

### 6.3 Datos: más de 7 días o base perdida

Restaurar una copia diaria en una **base nueva** (runbook 06, «Restaurar una copia en una base nueva»): descargar, `restaurar` con la llave de MACA, `d1 create`, poner el nuevo `database_id` en `wrangler.deploy.jsonc`, migrar, cargar el SQL, borrar el SQL y desplegar. La primera sentencia se detiene si la base ya tiene datos. Las copias `mensual-AAAA-MM` vienen sin datos personales: solo para recuperar cuentas si no queda ninguna diaria. Al día siguiente, revisar que `retencion/estado` diga `ok`.

### 6.4 APK

Subir una versión anterior del APK sobre una más nueva lo rechaza Android si su `versionCode` es menor (inferido): hay que desinstalar, y eso borra lo local. Sincronizar antes. Mejor publicar una versión nueva con la corrección.

### 6.5 Landing

Cada publicación queda en `wrangler pages deployment list --project-name <proyecto>`. Para regresar: elegir el despliegue anterior en el panel de Pages y usar su opción de rollback (inferido), o publicar el paquete del commit anterior. Comprobar portada, 404, robots y audio con `Range`.

---

## 7. Traspaso y salida de Ignacio (#234)

1. **[Ignacio + MACA]** Comprobar con MACA, en su cuenta: un respaldo `ok` con la huella correcta, un ensayo de restauración hecho y las dos cuentas vinculadas.
2. **[Ignacio]** Rotar lo que tocó durante la entrega: revocar el token de API que usó y crear uno nuevo solo si MACA lo necesita (`CLOUDFLARE_API_TOKEN` en el entorno que corresponda).
3. **[MACA]** Quitar a Ignacio de la cuenta de Cloudflare y del proyecto de Firebase (tabla de accesos del runbook 06).
4. **[Ignacio + MACA]** Decidir quién conserva el repositorio, las Releases y la llave de firma de Android (#65). Si la llave pasa a MACA, va a su gestor; los secretos de GitHub siguen siendo `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
5. **[agente]** Dejar en la evidencia los nombres (nunca valores) y las fechas de cada paso.

## 8. Lista de verificación final

- [ ] `vars.BACKUP_PUBLIC_JWK` presente en la configuración desplegada.
- [ ] `respaldo/estado` = `ok` con fecha de ayer o de hoy.
- [ ] `keyThumbprint` del manifiesto = huella guardada por MACA.
- [ ] Ensayo de restauración en base aparte: conteos iguales.
- [ ] `/health` = `ok` y `/` con `id="root"` en el origen de producción.
- [ ] Versión activa anotada para rollback.
- [ ] Registro y borrado de cuentas deshabilitados en Firebase; cuenta fuera del allowlist rechazada.
- [ ] APK de producción apunta al origen de producción y su SHA-256 coincide.
- [ ] Ignacio fuera de Cloudflare y Firebase; token de entrega revocado.
- [ ] Ningún dato personal real antes de la confirmación de retención de MACA.
