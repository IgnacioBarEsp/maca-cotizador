# Parches para archivos calientes (#561)

base: main c1291c28

Este change ya aplicó P1, P2, P3 y P5 en los archivos calientes (`dictionary.ts`, `sync.ts`, migración 0009, `index.ts`, `env.ts` y `wrangler.app.jsonc`). P4.3 sigue pendiente porque depende de #575 y no se hace aquí. Se documenta el cableado aplicado y la lógica nueva:

- `product/shared/src/domain/tracking117.ts`: etapas de v1.17 por modalidad, quién mueve cada etapa, el switch `track117`, el código, el folio, lo que el Worker agrega al escribir, cuándo abre la consulta, la regla única de foto permitida y la respuesta pública campo por campo. Pruebas en `product/shared/test/tracking117.test.ts`.
- `product/server/src/tracking.ts`: las dos rutas públicas (`POST /api/v1/public/track` y `POST /api/v1/public/track/photo`), sus límites y la lectura de D1 y KV, y `prepareTrackWrite` para `sync.ts`. Pruebas en `product/server/test/tracking.test.ts`.

Los números de línea son de main c1291c28 y aproximados; los parches se conservan como referencia de lo ya aplicado. Orden: P1 y P2 juntos (sin P1 el diccionario rechaza los campos nuevos y sin P2 nadie genera el código), luego P3, y P5 en el despliegue.

Estado (#560, rama `codex/seguimiento-web-v117-560`): P1, P2, P3 y P5 aplicados, con sus pruebas en `product/shared/test/order-dictionary.test.ts`, `product/server/test/tracking.test.ts`, `product/server/test/tracking-sync.test.ts` y `product/server/test/wrangler-app.test.ts`. P4.3 sigue pendiente (depende de #575) y no se hace en este change.

## P1 · `product/shared/src/domain/dictionary.ts` (tarea 2.1)

Línea ~14, con los imports de dominio:

```diff
 import { MAX_PRICES, PRICING_MODES, factorFromPercent, isMultiplier, isPercent, isPricingMode, type WorkshopPrice } from './workshop-pricing';
+import { readTrack117, TRACK_CODE_ALPHABET117, TRACK_CODE_LENGTH117 } from './tracking117';
```

Línea ~42, `SERVER_ONLY_FIELDS`: el código y su instante solo los escribe el Worker.

```diff
-  order: ['folioReview', 'anonymizedAt'],
+  order: ['folioReview', 'anonymizedAt', 'trackCode117', 'trackSince117'],
```

Línea ~410, al final de las reglas de `setting` (después de `quoteValidDays`):

```diff
     quoteValidDays: opt(integer(1, 60)),
+    // Seguimiento (#560): «Activar en pedidos nuevos»; ausente es apagado.
+    trackNew117: opt(bool),
   },
```

Línea ~541, al final de las reglas de `order` (antes de `anonymizedAt`):

```diff
+    // Seguimiento (#560): el switch del pedido y, solo del servidor, su código y el instante del último encendido.
+    track117: opt((value) => (readTrack117(value) ? null : 'json')),
+    trackCode117: opt((value) => (typeof value === 'string' && new RegExp(`^[${TRACK_CODE_ALPHABET117}]{${TRACK_CODE_LENGTH117}}$`).test(value) ? null : 'codigo')),
+    trackSince117: opt(auditInstant),
     anonymizedAt: opt(auditInstant),
```

Ninguno entra en `PERSONAL_FIELDS`: no dicen nada de una persona, y la retención cierra la consulta con `anonymizedAt` sin borrarlos. `accounts.ts` no cambia: `setting` ya pide `catalogo` y `order` ya pide `pedidos`, que es lo que piden `checkTrackNewSwitch117` y `checkTrackWrite117`.

Pruebas (`product/shared/test/dictionary.test.ts`): un pedido con `track117: '{"on":true}'` pasa; con `'{"on":1}'` da `bad_fields:track117:json`; `trackCode117: 'AEIOU12345'` da `bad_fields:trackCode117:codigo`; `serverOnlyField('order', { trackCode117: 'B2C3D4F5G6' })` da `trackCode117`; un `setting` con `trackNew117: 'si'` no pasa. `contract.test.ts` sigue en PASS.

## P2 · `product/server/src/sync.ts` (tarea 2.2)

Import, línea ~37:

```diff
 import { lastWrite, lastWriteAfterTracking, pendingImageStatements, receivedInstants } from './retention';
+import { prepareTrackWrite } from './tracking';
```

### P2.1 · `update` de `order` (línea ~527, justo después de `validateOrderChange`)

```diff
       if (op.entity === 'order') {
         const problem = await validateOrderChange(env, op.entityId, before, merged, device.uid, Date.parse(nowIso));
         if (problem) return invalid(op, problem, current);
+        // #560: encender genera el código en esta misma escritura; la foto no puede ser de referencia.
+        const track = await prepareTrackWrite(env.DB, { before, patch: op.fields, rights: device, now: nowIso });
+        if (!track.ok) return invalid(op, track.refusal === 'sin_permiso' ? 'sin_permiso' : `bad_fields:track117:${track.refusal}`, current);
+        Object.assign(merged, track.extra);
       }
```

El `UPDATE … WHERE revision = ?` que sigue ya guarda `merged`, así que el código y `trackSince117` entran con la revisión que enciende. Dos sesiones que encienden a la vez leen la misma revisión: una gana y la otra recibe `stale_revision`, y solo queda un código.

### P2.2 · `create` de `order` (línea ~336, después de `prepareOrder`)

```diff
       const order = await prepareOrder(env, device, op, nowIso, log);
       if (!('fields' in order)) return order;
+      // #560: un pedido nuevo con «Activar en pedidos nuevos» llega con track117.on; el código lo pone el Worker.
+      const track = await prepareTrackWrite(env.DB, { before: null, patch: op.fields, rights: device, now: nowIso });
+      if (!track.ok) return invalid(op, track.refusal === 'sin_permiso' ? 'sin_permiso' : `bad_fields:track117:${track.refusal}`, null);
+      Object.assign(order.fields, track.extra);
       if (op.initialPayment) {
```

Si el pedido es nuevo y la foto no es permitida ni de referencia, `prepareTrackWrite` la quita y deja `track117` sin `photoKey`; el pedido se crea igual (con su anticipo si lo trae). Un `update` con foto no permitida sigue rechazándose. La app nunca manda una foto no permitida porque `bouquetPhoto117`, `trackPhotos117` y `saveOrderTrack117` usan la misma regla compartida.

`validate()` (línea ~847) ya rechaza con `serverOnlyField` un `create` o `update` que traiga `trackCode117` o `trackSince117` una vez aplicado P1.

### P2.3 · Pruebas (`product/server/test/sync.test.ts` u `orders.test.ts`)

- Encender un pedido con `update` de `track117` guarda un código de 10 símbolos y `trackSince117`; apagar lo conserva; volver a encender lo cambia (`prepareTrackWrite` ya lo prueba sin cablear en `tracking.test.ts`).
- Dos `update` sobre la misma revisión que encienden: uno aplicado, otro `stale_revision`, un solo `trackCode117` en D1.
- Un `create` o `update` con `trackCode117` da `server_only_field:trackCode117`.
- Una cuenta con solo `catalogo` que enciende un pedido da `sin_permiso`; una con solo `pedidos` que cambia `trackNew117` da `sin_permiso`.
- Una foto de `imageKeys` del pedido o de su cotización da `bad_fields:track117:foto_referencia`.
- Un `create` de pedido con `track117: '{"on":true}'` sale con código en el pull.
- La sesión revocada al encender (tarea 3.1): la escritura se rechaza como cualquier otra de un dispositivo revocado.

## P3 · Migración `product/server/migrations/0009_track_failures.sql` (nueva, tarea 2.3)

Es la 0009 porque #557 usa la 0006, #562 la 0007 y #566 la 0008. Si cambia ese orden, toma el siguiente número libre. El texto es `TRACK_FAILURES_SQL` de `tracking.ts`, que las pruebas aplican mientras la migración no esté en main:

```sql
-- #560: intentos fallidos por folio y hora del seguimiento público (product/server/src/tracking.ts).
CREATE TABLE IF NOT EXISTS track_failures (
  folio TEXT NOT NULL,
  hour TEXT NOT NULL,
  failures INTEGER NOT NULL,
  PRIMARY KEY (folio, hour)
) WITHOUT ROWID;
-- Borra las horas viejas sin recorrer la tabla.
CREATE INDEX IF NOT EXISTS track_failures_hour ON track_failures (hour);
-- Busca un pedido por folio sin recorrer todos los registros.
CREATE INDEX IF NOT EXISTS records_order_folio ON records (json_extract(fields, '$.folio')) WHERE entity = 'order';
```

No cambia ningún registro. Reversión: `DROP INDEX IF EXISTS track_failures_hour; DROP TABLE track_failures; DROP INDEX IF EXISTS records_order_folio; DELETE FROM d1_migrations WHERE name = '0009_track_failures.sql';` (borra la tabla, su índice, el índice del folio y la fila de `d1_migrations`). Prueba: `tracking.test.ts` («looks the folio up through its index», «migration 0009» y los límites). La migración ya está aplicada y la prueba la toma de `migrations/0009_track_failures.sql`; no hay `beforeAll`. El respaldo (`backup.ts`) no necesita la tabla: son contadores de una hora.

## P4 · Mi página (cuando #575 esté en main)

### P4.3 · `product/server/src/tracking.ts`, `readAllowedPhotos`

Hoy acepta la foto del ramo del pedido (`model.photoKey`). Con #575 en main, aceptarla solo si Mi página la publica:

```diff
-    if (typeof model?.photoKey === 'string' && SHARE_KEY.test(model.photoKey)) allowed.add(model.photoKey);
+    if (typeof model?.photoKey === 'string' && SHARE_KEY.test(model.photoKey) && isPublishedModel117(model)) allowed.add(model.photoKey);
```

(`isPublishedModel117` o el nombre que tenga en `page117.ts`.) Prueba: en `tracking.test.ts`, «accepts the photo the receipt shares, and the bouquet photo» con un ramo no publicado da `foto_no_permitida`.

## P5 · Montar la ruta (`index.ts`, `env.ts`, `wrangler.app.jsonc`; tarea 2.3, en el despliegue)

`product/server/src/env.ts`, línea ~19, dentro de `Env`:

```diff
   DIAGNOSTICS?: string;
+  /** "1" monta el seguimiento público (#560); cualquier otro valor responde 404 (reversión). */
+  PUBLIC_TRACK?: string;
+  /** Workers Rate Limiting del seguimiento público: 10 consultas por minuto por dirección (#560). */
+  TRACK_RATE_LIMITER?: RateLimit;
```

`product/server/src/index.ts`, import (línea ~8) y después de `guardIsolatedWorkshop(env)` (línea ~80), junto a la de #575 si ya está:

```diff
 import { getImage, putImage } from './images';
+import { publicTrack } from './tracking';
@@
       await guardIsolatedWorkshop(env);
 
+      // Seguimiento (#560): sin dispositivo, solo con folio y código; 404 salvo PUBLIC_TRACK=1.
+      const trackResponse = await publicTrack(request, env, url);
+      if (trackResponse) return trackResponse;
+
       if (request.method === 'POST' && url.pathname === '/api/v1/link') {
```

Va después del límite general por dirección y de `guardIsolatedWorkshop`, así que un Worker aislado solo consulta su propio taller: un folio de otro taller no existe en su D1 y da el mismo 404.

`product/server/wrangler.app.jsonc`, línea ~45, otro límite en `ratelimits` y la variable:

```diff
   "ratelimits": [
     {
       "name": "RATE_LIMITER",
       "namespace_id": "2470",
       "simple": { "limit": 300, "period": 60 }
-    }
+    },
+    {
+      "name": "TRACK_RATE_LIMITER",
+      "namespace_id": "2473",
+      "simple": { "limit": 10, "period": 60 }
+    }
   ],
@@ "vars": {
+    "PUBLIC_TRACK": "1",
```

2470 es `RATE_LIMITER`; #575 usa 2471 (`PUBLIC_RATE_LIMITER`) y 2472 (`PUBLIC_IMAGE_RATE_LIMITER`), así que Seguimiento toma 2473 (asignado por el orquestador el 18 de diciembre). Sin `TRACK_RATE_LIMITER` la ruta responde 429 a todo (falla cerrada, como `RATE_LIMITER`). Pruebas: `tracking.test.ts` ya cubre el limitador que dice que no, el que falla y la ruta apagada; `wrangler-app.test.ts` agrega que el binding existe con 10 por minuto.

## Notas para la revisión

- Código: alfabeto Crockford sin las vocales A y E, 30 símbolos, 10 caracteres: unos 49 bits (el design dice «unos 50»). Se genera con `crypto.getRandomValues` y rechazo de bytes de 240 o más, así que cada símbolo es igual de probable. La página acepta O por 0 e I o L por 1.
- Caducidad: `endedAt` toma la fecha del teléfono o el instante en que el servidor la recibió, la más tardía, como la retención. Sin un instante legible, o sin `retentionRecipientDays`, un pedido entregado o cancelado no abre: más estricto que la retención, que usa la última escritura. La app y el Worker comparten la constante de día (`TRACK_DAY_MS117` en `product/shared`).
- Un folio mal escrito (que no puede existir) no llega a D1 ni cuenta contra ningún folio; sí cuenta contra la dirección. Un folio bien escrito sin código no gasta intentos: solo cuenta un código incorrecto. El código se compara primero en tiempo constante y el código correcto abre siempre, aunque el folio tenga 20 fallos; el límite por folio solo frena códigos incorrectos (descartadas.md, 49 bits).
- `readReferenceKeys` sigue recorriendo las cotizaciones y pedidos para rechazar una llave de referencia en cualquier registro; SQLite no indexa los elementos de `imageKeys`, así que se deja una sola consulta acotada a `entity IN ('quote', 'order')` con prefiltro `instr(fields, 'imageKeys')` y se anota aquí. La descripción pública se recorta al tope de texto del dominio (`SHORT_TEXT_MAX`) y la app la pinta como texto de React (sin `innerHTML`).
- La foto se pide con `POST /api/v1/public/track/photo` y el mismo cuerpo, no con una URL, para que el código nunca quede en registros. Responde `no-store`.
- Si D1 o KV fallan, o falta la migración 0009, la ruta responde 503 con `Retry-After: 60` y «Intenta más tarde.». El 429 queda solo para los límites reales: la dirección, el folio y el limitador que falla o falta (falla cerrada, como `RATE_LIMITER`).
