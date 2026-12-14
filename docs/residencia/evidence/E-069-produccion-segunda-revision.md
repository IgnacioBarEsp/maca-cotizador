# E-069: producción tras la segunda revisión (#65)

Rama `nube/65-deploy-prod`, change [prepare-production-deployment](../../../openspec/changes/prepare-production-deployment/proposal.md). Fecha: 11 de diciembre de 2026. Solo datos inventados; ningún despliegue.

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
