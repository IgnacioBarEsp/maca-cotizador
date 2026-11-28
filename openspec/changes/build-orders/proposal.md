Originating issue: `#<issue-build-orders>` (borrador en `issue-pedidos.md`). It closes [#55](https://github.com/IgnacioBarEsp/maca-cotizador/issues/55), [#56](https://github.com/IgnacioBarEsp/maca-cotizador/issues/56), [#57](https://github.com/IgnacioBarEsp/maca-cotizador/issues/57), [#58](https://github.com/IgnacioBarEsp/maca-cotizador/issues/58), [#59](https://github.com/IgnacioBarEsp/maca-cotizador/issues/59), [#60](https://github.com/IgnacioBarEsp/maca-cotizador/issues/60), [#93](https://github.com/IgnacioBarEsp/maca-cotizador/issues/93), [#94](https://github.com/IgnacioBarEsp/maca-cotizador/issues/94), [#95](https://github.com/IgnacioBarEsp/maca-cotizador/issues/95) and [#96](https://github.com/IgnacioBarEsp/maca-cotizador/issues/96), and advances [#54](https://github.com/IgnacioBarEsp/maca-cotizador/issues/54) (recibo/comprobante compartible) and [#91](https://github.com/IgnacioBarEsp/maca-cotizador/issues/91) (pedidos en la ficha del cliente).

Dependencias: [#112](https://github.com/IgnacioBarEsp/maca-cotizador/issues/112) (`build-quoter`, cerrado e integrado antes de abrir este change; specs `product-quoting` y `product-experience` sincronizadas).

Plan maestro afectado: Residencia MACA 2026 ([plan de cierre](../../../docs/residencia/05-backlog-and-hours.md#plan-de-cierre-d-043), bloque del 3 al 10 de diciembre). Las horas oficiales viven en #56 a #60 y #93 a #96.

## Why

The quoter (#112) lets the florists price a bouquet and share it, yet accepted orders still live in paper notes, chat threads and memory, leading to forgotten orders and mixed-up addresses (E-007 H8, deck slides 11–12). Building orders, informative payments, shareable receipts, the agenda, the confirmed supplies summary, editable rules and local reminders closes the daily loop right before deployment and pilot.

## What Changes

- **Corte 1 — Dictionary, Worker, conversion, counter sale & folio** (#56, #58, #93):
  - shared `order` domain (`product/shared/src/domain/order.ts`) and full dictionary validation for `order` and `payment` (`dictionary.ts`);
  - Worker `sync.ts` updates: `quoteId` optional for `origin: 'plataforma'`, `folioReview` boolean, 7 product states (`D-027`), backward transition reasons, hard delivery/cancel checks, `createdBy` authorship, and updated 12-seed convergence simulator fixtures;
  - 3-step «Convertir en pedido» wizard from an accepted quote, 1-step «Venta en tienda» counter flow (`HU-11`), unique offline folio (`D3-0142`), and 5th bottom tab `Pedidos`.
- **Corte 2 — Tracking, delivery/cancel, payments & receipt** (#57, #59, #93):
  - order detail with timeline, single next-step primary action, contextual `listo` («Listo para recoger» / «Listo, falta enviarlo»), and backward correction with mandatory reason;
  - «Marcar entregado» (`deliveredAt`, `receiverName`, `receiverRelation` without photos/signatures per D-028) and «Cancelar pedido» (`cancelOutcome` without processing refunds per D-027);
  - append-only «Anotar pago» with `effectiveDate` and authorship, unique «Anular pago» reversal (`payment_reversal`), derived balance, and orders listed inside client files (#91);
  - safe shareable «Comprobante del pedido» (text + PNG, zero costs/notes, reference images off by default per CA-NOT-04, re-shareable on state updates).
- **Corte 3 — Agenda, supplies summary & platform orders** (#60, #94):
  - `Pedidos` agenda (`Hoy | Mañana | Semana | Todos`) with day summary, last-sync timestamp, and search by folio (including suffixes), client or bouquet;
  - «Flores e insumos por comprar» grouped by kind across `confirmado`, `en_produccion` and `listo` (including `plataforma`, excluding `ajuste`);
  - manual «Pedido de plataforma» capture without quote or deposit (`origin: 'plataforma'`).
- **Corte 4 — Operational rules & local/web alerts** (#95, #96):
  - «Mis reglas de entrega y pagos» in `Más` editing `setting/global`;
  - non-blocking evaluation of all 6 operational rules saving reasons in `ruleOverrides` (D-018);
  - generic local notifications + daily summary on mobile (`expo-notifications` 57.0.21, recalculated on sync, zero personal data), graceful denied-permission fallback, and web in-app alerts.

## Issues: in and out

| Issue | In this change | Why |
|---|---|---|
| #55 E7 Seguimiento | Closes | Umbrella epic whose leaf issues #56–#60 and #94–#96 are all delivered here |
| #56 Convertir en pedido | Closes | 3-step conversion from accepted quote, 1-step counter sale and `order_quote` conflict handling |
| #57 Estados y seguimiento | Closes | 7 product states, timeline, delivery evidence (D-028), cancellation outcomes and backward corrections |
| #58 Fecha, turno y entrega | Closes | Shifts, Monday rule, pickup/delivery, zones with suggested shipping, address and card message |
| #59 Pagos informativos | Closes | Append-only payments, effective date, authorship, reversal and derived balance |
| #60 Agenda y resumen | Closes | Hoy/Mañana/Semana agenda and «Flores e insumos por comprar» across active orders |
| #93 Folio y comprobante | Closes | Offline unique folio with suffix review (`D-016`) and shareable receipt without costs |
| #94 Canal externo | Closes | Manual platform orders without quote/deposit included in agenda and supplies summary |
| #95 Reglas configurables | Closes | Editable rules in `setting/global` and non-blocking warnings with `ruleOverrides` |
| #96 Avisos locales | Closes | Generic local reminders, daily summary, last-update time and web in-app alert strip |
| #54 Varios formatos | Advances | Adds order receipt sharing in text and PNG; multi-option quote (`CA-NOT-02`) belongs to next quoter change |
| #91 Ficha de cliente | Advances | Shows client orders alongside quotes; merging and deletion on request belong to #97 |
| #48, #49, #92 Cotizador 2 | Out | By budget, special bouquet, reference image and multi-option message remain in next quoter increment |
| #97 Retención y fusión | Out | Retention purges, erasure tombstones and two-device client merging remain in security/deploy block |
| #66 Reportes temporada | Out | Season reports (`CA-CAL-11`) belong to the quality/deployment block |
| #74, #75, #98 Público | Out | Conditioned public catalog and public tracking link remain out of baseline scope |

## Capabilities

### New Capabilities

- `product-orders`: quote-to-order conversion, counter sale, external platform capture, unique offline folio, 7 order states with corrections and delivery/cancel evidence, append-only payments/reversals with derived balance, safe shareable receipt, agenda, confirmed supplies summary, configurable non-blocking rules, local generic alerts and server dictionary validation for `order` and `payment`.

### Modified Capabilities

- `product-experience`: updates «Quoting first» so `BottomNav` activates all 5 working tabs (`Cotizar`, `Cotizaciones`, `Pedidos`, `Catálogo`, `Más`) and «Mis reglas de entrega y pagos» enters `Más`.
- `product-quoting`: updates «Quote states and history» with «Convertir en pedido» and counter sale (`entry: 'mostrador'`), and updates «Minimal client file» to list the client's orders alongside quotes.

## Impact

- **Code:**
  - `product/shared`: new `domain/order.ts`, expanded `dictionary.ts` (`order` & `payment` rules), and `protocol/types.ts` checks if needed;
  - `product/server`: updated `src/sync.ts` (`prepareOrder`, order state/payment validation, `createdBy` checks) and updated `test/` fixtures + 12-seed simulator;
  - `product/app`: `src/order/` (repository, offline folio, receipt text/image builder, local reminder scheduler), `src/platform/notifications*.ts`, 6 new/updated UI areas (`Pedidos` tab, 3-step wizard, detail/payments/delivery/cancel, `OrderReceiptScreen`, `SuppliesScreen`, `PlatformOrderScreen`, `RulesSettingsScreen`), updated `Root.tsx`, `QuoteShareScreen.tsx`, `ClientsScreen.tsx`, `MoreScreen.tsx`, `kit.tsx` (`danger` tag + 48 px input targets) and extended `vocabulary.test.ts`.
- **New dependency:** `expo-notifications` `57.0.21` (MIT, pinned from installed `expo` 57.0.26 `bundledNativeModules.json`; already validated in E-009 spike). Adds native code, requiring a rebuilt preview APK and 16 KB alignment check.
- **Data:** zero D1 schema migrations (`order_quote`, `folios`, `payment_reversal` and `records` already exist in `0001_init.sql`). Worker MUST deploy before the app (`10-data-model.md` §8). QA uses fictitious data only until MACA confirms retention (`D-019`, `D-039`).
- **Deployment & Rollback:** deploy updated Worker, web bundle and rebuilt APK to Ignacio's USD 0 QA accounts first; rollback reverts the PR, restores previous Worker version (or clears fictitious QA records) and installs previous APK.
- **Non-goals:** inventory stock deduction, supplier purchasing, automated client messaging, payment processing/refunds, client merge/anonymization (`#97`), public tracking link (`#98`), real MACA accounts or real personal data (`D-019`).
