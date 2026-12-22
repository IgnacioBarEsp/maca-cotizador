# Activar el despliegue y las Releases

## Preparar QA

1. En Cloudflare, abre **My Profile → API Tokens → Create Token → Create Custom Token**. Limita los recursos a la cuenta que aloja QA. Agrega **Workers Scripts Edit**, **D1 Edit**, **Workers KV Edit** y **Account Read**. La cuenta de Cloudflare de Ignacio solo aloja recursos de prueba de MACA (QA y el spike); producción se desplegará en las cuentas definitivas de MACA (D-039). Por eso el token tiene alcance de cuenta, no de producción. Guarda el token en tu gestor de contraseñas. [Crear un token de Cloudflare](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/)
2. Identifica el Worker de QA y su despliegue activo. Debe haber una sola versión sirviendo el 100 %. Reúne el nombre y el ID de la base de QA, el ID del espacio KV y el ID de cuenta. En Firebase reúne el ID del proyecto de QA y su clave web. Usa el origen HTTPS del Worker como URL base, sin rutas de API.
3. En el repositorio de GitHub, ve a **Settings → Environments → New environment**, escribe `qa` y guárdalo. En **Deployment branches and tags**, selecciona solo `main` y `v*`. Así, el entorno y sus secretos solo se usan desde `main` y desde etiquetas de Release. Hoy el único colaborador del repositorio es Ignacio. Si se suman más personas, protege `v*` en **Settings → Rules → Rulesets** y agrega revisores requeridos al entorno. Para usar entornos y sus secretos en un repositorio privado, GitHub requiere Pro, Team o Enterprise. [Entornos y secretos en repositorios privados](https://docs.github.com/en/rest/deployments/environments#about-deployment-environments)
4. Desde el worktree, ejecuta estos comandos uno a uno. Introduce cada valor en el prompt de GitHub CLI.

```sh
gh secret set --env qa CLOUDFLARE_API_TOKEN
gh secret set --env qa CLOUDFLARE_ACCOUNT_ID
gh secret set --env qa QA_WORKER_NAME
gh secret set --env qa QA_D1_DATABASE_NAME
gh secret set --env qa QA_D1_DATABASE_ID
gh secret set --env qa QA_KV_NAMESPACE_ID
gh secret set --env qa QA_FIREBASE_PROJECT_ID
gh secret set EXPO_PUBLIC_FIREBASE_API_KEY
gh secret set EXPO_PUBLIC_API_URL
```

Los valores `EXPO_PUBLIC_FIREBASE_API_KEY` y `EXPO_PUBLIC_API_URL` son configuración pública incluida en el APK y en la web. Se guardan como secretos del repositorio, sin `--env`, para que la compilación sin entorno pueda leerlos y para que no aparezcan en los registros. La URL debe ser el origen HTTPS de QA, sin rutas. Antes del primer despliegue, revisa las migraciones pendientes. La política es **expand/contract**: primero agrega tablas o columnas y código compatibles con la versión anterior y la nueva; elimina o renombra columnas/tablas en una entrega posterior, cuando el código antiguo ya no las use. La compuerta del workflow bloquea migraciones pendientes que contengan `DROP TABLE`, `DROP COLUMN`, `RENAME` o `ALTER TABLE ... DROP`, salvo que la primera línea incluya `-- destructiva-aprobada: <motivo>` para una excepción deliberada. Al entrar cambios de `product/` en `main`, revisa **Actions → Deploy QA**. Un aviso **SKIP** muestra los nombres de la configuración faltante e indica que no se desplegó ni publicó nada. El primer ensayo debe comprobar la web y `/health`. Si el despliegue o una sonda falla, el trabajo intenta restaurar la versión anterior y conserva el resultado **FAIL**; el rollback del Worker no revierte D1. Para recuperar el esquema, detén nuevas publicaciones, evalúa el estado y los datos de D1 y, según el impacto, restaura una copia/Time Travel a un punto anterior (considerando la pérdida de escrituras posteriores) o aplica una migración correctiva hacia adelante. No des por recuperado el esquema solo porque se haya restaurado el Worker. **No se regresa a un Worker anterior a #268 ni se restaura con un restaurador anterior; se corrige publicando uno nuevo** (riesgo aceptado en `openspec/changes/archive/2026-12-11-retention-server-receipt-time/design.md`). El rollback automático de QA (`wrangler rollback` en `deploy-qa.yml`) no distingue esta regla: en el despliegue que aplica `0004_record_received.sql`, la versión anterior es por definición anterior a #268, así que si una sonda falla en esa corrida el trabajo regresaría a un Worker anterior sobre la base con 0004. Si pasa, no se deja así: se publica de nuevo un Worker con #268 en cuanto la sonda vuelva a responder. Lo mismo aplica al primer despliegue a producción. Si `retencion/estado` dice `sin_marcador`, la retención está en pausa hasta reponer `received_since_seq`; el SQL está en la guía 06, sección «Si `retencion/estado` dice `sin_marcador`». [Rollback de Workers](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)

**F21 Mi pagina publica y rollback (capacidad `bouquets-explicit-v118`).** Antes de la primera edicion v1.18, volver al Worker v1.17 hace que el lector nuevo Pages caiga al paquete (rollback comprobado). Despues de una edicion v1.18 que oculte ramos o deje el grupo vacio a proposito, no hagas rollback a un Worker v1.17 con el Pages nuevo: ese Worker no emite la capacidad ni lee `pageMeta118`, y el lector no puede distinguir el vacio intencional del legado, asi que reabriria el paquete. Manten el Worker publico compatible (roll-forward) o restaura el taller con una version compatible con la capacidad/sidecar F21; evita borrar `pageMeta118/global` (el Worker no tiene borrado de laterales y un tombstone de `pageMeta118` se rechaza como conflicto limpio). Asi la landing respeta cada visibilidad y precio sin publicar datos privados.

### Pausa de contingencia de limpieza (#651)

`deploy-qa.yml` publica el Worker real (D-063). La pausa de limpieza del taller se lee de la variable protegida no secreta `vars.QA_RETENTION118_PAUSED`: ausente o `false` deja activos archivo 7d, acciones manuales y cierre de acciones cuando venza su ventana; solo el literal exacto `true` pausa archivo, purga, proceso de acciones vencidas y cierre irreversible. La purga individual sigue apagada por defecto hasta que administración confirme la política; no se crean ni modifican variables remotas desde el flujo. La limpieza corre dentro del `BackupWorkflow` después de la retención de privacidad, disparado por el cron único `0 9 * * *` (09:00 UTC); si el cron no corre no hay archivo ni purga, pero «Deshacer», desactivar política, proyección HTTP y respaldo cifrado siguen disponibles. Rollback: define `QA_RETENTION118_PAUSED=true` en el entorno `qa` y republica, o revierte el Worker conservando política/auditoría/tombstones; una baja ya ejecutada no revive.

## Preparar la firma Android

1. Abre PowerShell en una carpeta fuera del repositorio. Con Java 17, crea la clave y sigue los prompts de `keytool`. Usa la misma contraseña para el almacén PKCS12 y la clave. Haz una copia del almacén y guarda las contraseñas y el alias en tu gestor. Conserva esa clave para firmar las actualizaciones.

```powershell
keytool -genkeypair -keystore maca-qa-release.p12 -storetype PKCS12 -alias maca-qa-release -keyalg RSA -keysize 3072 -validity 10000
```

2. Desde el worktree, cambia la ruta del ejemplo por la de la copia local. El comando envía la representación Base64 directamente a GitHub CLI. Para las demás variables, usa los prompts.

```powershell
$keystorePath = (Get-Item -LiteralPath 'C:\ruta-privada\maca-qa-release.p12').FullName
[Convert]::ToBase64String([IO.File]::ReadAllBytes($keystorePath)) | gh secret set --env qa ANDROID_KEYSTORE_BASE64
gh secret set --env qa ANDROID_KEYSTORE_PASSWORD
gh secret set --env qa ANDROID_KEY_ALIAS
gh secret set --env qa ANDROID_KEY_PASSWORD
```

3. Una versión sale cuando `main` tiene la CI en verde y su último change pasó la revisión adversarial sin Blockers ni Majors. Desde el 9 de diciembre de 2026 la publica Ignacio o el agente al que delegó (D-051). Verifica que `vX.Y.Z` coincide con la versión de [Expo](../../product/app/app.json). Las etiquetas `v*` protegidas las crean solo ellos. La compilación sin firma y las comprobaciones se ejecutan sin el entorno de firma. Un job del entorno `qa` exporta el certificado público de firma; la compilación cifra el APK sin firmar para ese certificado (CMS AuthEnvelopedData, AES-256-GCM con RSA-OAEP: una llave equivocada o un artifact alterado fallan siempre) y lo pasa como artifact `.cms`, que solo el job de firma descifra. Un job aparte, `limpiar-artefactos` (solo `actions: write`, sin entorno ni código), borra los dos artifacts al terminar la corrida, también si la compilación falla y la firma no arranca (con el repositorio público, un artifact lo baja cualquiera con sesión en GitHub, pero cifrado no le sirve). El almacén debe tener una sola llave con la contraseña del almacén. Si la firma falla, relanza el workflow completo: «Re-run failed jobs» ya no encuentra el artifact. Un job independiente, sin checkout ni scripts del repositorio, usa el entorno `qa`, descarga el artifact, lo alinea y firma con herramientas del SDK fijadas, y verifica firma y alineación antes de publicar. Para relanzar con una etiqueta que ya existe en GitHub y todavía carece de Release, inicia el workflow desde `main`:

```sh
gh workflow run release-apk.yml --ref main -f tag=vX.Y.Z
```

4. Abre la pre-release (con el repositorio público, D-060, queda en borrador: solo la ven quienes escriben en el repositorio) y descarga el APK y su archivo `.sha256`. En PowerShell, ejecuta `Get-FileHash -Algorithm SHA256 -LiteralPath <ruta-del-apk>` y compara con el archivo descargado. Prueba la instalación y guarda el resultado. Si el dispositivo tiene un APK con otra firma, comprueba primero que los datos estén sincronizados antes de desinstalarlo para la primera instalación.

El workflow usa los valores públicos `EXPO_PUBLIC_*` para compilar. La llave y las contraseñas de firma son secretos del entorno `qa`; solo los leen el job que exporta el certificado público y el job de firma, que no ejecutan scripts del repositorio. Verifica firma, arquitectura y alineación a 16 KB, y publica únicamente después de esas comprobaciones. Si falta configuración o un secreto de firma, la corrida termina en **error** y el resumen nombra lo que falta (ya no es un aviso SKIP en verde).
