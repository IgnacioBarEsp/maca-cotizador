# Parches para archivos calientes (#565)

La lógica pura y la ruta pública están en la rama `nube/impl-mi-pagina-web-v117`. Lo que falta toca archivos que este
encargo no edita (`dictionary.ts`, `sync.ts`, configuración del Worker) o que conviene aplicar junto con ellos
(`retention.ts`). Cada parche dice archivo, línea aproximada, diff y prueba. Los parches 1 y 3 van juntos en el mismo PR:
sin el 3, la retención borraría fotos de Nosotras, reseñas y blog que solo guarda `page117`.

Orden: 1 y 3 juntos, luego 2, y el 4 en el despliegue. Mientras no se apliquen, la ruta existe pero ningún dispositivo
puede guardar `page117` (el diccionario lo rechaza como campo desconocido), así que la página pública sigue vacía y la
landing conserva su paquete.

## Parche 1 · `product/shared/src/domain/dictionary.ts` (tarea 2.1)

Línea ~13, después de los imports de dominio:

```diff
 import { MAX_PRICES, PRICING_MODES, factorFromPercent, isMultiplier, isPercent, isPricingMode, type WorkshopPrice } from './workshop-pricing';
+import { checkModelPage117, checkPagePosts117, checkSettingPage117 } from './page117';
```

Línea ~407, al final de las reglas de `setting` (después de `quoteValidDays`):

```diff
     quoteValidDays: opt(integer(1, 60)),
+    // Mi página (#565): opcionales; ausentes significan «como hoy» y precios apagados.
+    page117: opt(checkSettingPage117),
+    pagePosts117: opt(checkPagePosts117),
   },
```

Línea ~445, al final de las reglas de `model` (después de `favorite117`):

```diff
     favorite117: opt(bool),
+    page117: opt(checkModelPage117),
   },
```

Prueba, en `product/shared/test/dictionary.test.ts`:

```ts
it('acepta page117 y pagePosts117 válidos y rechaza los inválidos (#565)', () => {
  const setting = { ...validSetting, page117: JSON.stringify({ prices: 'off' }), pagePosts117: '[]' };
  expect(validateRecord('setting', setting)).toBeNull();
  expect(validateRecord('setting', { ...setting, page117: JSON.stringify({ prices: 'on' }) })).toBe('bad_fields:page117:precios');
  expect(validateRecord('setting', { ...setting, pagePosts117: JSON.stringify([{ id: 'r1', kind: 'red', title: 't', date: '2026-12-18', url: 'https://otro.example/x', visible: true }]) }))
    .toBe('bad_fields:pagePosts117:enlace');
  const model = { ...validModel, page117: JSON.stringify({ visible: true, glb: 'assets/3d-web-v2/ramo.glb' }) };
  expect(validateRecord('model', model)).toBeNull();
  expect(validateRecord('model', { ...model, page117: JSON.stringify({ visible: true, glb: 'otra/ruta.glb' }) })).toBe('bad_fields:page117:glb');
});
```

(`validSetting` y `validModel` son los registros válidos que ya usa ese archivo; si se llaman distinto, usar los suyos.)

## Parche 2 · `product/server/src/sync.ts` (tareas 2.4 y escenario «Reject a reference photo»)

Línea ~22, imports:

```diff
+import { readPagePosts117, readSettingPage117, settingPageImageKeys117 } from '../../shared/src/domain/page117';
+import { referencePhotoKeys } from './public-page';
```

Línea ~406, en `case 'update'`, justo después de `if (mergedProblem) return invalid(op, mergedProblem, current);`:

```diff
       const mergedProblem = validateRecord(op.entity, merged) ?? newImpossibleInstant(op.entity, before, op.fields);
       if (mergedProblem) return invalid(op, mergedProblem, current);
+      // Mi página (#565): una foto de referencia de una cotización o un pedido nunca se publica.
+      if (op.entity === 'setting' && (Object.hasOwn(op.fields, 'page117') || Object.hasOwn(op.fields, 'pagePosts117'))) {
+        const pageKeys = settingPageImageKeys117(readSettingPage117(merged.page117), readPagePosts117(merged.pagePosts117));
+        if ((await referencePhotoKeys(env, pageKeys)).size > 0) return invalid(op, 'bad_fields:page117:referencia', current);
+      }
```

Cuesta una sentencia de D1 solo cuando la operación escribe Mi página. La lectura va fuera del lote: si una cotización
agrega la misma llave en el mismo instante, la ruta pública la filtra igual (`referencePhotoKeys` en `public-page.ts`).

Prueba, en `product/server/test/` (archivo nuevo `page117-sync.test.ts`, con los helpers de `helpers.ts`): crear una
cotización con `imageKeys` `[K]`; un `update` de `setting` con `page117` `{ prices: 'off', nosotras: { 'las-dos': K } }`
responde `bad_fields:page117:referencia` y el registro no cambia; con otra llave `K2` se acepta. Igual con una reseña
y con `photoKey` de una entrada de `pagePosts117`.

## Parche 3 · `product/server/src/retention.ts` (va con el parche 1)

Línea ~328, `protectedKeys`: las llaves de Mi página viven dentro de JSON del ajuste, no en `photoKey` ni en
`imageKeys`, así que la retención las tomaría por huérfanas.

```diff
   const lists = IMAGE_KEY_FIELDS.list.map((field) => `SELECT item.value AS key FROM records,
        json_each(CASE WHEN json_valid(json_extract(records.fields, '$.${field}')) THEN json_extract(records.fields, '$.${field}') ELSE '[]' END) AS item
      WHERE records.deleted_at IS NULL AND records.rowid NOT IN (SELECT value FROM json_each(?2))`);
+  // Mi página (#565): Nosotras, reseñas (también ocultas) y fotos de entradas del ajuste.
+  const pageJson = (path: string) => `CASE WHEN json_valid(json_extract(fields, '$.page117')) THEN json_extract(json_extract(fields, '$.page117'), '${path}') END`;
+  const page = [
+    `SELECT item.value AS key FROM records, json_each(COALESCE(${pageJson('$.nosotras')}, '{}')) AS item WHERE entity = 'setting' AND deleted_at IS NULL`,
+    `SELECT json_extract(item.value, '$.key') AS key FROM records, json_each(COALESCE(${pageJson('$.reviews')}, '[]')) AS item WHERE entity = 'setting' AND deleted_at IS NULL`,
+    `SELECT json_extract(item.value, '$.photoKey') AS key FROM records,
+       json_each(CASE WHEN json_valid(json_extract(fields, '$.pagePosts117')) THEN json_extract(fields, '$.pagePosts117') ELSE '[]' END) AS item
+     WHERE entity = 'setting' AND deleted_at IS NULL`,
+  ];
   const { results } = await env.DB.prepare(
-    `SELECT DISTINCT key FROM (${[...single, ...lists].join(' UNION ALL ')}) WHERE key IN (SELECT value FROM json_each(?1))`,
+    `SELECT DISTINCT key FROM (${[...single, ...lists, ...page].join(' UNION ALL ')}) WHERE key IN (SELECT value FROM json_each(?1))`,
   ).bind(JSON.stringify(keys), JSON.stringify(except)).all<{ key: unknown }>();
```

Sigue siendo una sola sentencia. La versión del dispositivo de la retención, si cuenta llaves vivas, necesita la misma
regla con `settingPageImageKeys117` (`page117.ts`).

Prueba, en `product/server/test/retention.test.ts`: con una llave `K` solo en `page117.nosotras` del ajuste y otra
`K2` solo en una reseña oculta, una pasada de retención que las tiene pendientes no las borra de KV; quitadas del ajuste,
sí.

## Parche 4 · configuración del Worker y de despliegue (tarea 3.1)

La ruta pide tres cosas que no están en el repositorio y que van en las copias de despliegue de QA y producción
(`produccion.mjs` y `wrangler.app.jsonc` para el entorno local). Las imágenes tienen su propio limitador (respuesta 3
del orquestador, 18 de diciembre): una visita carga muchas fotos y el navegador guarda cada una una hora.

```jsonc
"ratelimits": [
  { "name": "RATE_LIMITER", "namespace_id": "2470", "simple": { "limit": 300, "period": 60 } },
+ { "name": "PUBLIC_RATE_LIMITER", "namespace_id": "2471", "simple": { "limit": 60, "period": 60 } },
+ { "name": "PUBLIC_IMAGE_RATE_LIMITER", "namespace_id": "2472", "simple": { "limit": 240, "period": 60 } }
],
"vars": {
+ "PUBLIC_PAGE_WORKSHOP": "<WORKSHOP_ID del taller>"
}
```

Los `namespace_id` los asignó el orquestador el 18 de diciembre: 2470 es `RATE_LIMITER`, 2471 y 2472 son los de Mi
página y 2473 queda para `TRACK_RATE_LIMITER` del seguimiento (#561). Ninguno es secreto: son enteros locales de la cuenta.

Sin `PUBLIC_PAGE_WORKSHOP` ambas rutas responden 404 (apagado). Sin su limitador y fuera de `DIAGNOSTICS=1`, cada ruta
responde 429, igual que el limitador general: hay que agregar los tres juntos. El limitador general (300 por minuto)
sigue contando todas las peticiones a `/api/v1/`, así que una dirección llega como mucho a 60 de página más 240 de
imágenes. Prueba: `product/server/test/public-page.test.ts` cubre 404 sin variable, 429 al pasar 60 en la página, 429
al pasar 240 en imágenes sin gastar el límite de la página, y 429 sin cada limitador; tras el despliegue, `curl -i` a
`/api/v1/public/page` debe dar 200 con `cache-control: public, max-age=300`.

## Migraciones

Mi página no necesita migración: guarda campos JSON opcionales en registros que ya existen (`model` y `setting`) y la
ruta solo lee las tablas `records` y KV. Este change no ocupa ningún número de `migrations/`.

## Fuera de este encargo

- Tareas 2.3 y 3.2 (pantalla, función de Pages y lectura en `app.js` y `landings.js`): DeepSeek. La lectura usa
  `landing/pagina-datos.js`, que vuelve a revisar la respuesta y pone todo su texto con `textContent`, nunca como HTML
  (respuesta 4 del orquestador). Lo prueba `product/shared/test/landing-pagina-datos.test.ts`, que falla si el archivo
  escribe HTML.
