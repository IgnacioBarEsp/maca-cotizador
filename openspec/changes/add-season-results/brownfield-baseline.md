# Línea base

En `main` (`ebd36198`) no hay reportes agregados. `order.ts` define los 7 `ORDER_STATES` y `quote.ts` los estados de cotización (`QUOTE_STATUSES`) y `localDate`. `OrdersScreen.tsx` lista y filtra pedidos, sin resumen de temporada. Los pedidos de práctica (`practice`) existen y no deben contar.

La rama trae el commit `8b8bdb65`: `readSeasonReport` en `product/shared/src/domain/season-report.ts`, su export en `index.ts` y `season-report.test.ts` (9 pruebas en verde). La pantalla, la entrada en Pedidos y el filtro de Pedidos por estado y temporada no existen.
