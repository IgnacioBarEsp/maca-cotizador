## Context
Hallazgos m1 a m7 y q1 del informe X-02. El Worker se despliega en `workers.dev` y la landing en `pages.dev`; ninguno tiene zona propia, así que las reglas de WAF del panel no les aplican.

## Goals / Non-Goals
Cerrar m1, m2, m4, m6 y m7 con código y pruebas, y acotar m3 (queda parcial). No se cambia nada visible, no se despliega, no se fuerza `npm audit` y no se toca quién puede revocar.

## Decisions
1. **Topes por ruta (m4).** `readJson(request, maxBytes)` mira `content-length` y además corta la lectura al pasar el tope, con la misma `readLimited` que usan las imágenes. `link` y `revoke` solo llevan un token: 64 KB. `push` admite 4 MB en lugar del 1 MB sugerido: 20 operaciones con campos JSON de 16 KB y su escape pueden pasar de 1 MB, y un lote legítimo rechazado con 413 se quedaría atascado en el outbox.
2. **Límite de tasa con el binding de Workers (m3, parcial).** `RATE_LIMITER`, 300 solicitudes por minuto con llave `ip:` antes de leer D1 y `uid:` después de autenticar. Una IPv6 cuenta por su /64, porque quien tiene uno cambia de dirección en cada petición. Acota las lecturas de D1, la CPU y la verificación de tokens que provoca una dirección. **No protege la cuota diaria de solicitudes**: un 429 ya invocó al Worker y cuenta. `/health` queda fuera del límite: no lee nada, así que un 429 no ahorraría trabajo, y `deploy-qa.yml` lo usa para verificar la publicación. Alternativas: una regla de WAF delante del Worker (la protección real de la cuota, pero no aplica a `workers.dev`) y un contador en D1 o KV (gasta la cuota que se quiere proteger). 300 deja que un dispositivo nuevo baje las fotos del catálogo desde la IP compartida de la tienda. El binding es opcional en el código y, si falla, deja pasar la petición.
3. **Diagnóstico apagado (m7).** Las cabeceras salen solo con `DIAGNOSTICS=1`; las pruebas lo activan.
4. **Visor en `vendor/` (m1, m2).** Copia sin cambios de los paquetes de npm, con los mismos SHA-256 que servía jsDelivr y la versión en la ruta, porque `/vendor/*` tiene caché inmutable. Frente a SRI, quita además la dependencia de un tercero y permite cerrar la CSP.
5. **Hashes en lugar de `'unsafe-inline'` (m1).** Los tres scripts en línea van por `sha256`. El `onload` de `fuentes.css` pasa al primer script en línea, porque un atributo `on…=` necesitaría `'unsafe-hashes'`. `qa-paquete.mjs` recalcula los hashes, así un script editado no llega bloqueado a producción.
6. **Paquete sin archivos internos (m6).** `wrangler pages deploy` 4.145.0 no lee `.assetsignore` (su lista fija solo excluye `_headers`, `functions`, `.git`, `node_modules` y similares). Se excluyen al copiar y `qa-paquete.mjs` falla si alguno viaja.

7. **El cliente ante 413 y 429.** El motor ya terminaba en `backoff` sin tocar la cola; ahora hay pruebas de que el cambio se conserva, se ve como pendiente y se envía una sola vez con el mismo `opId`. La cola de fotos se detiene con el primer 429, en lugar de subir el resto para que lo rechacen.

## Diferido y documentado
- **m3, cuota diaria de imágenes por dispositivo:** un dispositivo autenticado aún puede gastar las escrituras diarias de KV. Requiere un contador persistente; el riesgo se limita a cuentas de la allowlist.
- **m3, riesgo residual aceptado:** una sola dirección aún puede agotar las 100 000 solicitudes diarias del plan gratuito en minutos, porque cada 429 cuenta. Mientras dure, la app sigue sin conexión y no pierde datos; la cuota se renueva al día siguiente. La protección real es un dominio propio con una regla de WAF delante del Worker. El conteo, además, es aproximado y por ubicación de Cloudflare.
- **Foto que recibe 429 al bajar:** se queda vacía hasta volver a montar la pantalla, igual que hoy sin conexión. Aceptado: la lista es virtual y cada foto se baja una vez.
- **m5, npm audit:** `cross-spawn`, `node-forge`, `ws`, `zod`, `glob`, `minimatch`, `terser`, `css-what` y `css-select` llegan por Expo, Metro y `react-native-svg`, herramientas que corren al compilar. No se actualizan aquí; un `npm audit fix` sin `--force` merece su propio change.

## Pregunta abierta para Ignacio
- **q1, revocar el dispositivo de otra cuenta:** `revoke` deja que cualquier cuenta de la allowlist revoque cualquier dispositivo, también el de otra persona. Es lo que piden hoy D-020 y CA-CAL-05 («desde la otra cuenta», para un teléfono perdido), así que se conserva. ¿Se mantiene si MACA suma cuentas además de las dos actuales? Si no, se añade `AND uid = ?` o un rol de administración en otro change.

## Respuestas a la revisión adversarial
- **Q1, ¿acepta la cuenta gratuita el binding `ratelimits`, y con qué costo?** No se sabe: la documentación consultada no lo dice y no se comprobó en la cuenta. Se sabrá en el primer despliegue. Si la cuenta lo rechaza, `wrangler deploy` falla y `deploy-qa.yml` restaura la versión anterior; se quita el bloque `ratelimits` de `wrangler.app.jsonc` y el Worker funciona sin límite. Este change no activa ningún servicio de pago.
- **Q2, ¿se borran los despliegues anteriores de Pages?** No en este change. Sus URL por despliegue pueden seguir sirviendo el README y las sondas de QA, que según la auditoría no llevan secretos. Borrarlos es irreversible y quita el destino de la reversa; queda a criterio de Ignacio después de publicar.

## Risks / Trade-offs
- Un script en línea editado sin su hash deja de ejecutarse: lo detecta `qa-paquete.mjs`.
- Los navegadores sin hashes de CSP no ejecutan los scripts en línea; son versiones anteriores a 2016.
- Si la cuenta rechaza el binding de tasa, el despliegue falla: se quita el bloque `ratelimits` y el Worker funciona sin él.

## Migration Plan
1. Landing: preparar el paquete y publicarlo según [landing/README.md](../../../../landing/README.md#publicar-en-pages); verificar la consola y un ramo en 3D.
2. Worker: al fusionar en `main`, `deploy-qa.yml` se ejecuta solo porque cambia `product/**`; toma `wrangler.app.jsonc`, verifica `/health` y la página, y restaura la versión anterior si algo falla.
3. Reversa de la landing: republicar el paquete del commit anterior con el mismo comando, como se ensayó en [E-049](../../../../docs/residencia/evidence/E-049-landing-publicada.md#límites-costo-y-pendientes).
4. Reversa del Worker, documentada y no ejecutada: `npx wrangler deployments list --config wrangler.deploy.jsonc` para tomar la versión anterior y `npx wrangler rollback <version-id> --config wrangler.deploy.jsonc`, o revertir el PR y dejar que `deploy-qa.yml` publique. No hay migración de datos.
