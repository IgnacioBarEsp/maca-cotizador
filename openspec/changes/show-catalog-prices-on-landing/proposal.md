## Why

Ignacio propuso, el 11 de diciembre de 2026, que en el sistema interno con el que MACA cambia la landing haya un interruptor para que el precio de cada ramo en su catálogo pase a la tarjeta de ese ramo en la landing, y que cambie solo cuando cambie el precio:

> «Sugiero que en la parte del sistema interno para cambiar cosas de la landing que podrá hacer marca, este un toggle para marcar los precios que tienen actuales en su catálogo de MACA y que pasen a los ramos de la landing y esto se actualicen en tiempo real conforme cambian precios»

Hoy la landing no muestra precios: `landing/ramos.json` dice «Datos públicos: sin precios, costos ni recetas», y la clienta pregunta el precio por WhatsApp. Es la rebanada de precios de [#118](https://github.com/IgnacioBarEsp/maca-cotizador/issues/118) («Las floristas eligen qué ramos salen en la landing»), cuyo comentario del 30 de noviembre pide «que los ramos del catálogo tengan un toggle» en lugar de un menú nuevo.

Issue: [#274](https://github.com/IgnacioBarEsp/maca-cotizador/issues/274). Orquestador aceptó la variante 1 y P-16 A, con el interruptor apagado de fábrica. La rama queda en propuesta, sin código, hasta que #222 esté en `main`.

## What Changes

- **App, ficha del ramo (P-16 A).** Junto al precio de venta base, un interruptor «En mi página», apagado de fábrica. La primera vez, la florista o Ignacio confirma a qué ramo de la página corresponde; nunca se liga solo por nombre. Encendido, muestra cómo se verá: «Desde $850 · Lyla» y «Se ve en tu página en unos minutos».
- **Una sola cuenta.** `publicBasePrice` en `product/shared` la usan la ficha y el Worker; una prueba compara sus centavos antes de redondear.
- **Datos.** El registro `model` suma `landingSlug` (el `id` confirmado del ramo en `landing/ramos.json`), `landingPrice` (booleano) y `landingFixedCents`; `setting` suma `landingPriceMode` y `landingSeason`. Todos opcionales y sin migración SQL: viven en `records.fields`. El congelado del modo «Fijos» vive en `meta` de D1.
- **Worker, aparte de la sincronización.** Un cron cada 5 minutos ve si el catálogo cambió desde la última lista (marca pendiente derivada del `seq`), recalcula y escribe un KV propio, `LANDING_PUBLIC`, solo si cambió. La sincronización no hace nada nuevo, así que no puede fallar ni tardar por esto. Máximo unos 7 minutos desde que el cambio llega al servidor.
- **Temporada (entrega 1).** Calendario fijo de fechas florales de México en `shared`, el mismo de fábrica de la app e independiente de los recordatorios; 7 días antes de cada fecha, como propuesta para MACA, sin huecos entre ventanas que se tocan. Si la temporada está vigente, se publica el precio de temporada; si el cálculo no es seguro, ese ramo sale sin precio.
- **Modos (idea de Ignacio, 11 dic, P-17 A), entrega 1.** En Ajustes · Precios y descuentos, solo con algún ramo encendido: «Al día, cambian solos» (de fábrica) o «Fijos hasta que actualice». Al pasar a «Fijos» se quedan los precios que la página muestra en ese momento; solo ahí aparece «Actualizar precios», que publica en unos 2 minutos por una ruta con credencial aparte de la sincronización. Un ramo nuevo en «Fijos» entra con su precio del momento. Apagar siempre se aplica solo.
- **Entrega 2, sin fecha.** Precio fijo por ramo escrito por ellas, que gana al cálculo, y «Ocultar precios» en temporada.
- **Landing (L-04 A).** Una función de Pages, `/precios.json`, lee el KV de producción y responde con caché de 60 s. `app.js` pinta «Desde $850» y, junto, «El envío va aparte». El mensaje de WhatsApp no lleva precio.
- **Privacidad.** Lista cerrada `{version, entorno, generado, comprobado, ramos: {slug: {desde}}}`, con prueba de esquema y prueba centinela: nunca costo, factor, receta, insumos ni ids internos (CA-NOT-01).
- **Entornos.** Un KV por entorno; la landing pública descarta cualquier lista que no sea de producción.
- **Apagado.** Por ramo, con su interruptor; todo, con `LANDING_PRICES=off` o borrando la llave del KV. Sin lista o con `comprobado` de más de 3 días, la landing se ve como hoy.

## Capabilities

### Modified Capabilities

- `product-catalog` agrega «Bouquet price on the public page» (interruptor, enlace y regla del precio público).
- `landing-public-discovery` agrega «Precio desde que sigue al catálogo» (lectura, redondeo, frescura y apagado).

## Impact

- `product/shared/src/domain/dictionary.ts` (campos de `model`) y un módulo nuevo `product/shared/src/domain/landing-prices.ts` (`publicBasePrice`, proyección y redondeo). `product/server/src/index.ts` (`scheduled` despacha el cron nuevo) y un módulo del recálculo; `sync.ts` no cambia. Ruta nueva `POST /api/v1/landing/actualizar` con credencial. `wrangler*.jsonc`: cron `*/5 * * * *`, KV `LANDING_PUBLIC` y variables `LANDING_PRICES` y `ENTORNO`.
- `product/app/src/ui/RamoScreen.tsx`, `product/app/src/catalog/repository.ts` y la pantalla de Precios y descuentos de Ajustes (P-07, #256).
- `landing/functions/precios.json.js`, `landing/app.js`, `landing/styles.css`, `landing/README.md` y `ramos.json` (la nota «sin precios» cambia).
- Configuración manual de despliegue (superficie infra-deploy): dos namespaces `LANDING_PUBLIC` (QA y producción), cada Worker con el suyo, y el proyecto de Pages solo con el de producción, en la misma cuenta de Cloudflare (#234).
- Decisión de negocio previa: MACA aprueba publicar precios, el redondeo y la ventana de temporada (ver [diseño](design.md#preguntas-para-maca)).
- Dependencias: #222 en `main` antes de programar; #256 y #268 fusionados (#274).

## Non-goals

- Que las floristas cambien fotos, textos, reseñas, orden o diseño de la landing: es el resto de #118.
- Precio de tamaños (Jumbo) o de promoción en la landing.
- Precio en el JSON-LD de la portada, en el HTML sin JavaScript o en el mensaje de WhatsApp.
- Actualizar una página ya abierta al instante.
- Pagos o pedidos desde la landing.
