## Context
Producción vive en la cuenta de Cloudflare de MACA y QA en la de desarrollo. El riesgo principal es que un secreto mal copiado haga que producción apunte a QA, o al revés. La segunda revisión del Orquestador pidió que esa comparación no dependa de cómo se escriben los valores.

## Goals / Non-Goals
- Goals: un despliegue manual, verificable y reversible; separación de QA que no se pueda saltar; operaciones de cuentas que no queden a medias.
- Non-Goals: desplegar, crear recursos o secretos, cambiar el Worker o su protocolo.

## Decisions
- **Huellas de QA en un job del entorno `qa`.** Los valores de QA nunca salen de ese entorno: el job publica solo su SHA-256 después de normalizarlos (IDs y nombres sin espacios y en minúsculas, URL reducida a su origen, llave web tal cual). Si falta una referencia, falla y nombra la variable.
- **Certificado, no almacén.** `huella-firma` lee el almacén con `keytool -storepass:env` y devuelve la huella SHA-256 del certificado. El mismo certificado en otro archivo o con otra contraseña se detecta.
- **Baja en una sola operación.** `wrangler d1 execute --command "<revocar>; <quitar>"`, primero la revocación. Si se corta, la cuenta sigue en el allowlist con los dispositivos revocados y la baja se repite. El alta se niega si la cuenta no está pero tiene dispositivos activos.
- **Avisos de texto fijo.** `backupAlert` solo arma mensajes de una lista fija con un identificador validado (`AAAA-MM-DD` o `mensual-AAAA-MM`) y una fecha ISO estricta. El flujo vuelve a filtrar el mensaje antes de escribir en el issue.
- **Token de solo lectura.** El vigilante usa `PROD_CLOUDFLARE_API_TOKEN_LECTURA_KV` y una configuración mínima (nombre, cuenta y KV).
- **0.6.0.** Se sube la versión en vez de mover `v0.5.0`, que ya apunta a otro commit.
- **Paquete de pruebas.** `release-apk.yml` firma `com.residencia.maca.qa`; por eso el primer APK de pruebas se instala aparte y no como actualización.

## Risks / Trade-offs
- La llave web de Firebase podría estar restringida por paquete (inferido que no): se confirma al iniciar sesión en «MACA pruebas» (guía 07, 2.4).
- `actionlint` y `shellcheck` no se pudieron instalar: los pasos se revisaron con `bash -n` y pruebas de texto (SKIP no cuenta como PASS).

## Migration Plan
1. Fusionar el PR. 2. Ignacio crea el entorno `produccion` y sus secretos (guía 07, 2.3). 3. Etiqueta `v0.6.0` en el commit de `main`. 4. `deploy-produccion.yml` y luego `apk-produccion.yml`.
Reversa: el flujo intenta `wrangler rollback` si falla la verificación; las migraciones destructivas necesitan aprobación; el PR se revierte sin migración de datos.
