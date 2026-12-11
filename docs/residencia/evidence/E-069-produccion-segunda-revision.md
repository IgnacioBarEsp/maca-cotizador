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
