## Why

Ignacio (14 dic, #356): en Cotizar, «Pendientes» y «Ver todas» se sienten redundantes y siempre abiertos. Pidió una cuarta opción con el mismo formato y foto que las tres formas de cotizar, que abra pendientes, historial y filtros.

## What Changes

- `HomeScreen.tsx`: cuarta fila «Ver cotizaciones» con foto demo ficticia (`demo-rosas-pastel.webp`) y su cuenta («4 pendientes»); salen el bloque «Pendientes» y «Ver todas» (P-34 A).
- `history.ts` y `QuoteLists.tsx`: filtro «Pendientes» (por responder, vencidas y borradores, en ese orden), primero en el título-filtro; la lista abre ahí si hay pendientes.
- Pruebas unitarias y recorridos de Edge al día; F-05 en 10-flujos y `registry.ts`.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: Quoting first.
- `product-quoting`: Quote states and history.

## Impact

- Solo la app. Shared y server sin cambios. Seguir una pendiente desde Cotizar cuesta un toque más (3 → 4); F-05 usual y largo no cambian.
