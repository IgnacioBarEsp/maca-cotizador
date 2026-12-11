Issue: [#269](https://github.com/IgnacioBarEsp/maca-cotizador/issues/269)

## Why
Ignacio pidió (11 dic 2026, chat) que la landing deje de mostrar «texto raro» los 1 a 4 s que tardan las publicaciones
de Instagram, y llevar la idea de skeleton loading a toda la landing y a la app de cotizaciones. Orquestador fijó
la galería (L-03 landing, P-14 app), la evidencia E-068 y las condiciones: buscar primero de dónde sale el texto, no tapar
un error, reservar el espacio, no cargar sin fin si Meta falla, medir antes en la app, no destellar por debajo de unos
300 ms, no usarlo para guardar ni sincronizar, sin pulso con menos movimiento y un solo «Cargando» para el lector.

## What Changes
- Landing, Redes: esqueleto por tarjeta con la forma de la publicación; la vista previa espera invisible debajo y entra
  al estar lista; estado de error que remite al botón «Abrir en …» de la tarjeta, su única salida, si `embed.js` falla o no hay respuesta en 12 s.
- Landing, catálogo: seis tarjetas de esqueleto en el HTML hasta que `app.js` pinta los ramos.
- App: `Photo` y `PhotoPicker` reciben `pending`; el componente `SkeletonBlock` y el gancho `useSkeletonDelay` son
  reutilizables. Catálogo, «Desde un ramo», cotización, detalle del pedido y fichas de ramo e insumo pasan la espera.

## Capabilities
### New Capabilities
- `landing-loading-states`: estados de carga y de error de la landing.
### Modified Capabilities
- `product-experience`: la foto que se está leyendo muestra un esqueleto y no el dibujo de respaldo.

## Impact
Superficies: ui y documentation. Archivos: `landing/{index.html,styles.css,landings.css,landings.js,app.js}` y
`product/app/src/ui/{kit.tsx,Skeleton.tsx,skeletonState.ts,theme.ts}` más los cinco llamadores. Dependencias: ninguna
nueva (Reanimated ya estaba). Riesgos: la altura final de la vista previa de Instagram varía según la publicación, así
que puede quedar un salto pequeño al llegar; un mensaje MEASURE que cambie de forma dejaría la tarjeta en «lista» solo
por el evento `load` (respaldo de 800 ms). Rollback: revertir los dos commits de la rama; no hay datos ni migraciones.
No incluye: el arranque de la app («Abriendo MACA…»), que sigue con la marca; publicar la landing; abrir el PR.
