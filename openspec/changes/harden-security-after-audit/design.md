## Context
Hallazgos m1 a m7 y q1 del informe X-02. El Worker se despliega en `workers.dev` y la landing en `pages.dev`; ninguno tiene zona propia, así que las reglas de WAF del panel no les aplican.

## Goals / Non-Goals
Cerrar m1, m2, m3, m4, m6 y m7 con código y pruebas. No se cambia nada visible, no se despliega, no se fuerza `npm audit` y no se toca quién puede revocar.

## Decisions
1. **Topes por ruta (m4).** `readJson(request, maxBytes)` mira `content-length` y además corta la lectura al pasar el tope, con la misma `readLimited` que usan las imágenes. `link` y `revoke` solo llevan un token: 64 KB. `push` admite 4 MB en lugar del 1 MB sugerido: 20 operaciones con campos JSON de 16 KB y su escape pueden pasar de 1 MB, y un lote legítimo rechazado con 413 se quedaría atascado en el outbox.
2. **Límite de tasa con el binding de Workers (m3).** `RATE_LIMITER`, 300 solicitudes por minuto con llave `ip:` antes de leer D1 y `uid:` después de autenticar. Alternativas: una regla de WAF (no aplica a `workers.dev`) y un contador en D1 o KV (gasta la cuota que se quiere proteger). 300 deja que un dispositivo nuevo baje las fotos del catálogo desde la IP compartida de la tienda. El binding es opcional en el código y, si falla, deja pasar la petición.
3. **Diagnóstico apagado (m7).** Las cabeceras salen solo con `DIAGNOSTICS=1`; las pruebas lo activan.
4. **Visor en `vendor/` (m1, m2).** Copia sin cambios de los paquetes de npm, con los mismos SHA-256 que servía jsDelivr y la versión en la ruta, porque `/vendor/*` tiene caché inmutable. Frente a SRI, quita además la dependencia de un tercero y permite cerrar la CSP.
5. **Hashes en lugar de `'unsafe-inline'` (m1).** Los tres scripts en línea van por `sha256`. El `onload` de `fuentes.css` pasa al primer script en línea, porque un atributo `on…=` necesitaría `'unsafe-hashes'`. `qa-paquete.mjs` recalcula los hashes, así un script editado no llega bloqueado a producción.
6. **Paquete sin archivos internos (m6).** `wrangler pages deploy` 4.145.0 no lee `.assetsignore` (su lista fija solo excluye `_headers`, `functions`, `.git`, `node_modules` y similares). Se excluyen al copiar y `qa-paquete.mjs` falla si alguno viaja.

## Diferido y documentado
- **m3, cuota diaria de imágenes por dispositivo:** un dispositivo autenticado aún puede gastar las escrituras diarias de KV. Requiere un contador persistente; el riesgo se limita a cuentas de la allowlist.
- **m3, riesgo residual:** el límite es aproximado y por ubicación de Cloudflare. Un atacante con varias IP, o una sola a 300 por minuto durante horas, aún puede agotar las 100 000 solicitudes diarias. La app sigue sin conexión y no pierde datos. La documentación consultada de Cloudflare no precisa la disponibilidad del binding en el plan gratuito ni su costo: se comprueba en el primer despliegue.
- **m5, npm audit:** `cross-spawn`, `node-forge`, `ws`, `zod`, `glob`, `minimatch`, `terser`, `css-what` y `css-select` llegan por Expo, Metro y `react-native-svg`, herramientas que corren al compilar. No se actualizan aquí; un `npm audit fix` sin `--force` merece su propio change.
- **q1, para Ignacio:** `revoke` deja que cualquier cuenta de la allowlist revoque cualquier dispositivo, también el de otra persona. Si es intencional, se registra como decisión; si no, se añade `AND uid = ?` o un rol de administración.

## Risks / Trade-offs
- Un script en línea editado sin su hash deja de ejecutarse: lo detecta `qa-paquete.mjs`.
- Los navegadores sin hashes de CSP no ejecutan los scripts en línea; son versiones anteriores a 2016.
- Si la cuenta rechaza el binding de tasa, el despliegue falla: se quita el bloque `ratelimits` y el Worker funciona sin él.

## Migration Plan
1. Landing: preparar el paquete y publicarlo según [landing/README.md](../../../landing/README.md#publicar-en-pages); verificar la consola y un ramo en 3D.
2. Worker: flujo `deploy-qa.yml`, que toma `wrangler.app.jsonc`.
3. Reversa: republicar el paquete anterior de Pages, `wrangler rollback` del Worker y revertir el PR. No hay migración de datos.
