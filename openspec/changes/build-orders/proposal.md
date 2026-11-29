Originating issue: `#<issue-build-orders>` (borrador en `issue-pedidos.md`). It closes [#55](https://github.com/IgnacioBarEsp/maca-cotizador/issues/55), [#56](https://github.com/IgnacioBarEsp/maca-cotizador/issues/56), [#57](https://github.com/IgnacioBarEsp/maca-cotizador/issues/57), [#58](https://github.com/IgnacioBarEsp/maca-cotizador/issues/58), [#59](https://github.com/IgnacioBarEsp/maca-cotizador/issues/59), [#60](https://github.com/IgnacioBarEsp/maca-cotizador/issues/60), [#93](https://github.com/IgnacioBarEsp/maca-cotizador/issues/93), [#94](https://github.com/IgnacioBarEsp/maca-cotizador/issues/94), [#95](https://github.com/IgnacioBarEsp/maca-cotizador/issues/95) and [#96](https://github.com/IgnacioBarEsp/maca-cotizador/issues/96), and advances [#54](https://github.com/IgnacioBarEsp/maca-cotizador/issues/54) (recibo/comprobante compartible) and [#91](https://github.com/IgnacioBarEsp/maca-cotizador/issues/91) (pedidos en la ficha del cliente).

Dependencias: [#112](https://github.com/IgnacioBarEsp/maca-cotizador/issues/112) (`build-quoter`, cerrado e integrado antes de abrir este change; specs `product-quoting` y `product-experience` sincronizadas).

Plan maestro afectado: Residencia MACA 2026 ([plan de cierre](../../../docs/residencia/05-backlog-and-hours.md#plan-de-cierre-d-043), bloque del 3 al 10 de diciembre). Las horas oficiales viven en #56 a #60 y #93 a #96.

## Why

The quoter (#112) lets the florists price a bouquet and share it, yet accepted orders still live in paper notes, chat threads and memory, leading to forgotten orders and mixed-up addresses (E-007 H8, deck slides 11–12). A pilot-first order loop closes the urgent daily gap; platform intake, expanded supplies, full rule configuration and alert parity follow only after the scope gate, without silently removing the remaining D-024/D-043 promises.

## What Changes

- **Primer entregable — piloto verificable, objetivo 8 de diciembre** (#56–#59, #60 básico, #93):
  - conversión propia y «Venta en tienda» con una sola confirmación final, folio, estado, pago/saldo, comprobante, agenda `Hoy | Mañana` con búsqueda y avisos locales genéricos;
  - estados y etiquetas de Ignacio, entrega/cancelación y reversas; captura completa antes de «Guardar venta»;
  - conversión/folio/outbox locales en una transacción y confirmación del Worker en un `D1.batch()` idempotente. Pago vs baja también tiene una guarda en el mismo batch. Fallar/reintentar nunca deja venta o pago a medias ni duplica registros.
  - primer corte en dos dispositivos, APK preview si entran avisos nativos, 16 KB y prueba física como gates. E-017 y contrato visual abiertos desde el inicio de pantallas.
- **Después del piloto, aprobación explícita antes de iniciar** (#60 ampliado, #94–#96):
  - resumen «Flores e insumos por comprar» convertido con unidades racionales desde cada snapshot; captura de plataforma;
  - seis reglas configurables completas, resumen diario y paridad web.
  - No se quitan promesas de D-024/D-043: Ignacio registra aprobador, responsable, fecha y objetivo de finalización en la sesión del 2–3 de diciembre. Si no se aprueba o no hay capacidad, el alcance sigue abierto para la entrega y no se declara piloto-ready.

## Issues: in and out

| Issue | In this change | Why |
|---|---|---|
| #55 E7 Seguimiento | Advances | Pilot daily loop lands first; platform, extended summary/rules and alert parity remain gated post-pilot |
| #56 Convertir en pedido | Closes for pilot flow | Conversion from accepted quote, counter sale, atomic durable confirmation and canonical conflict recovery |
| #57 Estados y seguimiento | Closes | 7 product states, timeline, delivery evidence (D-028), cancellation outcomes and backward corrections |
| #58 Fecha, turno y entrega | Closes | Shifts, Monday rule, pickup/delivery, zones with suggested shipping, address and card message |
| #59 Pagos informativos | Closes | Append-only payments, effective date, authorship, reversal and derived balance |
| #60 Agenda y resumen | Advances | Pilot `Hoy`/`Mañana`, search and update semantics; extended weeks/supplies summary after approval |
| #93 Folio y comprobante | Closes for pilot | Offline folio reused from atomic allocator; public-projection receipt in text/card/PNG |
| #94 Canal externo | Advances | Platform orders deferred until identity/uniqueness decision and explicit scope approval |
| #95 Reglas configurables | Advances | Full six-rule settings/evaluators post-pilot, with precedence and single deposit authority |
| #96 Avisos locales | Advances | Generic local reminders in pilot; daily summary and web parity post-pilot |
| #54 Varios formatos | Advances | Adds order receipt sharing in text and PNG; multi-option quote (`CA-NOT-02`) belongs to next quoter change |
| #91 Ficha de cliente | Advances | Shows client orders alongside quotes; merging and deletion on request belong to #97 |
| #48, #49, #92 Cotizador 2 | Out | By budget, special bouquet, reference image and multi-option message remain in next quoter increment |
| #97 Retención y fusión | Out | Retention purges, erasure tombstones and two-device client merging remain in security/deploy block |
| #66 Reportes temporada | Out | Season reports (`CA-CAL-11`) belong to the quality/deployment block |
| #74, #75, #98 Público | Out | Conditioned public catalog and public tracking link remain out of baseline scope |

## Capabilities

### New Capabilities

- `product-orders`: atomic quote-to-order conversion and counter sale, unique offline folio, 7 order states with corrections and delivery/cancel evidence, append-only payments/reversals with derived balance, privacy-projected receipt, pilot agenda and generic local alerts; gated post-pilot platform capture, extended supplies summary and configurable rules; server dictionary validation for `order` and `payment`.

### Modified Capabilities

- `product-experience`: updates «Quoting first» to use four working tabs (`Cotizar`, `Pedidos`, `Catálogo`, `Más`), with «Pedidos» replacing «Cotizaciones» and «Mis reglas de entrega y pagos» in `Más`.
- `product-quoting`: moves the searchable, state-filterable quote history into `Cotizar` under «Tus cotizaciones», with a visual-contract redesign; retains «Convertir en pedido» for accepted quotes and «Ver pedido» after conversion, counter sale (`entry: 'mostrador'`), and the client's orders alongside quotes in «Minimal client file».

## Impact

- **Code:**
  - `product/shared`: new `domain/order.ts`, expanded `dictionary.ts` (`order` & `payment` rules), and `protocol/types.ts` checks if needed;
  - `product/server`: updated `src/sync.ts` (`prepareOrder`, order state/payment validation, `createdBy` checks) and updated `test/` fixtures + 12-seed simulator;
  - `product/app`: `src/order/` (repository, offline folio, receipt text/image builder, local reminder scheduler), `src/platform/notifications*.ts`, 6 new/updated UI areas (`Pedidos` tab, 3-step wizard, detail/payments/delivery/cancel, `OrderReceiptScreen`, `SuppliesScreen`, `PlatformOrderScreen`, `RulesSettingsScreen`), updated `Root.tsx`, `QuoteShareScreen.tsx`, `ClientsScreen.tsx`, `MoreScreen.tsx`, `kit.tsx` (`danger` tag + 48 px input targets) and extended `vocabulary.test.ts`.
- **New dependency:** `expo-notifications` `57.0.21` (MIT, pinned from installed `expo` 57.0.26 `bundledNativeModules.json`; already validated in E-009 spike). Adds native code, requiring a rebuilt preview APK and 16 KB alignment check.
- **Data:** zero D1 schema migrations (`order_quote`, `folios`, `payment_reversal` and `records` already exist in `0001_init.sql`). Worker MUST deploy before the app (`10-data-model.md` §8). QA uses fictitious data only until MACA confirms retention (`D-019`, `D-039`).
- **Deployment & Rollback:** deploy updated Worker, web bundle and rebuilt APK to QA first; rollback restores the prior Worker and APK with synced orders preserved, and is verified against those records.
- **Non-goals:** inventory stock deduction, supplier purchasing, automated client messaging, payment processing/refunds, client merge/anonymization (`#97`), public tracking link (`#98`), real MACA accounts or real personal data (`D-019`).

## Pilot boundary and safety gates

The minimum pilot includes own-quote conversion and counter sale; folio; Ignacio's state names; informative payments and balance; shareable receipt; `Hoy`/`Mañana`; and generic local alerts. The following are not pilot acceptance criteria unless the Dec 2–3 scope gate explicitly approves them: platform capture, expanded supplies/weekly summary, full configurable-rule suite and daily-summary/web-alert parity. No approval is presumed. Ignacio owns recording the approval decision, owner, due date and recovery target. Release claims must distinguish pilot from later completion.

The public receipt is an allowlisted projection shared by message text, preview/card and PNG; phone, recipient, full address, delivery references and personal card remain excluded by default. All notification payloads contain counts/shifts only. The Worker uses one transactional/idempotent conversion batch and a conditional active-order payment batch. Evidence is required for rollback, partial failure, retry and both payment/deletion race orders.
