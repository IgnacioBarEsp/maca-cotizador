## Why

[#233](https://github.com/IgnacioBarEsp/maca-cotizador/issues/233) pide medir y bajar el arranque y el paquete web de la app. En `main` la exportación web lleva 17 TTF completas (1,625,776 B) desde `@expo-google-fonts`, Workbox no las precarga porque viven en `node_modules`, y en QA responden 307 porque su ruta lleva `@` ([#231](https://github.com/IgnacioBarEsp/maca-cotizador/issues/231)). El sondeo de 12 s relee todos los registros y redibuja aunque no haya llegado nada.

## What Changes

- Seis WOFF2 propias, recortadas al alfabeto latino, con sus licencias OFL, solo en la web (`fontSources.ts`); Android e iPhone siguen con los TTF (`fontSources.native.ts`). Sin `preload`.
- El service worker precarga las seis y el build falla si una fuente exportada queda fuera o si una ruta exportada o precargada lleva un carácter que Cloudflare responde con 307.
- `babel.config.js` pasa `omitNativeOnlyData` a los worklets solo en la web.
- El sondeo de 12 s sin novedades no relee ni redibuja; la hora de «Última actualización desde tu cuenta» sí avanza. Un envío, una descarga, un conflicto, un fallo, un cambio de época o de permisos refrescan.
- Un sondeo sin novedades replanea los recordatorios cuando cambia el día de la tienda.
- Delta `product-experience`: requisito nuevo de arranque web ligero con fuentes sin conexión.
- Delta `product-orders`: los recordatorios se replanean también al cambiar el día.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience` suma «Light web start with its fonts offline».
- `product-orders` modifica «Local reminders, daily summary and web alerts».

## Impact

Superficies: `documentation`, `ui` (mismas fuentes a la vista, sin cambio de diseño buscado) e `infra-deploy` (lo que la exportación web distribuye y lo que guarda el service worker). `data-migration-sync` no aplica: no cambian datos guardados, esquema, migraciones ni el protocolo; el cliente sigue enviando y pidiendo lo mismo cada 12 s y solo deja de releer y redibujar cuando no llegó nada. Sin dependencias nuevas: `fonttools` solo se usó para generar las WOFF2, que se versionan.

Dependencia: [#230](https://github.com/IgnacioBarEsp/maca-cotizador/issues/230). Relacionado: la prueba de punta a punta de QA de #231 debe aceptar `.woff2`.

## Non-Goals

- El peso del 3D y del audio de la landing y su Lighthouse, que también pide #233: quedan para otro change.
- Cambiar el diseño, los textos o quitar funciones.
- Tocar el protocolo de sincronización o el Worker.

## Risks and Rollback

- Un carácter fuera del alfabeto latino se dibuja con la fuente del sistema en la web. Los textos de la app son español.
- Un error en la regla de «sin novedades» dejaría la pantalla vieja: hay pruebas con el `SyncEngine` real y con `useSession` montado.
- Rollback: revertir el PR. No hay datos guardados nuevos; al revertir, la web vuelve a las TTF.
