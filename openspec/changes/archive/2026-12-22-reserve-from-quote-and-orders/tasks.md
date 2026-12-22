## 1. Gate y diseño

- [x] 1.0 `npm run sdd:ready:propose -- --issue 349` (paraguas del pulido; #353 trae la lista): PASS 13 · FAIL 0 (14 dic). Con `--issue 353` falla `metadata.parse`: #353 no tiene bloque pre-propose.
- [x] 1.1 Regla 0 de 08: un nombre no basta (no existe el camino en Pedidos); ronda 1 con A, B y C capturadas a 360 × 800 en `docs/residencia/ux/propuestas/apartar-353/`.
- [x] 1.2 P-37 en `docs/residencia/ux/11-galeria.md`, elegida A por delegación; tarea para Gemini en `propuestas/apartar-353/tarea-gemini.md`.

## 2. App

- [x] 2.1 `QuoteFlow.tsx`: pie a lo ancho en contorno.
- [x] 2.2 `OrdersScreen.tsx`: `acceptedWithoutOrder` y la fila «Apartar un pedido».
- [x] 2.3 `Root.tsx` y `QuoteLists.tsx`: «Aceptadas» sin pedido, con ‹ Pedidos.
- [x] 2.4 `flows/registry.ts` y `10-flujos.md`: F-06 con la entrada desde Pedidos y sus toques.

## 3. Evidencia

- [x] 3.1 `tsc --noEmit` sin errores; Vitest app `--pool=threads` 1264/1264; `src/flows` en verde (14 dic).
- [x] 3.2 Edge: `test-order-conversion.mjs` PASS (fila con 48 px, margen y texto al 200 %, la convertida no aparece, ‹ Pedidos) y `test-quote-flow.mjs` 22/22 (pie a lo ancho con 48 px), a 360 × 800 y 320 × 560.
- [x] 3.3 Críticas externas AG-370 (OpenCode) y Gemini: A se mantiene; ronda 2 en P-37 (⋮ en la por responder, título «Apartar un pedido», fila con aire, pie al 200 % probado). Vitest 1263/1263; Edge quote-flow 22/22, quote-preview PASS y order-conversion PASS (14 dic).
- **Sin hacer, cancelada al cerrar (21 dic).** 3.4 Revisión adversarial de otro asiento, con sus dos mitades (código y diseño). **Motivo:** No quedó registro de esa revisión. #416 rehízo la pantalla.

## Cierre administrativo (21 de diciembre de 2026)

Ningún requisito se sincronizó: desde #416 las cotizaciones aceptadas viven en la pestaña «Cotizaciones», bajo «Falta apartar» (`product/app/src/ui/ordersView.ts`).

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
