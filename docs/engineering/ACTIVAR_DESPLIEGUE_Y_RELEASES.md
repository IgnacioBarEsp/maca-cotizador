# Activar el despliegue y las Releases

## Preparar QA

1. En Cloudflare, abre **My Profile → API Tokens → Create Token → Create Custom Token**. Limita los recursos a la cuenta que aloja QA. Agrega **Workers Scripts Edit**, **D1 Edit**, **Workers KV Edit** y **Account Read**. Guarda el token en tu gestor de contraseñas. [Crear un token de Cloudflare](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/)
2. Identifica el Worker de QA y su despliegue activo. Debe haber una sola versión sirviendo el 100 %. Reúne el nombre y el ID de la base de QA, el ID del espacio KV y el ID de cuenta. En Firebase reúne el ID del proyecto de QA y su clave web. Usa el origen HTTPS del Worker como URL base, sin rutas de API.
3. En el repositorio de GitHub, ve a **Settings → Environments → New environment**, escribe `qa` y guárdalo. Para usar entornos y sus secretos en un repositorio privado, GitHub requiere Pro, Team o Enterprise. [Entornos y secretos en repositorios privados](https://docs.github.com/en/rest/deployments/environments#about-deployment-environments)
4. Desde el worktree, ejecuta estos comandos uno a uno. Introduce cada valor en el prompt de GitHub CLI.

```sh
gh secret set --env qa CLOUDFLARE_API_TOKEN
gh secret set --env qa CLOUDFLARE_ACCOUNT_ID
gh secret set --env qa QA_WORKER_NAME
gh secret set --env qa QA_D1_DATABASE_NAME
gh secret set --env qa QA_D1_DATABASE_ID
gh secret set --env qa QA_KV_NAMESPACE_ID
gh secret set --env qa QA_FIREBASE_PROJECT_ID
gh secret set --env qa EXPO_PUBLIC_FIREBASE_API_KEY
gh secret set --env qa EXPO_PUBLIC_API_URL
```

Antes del primer despliegue, revisa las migraciones pendientes. Deben ser compatibles con la versión anterior del Worker. Al entrar cambios de `product/` en `main`, revisa **Actions → Deploy QA**. Un aviso **SKIP** muestra los nombres de los secretos faltantes y omite el trabajo de publicación. El primer ensayo debe comprobar la web y `/health`. Si el despliegue o una sonda falla, el trabajo intenta restaurar la versión anterior y conserva el resultado **FAIL**. Las migraciones D1 aplicadas siguen vigentes tras el rollback del Worker. [Rollback de Workers](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)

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

3. Para una versión aprobada, verifica que `vX.Y.Z` coincide con la versión de [Expo](../../product/app/app.json). Publica la etiqueta aprobada para activar **Release APK**. Para relanzar con una etiqueta que ya existe en GitHub y todavía carece de Release, usa:

```sh
gh workflow run release-apk.yml --ref main -f tag=vX.Y.Z
```

4. Abre la pre-release privada y descarga el APK y su archivo `.sha256`. En PowerShell, ejecuta `Get-FileHash -Algorithm SHA256 -LiteralPath <ruta-del-apk>` y compara con el archivo descargado. Prueba la instalación y guarda el resultado. Si el dispositivo tiene un APK con otra firma, comprueba primero que los datos estén sincronizados antes de desinstalarlo para la primera instalación.

El workflow usa los dos secretos `EXPO_PUBLIC_*` de QA para compilar, verifica firma, arquitectura y alineación a 16 KB, y publica únicamente después de esas comprobaciones. Si falta algún secreto, revisa el aviso **SKIP** en Actions.
