# E-069: producción tras la segunda revisión (#65)

Rama `nube/65-deploy-prod`, change [prepare-production-deployment](../../../openspec/changes/archive/2026-12-22-prepare-production-deployment/proposal.md). Fecha: 11 de diciembre de 2026. Solo datos inventados; ningún despliegue.

## Revisión
Segunda revisión del Orquestador sobre `17af3da`: 0 Blocker, 5 Major, 9 Minor.

| Hallazgo | Arreglo |
|---|---|
| Major: baja a medias revive dispositivos | Revocar y quitar en una operación; revisar ambas cosas; alta bloqueada si hay dispositivos activos |
| Major: separación de QA laxa | Referencias obligatorias, normalización y huella SHA-256 del certificado |
| Major: `yes \| sdkmanager` con pipefail | `{ yes \|\| true; } \| sdkmanager` conserva el resultado de sdkmanager |
| Major: texto libre en el aviso | Mensajes fijos con identificador y fecha validados; filtro en el flujo |
| Major: primera etiqueta | Versión 0.6.0 |
| Minor: token del vigilante | `PROD_CLOUDFLARE_API_TOKEN_LECTURA_KV`, solo lectura de KV |
| Minor: exportación | Revisada antes de migrar D1 |
| Minor: issue de aviso | Búsqueda en todas las páginas |
| Minor: compuerta | `UPDATE` con espacios en el punto y `ON CONFLICT DO UPDATE` |
| Minor: etiqueta existente | Se comprueba a qué commit apunta |

Los otros cuatro Minor no se tocaron en esta ronda.

## Pruebas
- Antes del arreglo (código de `17af3da` y `6f71c69` con las pruebas nuevas): 34 pruebas, 5 pasan y **29 fallan**.
- Después: servidor `tsc` sin errores, Vitest 155 de 155 y `node --test` 90 de 90 (incluye D1 local y `keytool` con almacenes inventados). App: `tsc` sin errores, Vitest 675 de 675, `node --test` 14 de 14.
- Flujos: YAML parseado y `bash -n` en cada paso de `run`. `actionlint` y `shellcheck`: **SKIP** (no se pudieron instalar).
- `npm run openspec:validate`: 19 de 19.

## Pendiente
Revisión del Orquestador sobre la rama completa, primer despliegue, ensayo de reversa y la comprobación de la llave de Firebase en «MACA pruebas».

## Tercera revisión
Revisión del Orquestador sobre `f02d288`: 0 Blocker, 4 Major, 10 Minor.

| Hallazgo | Arreglo |
|---|---|
| Major: llave de Firebase | `revisar-firebase`: distinta de QA y del proyecto del Worker (`PROD_FIREBASE_PROJECT_ID`), en el despliegue y en el APK |
| Major: lugar de cada huella | Despliegue: entorno `qa`. APK: URL y llave de los secretos del repositorio (como `release-apk.yml` compila), certificado del entorno `qa` |
| Major: subdominio | `revisar-subdominio` antes de revisar y aplicar migraciones |
| Major: huellas en local | Guía 07, sección 2.3 |
| Minor: marca del issue | `<!-- maca-aviso-respaldo-produccion -->`; búsqueda por la marca |
| Minor: prueba del aviso | `probar_aviso` abre y cierra un issue de prueba sin leer producción |
| Minor: contraste | Banda #BF4926: 5.0:1 (antes 4.02:1) |
| Minor: «verificado» sin evidencia | Cinco evidencias pasan a pendiente; la PR ya no dice «verificados» |

Los otros seis Minor quedan como límites conocidos (design.md).

Pruebas de la tercera revisión: con el código de `f02d288`, 14 pruebas nuevas, **14 fallan**. Después pasan todas (resultados de la suite abajo).

Resultados después del arreglo (copia local, datos ficticios):

| Comprobación | Resultado |
| --- | --- |
| Pruebas nuevas de la tercera revisión | 14 de 14 pasan (antes 14 de 14 fallaban) |
| Servidor: tsc, vitest | PASS, 155 de 155 |
| Servidor: node --test | PASS, 102 de 102 |
| App: tsc, vitest | PASS, 675 de 675 |
| App: node --test | PASS, 16 de 16 |
| YAML de los 3 flujos y `bash -n` de sus 25 pasos `run` | PASS |
| `npm run openspec:validate` | PASS, 19 de 19 |
| actionlint, shellcheck | SKIP: no instalados en la copia |
| `sdd:ready:propose -- --issue 65` | SKIP: no se pudo leer el issue remoto |
| Llamadas reales a Firebase y Cloudflare | SKIP: solo con respuestas simuladas; se prueban en el primer despliegue |

## Ronda del piloto (14 de diciembre)
Rama `nube/produccion-piloto` desde `main` en `66ec825`, con `nube/65-deploy-prod` (`ae3b1d4`) y `nube/234-produccion` (`b1f18d2`) fusionadas. Un conflicto: el script `test` de `product/app/package.json` (se conservan las pruebas de los dos lados).

| Hallazgo | Arreglo |
|---|---|
| Repositorio público (D-060): `release-apk.yml` y `apk-produccion.yml` exigían un repositorio privado y se negaban a compilar | Ya no lo exigen; con el repositorio público la Release sale en borrador (solo la ve quien escribe en el repositorio) y el resumen lo dice |
| Migración nueva en main, `0004_record_received.sql` | `revisar-migraciones` sobre 0001 a 0004: ninguna marcada como destructiva |
| Guía 07 escrita para un repositorio privado | 0.6, 2.3, 2.4, 3.2, 4.4 y 9 al día; nueva sección 10, ruta corta del piloto |
| Revisión independiente (subagente): el APK sin firmar queda como artefacto, y en un repositorio público lo baja cualquiera con sesión | El job de firma lo borra al terminar, aunque la firma falle (`actions: write`, `if: always()`). Ventana: los minutos de la firma; si ese job no arranca, caduca en 1 día |
| Misma revisión: `residency:state:check` falla por la tabla del ícono (protocolo 08) y readiness no lo decía | Readiness lo dice; tarea 3.7 abierta para el Orquestador (necesita el protocolo de diseño) |
| Misma revisión, menores: prueba del resumen débil; «pre-release privada» en README y ACTIVAR; «lunes 15»; «14 secretos»; sin pasos para el almacén de firma de producción; orden de vincular teléfonos; etiqueta v0.6.0 dispara la vista previa | Corregidos en la guía, README, ACTIVAR y la prueba |
| Re-revisión independiente de `adbc954`: OK, 0 Blocker, 0 Major, 4 Minor | 3 corregidos: «Re-run failed jobs» ya no sirve tras borrar el artefacto (dicho en guía 2.4 y ACTIVAR), el mensaje cuenta lo borrado, la prueba busca el nombre en el `upload-artifact`. El cuarto (borrar en un job aparte) queda en design.md como mejora posible |

Pruebas (copia local, datos ficticios):

| Comprobación | Resultado |
| --- | --- |
| `produccion-publico.test.mjs` con los flujos de `ae3b1d4` | 6 de 8 fallan |
| `produccion-publico.test.mjs` con los flujos de `b00ac5e` (sin borrar el artefacto) | 2 de 10 fallan |
| `produccion-publico.test.mjs` después | 10 de 10 pasan |
| Servidor: tsc y Vitest | PASS, 210 de 210 |
| Servidor: node --test | PASS, 112 de 112 |
| App: tsc y Vitest | PASS, 978 de 978 |
| App: node --test | PASS, 22 de 22 |
| Shared: Vitest | PASS, 156 de 156 |
| YAML de los 9 flujos y `bash -n` de sus 69 pasos `run` | PASS |
| `npm run openspec:validate` | PASS, 21 de 21 |
| `npm run debt:check` | PASS |
| Enlaces relativos de los `.md` que cambian | PASS, 0 rotos |
| `actionlint`, `shellcheck` | SKIP (no instalados) |
| `sdd:ready:propose -- --issue 65` | FAIL: el gate consulta el issue por GraphQL, que esta copia no puede usar; correrlo en la PC |
| `residency:state:check` | PASS en la PC tras la tabla «Revisión visual» de abajo (13 de diciembre) |
| Pruebas con D1 local | WARN: Wrangler intentó contactar `workers.cloudflare.com` y el proxy lo negó; pasan igual |

Sin despliegue, sin secretos ni recursos creados, sin PR.

## Ícono de «MACA pruebas» (PC, 13 de diciembre)

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | [P-20](../ux/11-galeria.md#pantallas) variante A, la de nube: fondo oscuro con banda «PRUEBAS». Ronda 1 con tres variantes en una pantalla de inicio de 360 × 800, a 64 px, con fondo oscuro y claro; la crítica externa (subagente Haiku) eligió A. |
| Huecos y distancia | El ícono ocupa la misma cuadrícula del lanzador; la banda va abajo y deja libre el logo. |
| Alcance de los patrones | Solo el ícono de la variante de pruebas (`assets/qa`); producción no cambia. |
| Símbolos | El tono oscuro de todo el ícono dice «otra app». Se descartaron la cinta diagonal («prohibido») y el gris (app desactivada). |
| Familia | Mismo logo dorado y la misma tipografía de MACA; el naranja de la banda es el del aviso de la casa. |

Regla que se rompe: ninguna. Minor: «PRUEBAS» apenas se lee a 64 px; el nombre del lanzador, «MACA pruebas», lo completa.

## Revisión final de Codex (Orquestador, 14 de diciembre)

| Hallazgo | Arreglo |
|---|---|
| Major: el APK sin firmar se puede bajar de Actions con el repositorio público | Viaja cifrado (CMS, AES-256) para el certificado de firma del entorno; solo el job de firma lo descifra. Ningún artefacto sube un `.apk`. Se borran APK cifrado y certificado al terminar |
| Major: el APK de QA sale en verde aunque falte su almacén de firma | `release-apk.yml`: falta de configuración o de un secreto `ANDROID_*` es error que lo nombra; ya no hay SKIP ni salidas `ready` |
| Major: la base de producción se migra antes de comprobar el respaldo | `produccion.mjs respaldo-antes-de-migrar` en `deploy-produccion.yml` antes de `revisar-migraciones` y de aplicar: con pendientes exige `ok` de menos de 26 h; primer despliegue solo con la base sin migraciones |

Pruebas (copia local, almacenes y datos inventados):

| Comprobación | Resultado |
| --- | --- |
| `produccion-codex.test.mjs` con flujos y script de `d53ea93` | 9 de 9 fallan |
| `produccion-codex.test.mjs` después | 17 de 17 pasan (cifrado y descifrado reales con `keytool` y `openssl`) |
| Servidor: tsc y Vitest | PASS, 210 de 210 |
| Servidor: node --test | PASS, 129 de 129 |

Revisión independiente de `80b6738` (subagente, contexto limpio): OK, 0 Blocker, 0 Major, 6 Minor. Probó el cifrado con almacenes de keytool (RSA y EC), almacenes antiguos (`-legacy`) y contraseñas con espacios y `$`. Corregidos: el error de cifrado ahora sí se imprime; el mensaje del despliegue ya no supone la causa; la guía explica cómo salir de un primer despliegue a medias y pide un titular neutro en el certificado (se puede bajar durante la corrida); ACTIVAR dice qué jobs leen el almacén; design.md ordenado; la prueba toma las migraciones del repositorio. Quedan como límites conocidos en design.md: un almacén con varias llaves falla cerrado, CMS sin integridad, borrado solo desde el job de firma.

## Revisión de Codex CX-65R4 sobre `caab3a3` (Orquestador, 14 de diciembre)

La rama `nube/produccion-piloto` se adelantó a `4492f123` (rama de #65 con `main` ya fusionado) antes de arreglar.

| Hallazgo | Arreglo |
|---|---|
| Major: el primer despliegue acepta una D1 con todas las migraciones aplicadas («sin pendientes» devolvía 0 antes de evaluar la excepción), y con todas pendientes el historial no demuestra que la base esté vacía | `respaldo-antes-de-migrar --primer-despliegue si` se evalúa antes de «sin pendientes»: exige todas las migraciones del repositorio pendientes y el esquema real vacío (`sqlite_master` sin tablas, vistas, índices ni disparadores propios; D1 debe responder `success: true`). Si no, falla sin migrar. Imprime solo el número de objetos |
| Minor: el redondeo a minutos acepta copias de 26 h exactas y 26 h 59 s | `backupAlert` compara milisegundos con límite exclusivo: 26 h exactas ya es vieja. Vale también para el vigilante de 48 h: `produccion.test.mjs` decía que 48 h exactas no avisaba; ahora avisa, y el mensaje dice «de 48 h o más» |
| Minor: el cron puede copiar páginas a ambos lados de una migración y marcar la copia `ok` | El Workflow guarda al empezar la cuenta y la última fila de `d1_migrations` y las compara al final; si cambiaron, la copia queda sin manifiesto y en `error` (guía 06) |
| Minor: si falla la compilación, la firma se omite y tampoco corre la limpieza de artefactos | Job aparte `limpiar-artefactos` en `release-apk.yml` y `apk-produccion.yml`: espera a todos los jobs, `if: always()`, solo `actions: write`, sin entorno, código ni secretos. El job de firma pierde `actions: write` |

Revisión independiente de `aff6cf74` (subagente, contexto limpio): OK, 0 Blocker, 0 Major. Corregidos sus 4 Minor: el mensaje ya dice «objeto(s) del esquema», se exige `success: true`, el comentario del flujo de despliegue y esta evidencia. Su pregunta (tras una restauración, `respaldo/estado` describe la base anterior) queda en la guía 07, 6.3: lanzar el respaldo a mano antes del siguiente despliegue con migraciones. La guía 07, 6.3, también dice el orden en una cuenta nueva: base vacía, primer despliegue, luego el SQL.

Pruebas (copia local, D1 local y datos inventados):

| Comprobación | Resultado |
| --- | --- |
| `produccion-esquema.test.mjs` con `produccion.mjs` de `4492f123` | 5 de 5 fallan (antes del esquema real) |
| `produccion-esquema.test.mjs` con `aff6cf74` | 4 de 6 fallan |
| `produccion-codex.test.mjs` con `aff6cf74` | 3 de 18 fallan (límite de 26 h y limpieza en los dos flujos) |
| `produccion-publico.test.mjs` con `aff6cf74` | 2 de 10 fallan (limpieza en los dos flujos) |
| `backup.test.ts` con `backup.ts` de `aff6cf74` | 1 de 7 falla (copia que cruza una migración) |
| Las cuatro después | pasan |
| Servidor: tsc y Vitest | PASS, 241 de 241 |
| Servidor: node --test | PASS, 136 de 136 |
| `npm run openspec:validate`, `npm run debt:check` | PASS (21 de 21; deuda 4 de 5, sin deuda nueva) |
| YAML de los flujos, `bash -n` de cada paso de los flujos de APK, enlaces de los `.md` que cambian | PASS, 0 rotos |
| Pruebas con D1 local | WARN: Wrangler intentó contactar `workers.cloudflare.com` y el proxy lo negó; pasan igual |

Revisión independiente de `ebf98c12` (subagente, contexto limpio): OK, 0 Blocker, 0 Major, 2 Minor, 2 Question. Corregidos: la guía 07 dice que un primer despliegue con **todas** las migraciones aplicadas y luego fallido sale igual (base vacía nueva); y que relanzar a mano una copia cuyo id ya usó una instancia en `error` necesita otro id de instancia (4.3; guía 06). Preguntas: `backup.test.ts` imprime «uncaught exception … code had hung» (WARN: ya salía en `4492f123`, viene de la prueba del Workflow con el cron y no falla ninguna prueba); el job de limpieza también corre si la corrida se cancela (guía 0.6, sin probar).

Sin despliegue, sin secretos ni recursos creados, sin PR.

## Cierre del gate de archivo (Orquestador, 14 de diciembre)

Revisión final de la rama completa (tarea 3.3), desde contexto limpio.

| Revisión | Resultado |
|---|---|
| Opus | 1 Blocker (`alta-cuenta` no promovía la fila pendiente de `accounts`) y 1 Major (`baja-cuenta` revocaba y borraba el teléfono, D-054); corregidos en `52eb53d1` (CX-65F) |
| OpenCode kimi-k3, re-revisión | 0 Blocker, 0 Major; su Minor (prueba temporal frágil) quedó corregido con el margen de 2 s de SQLite |
| OpenCode kimi-k3, OC-65R5 (previa) | 0 Blocker, 0 Major |

Pruebas tras fusionar `main` (tarea 2.2):

| Comprobación | Resultado |
|---|---|
| Servidor: Vitest | PASS, 285 de 285 |
| Servidor: `tsc` | PASS, sin errores |
| `node --test scripts/*.test.mjs` | PASS, 126; los únicos fallos locales son las pruebas de certificado y cifrado del APK (necesitan `keytool` y `openssl`): SKIP local, no PASS |
| Pruebas CX-65F de cuentas (`produccion-correcciones.test.mjs`) | PASS: `promueve una solicitud pendiente y permite el alta con un dispositivo conservado`; la baja conserva los dispositivos |
| Pruebas de respaldo antes de migrar (`produccion-esquema.test.mjs`, `produccion-codex.test.mjs`) | PASS: primer despliegue con esquema vacío, respaldo `ok` de menos de 26 h |
| `wrangler rollback`, `/health`, simulacro del flujo, actionlint, shellcheck | SKIP: no se ejecutaron; son la tarea 3.4 (gate manual de Ignacio) |

Reversa: el change no desplegó nada y no trae migraciones de D1. Revertir el PR basta; la reversa operativa (`wrangler rollback`) está en la guía 07 y en el flujo, y no se ha ensayado.
