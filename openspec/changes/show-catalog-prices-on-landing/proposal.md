## Why

Ignacio propuso, el 11 de diciembre de 2026, que en el sistema interno con el que MACA cambia la landing haya un interruptor para que el precio de cada ramo en su catálogo pase a la tarjeta de ese ramo en la landing, y que cambie solo cuando cambie el precio:

> «Sugiero que en la parte del sistema interno para cambiar cosas de la landing que podrá hacer marca, este un toggle para marcar los precios que tienen actuales en su catálogo de MACA y que pasen a los ramos de la landing y esto se actualicen en tiempo real conforme cambian precios»

Hoy la landing no muestra precios: `landing/ramos.json` dice «Datos públicos: sin precios, costos ni recetas», y la clienta pregunta el precio por WhatsApp. Es la rebanada de precios de [#118](https://github.com/IgnacioBarEsp/maca-cotizador/issues/118) («Las floristas eligen qué ramos salen en la landing»), cuyo comentario del 30 de noviembre pide «que los ramos del catálogo tengan un toggle» en lugar de un menú nuevo.

Issue: pendiente. Orquestador lo abre con esta propuesta; hasta entonces `readiness.json` lleva `"issue": null`.

## What Changes

- **App, ficha del ramo (P-16 A).** Junto al precio de venta base, un interruptor «En mi página» y, debajo, cómo se verá: «Desde $850 · Lyla». El ramo de la landing se elige una vez; la app propone el que tiene el mismo nombre.
- **Datos.** El registro `model` suma dos campos opcionales: `landingSlug` (el `id` del ramo en `landing/ramos.json`) y `landingPrice` (booleano). No hay migración SQL: los campos viven en `records.fields`.
- **Worker.** Al aplicar un push que toca `model`, `material` o `setting`, recalcula una lista pública de precios y la guarda en un KV propio, `LANDING_PUBLIC`, solo si cambió. El cron diario la reescribe para que la landing sepa que sigue viva.
- **Landing (L-04 A).** Una función de Pages, `/precios.json`, lee esa llave del KV y responde con caché de 60 s. `app.js` la pide junto a `ramos.json` y pinta «Desde $850» bajo el nombre de cada tarjeta enlazada y en su detalle.
- **Privacidad.** La lista pública solo lleva `slug → centavos redondeados`. Nunca costo, factor, receta, insumos, ids internos ni nombres de tamaños (CA-NOT-01).
- **Apagado.** Por ramo, con su interruptor; todo de golpe, con la variable `LANDING_PRICES=off` del Worker o quitando la función de Pages. Sin lista o con lista vieja, la landing se ve como hoy.

## Capabilities

### Modified Capabilities

- `product-catalog` agrega «Bouquet price on the public page» (interruptor, enlace y regla del precio público).
- `landing-public-discovery` agrega «Precio desde que sigue al catálogo» (lectura, redondeo, frescura y apagado).

## Impact

- `product/shared/src/domain/dictionary.ts` (campos de `model`), un módulo nuevo `product/shared/src/domain/landing-prices.ts` con la proyección pública, `product/server/src/sync.ts` e `index.ts` (recalcular al guardar y en el cron), `wrangler*.jsonc` (KV `LANDING_PUBLIC` y variable `LANDING_PRICES`).
- `product/app/src/ui/RamoScreen.tsx` y `product/app/src/catalog/repository.ts`.
- `landing/functions/precios.json.js`, `landing/app.js`, `landing/styles.css`, `landing/README.md` y `ramos.json` (la nota «sin precios» cambia).
- Configuración manual de despliegue: crear el KV `LANDING_PUBLIC` y enlazarlo al Worker y al proyecto de Pages en la misma cuenta de Cloudflare (#234).
- Decisión de negocio previa: MACA aprueba publicar precios y la regla de redondeo (ver [diseño](design.md#preguntas-para-maca)).

## Non-goals

- Que las floristas cambien fotos, textos, reseñas, orden o diseño de la landing: es el resto de #118.
- Precio de tamaños (Jumbo), de temporada o de promoción en la landing.
- Precio en el JSON-LD de la portada, en el HTML sin JavaScript o en el mensaje de WhatsApp.
- Pagos o pedidos desde la landing.
