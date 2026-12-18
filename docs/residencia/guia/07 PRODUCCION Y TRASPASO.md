# 07 Producción y traspaso: despliegue en las cuentas de MACA, respaldos, restauración y regreso a la versión anterior

Runbook para #65 y #234, escrito por Claude (nube) a pedido del Orquestador. Base: `main` en `715a1b0` (merge de #257, 10 de diciembre de 2026, 23:41 MX).
Los secretos aparecen solo por nombre. No ejecuta el traspaso: lo describe.

**Actualización del 11 de diciembre:** alineada con la rama `nube/65-deploy-prod` (commit `17af3da`, todavía sin fusionar en main), que agrega `.github/workflows/deploy-produccion.yml`, `.github/workflows/vigilar-respaldo-produccion.yml`, `.github/workflows/apk-produccion.yml` y `product/server/scripts/produccion.mjs`, y permite que `product.yml` se llame desde otro flujo. Incluye las correcciones de la revisión del Orquestador. Lo que depende de esa rama dice **(nube/65)**: deja de ser propuesta cuando se fusione. La separación de paquetes de QA está en la rama `nube/65-paquete-qa` (commit `6f71c69`, sobre `17af3da`) y dice **(nube/65-paquete-qa)**.

**Actualización del 11 de diciembre, segunda revisión:** `nube/65-deploy-prod` ya incluye el paquete de pruebas y las correcciones de la segunda revisión del Orquestador, en un solo change de OpenSpec (`prepare-production-deployment`, evidencia E-069). Lo marcado **(nube/65-paquete-qa)** también está en esa rama. Cambios para quien opera: la primera versión de producción es **v0.6.0**; el vigilante usa un token que **solo lee KV** (2.3); todas las referencias de QA son **obligatorias**, también la del proyecto de Firebase (2.3 y 2.4).

**Actualización del 14 de diciembre (piloto del 16):** la rama `nube/produccion-piloto` junta `main` en `66ec825` con `nube/65-deploy-prod` (`ae3b1d4`) y esta guía (`b1f18d2`). Lo marcado **(nube/65)** sigue sin estar en main hasta que se fusione esa rama. Cambios: el repositorio es **público** desde el 13 de diciembre ([D-060](../03-decisions.md)), así que los entornos de GitHub funcionan sin plan de pago (0.6) y los dos flujos de APK publican la Release como **borrador** (2.4); las migraciones de main son 0001 a 0004 y las cuatro pasan la compuerta de 3.2; la ruta corta para el piloto está en la sección 10.

**Revisión final del 14 de diciembre:** `sdd/prepare-production-deployment` integró `origin/main` en `db411fc4` (fusión `c3798a73`). La migración 0005 incorpora las cuentas con rol y sustituye el procedimiento de alta y baja de la segunda revisión (§3.5, §7 y §11).

**Actualización del 18 de diciembre ([D-063](../03-decisions.md#producción-del-taller-18-de-diciembre-de-2026)):** el entorno «qa» es la producción del taller y se publica a mano con «Publicar taller (producción)» (antes «Desplegar QA»). Lo que esta guía describe para «Desplegar producción», «Publicar APK de producción», los secretos `PROD_*` y `PRODUCCION_ACTIVA` queda de reserva para un segundo entorno. El vigilante del respaldo lee «qa» con `QA_CLOUDFLARE_API_TOKEN_LECTURA_KV` y `QA_BACKUP_PUBLIC_JWK`, y se enciende con `RESPALDO_TALLER_ACTIVO`.

**Llave del respaldo del taller (18 de diciembre, rama `nube/qa-llave-respaldo`):** el taller usa `QA_BACKUP_PUBLIC_JWK`. «Publicar taller (producción)» la toma de ese secreto del entorno «qa» y la pone como `BACKUP_PUBLIC_JWK` en la copia de despliegue, igual que «Desplegar producción» con `PROD_BACKUP_PUBLIC_JWK`.
- Si el secreto falta, es **error**, no SKIP: no se exporta, no se migra ni se publica nada.
- Antes de migrar, `node scripts/produccion.mjs llave-taller --config <copia>` la comprueba como `verificar-llave`: tiene que ser pública, RSA de 3072 bits o más y sin parte privada. Si no pasa, el flujo falla sin tocar D1. Imprime solo `PASS` o `FAIL` y la huella.
- El valor del secreto es la línea limpia que imprime `verificar-llave` (paso 1.5); la huella del resumen de la corrida tiene que ser la que MACA guardó.
- `RESPALDO_TALLER_ACTIVO` no lo crea el flujo: se crea a mano después del primer `respaldo/estado = ok` (sección 4).

**Fuentes en main:** [`deploy-qa.yml`](../../../.github/workflows/deploy-qa.yml), [`release-apk.yml`](../../../.github/workflows/release-apk.yml), [`wrangler.jsonc`](../../../product/server/wrangler.jsonc), [`wrangler.app.jsonc`](../../../product/server/wrangler.app.jsonc), [`backup.ts`](../../../product/server/src/backup.ts), [`env.ts`](../../../product/server/src/env.ts), [`respaldo.mjs`](../../../product/server/scripts/respaldo.mjs), [06 Respaldo y restauración](06%20RESPALDO%20Y%20RESTAURACION.md), [Activar el despliegue y las Releases](../../engineering/ACTIVAR_DESPLIEGUE_Y_RELEASES.md), [README de la landing](../../../landing/README.md), [ADR-001 §13](../08-architecture-decision.md), [decisiones](../03-decisions.md) D-019, D-023, D-036, D-039, D-041 y D-051, issues #65 y #234.

**Marcas:**
- **[Ignacio]**, **[MACA]**, **[Ignacio + MACA]**: pasos que solo esas personas pueden hacer (cuentas, dinero, términos, llaves, D-023 y D-051).
- **[agente]**: lo puede preparar un agente, con revisión.
- **(inferido)**: no está escrito en main; sale de leer el código o del comportamiento conocido de la herramienta.
- **(propuesta)**: nombre o cambio que no existe todavía en main.

---

## 0. Lo que hay que saber antes de empezar

1. **El flujo de QA no pasaba `BACKUP_PUBLIC_JWK`** (hasta `nube/qa-llave-respaldo`; ahora la toma de `QA_BACKUP_PUBLIC_JWK`, ver arriba). `deploy-qa.yml` arma `wrangler.deploy.jsonc` desde `wrangler.app.jsonc` y solo fija `name`, `account_id`, `workers_dev`, D1, KV y `FIREBASE_PROJECT_ID`. Sin la llave, el Workflow `maca-respaldo` escribe `respaldo/estado = sin_llave` y nada más (`backup.ts`, `usablePublicKey`). Así está QA a propósito (runbook 06). Copiar ese flujo para producción deja **producción sin respaldos**. **(nube/65)** `deploy-produccion.yml` lo resuelve: `produccion.mjs configurar` exige la llave y termina en error si falta, si el Worker no la aceptaría o si trae parte privada.
2. **`/health` no avisa del fallo.** Responde `ok` sin mirar el respaldo (`src/index.ts`). **(nube/65)** El despliegue de producción lee `respaldo/estado` al terminar, y `vigilar-respaldo-produccion.yml` lo revisa cada día (sección 4.4).
3. **Poner la llave en el panel de Cloudflare no sirve.** Según la documentación de Wrangler, `wrangler deploy` reemplaza las variables cambiadas en el panel en el siguiente despliegue, salvo `keep_vars`. La llave tiene que vivir en la configuración que despliega; **(nube/65)** sale del **secreto** `PROD_BACKUP_PUBLIC_JWK`. Es secreto y no variable aunque la llave pública no sea secreta: GitHub imprime las variables en el registro, y una llave privada pegada por error quedaría a la vista antes de que el validador la rechace.
4. **Todos los nombres de producción llevan `PROD_`.** Un secreto que falta en un entorno de GitHub cae en el secreto del repositorio con el mismo nombre, es decir, en el valor de QA. Con `PROD_` no hay nombre compartido que pueda caer en QA. **(nube/65)** Además, `configurar` rechaza los valores de ejemplo de `wrangler.app.jsonc` y la misma cuenta, Worker, D1, KV u origen que QA. El flujo compara solo huellas SHA-256 de QA, cada una sacada del mismo lugar donde QA usa el valor (entorno `qa` o secretos del repositorio, 2.3, paso 6); producción nunca ve los valores de QA. El origen tiene que ser `https://<PROD_WORKER_NAME>.<subdominio>.workers.dev`.
5. **El APK de QA sigue compartiendo valores con el repositorio.** `release-apk.yml` compila con `EXPO_PUBLIC_FIREBASE_API_KEY` y `EXPO_PUBLIC_API_URL` del **repositorio** y no cambia. **(nube/65)** El APK de producción sale de otro flujo, `apk-produccion.yml` (2.4).
6. **El repositorio es público ([D-060](../03-decisions.md), 13 de diciembre de 2026).** Según la documentación de GitHub, los entornos, sus secretos y sus reglas de ramas existen con GitHub Free en repositorios públicos; en uno **privado** solo con Pro, Team o Enterprise. Mientras siga público, el entorno `produccion` no cuesta nada. Si algún día vuelve a ser privado en una cuenta gratuita (por ejemplo, de MACA), ver 2.3, paso 7. Que sea público también significa:
   - Una Release publicada la puede bajar cualquiera. Por eso **(nube/produccion-piloto)** los dos flujos de APK la dejan como **borrador**, que solo ven quienes escriben en el repositorio (2.4).
   - Los artefactos de una corrida también los baja cualquiera con sesión en GitHub (documentación de GitHub, no comprobado aquí). El APK **sin firmar** pasa de un job a otro como artefacto. **(nube/produccion-piloto, revisión de Codex del 14)** Ya no viaja legible: el job de compilación lo **cifra** (CMS, AES-256) para el certificado de firma del entorno, que un job del entorno exporta antes (el certificado no es secreto; el job que lo exporta lee el almacén pero no deja salir la llave privada). Solo el job de firma descifra el APK. Mientras dura la corrida, el certificado se puede bajar y muestra su titular: al crear el almacén, poner un titular neutro (por ejemplo `CN=MACA`), sin nombres, ciudad ni correo. Quien baje el artefacto obtiene un archivo `.cms` que no puede abrir. Un job aparte, `limpiar-artefactos`, borra los dos artefactos (APK cifrado y certificado) al terminar la corrida, aunque falle la compilación o la firma (CX-65R4); con `always()` corre también si la corrida se cancela (documentación de GitHub, no probado), y si aun así no corre, caducan en 1 día. Límite conocido: el almacén debe tener **una sola llave** cuya contraseña sea la del almacén (así se crea en «Preparar la firma Android»); si no, el descifrado falla con error y no se publica nada.
   - El issue del vigilante del respaldo (4.4) es público. Solo lleva mensajes fijos (estado, identificador validado y edad), nunca filas.
   - Según la documentación de GitHub, en un repositorio público los flujos programados se desactivan solos tras 60 días sin actividad en el repositorio. El vigilante diario se apagaría así sin avisar (4.4).
   - Nada con datos reales se versiona (D-007, D-048, D-060).
7. **Gates que siguen en pie:**
   - D-019 y D-039: sin datos personales reales hasta que MACA confirme los plazos de retención.
   - D-039 y D-036: el catálogo y las recetas reales solo en las cuentas de MACA y después del ensayo de restauración.
   - D-041, actualizado por el change de cuentas con rol (#292, `2026-12-14-add-account-roles`): el registro y el borrado de cuentas quedan **activos** en el Firebase de producción, porque la colaboradora crea su cuenta desde la app y puede borrarla. La puerta es el allowlist: una cuenta nueva solo pide acceso, y entra cuando una administradora la aprueba en Cuenta › Personas (§11).

---

## 1. Cuentas y llaves (sesión de cuentas, ADR §13.3)

1. **[MACA]** Crear un correo dedicado con verificación en dos pasos y un gestor de contraseñas.
2. **[MACA]** Crear la cuenta de Cloudflare a nombre de MACA, con ese correo y verificación en dos pasos. Plan gratuito, sin tarjeta (D-037).
3. **[MACA]** Crear el proyecto de Firebase de producción a su nombre. **[Ignacio + MACA]** Activar el acceso con correo y contraseña. Dejar **activos** el registro y el borrado de cuentas por las usuarias: los usa la app desde #292 (ver §11; antes D-041 los deshabilitaba). Mayra y Stephanie crean sus cuentas cuando la app o la web de producción esté disponible (§11).
4. **[Ignacio]** Invitar a Ignacio como miembro temporal de la cuenta de Cloudflare y del proyecto de Firebase, solo durante la entrega (runbook 06, tabla de accesos).
5. **[Ignacio + MACA] Llaves de respaldo.** En `product/server` (requiere `npm ci` en esa carpeta, que instala lo que lista el proyecto):

   ```powershell
   node scripts/respaldo.mjs llaves --privada C:\ruta\privada-respaldo-maca.jwk
   ```

   - El script imprime la **huella** y la **llave pública**. No sobrescribe archivos.
   - **[MACA]** Guardar el contenido del archivo privado en su gestor, con la huella en el nombre. Borrar el archivo.
   - La llave pública no es secreta. La huella se anota fuera del gestor: sirve para comprobar las copias (paso 4.2).
   - **(nube/65)** Guardar la llave pública en un archivo y revisarla **antes** de subirla a GitHub:

     ```powershell
     node scripts/produccion.mjs verificar-llave --archivo C:\ruta\publica-respaldo-maca.jwk
     ```

     Imprime `PASS`, la huella y una línea limpia (`kty`, `n`, `e`, `alg`): esa línea, sin cambios, es el valor de `PROD_BACKUP_PUBLIC_JWK`. Si el archivo trae la parte privada o cualquier campo raro, falla sin mostrar su contenido.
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
5. **Subdominio `workers.dev`, antes del primer despliegue (inferido).** Una cuenta nueva no tiene subdominio `workers.dev` hasta que alguien lo registra en el panel (**Workers & Pages → Overview**, o la primera vez que se abre esa sección). Sin él, `wrangler deploy` con `workers_dev: true` no puede publicar el Worker en `workers.dev`. Registrarlo, anotarlo, y con él formar `PROD_EXPO_PUBLIC_API_URL = https://<PROD_WORKER_NAME>.<subdominio>.workers.dev`. **(nube/65)** El flujo de despliegue lo comprueba antes de tocar D1 con `produccion.mjs revisar-subdominio`: pregunta a Cloudflare el subdominio de la cuenta con el token de despliegue y falla si no hay o si el origen no es el Worker en él. Si más adelante se usa un dominio propio, `configurar` rechaza el origen y hay que ajustar esa comprobación en `produccion.mjs`.

### 2.2 Copia de despliegue `wrangler.deploy.jsonc` (ignorada por Git)

**(nube/65)** No se arma a mano. `produccion.mjs configurar` la genera desde `wrangler.app.jsonc` con las variables `PROD_*` del entorno y fija `name`, `account_id`, `workers_dev: true`, D1, KV, `vars.FIREBASE_PROJECT_ID` y `vars.BACKUP_PUBLIC_JWK`. Imprime solo la huella de la llave pública.

Para los comandos manuales de las secciones 4 a 7, armarla en la computadora de Ignacio, desde `product/server`, con las mismas variables cargadas en la sesión (sin escribir sus valores en ningún archivo versionado):

```powershell
node scripts/produccion.mjs configurar --salida wrangler.deploy.jsonc
```

Exige `PROD_CLOUDFLARE_ACCOUNT_ID`, `PROD_WORKER_NAME`, `PROD_D1_DATABASE_NAME`, `PROD_D1_DATABASE_ID`, `PROD_KV_NAMESPACE_ID`, `PROD_FIREBASE_PROJECT_ID`, `PROD_BACKUP_PUBLIC_JWK` y `PROD_EXPO_PUBLIC_API_URL`, **y las huellas de QA** `QA_SHA256_*` (siguiente apartado): sin ellas se niega, igual que en el flujo. Comprobar que la huella impresa es la que MACA guardó en el paso 1.5. Borrar el archivo al terminar.

**Huellas de QA en la computadora (nube/65).** GitHub nunca muestra el valor de un secreto, y las huellas que saca el flujo se quedan dentro de su corrida. Para usar `configurar` en la computadora hay que sacarlas de los valores de QA que Ignacio ya tiene:

1. En un archivo **fuera del repositorio**, por ejemplo `C:\ruta\qa.env`, poner los valores de QA con estos nombres: `QA_CLOUDFLARE_ACCOUNT_ID`, `QA_WORKER_NAME`, `QA_D1_DATABASE_NAME`, `QA_D1_DATABASE_ID`, `QA_KV_NAMESPACE_ID` (panel de Cloudflare de QA), `QA_FIREBASE_PROJECT_ID` y `QA_EXPO_PUBLIC_FIREBASE_API_KEY` (consola de Firebase de QA, configuración del proyecto) y `QA_EXPO_PUBLIC_API_URL` (origen de QA). Deben ser los mismos que hoy están en el entorno `qa` de GitHub.
2. Desde `product/server`, sacar las huellas y guardarlas con el nombre que espera `configurar`:

   ```powershell
   node --env-file=C:\ruta\qa.env scripts/produccion.mjs huellas-qa --tipo despliegue |
     ForEach-Object { $nombre, $huella = $_ -split '=', 2; "QA_SHA256_$($nombre.ToUpper())=$huella" } |
     Set-Content C:\ruta\qa-huellas.env
   ```

   El archivo solo tiene huellas SHA-256, no los valores. Si falta un valor, el comando falla y lo nombra.
3. Armar la copia con los dos archivos: `node --env-file=C:\ruta\produccion.env --env-file=C:\ruta\qa-huellas.env scripts/produccion.mjs configurar --salida wrangler.deploy.jsonc`.
4. Borrar `qa.env` al terminar. `qa-huellas.env` se puede guardar junto a `produccion.env`, pero hay que volver a sacarlo si cambia un valor de QA.

Para el APK es igual con `huellas-qa --tipo apk` (URL y llave web **del repositorio**, las que usa `release-apk.yml` al compilar) y `huella-firma --archivo <almacén de QA>` con `MACA_ALMACEN_CLAVE` y `MACA_ALMACEN_ALIAS`; `revisar-apk` usa `QA_SHA256_EXPO_PUBLIC_API_URL`, `QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY` y `QA_FIRMA_SHA256`.

### 2.3 GitHub: entorno `produccion` **[Ignacio]**

El orden importa: primero el entorno y su regla de ramas, después los secretos. Así ningún secreto existe un momento sin protección.

1. **Settings → Environments → New environment** `produccion`.
2. En **Deployment branches and tags**, elegir **Selected branches and tags** y agregar **solo `main`** (sin etiquetas: **(nube/65)** los flujos ya no aceptan `v*`). Guardar antes de seguir.
3. Secretos del entorno, uno a uno en el prompt de GitHub CLI (**(nube/65)** nombres de `deploy-produccion.yml` y `apk-produccion.yml`):

   ```sh
   gh secret set --env produccion PROD_CLOUDFLARE_API_TOKEN
   gh secret set --env produccion PROD_CLOUDFLARE_API_TOKEN_LECTURA_KV
   gh secret set --env produccion PROD_CLOUDFLARE_ACCOUNT_ID
   gh secret set --env produccion PROD_WORKER_NAME
   gh secret set --env produccion PROD_D1_DATABASE_NAME
   gh secret set --env produccion PROD_D1_DATABASE_ID
   gh secret set --env produccion PROD_KV_NAMESPACE_ID
   gh secret set --env produccion PROD_FIREBASE_PROJECT_ID
   gh secret set --env produccion PROD_BACKUP_PUBLIC_JWK
   gh secret set --env produccion PROD_EXPO_PUBLIC_FIREBASE_API_KEY
   gh secret set --env produccion PROD_EXPO_PUBLIC_API_URL
   gh secret set --env produccion PROD_ANDROID_KEYSTORE_BASE64
   gh secret set --env produccion PROD_ANDROID_KEYSTORE_PASSWORD
   gh secret set --env produccion PROD_ANDROID_KEY_ALIAS
   gh secret set --env produccion PROD_ANDROID_KEY_PASSWORD
   ```

   `PROD_BACKUP_PUBLIC_JWK` es la línea que imprimió `verificar-llave` (1.5). Ya no se usa la variable de entorno del mismo nombre: si existe de una prueba anterior, borrarla.

   **(nube/65)** `PROD_CLOUDFLARE_API_TOKEN_LECTURA_KV` es un token aparte para el vigilante del respaldo (4.4): en Cloudflare, **My Profile → API Tokens → Create Token → Custom token**, con un solo permiso, **Account → Workers KV Storage → Read**, limitado a la cuenta de MACA. Con él, una corrida del vigilante no puede desplegar, migrar ni borrar. El token de despliegue (`PROD_CLOUDFLARE_API_TOKEN`) solo lo usan los flujos de despliegue.
4. Variable del **repositorio** `PRODUCCION_ACTIVA`: crearla con `true` **solo después** del primer `respaldo/estado = ok` (sección 4.4). Antes, el vigilante avisaría cada día. Mientras no exista, el despliegue deja un aviso en el resumen. (Que se ponga después del primer `ok` es recomendación de esta guía.)
5. `PROD_EXPO_PUBLIC_API_URL` es el origen HTTPS del Worker de producción en `workers.dev`, sin ruta (2.1, paso 5).
6. **(nube/65)** Los flujos de producción leen los secretos de QA solo para sacar su SHA-256, y cada uno **del mismo lugar del que lo usa QA**: el despliegue, del entorno `qa` (como `deploy-qa.yml`); el APK, la URL y la llave web de los **secretos del repositorio** (como compila `release-apk.yml`) y el almacén de firma del entorno `qa` (como firma `release-apk.yml`). El entorno `qa` tiene que permitir `main` (hoy permite `main` y `v*`). **Todas las referencias de QA son obligatorias:** para el despliegue, `CLOUDFLARE_ACCOUNT_ID`, `QA_WORKER_NAME`, `QA_D1_DATABASE_NAME`, `QA_D1_DATABASE_ID`, `QA_KV_NAMESPACE_ID`, `QA_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_API_URL` y `EXPO_PUBLIC_FIREBASE_API_KEY` del entorno `qa`; para el APK, `EXPO_PUBLIC_API_URL` y `EXPO_PUBLIC_FIREBASE_API_KEY` del repositorio y `ANDROID_KEYSTORE_*` del entorno `qa`. Si falta una, el flujo falla y nombra la variable: sin ella no se puede saber si producción apunta a QA. IDs y nombres se comparan sin distinguir mayúsculas, el origen como origen, y la llave web de Firebase tal cual.
7. **Solo si el repositorio vuelve a ser privado en una cuenta sin GitHub Pro o Team.** Hoy es público (D-060) y este paso no aplica. Sin plan de pago, un repositorio privado no tiene entornos (0.6). Alternativas sin pago, de menos a más trabajo:
   - **a) Secretos de repositorio con los mismos nombres `PROD_*`** y quitar las líneas `environment: produccion` y `environment: qa` de `deploy-produccion.yml`, `vigilar-respaldo-produccion.yml` y `apk-produccion.yml` (cambio por PR; no está hecho). Los flujos siguen exigiendo `main` y las pruebas verdes. **Riesgo:** sin la regla de ramas del entorno, cualquier persona con permiso de escritura puede leer esos secretos desde otra rama con un flujo modificado. Aceptable solo mientras escriban en el repositorio Ignacio y MACA. Las huellas de QA dejan de compararse si QA también queda en secretos de repositorio con los mismos nombres; revisar ese caso al hacer el cambio.
   - **b) Desplegar desde la computadora**, sin GitHub: un archivo `produccion.env` fuera del repositorio con los `PROD_*`, `node --env-file=produccion.env scripts/produccion.mjs configurar --salida wrangler.deploy.jsonc`, y los comandos de las secciones 3 a 7 a mano (`version-anterior`, `revisar-migraciones`, `node scripts/produccion.mjs respaldo-antes-de-migrar --config wrangler.deploy.jsonc` (añade `--primer-despliegue si` solo al primer despliegue con base vacía), `wrangler d1 migrations apply` (solo tras `PASS`), `wrangler deploy`, `confirmar-version`). El vigilante diario no corre; queda la revisión manual de 4.4.
   - Dejarlo público, como desde D-060.
   - Un plan de pago cuesta dinero: decisión y aprobación de MACA (D-037).

**Decisión pendiente [Ignacio + MACA]:** ¿el repositorio y estos secretos se quedan con Ignacio o pasan a MACA? #65 y la tabla de accesos dicen «Ignacio, hasta que MACA decida».

### 2.4 APK de producción **[Ignacio]**

- `release-apk.yml` («Publicar APK de vista previa») compila con los `EXPO_PUBLIC_*` del **repositorio** (QA) y firma en el entorno `qa`. **(nube/produccion-piloto, revisión de Codex del 14)** Si falta un valor público o uno de los cuatro secretos `ANDROID_*` del entorno `qa`, la corrida termina en **error** (roja) y lo nombra; antes salía en verde con un aviso SKIP y sin APK.
- **(nube/65)** «Publicar APK de PRODUCCIÓN (MACA)», `apk-produccion.yml`, es otro flujo con otro nombre:
  - Solo a mano, desde `main`, con `confirmar=produccion` y una etiqueta `vX.Y.Z` que coincide con `expo.version` y apunta al **mismo commit de main** que se acaba de probar en esa corrida.
  - **Almacén de firma de producción nuevo, la primera vez [Ignacio]:** se crea igual que el de QA ([Activar el despliegue y las Releases](../../engineering/ACTIVAR_DESPLIEGUE_Y_RELEASES.md), «Preparar la firma Android») con otro nombre y alias (por ejemplo `maca-produccion.p12`), fuera del repositorio, con copia y contraseñas en el gestor. Se carga en `PROD_ANDROID_KEYSTORE_BASE64` con el mismo comando, cambiando `--env qa ANDROID_KEYSTORE_BASE64` por `--env produccion PROD_ANDROID_KEYSTORE_BASE64`. Sin esa copia no se pueden publicar actualizaciones de la app de producción. Quién la conserva: 8, paso 4.
  - **Primera versión: v0.6.0.** La app estaba en 0.5.0 y la etiqueta `v0.5.0` ya existe en otro commit, así que la rama sube `app.json`, `package.json` y `package-lock.json` a 0.6.0. Después de fusionar, crear la etiqueta `v0.6.0` en ese commit de main. Si la etiqueta `produccion-vX.Y.Z` ya existe en otro commit, el flujo falla antes de compilar y otra vez antes de publicar.
  - Compila con `PROD_EXPO_PUBLIC_FIREBASE_API_KEY` y `PROD_EXPO_PUBLIC_API_URL` y firma con `PROD_ANDROID_*`, todos del entorno `produccion`. Si falta uno, es **error**. También falla si el origen o la llave web de Firebase son los de QA, o si el **certificado** de firma es el de QA: compara la huella SHA-256 del certificado, no el texto del almacén, así que el mismo certificado en otro archivo o con otra contraseña también se detecta. Las huellas de QA salen de un job del entorno `qa`.
  - Publica la Release `produccion-vX.Y.Z` (no vista previa) con `MACA-produccion-vX.Y.Z-arm64.apk` y su SHA-256. **(nube/produccion-piloto)** Con el repositorio público (D-060) la deja como **borrador**: solo la ven y la bajan quienes escriben en el repositorio (el APK sin firmar intermedio se borra al terminar la corrida, 0.6; por eso, si la firma falla, se relanza el flujo completo, no «Re-run failed jobs»), y la etiqueta `produccion-vX.Y.Z` no existe hasta publicarla. Ignacio baja el APK desde **Releases** (con su sesión) y lo pasa a los teléfonos. Publicar el borrador lo haría descargable para cualquiera: decisión de Ignacio, no hace falta para instalarlo. `release-apk.yml` (QA) hace lo mismo: antes de esta rama, con el repositorio público, **los dos flujos se negaban a compilar** («Se necesita un repositorio privado»).

  ```sh
  gh workflow run apk-produccion.yml --ref main -f tag=vX.Y.Z -f confirmar=produccion
  ```

- **(nube/65-paquete-qa) Paquetes separados.** Producción conserva `com.residencia.maca`. El APK de vista previa (`release-apk.yml`) se compila con `APP_VARIANT=qa` y sale como `com.residencia.maca.qa`, con el nombre «MACA pruebas» y un ícono oscuro con la banda PRUEBAS. Los dos flujos revisan el paquete del APK antes de firmarlo. Las dos apps conviven en el mismo teléfono, cada una con sus datos, su llave de SQLCipher y sus avisos.
  - El APK de QA ya instalado (`com.residencia.maca` con firma de QA) no se actualiza solo. La app de pruebas nueva aparece aparte y empieza vacía: hay que vincularla con la cuenta de QA.
  - Ese APK viejo bloquea el de producción, porque tiene el mismo paquete con otra firma. Antes de instalar producción, sincronizarlo y desinstalarlo. Desinstalar borra lo local (inferido del comportamiento de Android).
  - Firebase no depende del paquete: la app usa la API REST con la llave web y no trae `google-services.json`. No hay que registrar nada en Firebase. Solo fallaría si en Google Cloud la llave tuviera restricción «Apps de Android» (inferido: hoy QA entra sin enviar paquete ni huella, así que no la tiene).
  - **(nube/65)** La llave web de producción tiene que ser distinta de la de QA y del mismo proyecto de Firebase que el Worker (`PROD_FIREBASE_PROJECT_ID`). Los dos flujos lo comprueban con `produccion.mjs revisar-firebase`, que pregunta a Firebase de qué proyecto es la llave. Si Firebase no lo dice (inferido que sí, por su referencia), el flujo falla: comprobarlo a mano en la consola de Firebase de producción (**Configuración del proyecto → General**: la llave web y el ID del proyecto están en la misma página).
  - **Comprobación [Ignacio], la primera vez:** instalar «MACA pruebas» y entrar con la cuenta de QA. Si inicia sesión, queda confirmado que la llave no está restringida por paquete. Si el inicio de sesión falla con un error de llave o de aplicación bloqueada, la llave sí tiene restricción: en Google Cloud (**APIs y servicios → Credenciales**, la llave de QA) agregar `com.residencia.maca.qa` con la huella SHA-1 del certificado de QA, o quitar la restricción, y probar otra vez. Anotar el resultado en el guion del S21 (#254).
  - La firma de QA sirve igual para el paquete nuevo: no hace falta otro keystore.
  - Las dos apps declaran el esquema `exp+maca` del cliente de desarrollo. Si se abre un enlace así, Android pregunta con cuál (inferido; no afecta el uso normal).

### 2.5 Landing (Pages) **[Ignacio + MACA]**

- Hoy: proyecto Pages `maca-floreria` (`maca-floreria.pages.dev`), publicado a mano con `npx wrangler pages deploy . --project-name maca-floreria --branch main` desde el paquete que arma `landing/README.md` y comprueba `landing/qa-paquete.mjs`.
- Para moverlo a la cuenta de MACA: crear el proyecto Pages allí y publicar el mismo paquete. **(inferido)** El subdominio `*.pages.dev` es único en todo Cloudflare: mientras el proyecto de Ignacio exista, el nombre `maca-floreria` puede no estar libre. Decidir antes: dominio propio (cuesta dinero: aprobación de MACA, D-037) o un nombre nuevo de Pages.
- Search Console: la propiedad actual es de la URL `pages.dev`. Una URL o dominio nuevo necesita su propia propiedad (archivo o DNS). Pendiente de Ignacio: pulsar **Verificar** y enviar el sitemap (README de la landing).

---

## 3. Despliegue a producción, paso a paso

1. **[agente]** Confirmar que el último despliegue de QA dice **PASS** en Actions → Desplegar QA. **(nube/65)** Las pruebas de producto corren dentro del propio flujo de producción, sobre el commit que se publica.
2. **[Ignacio]** Revisar las migraciones pendientes (`product/server/migrations`: hoy 0001 a 0005; las cinco pasan la revisión expand/contract sin marcas. 0005 (`accounts`, #292) solo crea la tabla y copia el allowlist como administradoras; comprobado el 14 de diciembre). Política expand/contract. **(nube/65)** `produccion.mjs revisar-migraciones` ignora comentarios y textos y bloquea `DROP TABLE/VIEW/INDEX/TRIGGER/COLUMN`, `ALTER TABLE ... DROP/RENAME`, `DELETE FROM`, `UPDATE ... SET` (también `UPDATE main . tabla`, con alias o con el nombre entre comillas), `INSERT ... ON CONFLICT ... DO UPDATE`, `REPLACE` y `TRUNCATE` sin la primera línea `-- destructiva-aprobada: <motivo>`. Si no entiende la salida de Wrangler o falta el archivo de una pendiente, se detiene.
3. **[Ignacio] Desplegar con Actions → «Desplegar producción»** **(nube/65)**. Solo se inicia a mano y solo desde `main`:

   ```sh
   gh workflow run deploy-produccion.yml --ref main -f confirmar=produccion -f primer_despliegue=true
   ```

   - `confirmar` tiene que decir `produccion`; con otro texto el job no corre.
   - `primer_despliegue=true` **solo la primera vez**. Además, el flujo solo acepta «Worker nuevo» si Cloudflare responde exactamente que el Worker no existe (`[code: 10007]`). Cualquier otro error al leer las versiones (credenciales, red) o dos versiones repartiendo tráfico detiene el flujo **antes de migrar**. Si se marca y el Worker ya tiene versión activa, también falla. En los siguientes despliegues se omite y el job exige una versión activa única al 100 % para poder hacer rollback.
   - Qué hace: corre las pruebas de producto del commit; saca las huellas de QA; comprueba credenciales y configuración (error, nunca SKIP); avisa si `PRODUCCION_ACTIVA` no es `true`; comprueba que la llave web de Firebase no es la de QA y es del proyecto del Worker; exporta la web con `PROD_EXPO_PUBLIC_*`; **revisa la exportación** (raíz de la app, paquete de JavaScript enlazado y su archivo) antes de tocar D1; arma la configuración; comprueba el subdominio `workers.dev` de la cuenta; **(nube/produccion-piloto) comprueba el respaldo antes de migrar** (`produccion.mjs respaldo-antes-de-migrar`); revisa y aplica migraciones; publica; confirma con `confirmar-version` que la versión recién publicada es la única activa al 100 %; sondea `/health` (`ok`) y `/` (`id="root"` **y** el paquete de JavaScript de esta exportación, para no aceptar la página de la versión anterior); y lee `respaldo/estado`.
   - Si la publicación o la sonda fallan: regresa a la versión anterior; en el primer despliegue no hay a cuál y el resumen lo dice.
   - Tras el primer despliegue, `respaldo/estado` no existe todavía (el cron no ha corrido): es un aviso, no un fallo.
   - **Respaldo antes de migrar (nube/produccion-piloto, revisión de Codex del 14).** Si hay migraciones pendientes, el flujo exige `respaldo/estado = ok` de **menos de 26 horas** (26 h exactas ya no pasa) antes de tocar D1; si no, termina en error sin migrar ni publicar. Sin pendientes, pasa sin leer el respaldo, salvo en el primer despliegue. En el primer despliegue (`primer_despliegue=true`, sin versión anterior) pasa solo si la base **no tiene ninguna migración aplicada y su esquema real está vacío** (ninguna tabla, vista, índice ni disparador propio; lo lee de `sqlite_master`). Si tiene una migración (aunque estén todas y no quede ninguna pendiente) o una tabla, se detiene: por ejemplo, un SQL de respaldo cargado antes de migrar trae tablas y datos pero no el registro de migraciones. Para restaurar en una cuenta nueva, ver 6.3. Si el cron del respaldo corre mientras el despliegue migra, esa copia termina en `error` y sin manifiesto (no mezcla dos esquemas): lanzarla a mano después (4.3). Si falla por respaldo viejo: lanzar el respaldo a mano (4.3), comprobar que dice `ok` (4.1) y volver a desplegar. Se puede revisar antes desde `product/server`: `node scripts/produccion.mjs respaldo-antes-de-migrar --config wrangler.deploy.jsonc` (`PASS` o `FAIL`). Si un primer despliegue aplicó parte **o todas** las migraciones y luego falló (por ejemplo, en `wrangler deploy`), no puede haber respaldo (no hay Worker ni cron): como la base no tiene datos, borrarla y crearla vacía con el mismo nombre (2.1), poner su nuevo id en `PROD_D1_DATABASE_ID` (2.3) y relanzar con `primer_despliegue=true`.
4. **[Ignacio]** Anotar la versión activa: el resumen del flujo la imprime (`PASS versión publicada activa al 100 %: <id>`); también `node scripts/produccion.mjs version-anterior --config wrangler.deploy.jsonc` con la copia de 2.2. Es la versión a la que se regresa (sección 6).
5. **[Ignacio] Dar de alta a la primera administradora** **(nube/65)**, desde `product/server` con la copia de 2.2. Cada comando de cuentas imprime primero el destino (`Worker …, base …, REMOTA`): comprobar que es producción. Primero sin ejecutar, para ver el comando:

   ```powershell
   node scripts/produccion.mjs alta-cuenta --config wrangler.deploy.jsonc --uid <uid-de-Firebase>
   ```

   La primera administradora crea su cuenta desde la app o la web de producción (§11). Con `--ejecutar si`, el comando añade su `uid` al allowlist y crea o actualiza su fila en `accounts` como administradora activa, con la hora de decisión (`PASS alta`). Después ella puede aprobar a la segunda persona desde Ajustes (§11). Solo acepta letras, números, `-` y `_` (hasta 128). Para revisar quién tiene acceso, usar `node scripts/produccion.mjs lista-cuentas --config wrangler.deploy.jsonc` (uid y dispositivos activos).

6. **[Ignacio]** Publicar el APK de producción con `apk-produccion.yml` (2.4) e instalarlo; comprobar el SHA-256 contra el archivo `.sha256` de la Release `produccion-vX.Y.Z`.
7. **[Ignacio + MACA]** Vincular el teléfono de cada persona con el APK del paso 6 y comprobar que una cuenta fuera del allowlist recibe `not_allowed` (gate D-041). Esa prueba también se puede hacer antes, en la web de producción (inferido: la web usa el mismo inicio de sesión y el mismo allowlist).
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
   | `{"estado":"sin_llave",...}` | Falta `BACKUP_PUBLIC_JWK` en el Worker desplegado, o es inválida (privada, corta, mal pegada) | Revisar la llave con `verificar-llave`, corregir el secreto `PROD_BACKUP_PUBLIC_JWK` del entorno `produccion` (en el taller, `QA_BACKUP_PUBLIC_JWK` del entorno «qa») y desplegar otra vez |
   | `{"estado":"error",...}` | Falló el Workflow | Revisar el Workflow `maca-respaldo` en el panel de Cloudflare |
   | `Value not found` (local) o error `404: Not Found` (remoto) | La llave no existe: el cron no ha corrido o no arrancó | Esperar a las 09:00 UTC; revisar el cron del Worker |
   | Otro error | No se pudo leer (token, cuenta o red) | Revisar el token (`PROD_CLOUDFLARE_API_TOKEN_LECTURA_KV` en el vigilante, `PROD_CLOUDFLARE_API_TOKEN` en el despliegue) y la configuración; no se sabe si hay respaldo |

2. **Comprobar que la copia usa la llave de MACA, sin la llave privada.** El manifiesto se guarda en claro y trae `keyThumbprint` (`backup.ts`):

   ```powershell
   node node_modules/wrangler/bin/wrangler.js kv key get respaldo/AAAA-MM-DD/manifiesto --binding KV --remote --config wrangler.deploy.jsonc
   ```

   `keyThumbprint` debe ser igual a la huella anotada en 1.5. Una copia sin manifiesto está incompleta.

3. **Opcional, para no esperar al cron (inferido, documentación de Wrangler):**

   ```powershell
   node node_modules/wrangler/bin/wrangler.js workflows trigger maca-respaldo '{"id":"AAAA-MM-DD"}' --id respaldo-AAAA-MM-DD --config wrangler.deploy.jsonc
   ```

   Usar la fecha UTC de hoy y el mismo formato de id que el cron: así el cron de ese día se rechaza por id repetido en vez de duplicar la copia. Si ese id ya lo usó una instancia que terminó en `error` (por ejemplo, el cron corrió mientras se migraba, CX-65R4), Cloudflare rechaza repetirlo: dejar `{"id":"AAAA-MM-DD"}` igual y cambiar solo el id de la instancia, por ejemplo `--id respaldo-AAAA-MM-DD-2`.

4. **Vigilante diario [Ignacio lo enciende]** **(nube/65)**: `vigilar-respaldo-produccion.yml` corre cada día a las 14:17 UTC (08:17 en la Ciudad de México), cinco horas después del cron del respaldo, en el entorno `produccion`.
   - Está **apagado** hasta que exista la variable de repositorio `PRODUCCION_ACTIVA = true` (2.3, paso 4).
   - Lee `respaldo/estado` con `produccion.mjs estado-respaldo --max-horas 48`. Avisa si dice `sin_llave` o `error`; si la llave no existe; si no se pudo leer; si no es JSON; si la última copia buena tiene 48 horas o más (se cuenta en milisegundos: 48 h exactas ya avisa, CX-65R4); o si su fecha está en el futuro. También avisa si la configuración o la llave pública dejaron de estar en GitHub, porque el siguiente despliegue fallaría. Para leer KV arma una copia mínima (nombre, cuenta y KV) y usa `PROD_CLOUDFLARE_API_TOKEN_LECTURA_KV`, que solo lee KV (2.3).
   - **Cómo se entera alguien:** el job falla (corrida roja) y otro job, con permiso solo para issues, abre **un** issue «Respaldo de producción necesita atención», o le agrega un comentario si ya está abierto. Cuando el respaldo vuelve a estar bien, comenta y lo cierra. Reconoce el issue por una marca fija en su texto (`<!-- maca-aviso-respaldo-produccion -->`, no se ve en GitHub), así que cambiarle el título no lo duplica; la busca en todas las páginas. El texto lleva solo un mensaje fijo de `produccion.mjs` (estado, identificador de copia validado, edad calculada de una fecha validada) y el enlace a la corrida; si `respaldo/estado` trae otra cosa, el issue dice un texto fijo y no lo copia.
   - **Quién lo recibe:** quien **vigila** el repositorio (**Watch → All Activity**, o **Custom → Issues**) recibe el aviso por correo y en la app de GitHub, según su configuración de notificaciones. **[Ignacio + MACA]** Mayra o Stephanie (o quien MACA designe) necesitan una cuenta de GitHub y activar ese Watch (el repositorio es público, D-060: no hace falta invitarlas para recibir el aviso); Ignacio también mientras dure la entrega. **Probarlo antes de encenderlo:** `gh workflow run vigilar-respaldo-produccion.yml --ref main -f probar_aviso=true`. No lee producción ni usa secretos: abre un issue «Prueba: aviso de respaldo de producción» y lo cierra a los 20 segundos. Quien vigila el repositorio debe recibir los dos avisos; si no le llegan, revisar su Watch antes de seguir. Funciona aunque `PRODUCCION_ACTIVA` no exista.
   - **Qué token usa:** el `GITHUB_TOKEN` automático de cada corrida, no un token personal. Sigue funcionando después del traspaso y aunque Ignacio salga del repositorio, mientras el repositorio y Actions sigan activos.
   - **Repositorio público:** GitHub desactiva un flujo programado tras 60 días sin actividad en el repositorio (documentación de GitHub, no comprobado aquí). Si el vigilante deja de correr, en **Actions → Vigilar respaldo de producción** aparece el botón para reactivarlo. Un commit en el repositorio reinicia la cuenta.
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
3. Repetir las sondas de 3.3: `/health` = `ok` y `/` con `id="root"`. Comprobar con `version-anterior` que quedó activa al 100 % la versión a la que se regresó.
4. **El rollback del Worker no revierte D1.** Si la versión nueva aplicó una migración, el código anterior tiene que convivir con el esquema nuevo (por eso expand/contract). No dar el esquema por recuperado solo porque el Worker volvió.

### 6.2 Datos: deshacer hasta 7 días con Time Travel

1. `wrangler d1 time-travel restore DB --timestamp <instante ISO> --config wrangler.deploy.jsonc`
2. `node scripts/respaldo.mjs descargar --config wrangler.deploy.jsonc --carpeta C:\ruta\borrados`
3. `node scripts/respaldo.mjs tras-time-travel --carpeta C:\ruta\borrados --salida C:\ruta\tras-time-travel.sql`
4. `wrangler d1 execute DB --remote --file C:\ruta\tras-time-travel.sql --config wrangler.deploy.jsonc`

El paso 4 es obligatorio: vuelve a borrar lo borrado después del instante, fija el corte y rota la época. Sin él, los teléfonos divergen del servidor.

### 6.3 Datos: más de 7 días o base perdida

Restaurar una copia diaria en una **base nueva** (runbook 06, «Restaurar una copia en una base nueva»): descargar, `restaurar` con la llave de MACA, `d1 create`, poner el nuevo `database_id` en `wrangler.deploy.jsonc`, migrar, cargar el SQL, borrar el SQL y desplegar. La primera sentencia se detiene si la base ya tiene datos. **En una cuenta nueva, sin Worker (CX-65R4):** el despliegue del flujo es un primer despliegue y se detiene si la base ya tiene migraciones o tablas. Ahí el orden es: crear la base vacía, desplegar con `primer_despliegue=true` (migra y publica), y después cargar el SQL. **Después de cualquier restauración**, `respaldo/estado` todavía describe la base anterior: lanzar el respaldo a mano (4.3) y comprobar que dice `ok` (4.1) antes del siguiente despliegue con migraciones. Las copias `mensual-AAAA-MM` vienen sin datos personales: solo para recuperar cuentas si no queda ninguna diaria. Al día siguiente, revisar que `retencion/estado` diga `ok`.

### 6.4 APK

Subir una versión anterior del APK sobre una más nueva lo rechaza Android si su `versionCode` es menor (inferido): hay que desinstalar, y eso borra lo local. Sincronizar antes. Mejor publicar una versión nueva con la corrección.

### 6.5 Landing

Cada publicación queda en `wrangler pages deployment list --project-name <proyecto>`. Para regresar: elegir el despliegue anterior en el panel de Pages y usar su opción de rollback (inferido), o publicar el paquete del commit anterior. Comprobar portada, 404, robots y audio con `Range`.

---

## 7. Quitar una cuenta

Para cuando una persona deja de usar la app (o se da de alta un `uid` por error). **(nube/65)** Lo hace `produccion.mjs baja-cuenta`; por omisión **no borra nada**. **[Ignacio, o quien tenga la cuenta de Cloudflare, con aviso a MACA]**

1. **Ver la cuenta y sus dispositivos**, desde `product/server` con la copia de 2.2:

   ```powershell
   node scripts/produccion.mjs lista-cuentas --config wrangler.deploy.jsonc
   node scripts/produccion.mjs baja-cuenta --config wrangler.deploy.jsonc --uid <uid>
   ```

   El segundo, sin más opciones, muestra el destino, cuántos dispositivos activos tiene la cuenta y el comando, si hay acceso o una ficha que quitar. Si solo quedan dispositivos, la baja ya está completa.
2. **Sincronizar primero.** Abrir la app en cada dispositivo de esa persona, con red, y esperar a que se envíen sus cambios. Después de retirar el acceso, el Worker devuelve `device_revoked` con `revoked: 'account'` a los dispositivos vigentes. La app borra los datos locales de esa cuenta, incluidos sus cambios sin enviar, y conserva lo apartado de otras cuentas ([D-054](../03-decisions.md#cambio-de-cuenta-en-un-teléfono-11-de-diciembre-de-2026)).
3. **Dar de baja**, con las dos confirmaciones:

   ```powershell
   node scripts/produccion.mjs baja-cuenta --config wrangler.deploy.jsonc --uid <uid> --ejecutar si --dispositivos-sincronizados si
   ```

   - Quita el `uid` del allowlist y borra la fila de `accounts` con sus datos personales en la misma operación. Conserva las filas de `devices` y su estado de revocación. El código del dispositivo sigue identificando la autoría (D-014).
   - Protege a la última administradora. Si Ignacio decide retirar también ese último acceso, debe añadir `--ultima-admin si`.
   - Comprueba que la cuenta ya no figura en el allowlist ni en `accounts` (`PASS baja`). Si solo quedó la ficha, se puede repetir el comando para borrarla.
   - Al quitar el acceso se detiene la sincronización y la cuenta ya no puede vincular otro dispositivo (`not_allowed`).
4. **[MACA]** Deshabilitar la cuenta en Firebase (Authentication → Users → Disable). No borrarla si puede volver.
5. Si vuelve, la cuenta pide acceso desde la app y una administradora la aprueba (§11). Si debe volver como administradora, Ignacio también puede usar `alta-cuenta` (3.5). Los dispositivos que sigan vigentes recuperan acceso al volver al allowlist.

La app también permite quitar una cuenta desde Personas (§11). Para revocar un teléfono concreto, seguir la [guía 06](06%20RESPALDO%20Y%20RESTAURACION.md#accesos-para-la-entrega-revisión-de-roles).

---

## 8. Traspaso y salida de Ignacio (#234)

El paso a paso completo del traspaso a las cuentas de MACA está en la [guía 08](08%20TRASPASO%20A%20CUENTAS%20DE%20MACA.md). Esta sección resume solo la salida de Ignacio.

1. **[Ignacio + MACA]** Comprobar con MACA, en su cuenta: un respaldo `ok` con la huella correcta, un ensayo de restauración hecho y las dos cuentas vinculadas.
2. **[Ignacio]** Rotar lo que tocó durante la entrega: revocar el token de API que usó y crear uno nuevo solo si MACA lo necesita (`PROD_CLOUDFLARE_API_TOKEN` en el entorno `produccion`). El token de solo lectura del vigilante (`PROD_CLOUDFLARE_API_TOKEN_LECTURA_KV`) se queda si el vigilante sigue; si lo creó Ignacio con su usuario, MACA crea otro igual y lo reemplaza.
3. **[MACA]** Quitar a Ignacio de la cuenta de Cloudflare y del proyecto de Firebase (tabla de accesos del runbook 06).
4. **[Ignacio + MACA]** Decidir quién conserva el repositorio, las Releases y la llave de firma de Android de producción (#65). Si la llave pasa a MACA, va a su gestor; los secretos de GitHub son `PROD_ANDROID_KEYSTORE_BASE64`, `PROD_ANDROID_KEYSTORE_PASSWORD`, `PROD_ANDROID_KEY_ALIAS` y `PROD_ANDROID_KEY_PASSWORD` **(nube/65)**. Si el repositorio pasa a una cuenta gratuita, ver 2.3, paso 7. Quien reciba los avisos del respaldo tiene que seguir con acceso y Watch activo (4.4).
5. **[agente]** Dejar en la evidencia los nombres (nunca valores) y las fechas de cada paso.

## 9. Lista de verificación final

- [ ] Repositorio público (D-060) o, si vuelve a ser privado, plan con entornos o alternativa de 2.3, paso 7.
- [ ] Subdominio `workers.dev` registrado en la cuenta de MACA (`revisar-subdominio` en PASS).
- [ ] Entorno `produccion` creado con regla de ramas «solo `main`» **antes** de sus 15 secretos `PROD_*`; `verificar-llave` y `configurar` imprimen la huella de MACA; sin variable `PROD_BACKUP_PUBLIC_JWK`.
- [ ] `respaldo/estado` = `ok` con fecha de ayer o de hoy.
- [ ] `keyThumbprint` del manifiesto = huella guardada por MACA.
- [ ] Ensayo de restauración en base aparte: conteos iguales.
- [ ] `/health` = `ok` y `/` con `id="root"` y el paquete nuevo en el origen de producción (`PASS producción`).
- [ ] Versión activa anotada para rollback.
- [ ] Una cuenta administradora dada de alta con `alta-cuenta` (`PASS alta`); las demás pidieron acceso desde la app y una administradora las aprobó (§11).
- [ ] `PRODUCCION_ACTIVA = true` después del primer `ok`; el vigilante corrió en verde; quien recibe los avisos vigila el repositorio y vio abrirse y cerrarse el issue de `probar_aviso`.
- [ ] Registro y borrado de cuentas activos en Firebase (§11); una cuenta sin aprobar recibe «pendiente» y no sincroniza.
- [ ] APK de producción publicado con `apk-produccion.yml` (primera Release `produccion-v0.6.0`, en borrador con el repositorio público); apunta al origen de producción, su certificado no es el de QA y su SHA-256 coincide.
- [ ] Vigilante con `PROD_CLOUDFLARE_API_TOKEN_LECTURA_KV` (solo lectura de KV), no con el token de despliegue.
- [ ] «MACA pruebas» inicia sesión con la cuenta de QA (llave de Firebase sin restricción por paquete).
- [ ] Ignacio fuera de Cloudflare y Firebase; token de entrega revocado.
- [ ] Ningún dato personal real antes de la confirmación de retención de MACA.

---

## 10. Ruta corta para el piloto del 16 de diciembre (escrita el 14)

Orden mínimo para que Mayra y Stephanie usen producción el miércoles. Cada paso remite a su sección; no la sustituye. Lo que no está aquí (landing en la cuenta de MACA, traspaso, salida de Ignacio) puede esperar al 18.

0. **Decisión [Ignacio], antes de todo:** ¿existen ya la cuenta de Cloudflare y el proyecto de Firebase **a nombre de MACA** (D-023)? Sin ellos no hay producción: el catálogo real solo entra en las cuentas de MACA (D-039). Si no estarán el martes 15, el piloto no puede usar el catálogo real. Lo que se haga entonces (moverlo de fecha, o un piloto en QA con el catálogo de prueba) lo decide Ignacio; esta guía no lo prepara.
1. **[Orquestador, PC] Fusionar la rama** `sdd/prepare-production-deployment`: revisión final (tarea 3.3 del change), Edge si aplica, PR y CI en verde. Fusionar a `main` despliega QA solo (`deploy-qa.yml`, con rollback automático). Después, etiqueta `v0.6.0` en ese commit de `main` (2.4). Esa etiqueta también dispara `release-apk.yml`: sale la Release de vista previa `v0.6.0` («MACA pruebas»), en borrador. Es normal y no estorba a producción.
2. **[MACA + Ignacio] Cuentas y llaves** (sección 1): correo, Cloudflare, Firebase de producción con registro y borrado activos (§11) y las llaves de respaldo con `verificar-llave`.
3. **[Ignacio] Recursos y GitHub** (2.1 y 2.3): D1, KV, subdominio `workers.dev`, token de despliegue y token de solo lectura de KV; entorno `produccion` con regla «solo `main`» **antes** de los secretos; el entorno `qa` debe permitir `main`. Almacén de firma de producción nuevo y sus cuatro secretos `PROD_ANDROID_*` (2.4).
4. **[Ignacio] Primer despliegue** con `primer_despliegue=true` (3.3). Anotar la versión activa (3.4). Con la base recién creada pasa la comprobación de respaldo; en despliegues siguientes con migraciones nuevas hará falta un respaldo `ok` de menos de 26 h (3.3).
5. **[Ignacio] Respaldo sin esperar al cron** (4.3) y comprobarlo (4.1 y 4.2: `ok` y `keyThumbprint` igual a la huella de MACA). Si no, esperar al cron de las 03:00 de la Ciudad de México.
6. **[Ignacio + MACA] Ensayo de restauración** en base aparte (sección 5). Es el requisito para cargar el catálogo real (D-036, D-039).
7. **[Ignacio + MACA] Alta de la primera administradora** (3.5). Ella pide acceso desde la app o la web y luego Ignacio la activa con `alta-cuenta`. La segunda persona crea su cuenta en la app y la administradora la aprueba (§11). La prueba de la cuenta fuera del allowlist (3.7, D-041) puede hacerse ya en la web de producción (el origen `workers.dev` del Worker) con una cuenta que no se dio de alta: tiene que recibir `not_allowed` (inferido: la web usa el mismo inicio de sesión que la app). Si se prefiere, se hace en el paso 8 con el APK.
8. **[Ignacio + Mayra y Stephanie] APK de producción y teléfonos** con `apk-produccion.yml` (2.4). Queda en borrador: bajarlo con la sesión de Ignacio y comprobar su SHA-256. En cada teléfono que tenga el APK de QA viejo (`com.residencia.maca` con firma de QA): **sincronizar primero** y luego desinstalarlo, porque bloquea el de producción y desinstalar borra lo local (guion del S21, #254). Después instalar el de producción y **vincular el teléfono de cada persona con su cuenta** (3.7). Sin este paso nadie puede usar producción el miércoles.
9. **[Ignacio] Vigilante:** `probar_aviso=true`, Watch de quien recibe los avisos y, después del primer `ok`, `PRODUCCION_ACTIVA = true` (4.4).
10. **[Ignacio + MACA] Catálogo real** (#43), solo después de 6. **Datos personales reales** (clientas y destinatarios) solo después de que MACA confirme los plazos de retención (D-019, D-029, D-039); hasta entonces, el piloto usa el catálogo real y pedidos sin datos personales reales.

---

## 11. Cuentas con rol en producción (#292)

Desde el change `2026-12-14-add-account-roles` el acceso tiene dos partes: **Firebase** dice quién es la persona y **el allowlist de D1** dice si entra. La tabla `accounts` guarda el rol (administradora o colaboradora), los permisos y las solicitudes.

1. **[MACA + Ignacio] Firebase de producción:** acceso con correo y contraseña **activo**, con registro y borrado de cuentas por las usuarias también activos. Si el registro estuviera apagado, nadie podría crear su cuenta desde la app.
2. **[Ignacio] Migración 0005** con el despliegue (3.3): `revisar-migraciones` la lista como pendiente sin marcas. Crea `accounts` y convierte en administradoras activas a las cuentas que ya estaban en el allowlist. En un primer despliegue la base está vacía, así que no copia nada.
3. **[Ignacio + primera administradora]** Ella crea su cuenta y pide acceso desde la app o la web de producción. Ignacio toma el `uid` en Firebase (Authentication → Users) y ejecuta `alta-cuenta --uid <uid> --ejecutar si` con la configuración de producción (3.5). La fila pendiente de `accounts` queda como administradora activa con la hora de decisión, y el `uid` entra en el allowlist.
4. **[Colaboradora]** Crea su cuenta en la app (Ajustes › Cuenta › Crear cuenta). La app pide acceso y queda en «pendiente».
5. **[Administradora]** En Ajustes › Cuenta › Personas la aprueba, elige rol y permisos, y desde ese momento la colaboradora vincula su teléfono. Rechazar borra la solicitud. Las solicitudes de más de 30 días se olvidan solas y hay un tope de 20 en espera.
6. **Quitar acceso:** desde Personas («Conservar» va primero) o con `baja-cuenta` (§7). Ambos quitan el acceso y borran la ficha de `accounts`, conservan los dispositivos y protegen a la última administradora. El comando admite `--ultima-admin si` para la excepción explícita de Ignacio.
7. **Borrar la cuenta propia** (la persona, desde Cuenta): primero el Worker, luego el teléfono, luego Firebase. Si Firebase falla, queda un acceso de Firebase huérfano que ya no entra a MACA; se borra a mano en Authentication → Users.
8. **Correo sin confirmar** solo muestra un aviso: no bloquea la aprobación. El aviso por correo de las solicitudes nuevas no existe; la administradora ve el número en Ajustes.

