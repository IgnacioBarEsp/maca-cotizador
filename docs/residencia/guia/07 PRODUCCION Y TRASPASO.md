# 07 Producción y traspaso: despliegue en las cuentas de MACA, respaldos, restauración y regreso a la versión anterior

Runbook para #65 y #234, escrito por Claude (nube) a pedido del Orquestador. Base: `main` en `715a1b0` (merge de #257, 10 de diciembre de 2026, 23:41 MX).
Los secretos aparecen solo por nombre. No ejecuta el traspaso: lo describe.

**Actualización del 11 de diciembre:** alineada con la rama `nube/65-deploy-prod` (commit `2dd068b`, todavía sin fusionar en main), que agrega `.github/workflows/deploy-produccion.yml`, `.github/workflows/vigilar-respaldo-produccion.yml` y `product/server/scripts/produccion.mjs`. Lo que depende de esa rama dice **(nube/65)**: deja de ser propuesta cuando se fusione.

**Fuentes en main:** [`deploy-qa.yml`](../../../.github/workflows/deploy-qa.yml), [`release-apk.yml`](../../../.github/workflows/release-apk.yml), [`wrangler.jsonc`](../../../product/server/wrangler.jsonc), [`wrangler.app.jsonc`](../../../product/server/wrangler.app.jsonc), [`backup.ts`](../../../product/server/src/backup.ts), [`env.ts`](../../../product/server/src/env.ts), [`respaldo.mjs`](../../../product/server/scripts/respaldo.mjs), [06 Respaldo y restauración](06%20RESPALDO%20Y%20RESTAURACION.md), [Activar el despliegue y las Releases](../../engineering/ACTIVAR_DESPLIEGUE_Y_RELEASES.md), [README de la landing](../../../landing/README.md), [ADR-001 §13](../08-architecture-decision.md), [decisiones](../03-decisions.md) D-019, D-023, D-036, D-039, D-041 y D-051, issues #65 y #234.

**Marcas:**
- **[Ignacio]**, **[MACA]**, **[Ignacio + MACA]**: pasos que solo esas personas pueden hacer (cuentas, dinero, términos, llaves, D-023 y D-051).
- **[agente]**: lo puede preparar un agente, con revisión.
- **(inferido)**: no está escrito en main; sale de leer el código o del comportamiento conocido de la herramienta.
- **(propuesta)**: nombre o cambio que no existe todavía en main.

---

## 0. Lo que hay que saber antes de empezar

1. **El flujo de QA no pasa `BACKUP_PUBLIC_JWK`.** `deploy-qa.yml` arma `wrangler.deploy.jsonc` desde `wrangler.app.jsonc` y solo fija `name`, `account_id`, `workers_dev`, D1, KV y `FIREBASE_PROJECT_ID`. Sin la llave, el Workflow `maca-respaldo` escribe `respaldo/estado = sin_llave` y nada más (`backup.ts`, `usablePublicKey`). Así está QA a propósito (runbook 06). Copiar ese flujo para producción deja **producción sin respaldos**. **(nube/65)** `deploy-produccion.yml` lo resuelve: `produccion.mjs configurar` exige la llave y termina en error si falta, si el Worker no la aceptaría o si trae parte privada.
2. **`/health` no avisa del fallo.** Responde `ok` sin mirar el respaldo (`src/index.ts`). **(nube/65)** El despliegue de producción lee `respaldo/estado` al terminar, y `vigilar-respaldo-produccion.yml` lo revisa cada día (sección 4.4).
3. **Poner la llave en el panel de Cloudflare no sirve.** Según la documentación de Wrangler, `wrangler deploy` reemplaza las variables cambiadas en el panel en el siguiente despliegue, salvo `keep_vars`. La llave tiene que vivir en la configuración que despliega; **(nube/65)** sale de la variable `PROD_BACKUP_PUBLIC_JWK`.
4. **Todos los nombres de producción llevan `PROD_`.** Un secreto que falta en un entorno de GitHub cae en el secreto del repositorio con el mismo nombre, es decir, en el valor de QA. Con `PROD_` no hay nombre compartido que pueda caer en QA. **(nube/65)** Además, `configurar` rechaza un `PROD_EXPO_PUBLIC_API_URL` igual al origen de QA y los valores de ejemplo de `wrangler.app.jsonc`.
5. **El APK sigue compartiendo valores con QA.** `release-apk.yml` compila con `EXPO_PUBLIC_FIREBASE_API_KEY` y `EXPO_PUBLIC_API_URL` del **repositorio** (job `build`, sin entorno). La rama nube/65 no lo cambia: un APK de producción sigue necesitando un cambio a ese flujo (2.4).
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

**(nube/65)** No se arma a mano. `produccion.mjs configurar` la genera desde `wrangler.app.jsonc` con las variables `PROD_*` del entorno y fija `name`, `account_id`, `workers_dev: true`, D1, KV, `vars.FIREBASE_PROJECT_ID` y `vars.BACKUP_PUBLIC_JWK`. Imprime solo la huella de la llave pública.

Para los comandos manuales de las secciones 4 a 7, armarla en la computadora de Ignacio, desde `product/server`, con las mismas variables cargadas en la sesión (sin escribir sus valores en ningún archivo versionado):

```powershell
node scripts/produccion.mjs configurar --salida wrangler.deploy.jsonc
```

Exige `PROD_CLOUDFLARE_ACCOUNT_ID`, `PROD_WORKER_NAME`, `PROD_D1_DATABASE_NAME`, `PROD_D1_DATABASE_ID`, `PROD_KV_NAMESPACE_ID`, `PROD_FIREBASE_PROJECT_ID`, `PROD_BACKUP_PUBLIC_JWK` y `PROD_EXPO_PUBLIC_API_URL`. Comprobar que la huella impresa es la que MACA guardó en el paso 1.5. Borrar el archivo al terminar.

### 2.3 GitHub: entorno `produccion` **[Ignacio]**

1. **Settings → Environments → New environment** `produccion`. En **Deployment branches and tags**, solo `main` y `v*` (como `qa`).
2. Secretos del entorno, uno a uno en el prompt de GitHub CLI (**(nube/65)** nombres de `deploy-produccion.yml`):

   ```sh
   gh secret set --env produccion PROD_CLOUDFLARE_API_TOKEN
   gh secret set --env produccion PROD_CLOUDFLARE_ACCOUNT_ID
   gh secret set --env produccion PROD_WORKER_NAME
   gh secret set --env produccion PROD_D1_DATABASE_NAME
   gh secret set --env produccion PROD_D1_DATABASE_ID
   gh secret set --env produccion PROD_KV_NAMESPACE_ID
   gh secret set --env produccion PROD_FIREBASE_PROJECT_ID
   gh secret set --env produccion PROD_EXPO_PUBLIC_FIREBASE_API_KEY
   gh secret set --env produccion PROD_EXPO_PUBLIC_API_URL
   ```

3. Variable del entorno (pública, sin parte privada): `gh variable set --env produccion PROD_BACKUP_PUBLIC_JWK`, con la llave pública del paso 1.5.
4. Variable del **repositorio** `PRODUCCION_ACTIVA`: crearla con `true` **solo después** del primer `respaldo/estado = ok` (sección 4.4). Antes, el vigilante fallaría cada día. (Que se ponga después del primer `ok` es recomendación de esta guía.)
5. `PROD_EXPO_PUBLIC_API_URL` es el origen HTTPS del Worker de producción, sin ruta, distinto del de QA.

**Decisión pendiente [Ignacio + MACA]:** ¿el repositorio y estos secretos se quedan con Ignacio o pasan a MACA? #65 y la tabla de accesos dicen «Ignacio, hasta que MACA decida».

### 2.4 APK de producción **[Ignacio]**

- `release-apk.yml` compila con los `EXPO_PUBLIC_*` del **repositorio** y firma en el entorno `qa` (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`).
- Para que el APK apunte a producción hay dos caminos: cambiar los secretos de repositorio (QA queda apuntando a producción en su web y su APK; no recomendado) o un cambio al flujo para que el job `build` lea `PROD_EXPO_PUBLIC_FIREBASE_API_KEY` y `PROD_EXPO_PUBLIC_API_URL` del entorno `produccion` (propuesta; nube/65 no lo hace).
- **Llave de firma:** si producción usa otra llave, el APK de producción no instala encima del de QA. Hay que desinstalar, y eso borra lo local. Sincronizar antes (inferido del comportamiento de Android; el doc de activación lo advierte para «otra firma»).

### 2.5 Landing (Pages) **[Ignacio + MACA]**

- Hoy: proyecto Pages `maca-floreria` (`maca-floreria.pages.dev`), publicado a mano con `npx wrangler pages deploy . --project-name maca-floreria --branch main` desde el paquete que arma `landing/README.md` y comprueba `landing/qa-paquete.mjs`.
- Para moverlo a la cuenta de MACA: crear el proyecto Pages allí y publicar el mismo paquete. **(inferido)** El subdominio `*.pages.dev` es único en todo Cloudflare: mientras el proyecto de Ignacio exista, el nombre `maca-floreria` puede no estar libre. Decidir antes: dominio propio (cuesta dinero: aprobación de MACA, D-037) o un nombre nuevo de Pages.
- Search Console: la propiedad actual es de la URL `pages.dev`. Una URL o dominio nuevo necesita su propia propiedad (archivo o DNS). Pendiente de Ignacio: pulsar **Verificar** y enviar el sitemap (README de la landing).

---

## 3. Despliegue a producción, paso a paso

1. **[agente]** Confirmar que `main` tiene la CI en verde y que el último despliegue de QA dice **PASS** en Actions → Desplegar QA.
2. **[Ignacio]** Revisar las migraciones pendientes (`product/server/migrations`: hoy 0001 a 0003). Política expand/contract; la compuerta bloquea `DROP TABLE`, `DROP COLUMN`, `RENAME` y `ALTER TABLE ... DROP` sin la primera línea `-- destructiva-aprobada: <motivo>`.
3. **[Ignacio] Desplegar con Actions → «Desplegar producción»** **(nube/65)**. Solo se inicia a mano y solo desde `main` o una etiqueta `v*`:

   ```sh
   gh workflow run deploy-produccion.yml --ref main -f confirmar=produccion -f primer_despliegue=true
   ```

   - `confirmar` tiene que decir `produccion`; con otro texto el job no corre.
   - `primer_despliegue=true` **solo la primera vez**: el Worker no existe y no hay versión a la cual regresar. Si se marca y el Worker ya tiene versión activa, el job falla. En los siguientes despliegues se omite (queda `false`) y el job exige una versión activa única para poder hacer rollback.
   - Qué hace: comprueba credenciales y configuración (error, nunca SKIP), exporta la web con `PROD_EXPO_PUBLIC_*`, arma la configuración, aplica migraciones con la misma compuerta de QA, publica, sondea `/health` (`ok`) y `/` (`id="root"`) y lee `respaldo/estado`.
   - Si la sonda falla: regresa a la versión anterior; en el primer despliegue no hay a cuál y el resumen lo dice.
   - Tras el primer despliegue, `respaldo/estado` sale vacío (el cron no ha corrido): es un aviso, no un fallo.
4. **[Ignacio]** Anotar la versión activa (`wrangler deployments list --config wrangler.deploy.jsonc`, con la copia de 2.2). Es la versión a la que se regresa (sección 6).
5. **[Ignacio] Dar de alta las dos cuentas** **(nube/65)**, desde `product/server` con la copia de 2.2. Primero sin ejecutar, para ver el comando:

   ```powershell
   node scripts/produccion.mjs alta-cuenta --config wrangler.deploy.jsonc --uid <uid-de-Firebase>
   ```

   Luego con `--ejecutar si`: inserta sin duplicar y comprueba que quedó una fila (`PASS alta`). Solo acepta letras, números, `-` y `_` (hasta 128). Una vez por cada cuenta de MACA; ninguna cuenta de prueba en producción.
6. **[Ignacio + MACA]** Vincular un dispositivo de cada persona y comprobar que una cuenta fuera del allowlist recibe `not_allowed` (gate D-041).
7. **[Ignacio]** Publicar el APK de producción (2.4) e instalarlo; comprobar el SHA-256 contra el archivo `.sha256` de la Release.
8. **No cargar datos todavía.** El catálogo real espera el ensayo de restauración (sección 5). Los datos personales esperan la confirmación de retención de MACA.

---

## 4. Confirmar que el respaldo funciona

1. **[agente o Ignacio] Al día siguiente de desplegar** (el cron corre a las 09:00 UTC, de madrugada en México):

   ```powershell
   node node_modules/wrangler/bin/wrangler.js kv key get respaldo/estado --binding KV --remote --config wrangler.deploy.jsonc
   ```

   | Resultado | Qué significa | Qué hacer |
   |---|---|---|
   | `{"estado":"ok","id":"AAAA-MM-DD",...,"filas":N}` | Copia completa con manifiesto | Seguir al paso 2 |
   | `{"estado":"sin_llave",...}` | Falta `BACKUP_PUBLIC_JWK` en el Worker desplegado, o es inválida (privada, corta, mal pegada) | Corregir la variable `PROD_BACKUP_PUBLIC_JWK` del entorno `produccion` y desplegar otra vez |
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

4. **Vigilante diario [Ignacio lo enciende]** **(nube/65)**: `vigilar-respaldo-produccion.yml` corre cada día a las 14:17 UTC (08:17 en la Ciudad de México), cinco horas después del cron del respaldo, en el entorno `produccion`.
   - Está **apagado** hasta que exista la variable de repositorio `PRODUCCION_ACTIVA = true` (2.3, paso 4).
   - Lee `respaldo/estado` con `produccion.mjs estado-respaldo --max-horas 48`. **Falla** si dice `sin_llave` o `error`, si falta, o si la última copia buena tiene más de 48 horas. También falla si `PROD_BACKUP_PUBLIC_JWK` dejó de estar en GitHub, porque el siguiente despliegue la perdería.
   - Al fallar, GitHub manda un correo de flujo programado fallido a quien editó el cron por última vez, según su configuración de notificaciones. **[Ignacio + MACA]** Decidir quién recibe ese aviso después de la entrega.
   - Se puede correr a mano: `gh workflow run vigilar-respaldo-produccion.yml --ref main`. El resumen muestra solo estado, fecha y edad.
   - Igual a mano, desde `product/server`: `node scripts/produccion.mjs estado-respaldo --config wrangler.deploy.jsonc` (`PASS` o `ALERTA`).
5. **Cada semana [MACA, con lo que deje la capacitación]:** `retencion/estado` debe decir `ok` (o `incompleto`, que baja solo). Si dice `error`, revisar los pasos `retencion-…` del Workflow.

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

## 7. Quitar una cuenta

Para cuando una persona deja de usar la app (o se da de alta un `uid` por error). No hay script: los comandos son inferidos de `src/auth.ts` y del esquema (`allowlist`, `devices`). **[Ignacio, o quien tenga la cuenta de Cloudflare, con aviso a MACA]**

1. **Sincronizar primero.** Al salir del allowlist, el Worker responde `device_revoked` a sus dispositivos y la app **borra lo local, incluido lo no sincronizado** (runbook 06, tabla de accesos; `useSession.ts`). Abrir la app en cada dispositivo de esa persona, con red, y esperar a que no quede el aviso de cambios pendientes.
2. **Quitarla del allowlist**, desde `product/server` con la copia de 2.2:

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 execute DB --remote --config wrangler.deploy.jsonc --command "DELETE FROM allowlist WHERE uid = '<uid>'"
   node node_modules/wrangler/bin/wrangler.js d1 execute DB --remote --config wrangler.deploy.jsonc --json --command "SELECT COUNT(*) AS n FROM allowlist WHERE uid = '<uid>'"
   ```

   El segundo debe dar `n = 0`. Desde ese momento ningún dispositivo de esa cuenta sincroniza y no puede vincular otro (`not_allowed`).
3. **Revocar sus dispositivos (recomendado).** El Worker deja pasar un dispositivo si su `uid` está en el allowlist y no tiene `revoked_at`. Si la cuenta vuelve a darse de alta, sus dispositivos viejos que no hayan caducado (30 días) volverían a entrar. Para que no pase:

   ```powershell
   node node_modules/wrangler/bin/wrangler.js d1 execute DB --remote --config wrangler.deploy.jsonc --command "UPDATE devices SET revoked_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE uid = '<uid>' AND revoked_at IS NULL"
   ```

   No borrar filas de `devices`: el código del dispositivo es la autoría de cada cambio en `change_log` (D-014).
4. **[MACA]** Deshabilitar la cuenta en Firebase (Authentication → Users → Disable). No borrarla si puede volver.
5. Para volver a darla de alta: `alta-cuenta` (paso 3.5) y vincular de nuevo.

Con la app, sin comandos, solo se revoca **un dispositivo**: `POST /api/v1/devices/<id>/revoke` con la contraseña de una cuenta del allowlist (runbook 06).

---

## 8. Traspaso y salida de Ignacio (#234)

1. **[Ignacio + MACA]** Comprobar con MACA, en su cuenta: un respaldo `ok` con la huella correcta, un ensayo de restauración hecho y las dos cuentas vinculadas.
2. **[Ignacio]** Rotar lo que tocó durante la entrega: revocar el token de API que usó y crear uno nuevo solo si MACA lo necesita (`PROD_CLOUDFLARE_API_TOKEN` en el entorno `produccion`).
3. **[MACA]** Quitar a Ignacio de la cuenta de Cloudflare y del proyecto de Firebase (tabla de accesos del runbook 06).
4. **[Ignacio + MACA]** Decidir quién conserva el repositorio, las Releases y la llave de firma de Android (#65). Si la llave pasa a MACA, va a su gestor; los secretos de GitHub siguen siendo `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
5. **[agente]** Dejar en la evidencia los nombres (nunca valores) y las fechas de cada paso.

## 9. Lista de verificación final

- [ ] Entorno `produccion` con los nueve secretos `PROD_*` y la variable `PROD_BACKUP_PUBLIC_JWK`; `configurar` imprime la huella de MACA.
- [ ] `respaldo/estado` = `ok` con fecha de ayer o de hoy.
- [ ] `keyThumbprint` del manifiesto = huella guardada por MACA.
- [ ] Ensayo de restauración en base aparte: conteos iguales.
- [ ] `/health` = `ok` y `/` con `id="root"` en el origen de producción.
- [ ] Versión activa anotada para rollback.
- [ ] Dos cuentas dadas de alta con `alta-cuenta` (`PASS alta`).
- [ ] `PRODUCCION_ACTIVA = true` después del primer `ok`; el vigilante corrió en verde.
- [ ] Registro y borrado de cuentas deshabilitados en Firebase; cuenta fuera del allowlist rechazada.
- [ ] APK de producción apunta al origen de producción y su SHA-256 coincide.
- [ ] Ignacio fuera de Cloudflare y Firebase; token de entrega revocado.
- [ ] Ningún dato personal real antes de la confirmación de retención de MACA.
