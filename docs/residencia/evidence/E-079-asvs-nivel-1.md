# E-079 — OWASP ASVS 5.0 nivel 1, revisión por control

Evidencia documental del [issue #232](https://github.com/IgnacioBarEsp/maca-cotizador/issues/232), 14 de diciembre de 2026, sobre `main` en `2178335` (incluye el PR [#311](https://github.com/IgnacioBarEsp/maca-cotizador/pull/311), cambio de contraseña). Revisión de código y configuración del repositorio, sin tocar producción ni QA. Fuente: OWASP ASVS 5.0.0 (JSON oficial del estándar), 70 requisitos de nivel 1. Contexto previo: [E-012](E-012-product-base-and-catalog.md) (modelo de amenazas y auditoría de dependencias), [E-054](E-054-security-hardening.md) (endurecimiento X-02), [E-076](E-076-cuentas-roles-p21-p22.md) (cuentas y roles) y los PR [#299](https://github.com/IgnacioBarEsp/maca-cotizador/pull/299), [#300](https://github.com/IgnacioBarEsp/maca-cotizador/pull/300), [#301](https://github.com/IgnacioBarEsp/maca-cotizador/pull/301) y [#319](https://github.com/IgnacioBarEsp/maca-cotizador/pull/319).

Estados: **cumple**, **parcial**, **no cumple**, **no aplica** y **no verificado**. «No verificado» nunca cuenta como cumple. Las rutas son relativas a `product/` salvo las de `landing/` y `docs/`.

## Alcance

| Pieza | Qué se revisó |
|---|---|
| Worker | `server/src/*.ts`, `server/wrangler.app.jsonc` y los nombres de las pruebas en `server/test/`. |
| App | `app/src/` (sesión, identidad Firebase, almacenamiento, catálogo XLSX, contacto), `app/app.json`, `app/app.config.js`, `app/public/_headers`. |
| Landing | `landing/_headers`, `landing/functions/`, scripts con `innerHTML` y `landing/qa-paquete.mjs`. |
| Dependencia leída fuera del repo | `saxen` 11.2.0, el lector XML que usa `read-excel-file` 9.3.25, revisado en su paquete de npm. |

### Capítulos

El encargo pedía V1–V4, V6–V8, V11–V14 y V16. Al cruzarlo con el JSON del estándar:

- **V16** no tiene requisitos de nivel 1; queda una nota sobre los registros del Worker.
- **V13** solo tiene V13.4.1 en nivel 1.
- **V5** (archivos), **V9** (tokens autocontenidos) y **V15** (código seguro) sí tienen requisitos de nivel 1 que aplican: imágenes y XLSX, el token de Firebase y las dependencias. Se añaden.
- **V10** no aplica: sus requisitos de nivel 1 son del servidor de autorización, y ese papel lo hace Firebase, no MACA.
- **V17** (WebRTC) no tiene requisitos de nivel 1.

## Resultado

| Estado | Controles |
|---|---|
| Cumple | 48 |
| Parcial | 7 |
| No cumple | 1 |
| No aplica | 11 |
| No verificado | 3 |
| **Total** | **70** |

Huecos: 0 Blocker, 2 Major (M1 corregido en el PR [#326](https://github.com/IgnacioBarEsp/maca-cotizador/pull/326); M2 riesgo aceptado), 7 Minor. Detalle en [Huecos](#huecos).

Actualización del 14 de diciembre de 2026 (NUBE-232B): 6.2.1 y 6.2.4 pasan de no cumple a parcial con el PR #326 (rama `nube/clave-fuerte`, aún sin merge). El resto sigue sobre `main` en `2178335`.

## V1 — Codificación y saneamiento

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 1.2.1 Codificación de salida según contexto | cumple | `server/src/http.ts:3-6`; React escapa el texto; `landing/luz-de-tarde.js:217` y siguientes | El Worker solo responde JSON con `JSON.stringify`. Los `innerHTML` de la landing interpolan constantes del código o números calculados, nunca datos recibidos. |
| 1.2.2 URL dinámicas con datos externos | cumple | `app/src/platform/clientContact.ts:5-6`; `app/src/sync/identity.ts:9,21` | El teléfono se valida con `completePhone` antes de armar `wa.me` o `tel:`. |
| 1.2.3 JavaScript o JSON dinámico | cumple | `server/src/http.ts:3-6` | Todo JSON sale de `JSON.stringify`; no se arma JSON con texto. |
| 1.2.4 Consultas parametrizadas | cumple | `prepare(...).bind(...)` en `server/src/*.ts`; `server/src/backup-format.ts:286,348` | Los fragmentos SQL interpolados (`ADMINS_BUT`, `LIVE_CLIENT_LINK`, nombres de `BACKUP_TABLES`) son constantes. El guion de restauración escapa cadenas con `''` y valida columnas con `IDENTIFIER`. |
| 1.2.5 Inyección de comandos del sistema | no aplica | — | El Worker no invoca comandos del sistema. |
| 1.3.1 HTML de editores enriquecidos | no aplica | — | No hay editores de HTML. |
| 1.3.2 Sin `eval` ni ejecución dinámica | cumple | Búsqueda sin resultados de `eval(`, `new Function` y `dangerouslySetInnerHTML` en `app/`, `server/` y `shared/` | `'wasm-unsafe-eval'` en la CSP de la landing es solo para el decodificador Draco del visor 3D. |
| 1.5.1 Lector XML restrictivo | cumple | `app/src/catalog/xlsx.ts`; `saxen` 11.2.0 `dist/index.js` | `saxen` solo traduce un mapa fijo de entidades y no resuelve DOCTYPE ni entidades externas. |

## V2 — Validación y lógica de negocio

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 2.1.1 Reglas de validación documentadas | cumple | `docs/residencia/10-data-model.md`; `openspec/specs/product-foundation/spec.md` | Diccionario de datos con tipos, longitudes y estados. |
| 2.2.1 Validación con valores esperados | cumple | `server/src/index.ts:59-87`; `server/src/sync.ts:541-565` | Protocolo, época, tamaño de lote, `opId`, cursor y cada parche contra el diccionario compartido. |
| 2.2.2 Validación en una capa de confianza | cumple | `server/src/sync.ts:541-565` | El Worker repite la validación del diccionario; la de la app solo ayuda a la usuaria. |
| 2.3.1 Pasos del flujo en orden | cumple | `server/src/sync.ts:245,442,471,664` | `transitionAllowed` y `bad_state_transition`: una cotización no salta de estado ni vuelve a borrador. |

## V3 — Seguridad del frontend web

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 3.2.1 Evitar render en contexto incorrecto | cumple | `server/src/http.ts:6`; `server/src/images.ts:7,41,68-69` | JSON con su tipo; imágenes solo JPEG, PNG o WebP con firma comprobada y `nosniff`. |
| 3.2.2 Texto mostrado como texto | cumple | React Native y React DOM | El texto se pinta como nodos de texto. |
| 3.3.1 Cookies con `Secure` | no aplica | — | No se usan cookies: la sesión va en el encabezado `Authorization`. |
| 3.4.1 HSTS en todas las respuestas | parcial | `app/public/_headers`; `landing/_headers`; `landing/functions/assets/sonidos/[[ruta]].js` | Archivos estáticos de la app y landing: HSTS de un año con subdominios. Las respuestas que genera el Worker (`/api/*` y `/health`) no lo llevan, porque Cloudflare no aplica `_headers` al código del Worker. Hueco m1. |
| 3.4.2 CORS con origen fijo | cumple | Búsqueda sin resultados de `access-control` en `server/src/` | El Worker nunca envía `Access-Control-Allow-Origin`; la app web es del mismo origen. |
| 3.5.1 Sin preflight: validar `Origin` | no aplica | — | Las rutas con sesión exigen `Authorization`, que obliga a preflight. |
| 3.5.2 Con preflight: nada sensible sin él | cumple | `server/src/index.ts:43-56`; `server/src/auth.ts:36-57` | Sin manejo de `OPTIONS`, el preflight falla. Las tres rutas sin sesión (`link`, `accounts/request`, `account/delete`) piden un token de Firebase reciente en el cuerpo, que un sitio ajeno no tiene. |
| 3.5.3 Métodos adecuados | cumple | `server/src/index.ts:26-101` | Los cambios van por POST o PUT; GET solo lee. |

## V4 — API y servicios web

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 4.1.1 `Content-Type` correcto con charset | cumple | `server/src/http.ts:6`; `server/src/images.ts:68` | JSON con `charset=utf-8`; los 404 de texto usan el `text/plain;charset=UTF-8` del runtime. |
| 4.4.1 WebSocket sobre TLS | no aplica | — | No hay WebSocket. |

## V5 — Manejo de archivos

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 5.2.1 Tamaño máximo | cumple | `server/src/images.ts:5`; `server/src/http.ts:39,44`; `app/src/catalog/xlsx.ts:11-13` | Imágenes 400 KB; JSON 64 KB y 4 MB; XLSX 8 MB descomprimido, 256 entradas y 5000 filas. |
| 5.2.2 Contenido acorde a la extensión | cumple | `server/src/images.ts:7,41`; `app/src/catalog/xlsx.ts:38` | Firma de bytes para imágenes; XLSX exige ZIP y avisa del formato OLE antiguo. |
| 5.3.1 Archivos subidos no se ejecutan | cumple | `server/src/images.ts` | Las imágenes viven en KV y se devuelven como datos. |
| 5.3.2 Rutas generadas internamente | cumple | `server/src/images.ts:6` | La llave es un hash de 32 caracteres hexadecimales validado con expresión regular. |

## V6 — Autenticación

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 6.1.1 Defensas contra abuso documentadas | parcial | [E-054](E-054-security-hardening.md); `docs/residencia/08-architecture-decision.md` | El límite del Worker está documentado. El límite de intentos de Firebase solo se menciona, sin la configuración que se espera de él. Hueco m4. |
| 6.2.1 Contraseña de al menos 8 | parcial | PR #326: `shared/src/domain/password-rule.ts:5,21`; `app/src/ui/DeviceScreen.tsx:165`; `app/src/ui/passwordForm.ts:12` | La app pide 8 al crear cuenta y al cambiarla; una cuenta con 6 sigue entrando. Firebase acepta 6 por su API hasta subir su política en la consola, que no está en el repositorio. M1 corregido en la app; queda m6. |
| 6.2.2 La usuaria puede cambiar su contraseña | cumple | `app/src/ui/ChangePasswordScreen.tsx`; `app/src/shell/useSession.ts:1025-1041`; `app/src/sync/identity.ts:37-60` | «Cuenta › Cambiar contraseña», desde el PR #311. |
| 6.2.3 El cambio pide la actual y la nueva | cumple | `app/src/ui/ChangePasswordScreen.tsx:112-116`; `app/src/sync/identity.ts:37-60` | Firebase vuelve a validar la actual antes de cambiarla y se comprueba que el token sea de la misma cuenta (`useSession.ts:1033-1035`). |
| 6.2.4 Contra las 3000 contraseñas más comunes | parcial | PR #326: `shared/src/domain/common-passwords.ts`; `shared/src/domain/password-rule.ts:13,21` | Lista local de 1000 de 8 o más (las de menos ya las frena el largo): 73 escritas para MACA y las primeras de SecLists `10k-most-common` (MIT). Sin distinguir mayúsculas ni la forma de los acentos. Al crear cuenta y al cambiarla. El control pide al menos 3000 que cumplan la política (8 o más); son 1000. M1 corregido en la app; queda m7. |
| 6.2.5 Sin reglas de composición | cumple | `shared/src/domain/password-rule.ts:21-24` | Solo se pide largo y que no sea común. |
| 6.2.6 Campos enmascarados | cumple | `app/src/ui/DeviceScreen.tsx:250,265,267,322,377,501`; `app/src/ui/ChangePasswordScreen.tsx:112-116`; `app/src/ui/kit.tsx:467-472` | `secureTextEntry` en todos; en «Cambiar contraseña» cada campo tiene su botón «Mostrar» / «Ocultar» para verla un momento. |
| 6.2.7 Pegar y gestores de contraseñas | cumple | `app/src/ui/DeviceScreen.tsx`; `app/src/ui/ChangePasswordScreen.tsx:112-116` | No se bloquea pegar; el cambio declara `current-password` y `new-password` para los gestores. |
| 6.2.8 Contraseña tal como se escribe | cumple | `app/src/shell/useSession.ts:119,124` | Se recorta el correo, no la contraseña. |
| 6.3.1 Contra fuerza bruta y relleno de credenciales | no verificado | `app/src/sync/identity.ts:65,181,190` | La app traduce el bloqueo de Firebase (`TOO_MANY_ATTEMPTS_TRY_LATER`), pero el umbral vive en Firebase y no se pudo ver. El Worker limita por IP y por cuenta. Hueco m4. |
| 6.3.2 Sin cuentas por defecto | cumple | `server/src/accounts.ts`; migraciones | Las cuentas nacen de una solicitud que aprueba una administradora. |
| 6.4.1 Contraseñas iniciales generadas | no aplica | — | Cada persona elige la suya al registrarse. |
| 6.4.2 Sin pistas ni preguntas secretas | cumple | `app/src/ui/DeviceScreen.tsx` | No existen. |

## V7 — Sesiones

La sesión del Worker es una credencial de dispositivo: 32 bytes aleatorios, de los que el servidor guarda solo el hash.

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 7.2.1 Verificación en el servidor | cumple | `server/src/auth.ts:188-212` | |
| 7.2.2 Tokens dinámicos | cumple | `server/src/auth.ts:127,232-235` | No se usan secretos fijos ni llaves de API como sesión. |
| 7.2.3 Tokens de referencia únicos y aleatorios | cumple | `server/src/auth.ts:232-235` | `crypto.getRandomValues`, 256 bits; comparación en tiempo constante (`auth.ts:200`). |
| 7.2.4 Token nuevo al autenticarse | cumple | `server/src/auth.ts:131,147` | Volver a vincular rota la credencial y la anterior deja de servir. |
| 7.4.1 Cerrar sesión invalida la sesión | parcial | `app/src/shell/useSession.ts:955-992`; `server/src/auth.ts:205,215-230` | Cerrar sesión borra la credencial del teléfono, pero no la revoca en el servidor: sigue válida hasta los 30 días o hasta que alguien la revoque. Hueco m2. |
| 7.4.2 Cuenta desactivada cierra todas las sesiones | cumple | `server/src/auth.ts:203`; `server/src/accounts.ts:132-215` | Quitar o borrar una cuenta la saca de la lista permitida y cada dispositivo recibe `device_revoked` en su siguiente llamada. |

## V8 — Autorización

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 8.1.1 Reglas documentadas | cumple | `openspec/specs/product-foundation/spec.md:260`; [E-076](E-076-cuentas-roles-p21-p22.md) | Roles administradora y colaboradora, permisos de catálogo y pedidos. |
| 8.2.1 Funciones solo con permiso explícito | cumple | `server/src/accounts.ts:101,133`; `server/src/sync.ts:546` | `requireAdmin` y `can(device, permissionFor(...))`. |
| 8.2.2 Datos solo con permiso explícito | cumple | `server/src/sync.ts:241,477`; `server/src/auth.ts:222` | Una sola florería: todas leen los datos de la tienda por diseño y la especificación solo limita escrituras. `createdBy` debe ser la cuenta que escribe. Una colaboradora solo revoca sus dispositivos. Las imágenes se leen con cualquier sesión válida. |
| 8.3.1 Autorización en el servidor | cumple | `server/src/sync.ts:546`; `server/src/accounts.ts:101,133` | La app oculta botones, pero decide el Worker. |

## V9 — Tokens autocontenidos

El token de identidad de Firebase (JWT) se verifica al vincular, al pedir acceso, al borrar la cuenta y al revocar.

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 9.1.1 Firma verificada antes de usarlo | cumple | `server/src/auth.ts:36-57` | `jwtVerify` de `jose`. |
| 9.1.2 Algoritmos en lista permitida | cumple | `server/src/auth.ts:40` | Solo `RS256`; `none` queda fuera. |
| 9.1.3 Llaves de una fuente fija | cumple | `server/src/auth.ts:7-8` | JWKS fijo de Google; emisor y audiencia fijos al proyecto (`auth.ts:41`). |
| 9.2.1 Vigencia del token | cumple | `server/src/auth.ts:10,36-57` | `jose` comprueba `exp` y `nbf`, con 60 s de margen; además pide `auth_time` de menos de 5 minutos. |

## V10 — OAuth y OIDC

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 10.4.1 a 10.4.5 | no aplica | — | Requisitos del servidor de autorización; ese papel es de Firebase. |

Los cinco cuentan como «no aplica» en el resultado.

## V11 — Criptografía

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 11.3.1 Sin ECB ni PKCS#1 v1.5 | cumple | `server/src/backup-format.ts:79,168`; `app/src/storage/web-crypto.ts:45,57` | RSA-OAEP con SHA-256 y AES-GCM. |
| 11.3.2 Solo cifrados aprobados | cumple | `app/src/storage/web-crypto.ts:45`; `server/src/backup-format.ts:168` | AES-GCM 256. En el teléfono, SQLCipher usa AES-256-CBC con HMAC según [E-012](E-012-product-base-and-catalog.md); no se comparó con el apéndice de criptografía del estándar. |
| 11.4.1 Funciones hash aprobadas | cumple | `app/src/storage/web-crypto.ts:11-12,43`; `server/src/auth.ts` | SHA-256; PBKDF2-HMAC-SHA256 con 600 000 iteraciones. |

## V12 — Comunicación segura

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 12.1.1 Solo TLS 1.2 y 1.3 | no verificado | — | La versión mínima de TLS es un ajuste de la cuenta de Cloudflare y no está en el repositorio. |
| 12.2.1 TLS en toda conexión | cumple | `app/src/shell/useSession.ts:46-60`; `landing/_headers` | La app solo acepta `https://` (salvo localhost en desarrollo); la web usa su mismo origen; la landing pide `upgrade-insecure-requests`. |
| 12.2.2 Certificados de confianza pública | no verificado | — | Los emite Cloudflare; no se comprobaron en vivo. |

## V13 — Configuración

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 13.4.1 Sin metadatos de control de versiones | cumple | `landing/qa-paquete.mjs:55-71`; [E-054](E-054-security-hardening.md) | La landing publica un paquete revisado sin `.git`. La app web sale de `expo export`. |

## V14 — Protección de datos

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 14.2.1 Datos sensibles fuera de la URL | cumple | `app/src/sync/identity.ts:9,21,43,81` | Contraseñas y tokens van en el cuerpo o en `Authorization`. La llave web de Firebase va en la URL por diseño de Google; es pública y no da acceso. |
| 14.3.1 Limpiar datos al cerrar sesión | parcial | `app/src/shell/useSession.ts:955-992`; `app/src/shell/accountLink.ts:516-530` | La credencial se borra. El trabajo no enviado se guarda cifrado en el teléfono para no perderlo (D-054), así que no todo se limpia. Hueco m5. |

## V15 — Código seguro y arquitectura

| Control | Estado | Evidencia | Nota |
|---|---|---|---|
| 15.1.1 Plazos de corrección documentados | no cumple | [E-012](E-012-product-base-and-catalog.md) | Hay auditoría de dependencias, pero no plazos según el riesgo: solo «se revisa en #62». Hueco m3. |
| 15.2.1 Componentes dentro de esos plazos | parcial | PR [#319](https://github.com/IgnacioBarEsp/maca-cotizador/pull/319); comentario del #232 | La app queda en 0 críticos y 2 altos (`zod` y `@expo/cli`, de las herramientas de compilación, fuera del paquete web). Sin plazos no se puede medir. Hueco M2. |
| 15.3.1 Solo los campos necesarios | cumple | `server/src/accounts.ts:73-122` | Los correos solo se devuelven a administradoras. |

## V16 — Registro y errores

Sin requisitos de nivel 1. Nota: el Worker registra solo el nombre del error (`server/src/index.ts:110-111`) y no el contenido de la petición; los encabezados de diagnóstico solo salen con `DIAGNOSTICS=1`, y [#300](https://github.com/IgnacioBarEsp/maca-cotizador/pull/300) impide publicarlo encendido.

## Áreas que pidió el encargo

Algunas de estas comprobaciones son de nivel 2 o no están en el ASVS; se dejan como apoyo y no cuentan en el resultado.

| Área | Estado | Evidencia |
|---|---|---|
| Worker: autenticación Firebase | cumple | Ver V9 y V7. |
| Worker: roles (#292) | cumple | Ver V8 y [E-076](E-076-cuentas-roles-p21-p22.md). |
| Worker: límite de tasa | cumple por lectura de código | `server/src/index.ts:41,57,118-126`; `server/wrangler.app.jsonc`: 300 por 60 s, falla cerrado; `server/test/hardening.test.ts`, `server/test/wrangler-app.test.ts`. |
| Worker: CORS | cumple | Ver 3.4.2 y 3.5.2. Si algún día la app web vive en otro origen, hará falta CORS con origen fijo. |
| App: almacenamiento local | cumple | SQLCipher en el teléfono; en web, AES-GCM con llave derivada por PBKDF2 que nunca se guarda (`app/src/storage/web-crypto.ts`); `allowBackup: false`. |
| App: HTTPS forzado | cumple | `app/src/shell/useSession.ts:46-60` ([#300](https://github.com/IgnacioBarEsp/maca-cotizador/pull/300)). |
| App: secretos fuera del paquete | cumple | Solo dos variables `EXPO_PUBLIC_*`: la dirección del API y la llave web de Firebase, que es pública. `app/app.config.js` no lleva secretos. |
| App web: CSP | cumple | `app/public/_headers`: `default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`. |
| Landing: CSP | cumple | `landing/_headers`: scripts con hash SHA-256, sin CDN ([E-054](E-054-security-hardening.md)). |
| Landing: HSTS | cumple | `landing/_headers`; la función de audio lo pone ella misma. |
| Landing: Permissions-Policy | cumple | `landing/_headers` y `app/public/_headers` ([#301](https://github.com/IgnacioBarEsp/maca-cotizador/pull/301)). |

## Huecos

| Id | Clase | Controles | Hueco | Corrección sugerida |
|---|---|---|---|---|
| M1 | Major, **corregido** | 6.2.1, 6.2.4 | Contraseña mínima de 6 (registro y cambio) y sin lista de contraseñas comunes. | Corregido en el PR [#326](https://github.com/IgnacioBarEsp/maca-cotizador/pull/326) (NUBE-232B): 8 o más y sin las comunes al crear cuenta y al cambiarla. La política de Firebase queda como m6 y el largo de la lista como m7. |
| M2 | Major, **riesgo aceptado** | 15.2.1 | 2 hallazgos altos en dependencias de compilación de la app; el criterio del #232 pide 0 altos abiertos. | Riesgo aceptado por Orquestador el 14 de diciembre de 2026: corregirlo exige cambiar Expo de versión mayor. Están en herramientas de compilación, fuera del paquete web. Se revisa al subir Expo; el plazo queda con m3. |
| m1 | Minor | 3.4.1 | `/api/*` y `/health` sin HSTS ni `nosniff`. | Añadir los encabezados en `json()` y en las respuestas de texto del Worker. |
| m2 | Minor | 7.4.1 | Cerrar sesión no revoca la credencial en el servidor. | Llamar a la revocación del propio dispositivo antes de borrar la credencial local. |
| m3 | Minor | 15.1.1 | Sin plazos de corrección por riesgo. | Escribirlos en E-012 o en la guía de seguridad. |
| m4 | Minor | 6.1.1, 6.3.1 | El límite de intentos de Firebase no está documentado ni comprobado. | Anotar qué ofrece Firebase y revisar su consola. |
| m5 | Minor | 14.3.1 | El trabajo no enviado queda cifrado en el teléfono al cerrar sesión. | Riesgo aceptado por D-054; dejarlo escrito como tal. |
| m6 | Minor | 6.2.1 | La política de contraseñas de Firebase no está comprobada: su API puede aceptar 6 sin pasar por la app. | En la consola de Firebase, subir el mínimo a 8 y exigirlo solo al crear o cambiar, para que las cuentas con 6 sigan entrando. Gate manual del PC. |
| m7 | Minor | 6.2.4 | La lista de comunes tiene 1000 de 8 o más; el control pide al menos 3000 que cumplan la política. | Completarla con las de 8 o más de una lista pública más larga (SecLists, MIT), local y sin red. |

Sin Blockers.

## Lo que no se pudo verificar

- Encabezados en vivo de la app, la API y la landing: no se usó ninguna dirección de QA ni de producción.
- Consola de Firebase: política de contraseñas, límite de intentos y protección contra enumeración de correos.
- Ajustes de TLS y certificados de Cloudflare.
- El APK nativo (ajustes de red, `allowBackup` ya compilado).
- Una revisión de seguridad completa del PR #311: solo se miró lo que toca a 6.2.2, 6.2.3, 6.2.6 y 6.2.7.
- Los resultados de las pruebas del Worker: se citan por nombre y por [E-054](E-054-security-hardening.md); en esta revisión no se ejecutaron.
