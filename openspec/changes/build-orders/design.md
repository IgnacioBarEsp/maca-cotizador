## Context

- **What already works (after `#110` / `#112`):**
  - shared catalog, exact rational pricing engine, `quote`/`client` dictionary (`product/shared`), Direction B kit/theme (`product/app/src/ui/`), vocabulary test (`vocabulary.test.ts`) and share/haptics adapters (`E-012`, `E-014`, `E-015`);
  - D1 auxiliary tables `order_quote`, `folios`, `payment_reversal` and `devices.folio_high` already exist in `product/server/migrations/0001_init.sql`;
  - Worker (`sync.ts`) already tracks `order` as revision-protected and `payment` as append-only with `payment_reversal` idempotency, plus QA deployment in Ignacio's accounts at USD 0.
- **What does not exist yet (gaps verified in code):**
  - `dictionary.ts` currently validates only `setting`, `material`, `model`, `client` and `quote`; `order` and `payment` fall back to spike 2 000-char limits (`sync.ts:383`) without field dictionary or whole-record checks;
  - `sync.ts` still uses spike `ORDER_STATES` (`nuevo`, `en_espera_de_envio` instead of product's 7 states starting with `pendiente_anticipo`), rejects orders without `quoteId` (`prepareOrder` rejects `origin: 'plataforma'`), writes integer `folioReview: 1` instead of boolean, skips `quote.status === 'aceptada'` check on conversion, omits `createdBy === device.uid` checks on `order`/`payment`, and lacks `origin`/`createdAt`/`createdBy` immutability enforcement;
  - `product/app` has 4 bottom tabs (`Root.tsx`), no `order` repository/screens, no `RulesScreen` for `setting/global` operational rules, and no `expo-notifications` dependency (removed in `E-012`).
- **Ground truth (D-045, D-046, `exploracion-pedidos.md`):**
  - deck slides 11–12 and Direction B screens 5 (convert to order) and 6 (order tracking);
  - validated UX exploration (`diseno-pedidos/exploracion-pedidos.md` & `pedidos-prototipo.html`).
- **Calendar:** December 3 to December 10, 2026 (D-043), incorporating any confirmed defaults from the December 2–3 MACA session (`#35`/`#37`), right before production deployment and pilot (Dec 8–18).

## Goals / Non-Goals

**Goals:**
- Convert an accepted quote to an order in 3 brief steps without re-capturing recipe or price, and convert counter sales in 1 step (`HU-11`, `D-017`).
- Assign unique offline folios (`D<code>-NNNN`) and handle offline duplicate quote conversion (`order_quote`), folio collisions (`folioReview`), concurrent deposits and deleted orders cleanly (`D-035`).
- Let florists track 7 states, record informative payments (with effective date and append-only reversals), record `D-028` delivery evidence without photos/signatures, and share safe receipts without internal costs (`D-014`, `D-016`).
- Provide the `Hoy | Mañana | Semana` agenda, fast search by folio, «Flores e insumos por comprar», manual platform orders (`#94`), non-blocking operational rule warnings (`D-018`) and generic local/web alerts (`D-015`).

**Non-Goals:**
- Inventory deduction, supplier purchase orders, invoicing, payment processing or refunds.
- Client merging, retention anonymization or tombstone erasure (`#97`, `D-041`).
- Quoting by budget, special bouquet, reference image or multi-option message (`#48`, `#49`, `#92`).
- Public tracking URL (`#98`) or loading real MACA accounts/personal data (`D-019`, `D-039`).

## Decisions

1. **Four vertical, independently usable cuts (3–10 December).**
   - **Corte 1:** shared `order.ts`, `dictionary.ts`, `sync.ts` fixes + simulator, offline folio, 3-step wizard (`P1`–`P2`), counter sale (`HU-11`) and basic 5th tab `Pedidos`.
   - **Corte 2:** detail (`P4`), 7 states + backward correction, `D-028` delivery & cancel sheets (`P6`), append-only payments/reversals (`P5`), client orders list (`#91`), and safe receipt (`P7`).
   - **Corte 3:** full agenda (`P3`) with folio search & day summary, «Flores e insumos por comprar» (`P8`) and manual platform orders (`P9`).
   - **Corte 4:** «Mis reglas de entrega y pagos» (`P10`), 6 non-blocking rules (`ruleOverrides`), web alerts and `expo-notifications` generic reminders + vocabulary test extension.
   - **Why:** aligns data/Worker changes first (`10-data-model.md` §8) and ensures every 2-day slice leaves the app usable on a phone.

2. **One shared domain module `product/shared/src/domain/order.ts`.**
   - Owns the 7 states (`pendiente_anticipo`, `confirmado`, `en_produccion`, `listo`, `en_camino`, `entregado`, `cancelado`), valid forward transitions and backward corrections (requiring `stateHistory` entry with non-empty `reason`), derived balance (`totalCents - sum(payments)`), the florist-facing state names («Falta anticipo», «Confirmado», «En preparación», «Listo para recoger» or «Listo, falta enviarlo», «En camino», «Entregado», «Cancelado»), «Flores e insumos por comprar» aggregation (summing `lines` of `type === 'material'` across `confirmado`, `en_produccion`, `listo` and excluding `ajuste`), and pure evaluators for the 6 operational rules (`anticipo`, `anticipacion`, `turno`, `cambio_turno`, `liquidacion_envio`, `ventana_cancelacion`).
   - **Why:** both the app UI and Worker dictionary validation reuse one deterministic source of truth.

3. **Shared dictionary & Worker protocol completion for `order` and `payment` (`dictionary.ts`, `sync.ts`), zero D1 migration.**
   - **`dictionary.ts`:** adds `order` and `payment` to `DICTIONARY_ENTITIES`; sets `ENTITY_IMMUTABLE.order = ['quoteId', 'folio', 'origin']` and `SERVER_ONLY_FIELDS.order = ['folioReview', 'anonymizedAt']`; enforces `10-data-model.md` §4.6/§4.7 field types, `1–60` lines (16 KB JSON max, 32 KB record max), whole-record invariants (`totalCents === itemsCents + shippingCents`; `address` & `shiftId` required when `modality === 'envio'` unless `anonymizedAt` is set; hard requirements for `entregado` — `deliveredAt`, `receiverName`, plus `receiverRelation` on `envio` or `receiverName` when `pickupByOther` — and `cancelado` — `cancelledAt`, `cancelOutcome`; valid non-zero integer `amountCents` on `payment`).
   - **`sync.ts` fixes without extra D1 reads:**
     - `ORDER_STATES` matches the 7 product states of `order.ts`;
     - `prepareOrder` requires `quote.status === 'aceptada'` when `origin !== 'plataforma'` (already reading `quote` once), allows absent/null `quoteId` when `origin === 'plataforma'` (skipping `order_quote` write), rejects `quoteId` if `origin === 'plataforma'`, writes boolean `folioReview: true` on suffix assignment (fixing spike integer `1`), and accepts initial `state` (`pendiente_anticipo` or `confirmado`);
     - `planOperation` checks `op.fields.createdBy === device.uid` on `order` create and `payment` append;
     - `update` on `order` compares `before.state` vs `merged.state`: rejects transition not allowed by `order.ts` (`bad_state_transition`) and rejects backward correction unless `merged.stateHistory` adds an entry matching the transition with non-empty `reason`;
     - `product/server/test/` fixtures and 12-seed convergence simulator updated to emit valid `order`/`payment` records (including platform orders) within the 12-statement D1 budget (`RESERVED_PER_ATTEMPT = 12`).

4. **3-step conversion wizard & 1-step counter sale (`D-017`, `HU-11`).**
   - From `QuoteShareScreen` (`status === 'aceptada'`), «Convertir en pedido» launches 3 focused mobile steps (`1 · Entrega`, `2 · Quién recibe y tarjeta`, `3 · Anticipo y folio`) without re-entering lines or prices, copying `imageKeys` internally for production (`D-022`).
   - «Venta en tienda» from `Cotizar` / quote editor creates a `mostrador` quote (`clientId` optional per `10-data-model.md` §4.5), transitions `borrador -> aceptada` (already supported by `quote.ts:182`), and opens step 1 prefilled with `recoleccion` and today's date (`origin: 'mostrador'`).

5. **Offline unique folio & unlinked local fallback (`D-016`, `D-035`).**
   - Linked devices allocate `D<linkedCode>-<pad4(nextSeq)>` locally from `folioHighWater` (updated on link, pull and push) and persist the counter in store meta so offline orders never reuse a number on that installation. Server suffix (`D3-0142-B`) triggers a non-blocking warning banner in order detail via `folioReview`.
   - Unlinked local mode uses `L0-NNNN` cleanly for local exploration/tests without failing `dictionary.ts`, and local mode never pushes unlinked orders to remote until linked.

6. **7 order states, single next-step CTA, `D-028` delivery & `D-027` cancellation.**
   - Order detail elevates a single primary action button for the next logical step (`Confirmar con anticipo` → `Pasar a producción` → `Marcar listo para recoger` / `Marcar en espera de envío` → `Salió a envío` → `Marcar entregado`), placing «Volver a un estado anterior» under a secondary button with mandatory reason (`stateHistory`).
   - «Marcar entregado» asks only `deliveredAt` and `receiverName` (+ `receiverRelation` on `envio`, or `receiverName` when `pickupByOther` on `recoleccion`), displaying «No hace falta tomar foto ni pedir firma» (`D-028`). «Cancelar pedido» requires `cancelOutcome` (`credito` / `reembolso` / `ninguno`) and clarifies the app does not process refunds (`D-027`).

7. **Append-only payments, effective date & reversals (`D-014`, `D-035`).**
   - «Anotar pago» captures amount (> 0), method (`efectivo`, `transferencia`, `deposito`, `tarjeta`), `effectiveDate` (default today, quick chip `Ayer` or date for store staff cash), and optional note, showing «Lo anotaste tú» / «Lo anotó tu socia».
   - Corrections never mutate existing rows: «Anular pago» appends a `payment` with `-amountCents` and `reverses: originalId`; the UI hides/disables reversal on already-reversed rows (`payment_reversal` rejects duplicate attempts on Worker).

8. **Safe shareable order receipt (`D-016`, `D-022`, `CA-NOT-04`–`05`).**
   - `product/app/src/order/receipt.ts` and `OrderReceiptScreen.tsx` mirror `QuoteShareScreen` Direction B card: brand header, **Folio**, state tag, bouquet title, delivery schedule/modality, `Total` / `Pagado` / `Resta` (or `Liquidado ✓`), and «No incluye tus costos ni tus notas internas».
   - Client reference `imageKeys` stay excluded by default behind an explicit off-by-default toggle (`CA-NOT-04`). Sharing text/PNG works via `Share` / `expo-sharing` / clipboard without automated client messages (`D-016`), and an automated sentinel test verifies zero costs, margins, recipe lines, `ruleOverrides` or internal notes leak.

9. **5-tab navigation, Agenda & «Flores e insumos por comprar» (`D-015`, `D-046`).**
   - `Root.tsx` adds `{ id: 'pedidos', label: 'Pedidos', icon: 'pedidos' }` in middle tab position (icon already in `art.tsx`), keeping plain-state navigation (no Expo Router).
   - Agenda opens on `Hoy` (`Hoy | Mañana | Semana | Todos`) with day pending count/balance, «Última actualización» timestamp, and `SearchBox` matching folio (including suffixes `CA-PED-09`), client or bouquet.
   - «Flores e insumos por comprar» uses `KIND_GROUPS` from `labels.ts`, sums `material` lines across `confirmado`, `en_produccion` and `listo` (including `plataforma`, excluding `ajuste`), clarifies «No descuenta existencias de tienda», and avoids the banned word «materiales» (`vocabulary.test.ts`).

10. **Non-blocking operational rules & «Mis reglas de entrega y pagos» (`D-018`, `D-027`).**
    - «Mis reglas de entrega y pagos» in `Más` edits `setting/global` fields already seeded by `0003_seed_setting.sql` (`depositPercent`, `leadTimeHours`, `shifts`, `noDeliveryWeekdays`, `noDeliveryDates`, `specialDates`, `shiftChangeCutoff`, `cancelWindowHours`, `settleBeforeShipping`, `zones`).
    - All 6 operational rule violations warn in amber `Notice` + quick reason chips and append `{ rule, reason, at, by }` to `order.ruleOverrides` without blocking work (`D-018`).

11. **Local generic reminders, daily summary & web alerts (`D-015`, `#96`).**
    - `expo-notifications` `57.0.21` (MIT) runs behind `platform/notifications.ts` (no-op on web) + `notifications.native.ts`.
    - After every successful sync and foreground resume, cancels and reschedules upcoming local reminders using strictly generic non-PII text (`MACA: Hoy tienes N pedidos…`, `CA-SEG-03`), capped under iOS's 64-notification limit. Daily summary hour (`08:30` default) is stored locally per device in store meta so `setting/global` needs no dictionary delta.
    - Denied OS notification permission or disabled Android exact alarms surface a calm notice in `Pedidos` / `Mis reglas` (`CA-SEG-03`), while web shows an in-app alert strip at the top of `Pedidos`.

12. **Motion, haptics & accessibility continuity (`D-046`, `D-047`).**
    - Reuses `kit.tsx` UI-thread press feedback, extends `Tag` with `danger` tone (`#FBEAEA` / `#9B2C2C`), adds success haptics on order created, payment saved and delivery confirmed, keeps steppers/tabs/screens instant, and enforces ≥ 48 dp minHeight on monetary/numeric inputs (closing the two `E-015` accessibility minors).

### Rules taken from the installed skills

- `animate-expo` & `emil-design-eng`: reuse `D-047` tokens verbatim; no list stagger on daily agenda; instant response on steppers and tabs; gentle opacity fallback under reduced motion.
- `mobile-native`: keep 16 px+ inputs, `decimal`/`numeric`/`tel` keyboards, `touch-action: manipulation`, and real S21 Chrome inspection (`chrome://inspect`).
- `vocabulary.test.ts`: extend scanned sources to `src/order/**/*.ts` and `src/platform/notifications*.ts`, preserving zero banned system words.

### New dependencies

| Package | Exact version | License | Use | Note |
|---|---|---|---|---|
| `expo-notifications` | `57.0.21` | MIT | Local order reminders and daily summary on Android/iPhone (`#96`) | Matches `~57.0.21` in `bundledNativeModules.json` of `expo` 57.0.26; previously proven in E-009 spike. Adds Android `POST_NOTIFICATIONS` / `SCHEDULE_EXACT_ALARM` review in native build |

Not added: backend push service, `expo-calendar`, `expo-router`, `react-native-gesture-handler`.

## Risks / Trade-offs

- **[Offline duplicate conversion (`order_quote`)]** Two phones convert the same accepted quote while offline; the Worker rejects the second with `order_exists` + existing `order`. **Mitigation:** surface existing folio (`Ver pedido`) and reattach/guide any local offline payment cleanly without leaving an orphan draft order.
- **[Folio collision after restore (`folioReview`)]** Restored phones can repeat a sequence; Worker appends `-B`/`-C` and sets `folioReview: true`. **Mitigation:** non-blocking warning banner in order detail prompting the florist to notify the client if needed.
- **[Worker-first deployment order (`10-data-model.md` §8)]** App sending `order`/`payment` dictionary fields before Worker upgrade fails validation. **Mitigation:** Corte 1 updates and deploys Worker + shared dictionary first.
- **[iOS 64-notification cap & Android permission denials]** iOS ignores scheduled notifications past 64, and Android 15 may deny alarm/notification permissions. **Mitigation:** schedule only near-term agenda slots capped ≤ 40 notifications (leaving headroom), treat Agenda `Hoy` as source of truth (`D-015`), and show in-app fallback notice.
- **[New APK rebuild & 16 KB alignment]** Adding `expo-notifications` requires a native `preview` APK build. **Mitigation:** install/pin in task 0.3 and queue APK early alongside Corte 1, checking with `check-16kb-alignment.mjs`.
- **[Personal data retention gate (`D-019`, `D-039`)]** QA uses strictly fictitious clients, addresses and cards; real client/recipient data waits for MACA's Dec 2–3 retention confirmation (`#35`) and backup/restore rehearsal (`CA-CAL-08`).

## Migration Plan

1. Deploy `product/server` with completed `order`/`payment` dictionary & `sync.ts` rules first (`10-data-model.md` §8) — zero D1 migrations needed.
2. Deploy updated web static export and rebuilt `preview` APK pointing to the updated Worker.
3. **Rollback:** revert PR, roll Worker back to prior version (or wipe fictitious QA records) and reinstall prior APK.

## Open Questions (reversible assumptions confirmed in Dec 2–3 MACA session, `D-027`)

All items below ship with preloaded defaults from `E-007` / `seed.ts` and are editable if MACA adjusts them on Dec 2 or 3:
1. Retention periods (`retentionClientMonths: 24`, `retentionRecipientDays: 30`, `retentionOpenQuoteDays: 90` — `D-029`, `D-044`, blocking real personal data under `D-019`).
2. `Turno 1` start time (`11:30` vs `11:00`) and previous-night shift change cutoff (`20:00`) (`D-018`, `D-027`).
3. Wording of the 7 order state labels (`D-027`).
4. How much delivery address detail appears on the shared receipt for surprises (`D-016`).
5. Preferred default local hour for daily agenda summary (`08:30` default, editable per phone under `D-015`).
6. Apple developer account decision for native iOS vs home-screen web (`D-032`) and personal vs shared store tablet (`D-034`).
