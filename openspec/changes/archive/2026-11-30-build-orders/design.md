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

1. **Pilot-first delivery, independently usable increments (3–10 December).**
   - **Pilot gate, targeted by Dec 8:** own-quote conversion and counter sale; atomic folio/order creation; Ignacio's seven state labels and delivery/cancel evidence; informative payments, balance and reversals; safe receipt; `Hoy`/`Mañana` agenda and search; generic local alerts. Open E-017 and compare the first screen against the visual contract as soon as screens start. Test the end-to-end flow early on two devices.
   - **After the pilot, only with explicit scope approval:** external-platform capture, expanded `Semana`/`Todos` and supplies summary, all six editable operational rules, web alert parity and daily-summary scheduling. Ignacio owns the approval request and recovery plan: record approval/scope and a dated completion target in the Dec 2–3 session; target completion by Dec 10 only if that capacity is confirmed. If approval or capacity is absent, keep these promises in the release plan and do not represent them as pilot-ready.
   - Generate the `expo-notifications` preview APK in the first cut if native alerts are in the pilot; 16 KB alignment and a physical two-device/S21 check are release gates, not follow-up evidence.
   - **Why:** the first delivery proves the minimum daily loop before the Dec 8 quality/deployment block; no cut silently overrides D-024/D-043.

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

4. **Capture first, then confirm a durable conversion (`D-017`, `HU-11`, CA-PED-03).**
   - Collect and validate all order details before the final «Guardar venta» action. The final action creates one durable, idempotent local intent: quote acceptance when applicable, order snapshot, folio, outbox item and local records commit in one local-store transaction; a retry reuses the same operation ID and cannot create a second order or payment.
   - For a linked device, the Worker applies conversion as one D1 `batch()` transaction: accepted quote validation/update where needed, `applied_ops` idempotency marker, order record, change log, `order_quote`, `folios` and `devices.folio_high`. Never acknowledge a successful prefix as a completed sale. A batch failure rolls back every statement; a retry returns the canonical result. Keep within the 12-statement per-attempt budget.
   - Existing accepted quotes retain their frozen quote snapshot. A counter sale creates its `mostrador` quote as accepted in the same local durable intent as the order; the client is optional and pickup/today are defaults. If a network failure leaves only a local outbox intent, label it «Pendiente de sincronizar» with retry/recovery controls; never imply it is remotely confirmed.
   - The server derives/copies recipe lines, client, bouquet/model/size and internal image references from the accepted quote row, and validates any submitted snapshot against it. Only delivery, schedule, recipient/card, shipping and payment data are order-entry fields. Platform orders remain an explicitly separate path with their own recipe snapshot.

5. **Reuse atomic folio allocation and distinguish practice folios (`D-016`, `D-035`).**
   - Reuse `SyncEngine.createOrder` and shared `formatFolio`: the folio, local high-water mark and outbox are committed in one local-store transaction; allocation uses `max(localHigh, serverHigh) + 1`, with remote high-water delivered by link/pull. Do not add a separate counter or rewrite folios on push.
   - `L0-NNNN` is a visibly marked practice-only folio, never pushable to an account. Linking clears practice storage as the current session flow does. If the Worker assigns a suffix (`-B`, `-C`), show the canonical folio and a non-blocking notice; search accepts both the base and full suffixed value.

6. **7 order states, single next-step CTA, `D-028` delivery & `D-027` cancellation.**
   - Order detail elevates a single primary action button for the next logical step (`Anotar anticipo` → `Confirmar pedido` → `Pasar a producción` → `Marcar listo para recoger` / `Marcar en espera de envío` → `Salió a envío` → `Marcar entregado`), placing «Volver a un estado anterior» under a secondary button with mandatory reason (`stateHistory`).
   - «Marcar entregado» asks only `deliveredAt` and `receiverName` (+ `receiverRelation` on `envio`, or `receiverName` when `pickupByOther` on `recoleccion`), displaying «No hace falta tomar foto ni pedir firma» (`D-028`). «Cancelar pedido» requires `cancelOutcome` (`credito` / `reembolso` / `ninguno`) and clarifies the app does not process refunds (`D-027`).

7. **Append-only payments, safe balance and visible rejected captures (`D-014`, `D-035`).**
   - A normal payment must be a positive safe integer in cents. A negative payment is valid only as the exact negative of an existing positive payment on the same order, with `reverses` set to that payment; `payment_reversal` makes the reversal unique and idempotent. A second attempt says «Ya se anuló este pago».
   - Preserve independent offline deposits from both devices. If their sum exceeds the total, show the actual negative balance as «Pagado de más»; disable «Liquidar restante» unless the derived balance is positive. Never silently cap or discard a payment.
   - A payment append and the active-order check are one conditional D1 batch. The payment row is inserted only while the order is active; if deletion wins, rollback the complete batch, retain the rejected capture in the device's durable review queue, show it after restart, and do not count it. If payment wins first, preserve it and then allow deletion. Reconcile a rejected payment only after a person confirms it was not already recorded; never auto-relink.

8. **One public projection for every receipt surface and notification (`D-016`, `D-022`, `CA-NOT-04`–`05`).**
   - Build one allowlisted public projection and use it for message text, the on-screen card, generated PNG and previews. Exclude phone, recipient, full address, delivery references, personal card and internal notes by default until MACA confirms their scope. Reference photos are off by default, may be selected only when the quote's sharing consent permits it, and the exact selection/result appears in preview and is identical across text/card/PNG.
   - Sentinel tests inspect all three generated surfaces and the preview, including hidden fields and photo markers. Full notification payloads use counts and shifts only; never include client or recipient data. Clear scheduled/profile alerts on sign-out or permission revocation.

9. **4-tab navigation, pilot agenda and correctly normalized supplies (`D-015`, `D-046`).**
   - `Root.tsx` keeps four bottom tabs in this order: `Cotizar`, `Pedidos`, `Catálogo`, `Más`. `Pedidos` replaces `Cotizaciones` in the second position (icon already in `art.tsx`); navigation stays plain-state (no Expo Router).
   - The `Cotizar` screen keeps the three quoting paths, `Borradores` and `Por responder`, and adds `Tus cotizaciones` to open the searchable, state-filterable quote history.
   - History entries use paper cards with the bouquet photo, editorial-serif bouquet name, a protagonist price in the `color.softGold` panel and the quote state. State filters use one segmented control or a menu, never seven separate pills. A converted accepted quote offers `Ver pedido`; an accepted quote not yet converted retains `Convertir en pedido`.
   - Extend `designContract.test.ts` to guard the four-tab order and quote-history card, filter and accepted-order patterns. Compare Galaxy S21 captures with the visual contract in E-017.
   - Pilot agenda opens on `Hoy`, includes `Mañana` and search by folio/base/suffix, client or bouquet. Define `Semana` as Monday–Sunday in `America/Mexico_City`; order by local date, then configured shift and time. «Última actualización» means the last successful pull; local captures show their own capture time and never masquerade as a pull.
   - For the post-pilot supplies summary, normalize each material line with its immutable `unitsPerPackage` snapshot using exact `Rational` arithmetic into its recipe unit. Aggregate only equal recipe units; flag incomparable units rather than adding them. Exclude `ajuste` and cancelled orders; include platform orders only when that separately approved feature ships. Search includes cancelled orders under history, but cancelled records never count as active.

10. **Non-blocking operational rules & «Mis reglas de entrega y pagos» (`D-018`, `D-027`).**
    - «Mis reglas de entrega y pagos» in `Más` edits `setting/global` fields already seeded by `0003_seed_setting.sql` (`depositPercent`, `leadTimeHours`, `shifts`, `noDeliveryWeekdays`, `noDeliveryDates`, `specialDates`, `shiftChangeCutoff`, `cancelWindowHours`, `settleBeforeShipping`, `zones`).
    - All 6 operational rule violations warn in amber `Notice` + quick reason chips and append `{ rule, reason, at, by }` to `order.ruleOverrides` without blocking work (`D-018`).

11. **Pilot local alerts with private payloads (`D-015`, `#96`).**
    - `expo-notifications` `57.0.21` (MIT) runs behind `platform/notifications.ts` (no-op on web) + `notifications.native.ts`.
   - For the pilot, after each successful sync and foreground resume, cancel/reschedule near-term local reminders using generic text and counts/turns only, capped below iOS's 64-notification limit. The expanded daily summary and web parity are post-pilot items pending the scope gate above.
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

- **[Offline duplicate conversion (`order_quote`)]** Two phones convert the same accepted quote while offline; the Worker rejects the second with `order_exists` + existing `order`. **Mitigation:** keep the losing order/payment visible for review, open the winner's canonical folio via «Ver pedido», and reconcile a payment only after human confirmation that it was not already recorded.
- **[Folio collision after restore (`folioReview`)]** Restored phones can repeat a sequence; Worker appends `-B`/`-C` and sets `folioReview: true`. **Mitigation:** non-blocking warning banner in order detail prompting the florist to notify the client if needed.
- **[Worker-first deployment order (`10-data-model.md` §8)]** App sending `order`/`payment` dictionary fields before Worker upgrade fails validation. **Mitigation:** Corte 1 updates and deploys Worker + shared dictionary first.
- **[iOS 64-notification cap & Android permission denials]** iOS ignores scheduled notifications past 64, and Android 15 may deny alarm/notification permissions. **Mitigation:** schedule only near-term agenda slots capped ≤ 40 notifications (leaving headroom), treat Agenda `Hoy` as source of truth (`D-015`), and show in-app fallback notice.
- **[New APK rebuild & 16 KB alignment]** If native reminders enter the pilot, `expo-notifications` requires a native `preview` APK build. **Mitigation:** install/pin in task 0.3, build in the first cut, and make `check-16kb-alignment.mjs` plus physical S21/two-device verification explicit gates.
- **[Personal data retention gate (`D-019`, `D-039`)]** QA uses strictly fictitious clients, addresses and cards; real client/recipient data waits for MACA's Dec 2–3 retention confirmation (`#35`) and backup/restore rehearsal (`CA-CAL-08`).

## Migration Plan

1. Deploy `product/server` with completed `order`/`payment` dictionary & `sync.ts` rules first (`10-data-model.md` §8) — zero D1 migrations needed.
2. Deploy updated web static export and rebuilt `preview` APK pointing to the updated Worker.
3. **Rollback:** revert PR, restore the prior Worker version and reinstall the prior APK without deleting already-synced order data; prove behavior with orders already synchronized.

## Open Questions (reversible assumptions confirmed in Dec 2–3 MACA session, `D-027`)

All items below ship with preloaded defaults from `E-007` / `seed.ts` and are editable if MACA adjusts them on Dec 2 or 3:
1. Retention periods (`retentionClientMonths: 24`, `retentionRecipientDays: 30`, `retentionOpenQuoteDays: 90` — `D-029`, `D-044`, blocking real personal data under `D-019`).
2. `Turno 1` start time (`11:30` vs `11:00`) and previous-night shift change cutoff (`20:00`) (`D-018`, `D-027`).
3. Wording of the 7 order state labels (`D-027`).
4. How much delivery address detail appears on the shared receipt for surprises (`D-016`).
5. Preferred default local hour for daily agenda summary (`08:30` default, editable per phone under `D-015`).
6. Apple developer account decision for native iOS vs home-screen web (`D-032`) and personal vs shared store tablet (`D-034`).

## Red-team corrections — binding decisions

These decisions supersede any conflicting earlier sentence in this document and are the implementation contract for this change.

- **B1 — conversion atomicity:** capture all sale/order data before «Guardar venta». Locally persist the quote acceptance (for a counter sale), order, folio and one idempotent outbox intent in one store transaction. On sync, apply the logical conversion through one Worker operation and one D1 `batch()`, including its `applied_ops` marker and all quote/order/index/folio writes. A failed statement aborts the batch; a retry with the same operation ID returns the same canonical order. No partial-success prefix is a completed sale. If it remains local-only, show a durable pending/recovery state and never create duplicates on retry. Evidence: injected interruption before/after local commit, a failing D1 statement, partial-response simulation and same-ID retry; assert exactly one accepted quote/order/folio and no duplicate payment.
- **B2 — payment/delete race:** in the payment batch, conditionally insert the payment only if the referenced order is active, then guard the conditional insert; keep `applied_ops`, payment row, reversal index and change log in that same batch. The pre-read is advisory, not the invariant. D1 rollback removes every prefix when delete wins. Record rejection durably for human review and surface it after app restart without including it in balance. Evidence: race both orders (payment then delete and delete then payment), retry, reversal and restart; query records and `payment_reversal` to prove exactly one valid outcome.
- **M1:** derive/copy the quote-owned recipe, client, title/model/size, image references and frozen item price from the already-read accepted quote; compare the complete inherited snapshot, not just `status`. Permit edits only to order-specific delivery, schedule, recipient/card, shipping and payment inputs. Test forged lines/amount/client/model/image, both quoted origins and independent platform capture.
- **M2:** `order_quote` remains reserved when its order is soft-deleted/cancelled, so that quote cannot create a second order. On duplicate conversion show «Ver pedido» with the winner's canonical folio, schedule, instructions and agenda link. Keep losing-device payments in a review queue; only a human can reconcile after confirming no duplicate. A new quote version is the path to another order. Test duplicate sync with pending payments and after deletion.
- **M3:** reuse `createOrder`/`formatFolio`, not a second allocator. Mark `L0-NNNN` as practice-only; linking clears it and no L0 order is uploaded. A server suffix produces a notice with the final folio. Test two local devices, concurrent creates, restore, first link and base/suffix search.
- **M4:** accept only positive safe-integer cents for a normal payment or an exact negative reversal of an existing positive payment on the same order. Keep concurrent deposits even when they overpay; show «Pagado de más», and disable «Liquidar restante» at balance ≤ 0. Explain second reversal as «Ya se anuló este pago». Test overpayment, zero balance and duplicate reversal.
- **M5:** preserve existing `stateHistory` and append one entry for every transition/correction, with matching from/to, reason when backward, capture instant and authenticated actor. Stamp delivery with both effective UTC `deliveredAt` and UTC `deliveryCapturedAt`/`deliveryCapturedBy`; bind actors to the authenticated session. `deliveryDate`, shift and payment `effectiveDate` are local calendar values in `America/Mexico_City`; capture/audit timestamps are UTC. The existing six-hour future-clock allowance covers quote transition instants (`sentAt`, `acceptedAt`, `closedAt`) and is reused for newly captured audit instants (`createdAt`, `stateHistory.at`, `deliveryCapturedAt`); it does not apply to effective delivery instants or local payment dates, which cannot be future. Allow genuinely late offline effective dates. Test future clocks, delayed offline capture and Mexico City midnight.
- **M6:** use one allowlisted public projection for text/card/PNG and preview. By default exclude phone, recipient, full address, delivery references and personal card. A selected reference photo is allowed only if consent exists and the preview shows exactly what will leave the device. Full notification payloads contain counts/turns only; clear profile alerts on sign-out/revocation. Test sentinel values in text, card pixels/content, PNG and notification payload.
- **M7:** pilot scope and gates are the pilot-first cut above. Retain counter sale and generic local alerts because the pilot minimum requires them. Platform capture, expanded supplies summary, all configurable rules and daily summary/web parity are post-pilot only after explicit approval; Ignacio records approver, owner, date and completion target at the Dec 2–3 scope gate. Do not silently change D-024/D-043. Open E-017 and the visual contract before first screen work; preview APK in first cut, 16 KB and physical S21/two-device checks are explicit gates.
- **M8:** keep the current confirmation dialog for «Ya aceptó» / «No le interesó». «Hacer otra versión» refreshes recipe-line snapshots/references at current catalog prices as the repository does, but preserves the negotiated final price and reason; never silently reset the agreed amount. After acceptance offer «Convertir en pedido»; after conflict show «Ver pedido» and the canonical folio. Test canceling the confirmation, refreshed line prices with retained negotiation, offline conversion and canonical-order recovery.
- **M9:** aggregate quantities in exact rational arithmetic using each line's frozen `unitsPerPackage`; group only matching recipe units and visibly flag incompatible units. Test unit+package lines, a later package-size change, platform orders, `ajuste` and cancelled orders.
- **m1:** align every CTA with the seven labels in this design; «En camino» is shipping-only. Require receiver name for shipping or pickup by another person. «Continuar sin anticipo» asks for the reason and records the exception. Saving an advance returns directly to the contextual «Confirmar pedido» action.
- **m2:** reuse `RecipeRow`, `Stepper` and the cream-gold panel per `docs/residencia/ux/07-contrato-visual.md`; extend `designContract.test.ts` to guard the order wizard, agenda, payments and receipt. Compare those screens in E-017 / S21.
- **m3:** define weeks Monday–Sunday in Mexico City, sort by local date/shift/time, distinguish last successful pull from local capture time, and expose cancelled orders in searchable history without counting them active.
- **m4:** precedence is special-date override > closed date/weekday > ordinary zone/shift availability; a post-cutoff shift change applies the next eligible shift. `setting/global` is the sole authority for deposit percent; remove duplicate editable deposit ownership from «Mis reglas». Add CA-PED-10 for suggested and manually corrected shipping.
- **m5:** measure CPU and D1 statements for mixed batches, contention and partial responses; keep the 50-statement request and 12-statement attempt ceilings. Exercise rollback to the previous Worker with synced orders and record evidence in E-017; deleting QA data is not rollback evidence.
- **Q1 — reversible assumption for Dec 2–3:** cancelled orders cannot be reopened; a correction of «Entregado» requires a reason, preserves original effective/capture audit and actor, recalculates reminders from the corrected state, and stops reminders while cancelled. Confirm the terminal-state matrix in the MACA session.
- **Q2 — reversible assumption for Dec 2–3:** preferences and permission status are per device; do not deduplicate notifications across phones. With denied permission or no Apple account, keep the in-app agenda/source of truth and show a calm explanation. Confirm device expectations in session.
- **Q3 — reversible assumption for Dec 2–3:** `originRef` is optional and non-unique; warn on a likely duplicate but let the user review/edit before saving. Do not impose platform-wide uniqueness without MACA's identity decision.

## Decisiones de implementación

El kit de escritura de Pedidos mantiene el foco dorado de dos píxeles. En web suprime el contorno del navegador solo en esas filas. Los campos de texto libre crecen hasta cuatro líneas y vuelven al inicio al perder el foco. Los nombres conservan una sola línea y vuelven a mostrar el principio en web sin cambiar su valor.

- La app habilita escrituras de órdenes y pagos tras recibir `orders-v1` en una descarga autenticada. Conserva la capacidad en el dispositivo para la captura sin conexión. Envía las escrituras de Pedidos en un sobre de versión `2`. Un Worker anterior rechaza ese sobre antes de escribir. El dispositivo conserva las capturas y sigue enviando cotizaciones con el sobre `1`. Si una respuesta confirma el pedido sin acreditar el anticipo en `related`, la app guarda el importe para revisión y lo excluye del saldo hasta reconciliarlo.
- El inventario de QA del 29 de noviembre contó 4 pedidos y 6 pagos activos y detectó cero estados antiguos, `folioReview` numéricos y pagos sin los campos requeridos. Se omite el adaptador para esos formatos y la agenda avisa si recibe registros que no puede mostrar.
- El Worker sirve un solo negocio, MACA. La lista permitida de cuentas MACA delimita qué identidades pueden leer y operar en su espacio compartido. La autoría de cada pedido, pago y evento identifica a la persona autenticada que actuó, y la colaboración entre las socias está prevista.
- Cada entrega agrega un evento a `deliveryHistory`. Si un pedido de v0.3.0 conserva solamente los campos de la última entrega, esos campos se usan como prefijo al agregar la siguiente. El Worker compara eventos previos y liga el evento nuevo al autor autenticado. El historial del detalle muestra ambas capturas tras una corrección.
- Se admite sobrepago manual y concurrente. El tope de cada pago es `Number.MAX_SAFE_INTEGER` centavos y el total se deriva con `BigInt` hasta formatearlo. «Liquidar restante» sólo se habilita con saldo positivo.
- Si se borra la cotización antes de sincronizar la conversión, Pedidos conserva la captura rechazada y su anticipo. Se puede abrir otro borrador con la receta y el importe congelados y consultar los datos de entrega en la captura. El anticipo requiere revisión humana antes de volver a anotarlo.
- Los campos de importe empiezan vacíos con la pista `0.00`. La sugerencia de anticipo vive en «Usar anticipo de $…» y el total con envío permanece encima de la acción de guardado. Mostrador va directo de Entrega a Anticipo en recolección propia. «Añadir tarjeta o quien recoge» abre el paso opcional. El panel del anillo coloca la etiqueta arriba del importe para darle toda la anchura de su columna.

- D-049 traslada la confirmación de supuestos reversibles al formulario y a la videollamada. La confirmación 0.2 queda como excepción manual en [readiness.json](readiness.json), con Ignacio como responsable y registro en [#35](https://github.com/IgnacioBarEsp/maca-cotizador/issues/35#issuecomment-7265187281).
- La venta local se guarda con una nueva cotización de mostrador y el pedido. IndexedDB cifra ambos snapshots, incluido el que viaja dentro de la intención. El Worker devuelve el pedido desde el mismo lote para mantener el máximo de 12 sentencias y reserva la conversión incluso tras una baja.
- Si la florista anota un importe recibido en el asistente, se guardan pago, folio, pedido y, cuando corresponde, la cotización de mostrador en la misma intención local y el mismo lote D1. Si gana otra conversión, el importe queda fuera del saldo y aparece en «Pagos por revisar». En el asistente la fecha del pago es hoy en Ciudad de México. Para fechas anteriores se usa «Anotar pago» desde el pedido.
- La interfaz muestra «Por guardar en tu cuenta» mientras el pedido vive solo en este teléfono. Es el estado pendiente local del diseño, con el vocabulario de la app.
- La spec del piloto requiere avisos nativos. Se fija `expo-notifications` en `57.0.21`. Se reutilizó el SDK de QA para un APK arm64 local con alineación de 16 KB. El APK preview con configuración de QA y sus pruebas físicas corresponden al siguiente turno de revisión.
- Los avisos nacen apagados en cada teléfono. Cuando se activan, cuentan pedidos confirmados, en preparación, listos o en camino. Se programan 30 minutos antes de cada turno próximo de Hoy y Mañana. Las recolecciones sin turno se agrupan a las 08:30. Se conserva la programación inexacta del SDK en Android cuando el teléfono no permite alarmas exactas. El contenido usa conteos y el ordinal interno del turno.
- «Compartir» entrega el PNG y el texto público con la misma vista previa en cotización y comprobante. Android usa `react-native-share` `12.3.1` con `EXTRA_STREAM` y `EXTRA_TEXT`. El selector sólo identifica la actividad elegida. Para un destino Android cuyo soporte del pie no se conoce, el texto queda copiado como respaldo mediante `expo-clipboard` `57.0.2`. Si el navegador no comparte archivos, comparte o copia el texto y descarga el PNG. El caché privado mantiene el archivo hasta que vence el plazo de lectura y lo limpia al arrancar, al volver o al revocar la cuenta.
- La indicación del 29 de noviembre aplica el lenguaje de «Cómo pedir» al piloto. Las piezas de Pedidos comparten la [filosofía visual](../../../../docs/residencia/ux/07-contrato-visual.md#filosofía-nada-genérico-todo-único). La navegación sigue inmediata. El anillo y el listón se trazan al cambiar el estado, con valores estáticos si se pide reducir movimiento.
