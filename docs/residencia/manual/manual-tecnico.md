# Manual técnico de MACA

Borrador de traspaso · 14 de diciembre de 2026 · #69

## 1. Arquitectura en una página

La app interna de MACA usa Expo SDK 57. En Android se distribuye como APK y guarda los datos en SQLite con SQLCipher. En web usa IndexedDB cifrado y un service worker de Workbox para precargar la interfaz. Ambos clientes usan el contrato `RecordStore`. Las escrituras se guardan primero en el dispositivo, se encolan en el *outbox* y se sincronizan con el servidor mediante *push* y *pull*.

Un Cloudflare Worker sirve la web exportada y la API `/api/v1/` en el mismo origen. D1 guarda los registros del negocio y el registro de cambios que permite retomar la sincronización. Workers KV almacena imágenes, respaldos cifrados y el registro de borrados. Un Cloudflare Workflow ejecuta el respaldo programado.

Firebase Auth comprueba la contraseña al vincular un dispositivo. El Worker comprueba el token de Firebase y la lista de cuentas autorizadas, y emite una credencial revocable para las siguientes peticiones del dispositivo.

La landing es el sitio público estático. Permite explorar ramos y preparar una solicitud por WhatsApp. Tiene su propio paquete de publicación en Cloudflare Pages. [ADR-001](../08-architecture-decision.md) · [Documentación de la landing](../../../landing/README.md)

## 2. Estructura del repositorio

| Ruta | Contenido |
| --- | --- |
| [`product/app/`](../../../product/app/) | App Expo, interfaz, almacenamiento local, sincronización y recorridos de navegador. |
| [`product/server/`](../../../product/server/) | Worker, configuración de Wrangler, migraciones D1, respaldos y pruebas de servidor. |
| [`product/shared/`](../../../product/shared/) | Contratos de sincronización y lógica de dominio compartida entre app y Worker. |
| [`landing/`](../../../landing/) | Sitio público, recursos web y funciones de Pages. |
| [`openspec/`](../../../openspec/) | Specs vigentes, cambios activos y archivo de cambios cerrados. |
| [`.project-os/`](../../../.project-os/) | Fuentes canónicas de las reglas de ingeniería y perfiles de evidencia. |

## 3. Arranque y pruebas locales

Usa Node 24.18.0, la versión del [CI de producto](../../../.github/workflows/product.yml). Cada paquete tiene su propio archivo de bloqueo. Para preparar los tres, ejecuta desde la raíz:

```powershell
npm --prefix product/shared ci
npm --prefix product/server ci
npm --prefix product/app ci
```

| Directorio | Comando | Resultado |
| --- | --- | --- |
| `product/app` | `npm run web` | Inicia Expo para el navegador. |
| `product/app` | `npm start` o `npm run android` | Inicia Expo o intenta abrir Android. Prepara una compilación de desarrollo instalada para usar los módulos nativos de la app. |
| `product/app` | `npm run export:web:local` | Genera `dist/` y su service worker. Sirve para revisar la exportación local. |
| `product/server` | `npm run dev:app` | Aplica migraciones a D1 local y arranca Wrangler en el puerto 8788 con la configuración de la app. Como esa configuración monta `product/app/dist/`, genera primero la exportación web. |
| `product/server` | `npm run dev` | Arranca Wrangler con su configuración por defecto. |
| `landing` | `python -m http.server 8090 --bind 127.0.0.1` | Sirve la landing por HTTP para que el navegador pueda cargar JSON y modelos. |

Para probar la app conectada al Worker local, configura el acceso según la sección 4 antes de iniciar Expo. Desde Android, usa una dirección del Worker alcanzable desde el emulador o el teléfono. [Scripts de la app](../../../product/app/package.json) · [Scripts del servidor](../../../product/server/package.json) · [Configuración local del Worker](../../../product/server/wrangler.app.jsonc) · [Vista local de la landing](../../../landing/README.md#cómo-verla)

### Vitest y recorridos en Edge

- Desde cada uno de los tres paquetes, ejecuta `npm run typecheck` y `npm test`. Los tres ejecutan Vitest y los paquetes de app y servidor añaden pruebas de scripts con el ejecutor de Node. Desde `product/server`, `npm run simulate` ejecuta solo el simulador de sincronización. Desde `product/app`, `npx vitest run src/flows` acota la ejecución a los flujos.
- Los recorridos de navegador se ejecutan aparte. Desde `product/app`, por ejemplo, ejecuta `node scripts/test-order-detail.mjs`. Este recorrido construye una exportación temporal con pedidos ficticios, la sirve por HTTP y abre Edge mediante Playwright. Requiere un módulo Playwright resoluble o indicado en `MACA_PLAYWRIGHT_MODULE`. Si Edge está instalado en otra ruta, indica su ejecutable con `MACA_EDGE_BINARY`. `MACA_ORDER_DETAIL_CAPTURE_DIR` permite guardar capturas de ese recorrido.
- Para escoger otro recorrido, consulta el script correspondiente en `product/app/scripts/`. Cada script indica sus requisitos. Comprueba el código de salida y las aserciones del recorrido antes de registrar el resultado. [Scripts de código compartido](../../../product/shared/package.json) · [Recorridos](../../../product/app/scripts/) · [Recorrido de detalle de pedido](../../../product/app/scripts/test-order-detail.mjs) · [Exportación temporal de recorridos](../../../product/app/scripts/web-route-fixture.mjs)

## 4. Configuración

| Superficie | Nombres |
| --- | --- |
| App Expo y exportación web | `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_FIREBASE_API_KEY`. El prefijo `EXPO_PUBLIC_` expone la configuración al cliente. |
| Worker | `FIREBASE_PROJECT_ID`, `BACKUP_PUBLIC_JWK`, `DIAGNOSTICS`. |
| Bindings de Cloudflare | `DB`, `KV`, `BACKUP_WORKFLOW`, `RATE_LIMITER`. |
| GitHub Actions para QA | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `QA_WORKER_NAME`, `QA_D1_DATABASE_NAME`, `QA_D1_DATABASE_ID`, `QA_KV_NAMESPACE_ID`, `QA_FIREBASE_PROJECT_ID`, más las dos variables de Expo. |
| Firma Android en GitHub Actions | `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. |

Usa recursos del entorno correspondiente. El proyecto de Firebase con el que la app obtiene el token debe coincidir con el configurado en el Worker. Mantén los secretos de CI en GitHub según el workflow y la llave privada de respaldo en el gestor de MACA. Consulta [la validación de exportación web](../../../product/app/scripts/check-web-export-env.mjs), [el contrato del Worker](../../../product/server/src/env.ts) y los workflows de la sección siguiente.

## 5. Despliegue y release del APK

- **Web interna y Worker de QA.** El workflow se activa con cambios de producto en `main` o por ejecución manual desde esa rama. Exporta la web con su configuración, aplica las migraciones remotas y publica el Worker junto con sus archivos estáticos. Revisa la ejecución y las comprobaciones de configuración. Si se omite el despliegue por configuración faltante, registra `SKIP`. [Workflow de QA](../../../.github/workflows/deploy-qa.yml)
- **APK de vista previa.** El workflow se activa con una etiqueta `v*` o con una etiqueta indicada al ejecutarlo manualmente. La versión de la etiqueta debe corresponder a `expo.version` en `product/app/app.json`. El workflow compila para Android arm64, firma y verifica el APK y publica el archivo y su SHA-256 en una prerelease del repositorio privado. Verifica el hash descargado antes de instalarlo y comprueba el arranque en Android. [Workflow del APK](../../../.github/workflows/release-apk.yml)
- **Landing pública.** Sigue el procedimiento de Pages para armar y validar el paquete, incluidos sus recursos locales y las funciones. [Publicación de la landing en Pages](../../../landing/README.md#publicar-en-pages)

## 6. Respaldo y restauración

El respaldo lógico diario lee D1 por páginas y escribe copias cifradas en KV. Usa la guía para comprobar el estado y la retención, elegir entre Time Travel y una copia lógica, y ensayar la recuperación. Time Travel restaura sobre la base existente. La recuperación lógica descifra con la llave privada de MACA, carga en una base D1 nueva y requiere reaplicar los borrados y rotar la época de sincronización. Sigue el orden del runbook y verifica la recuperación desde los dispositivos. [06 Respaldo y restauración](<../guia/06 RESPALDO Y RESTAURACION.md>)

## 7. Traspaso de cuentas

Consulta la guía de traspaso para la entrega de cuentas y accesos de MACA. El documento se prepara por separado y su incorporación a esta rama está pendiente. [08 Traspaso a cuentas de MACA](<../guia/08 TRASPASO A CUENTAS DE MACA.md>)

## 8. Flujo SDD

Abre o reutiliza el issue y su ítem del Project. Enriquece el issue preservando el texto original y ejecuta `npm run sdd:ready:propose -- --issue <número>` antes de crear los artefactos. Declara las superficies y la evidencia en `readiness.json`. Usa el OpenSpec fijado en el repositorio, implementa las tareas y comprueba sus criterios con pruebas y una revisión adversarial. Ejecuta `npm run sdd:ready:archive -- --change <nombre> --run-local` antes de archivar, sincroniza las specs según corresponda y cierra el issue después del PR, CI y merge. [AGENTS.md](../../../AGENTS.md) · [Índice de ingeniería](../../engineering/README.md)

## 9. Problemas comunes

| Síntoma | Qué revisar |
| --- | --- |
| Wrangler no encuentra los archivos web o las tablas | Genera `product/app/dist/` con `npm run export:web:local` y arranca con `npm run dev:app` desde `product/server`. Este script aplica las migraciones a la misma D1 local que usa el Worker. |
| La exportación publicable falla por configuración | Comprueba que `EXPO_PUBLIC_API_URL` y `EXPO_PUBLIC_FIREBASE_API_KEY` estén disponibles en el proceso de exportación. Vuelve a exportar tras corregirlas. |
| Android abre sin conectarse al Worker | Comprueba que el emulador o teléfono alcanza la dirección configurada. El loopback del teléfono apunta al propio teléfono. |
| Falla el vínculo tras validar la contraseña | Comprueba que cliente y Worker usan el mismo proyecto de Firebase y que la cuenta está autorizada. Si aparece `device_revoked`, revisa el estado del dispositivo y de la cuenta antes de volver a vincular. |
| La web impide vincular o indica que ya hay otra pestaña | Comprueba que el navegador permite IndexedDB y el service worker y que solo hay una pestaña activa. Si se olvidó la frase, consulta el ADR antes de borrar datos locales. El borrado pierde las operaciones aún sin sincronizar. |
| Edge no arranca en un recorrido | Comprueba la resolución de Playwright, la ruta de Edge y que `product/app` tenga sus dependencias instaladas. |
| La landing abre, pero faltan modelos o publicaciones | Sírvela por HTTP desde `landing/` y verifica que estén los recursos locales que indica su README. |
| El respaldo está incompleto o falla la retención | Revisa el manifiesto y el marcador de retención con el procedimiento de la guía 06 antes de iniciar una restauración. |

[Configuración de Wrangler](../../../product/server/wrangler.app.jsonc) · [Validación web](../../../product/app/scripts/check-web-export-env.mjs) · [Identidad y almacenamiento en el ADR](../08-architecture-decision.md#5-diseño-elegido) · [Recorrido en Edge](../../../product/app/scripts/test-order-detail.mjs) · [README de la landing](../../../landing/README.md) · [Guía de respaldo](<../guia/06 RESPALDO Y RESTAURACION.md>)
