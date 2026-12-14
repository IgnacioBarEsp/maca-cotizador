## 1. Gate y propuesta

- [x] 1.1 `npm run sdd:ready:propose -- --issue 349`: PASS 13 · FAIL 0 (14 dic), tras enriquecer #349 y sumarlo al Project.
- [x] 1.2 Regla 0 de 08 sobre AG-353 y 13-referentes: lista en #353; P-36 en `docs/residencia/ux/11-galeria.md`.

## 2. App

- [x] 2.1 `labels.ts`: `percentDifference`; `QuoteFlow.tsx`: distancia, «Ver la cotización para enviar», «Elige a la clienta» con chevron.
- [x] 2.2 `agenda.ts`: `nextDelivery`; `OrdersScreen.tsx`: próxima entrega, «Falta cobrar», «Venta en tienda» junto a la lista.
- [x] 2.3 `BudgetScreen.tsx` sin marcador; `Root.tsx` con ancho de lectura de 720 px.
- [x] 2.4 `flows/registry.ts` y `10-flujos.md`: el nombre nuevo; los toques no cambian.

## 3. Evidencia

- [x] 3.1 Vitest app `--pool=threads` 1261/1261, `src/flows` 9/9 y `tsc --noEmit` sin errores (14 dic).
- [x] 3.2 Edge en verde: list-filters, order-conversion, price-flow, quote-editor, budget-flow, client-relationships, quote-flow, quote-preview, special-dates, special-flow y mobile-taps. `test-payment-recovery.mjs` FAIL igual en origin/main (espera «Cambios que no se pudieron guardar»): previo, ajeno a este cambio. Capturas antes y después en `docs/residencia/ux/propuestas/pulido/lote-1/`.
- [ ] 3.3 Revisión adversarial de otro asiento, con sus dos mitades (código y diseño).
