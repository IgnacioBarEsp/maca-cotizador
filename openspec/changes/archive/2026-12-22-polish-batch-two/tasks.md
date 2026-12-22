## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 349`: PASS 13 · FAIL 0 (14 dic).
- [x] 1.2 Regla 0 de 08 sobre el comentario de leyes de UX en #349 y `15-leyes-ux.md` (PR #373): P-41 en `docs/residencia/ux/11-galeria.md`.

## 2. App

- [x] 2.1 `OrderDetail.tsx`: barra de cuatro tramos con `orderStep`; «Confirmado» llena «Apartado».
- [x] 2.2 `OrdersScreen.tsx`: etapa en la fila, «Falta $X» o «Pagado» en dorado; «Apartar un pedido» junto a «Venta en tienda».
- [x] 2.3 `QuoteLists.tsx`: chevron en las filas de «Aceptadas» abiertas desde Pedidos; `kit.tsx`: `minWidth: 0` por pestaña.
- [x] 2.4 `10-flujos.md`: F-06 nombra el nuevo lugar de la fila; los toques no cambian (3).

## 3. Evidencia

- [x] 3.1 Vitest app `--pool=threads` 1267/1267, `src/flows` 9/9 y `tsc --noEmit` sin errores (14 dic). Prueba nueva: una aceptada con pedido no cuenta como «sin pedido».
- [x] 3.2 Edge en verde: order-detail (asserción de la barra actualizada), order-conversion, list-filters, mobile-taps 10/10 y lock-sheets 3/3. Capturas antes y después a 360, 320 y al 200 % en `docs/residencia/ux/propuestas/pulido/lote-2/`.
- [x] 3.3 Mutaciones 3/3 muertas: barra con «Confirmado» en «Armar», conteo sin descontar las que tienen pedido, «Liquidado» en vez de «Pagado».
- [x] 3.4 Revisión del PR #377, Major: el dorado no estaba fijado. `agendaAmount` y su prueba lo fijan; la mutación `paid = state !== 'cancelado'` ahora falla. Minors: «Pagado» en detalle, lista y comprobante; «Pagado de más» sin dorado; delta MODIFIED sobre «Falta cobrar» (archivar `polish-batch-one` primero).
- **Sin hacer, cancelada al cerrar (21 dic).** 3.5 Revisión adversarial de otro asiento, con sus dos mitades (código y diseño). **Motivo:** Parcial: el commit c0feea85 atiende una revisión de #377. No quedó escrito un cierre con 0 Blocker y 0 Major, así que no se da por hecha. #416 rehízo la agenda y las etapas.

## Cierre administrativo (21 de diciembre de 2026)

Ningún requisito se sincronizó: #416 volvió a definir las etapas y el renglón del pedido (`product/app/src/order/stage.ts`, `product/app/src/ui/OrderRow.tsx`). Lo vigente entra con `rehacer-experiencia-app`.

La puerta de archivo no pasa y no se cambió ningún `pending` de `readiness.json`: falta evidencia que nunca se tomó.
Se cierra por D-067, con las tareas sin hacer escritas como tales.
