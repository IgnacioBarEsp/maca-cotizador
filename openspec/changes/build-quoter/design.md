## Context

- **What already works:**
  - the pricing engine (exact rationals, cost and references, effective factor), validated to the cent against five cases (E-012, E-013);
  - the catalog with photos and the recipe with − and +;
  - the direction B design system with its vocabulary test (E-014);
  - the sync engine, where `quote` is a revision-protected entity (D-035).
- **What does not exist yet:**
  - dictionary rules for `quote` and `client`, which still pass with the spike's loose validation;
  - any quote screen; the three ways on the quoting tab say «Muy pronto»;
  - a deployed environment, an APK with the new interface, and the phone tests that E-012 and E-014 moved to this block.
- **Ground truth (D-045, D-046):**
  - deck slides 4 to 10;
  - direction B screens 1 (Cotizar with «Por responder»), 3 (price at 100 % and «Cotizar este ramo») and 4 («Lista para enviar»), kept in the private folder.
- **Calendar:** 27 November to 1 December, then the session with MACA on 2 or 3 December (D-043).

## Goals / Non-Goals

**Goals:**
- A florist quotes a catalog bouquet in two taps, decides the final price and sends it by WhatsApp in two more (plan de experiencia, plan 7).
- Nothing internal leaves the phone in a shared quote, and an automated test proves it.
- The Worker refuses a quote whose numbers do not match its own lines, or that changes after it was sent.
- The session runs on a deployed test environment and on the S21, with a fictitious catalog.

**Non-Goals:**
- Quoting by budget, special bouquets, reference images, special adjustments and several options in one message.
- Orders, the folio and the receipt.
- Merging, deleting or anonymizing clients.
- Router-based navigation and custom gestures.

## Decisions

1. **Scope by session value.**
   - **In:** the five functions the session measures with a catalog bouquet: quote, final price, share, states and client.
   - **Next quoter change:** #48, #49 and #92. They share the "several options" and "reference image" mechanics, and the session can measure five quotes without them (CA-SES-01).
   - **Why:** the quote editor built here is the one those paths will reuse, so nothing is thrown away.

2. **A quote is a snapshot built by one shared module.**
   - `product/shared/src/domain/quote.ts` builds the lines from a bouquet:
     - it uses `recipeLines` with the size and season options;
     - it copies the name, kind, `recipeUnit` and the color note of each line;
     - it computes the totals with `totals` and `checkFinalPrice`.
   - The same module detects stale lines, validates status transitions and computes the local validity date.
   - The app and the Worker import it, as ADR-001 §5.2 asks ("un solo módulo de precios").
   - **Rejected:** computing in the screen. The Worker could not check it, and the vocabulary test would have to read calculation code.

3. **Dictionary and server rules for `quote` and `client`.**
   - **Dictionary** (`dictionary.ts`), with the fields of 10-data-model §4.4 and §4.5 plus three deltas:
     - `quote.validUntil`, an optional local date, set when the quote is sent;
     - `setting.quoteValidDays`, an optional integer from 1 to 60, read as 3 when absent;
     - `recipeUnit` in the material line, so a line still reads «24 tallos» after the catalog changes.

     `otherPriceCents` in the material line records the unapplied price for stale-price notices. `quote.shareDescription`, `quote.shareDepositPercent` and `quote.sharePhotoKey` (the bouquet's catalog photo, never a client's reference image) snapshot the remaining public fields at send time, so re-sharing stays consistent when the catalog or settings change. The added top-level fields are optional and the line fields live inside the JSON list, so the existing D1 schema and seeded settings still work.
   - **Worker** (`sync.ts`), without new D1 reads, because it already reads the current record:
     - only the status transitions of the data model §5 are accepted;
     - after `enviada`, `lines`, `costCents`, `references`, `finalPriceCents`, `effectiveFactor`, `useSeasonPrices`, `validUntil`, `title`, `shareDescription` and `shareDepositPercent` are frozen;
     - `entry` is immutable;
     - `costCents`, every reference and `effectiveFactor` must equal what the shared module computes from the snapshot lines (`bad_fields:costCents:calculo`);
     - a device cannot write `mergedInto` or `anonymizedAt`;
     - a phone must already be in E.164.
   - **Cost:** recomputing at most 60 lines is far below the 10 ms CPU budget. It is measured in the deployed environment (task 6.4).
   - **Consequence:** the server tests and the convergence simulator create quotes with `{ totalCents }` and phones in several formats. They are rewritten with a valid fictitious quote factory, and the simulator normalizes phones when it captures them, as the app does.

4. **Draft lifecycle.**
   - Opening a bouquet quote writes nothing; the first change or «Lista para enviar» creates the draft.
   - Later edits are saved after 1.5 s without changes, and when the florist leaves the screen. They chain with `prevOpId`, so one phone never conflicts with itself.
   - **Why:** − and + are tapped in bursts. One protected op per tap would flood the outbox and D1 writes for no benefit.
   - **When both phones edit the same draft:** the second one gets the existing visible conflict in «Este teléfono y tu cuenta». This is rare, because a draft belongs to whoever is talking to the client.

5. **Sending is sharing.**
   - Tapping «Compartir por WhatsApp», «Compartir como imagen» or «Ya la envié» moves the draft to `enviada` in the same local write:
     - it sets `sentAt` and `validUntil`;
     - it freezes the prices.
   - **Why:** Android's share sheet always reports success, even when dismissed, so the product cannot know whether the message left.
   - **If the florist did not send it:** sharing a sent quote again reuses the frozen text, and «Hacer otra versión» creates a new draft with today's prices for changes.
   - A client is required first (data model §4.5). The «¿Para quién es?» step appears only if it is missing.

6. **«Vencida» is derived.**
   - The data model's status list is closed and has `cancelada`, while the deck, #50 and plan 7 say «vencida».
   - A sent quote whose `validUntil` is before the local date of `America/Mexico_City` is shown as «Vencida» in lists and on the quoting tab. Nothing is written.
   - **Why derived:** a stored «vencida» would need a server process or a write from whichever phone opened first, and it would change at midnight on both phones at once.
   - The florist can still mark it «Ya aceptó». A late «sí» is real.
   - The local date uses `Intl` with the time zone, and falls back to UTC−6: Mexico City has had no daylight saving time since 2022. Day and month names come from the app's own lists, so the result does not depend on the ICU data of the phone.

7. **The effective factor in florist words.** The glossary bans «factor» and «multiplicador» on screen.
   - The quote shows «Tu precio: tu costo ×2.10». Under it, the position against the references in the florist's names, for example «entre al 80 % y al 100 %».
   - The reason list is the data model's: «Cliente recurrente», «Ramo sencillo», «Flor de temporada barata» and «Otro…» with text.
   - **Rejected:** a percentage such as «81 %». The labels 100/80/75 % are names of multipliers (×2.6, ×1.8, ×1.75), not proportions, so that number would mislead.

8. **Minimal client file now; merging later.**
   - **Fields:** name, phone normalized with `normalizePhone` when captured, channel and short notes.
   - **Search:** by name without accents, or by the digits of the phone.
   - **On the same phone:** a repeated phone warns and offers the existing client.
   - **Later, with retention (#97):** merge proposals between phones, manual merging, deletion on request and orders in the history. The server already merges (spike), but the two-device merge test is a D-041 gate, and #97 tests anonymization with that same setup.
   - **Personal data:** only fictitious data until MACA confirms retention (D-019, D-039).

9. **Share formats.**
   - **Text, on every platform:**
     - Android and iPhone use the system share sheet through React Native's core `Share`;
     - the web uses `navigator.share` when it exists, and otherwise copies with `navigator.clipboard.writeText` and says «Copiado: pégalo en el chat de tu cliente».
   - **Text content:** greeting, shop name, title, the florist's description, final price, validity date and the deposit of `setting.depositPercent`. Bold uses WhatsApp's `*`.
   - **Image of the card** («Así la verá tu cliente»):
     - `react-native-view-shot` captures it as a PNG;
     - `expo-sharing` shares the file on Android and iPhone;
     - on the web, view-shot uses html2canvas and the file is shared with `navigator.share({ files })` only when `navigator.canShare` accepts it.

     If the capture fails or the platform cannot share files, the image button explains it and the text still works.
   - **Rejected:**
     - a `wa.me/?text=` link, because it puts the client's quote in a URL and skips the chat the florist picks;
     - `react-native-share`, which is not an Expo module;
     - a PDF (`expo-print`), because WhatsApp clients read text and images.
   - **Tests:** the text builder lives in `product/app/src/quote/share.ts`. A test fills a fictitious quote with sentinel values (cost, references, reason, notes, phone, line names) and asserts that none reaches the text.

10. **Navigation stays plain state.**
    - The tabs become Cotizar, Cotizaciones, Catálogo and Más. «Pedidos» appears with the orders change, so no tab is empty.
    - The quote editor and «Lista para enviar» are inner views of the tab that opened them, like «Ramo» in the catalog.
    - Android Back and the back bar return one level.
    - **Rejected:** Expo Router 57.0.24 with native stack transitions. It is what `animate-expo` recommends for screen changes, but it would rewrite the shell, the lock screen that keeps views mounted (review M2) and Back handling five days before the session. Screens therefore switch without animation; a hand-rolled JavaScript transition is worse than none.

11. **D-047, tools for design and motion** (formalizes `docs/residencia/ux/06-evaluacion-herramientas-diseno.md`). Where it conflicts with D-046's «charles-ux-animation» bullet, D-047 wins.
    - **Should it move?**

      | What | How often | Decision |
      |---|---|---|
      | − and + | Many times a day | No animation; a haptic tick |
      | Tabs and inner screens | Many times a day | No animation; tabs never slide |
      | Lists of quotes and bouquets | Daily | No entrance stagger: a list the florist scrolls every day is already there. This replaces the stagger of plan 5 |
      | Press feedback | Tens of times a day | Near-imperceptible only (see below) |
      | Notices (stale prices, copied, sent) | Occasional | They enter with a 200 ms fade and an 8 px rise, and leave in 150 ms |
      | Celebrations | — | None: quoting is routine |

    - **On the web, notices have no animated exit.** Reanimated layout animations leave the view absolutely positioned on the web, and a second notice was drawn over the first (E-015). The entrance is a Reanimated CSS animation on every platform, and the 150 ms exit runs only on the phone.
- **Press feedback:**
      - Reanimated 4 CSS transition on `transform`: scale 0.97, 120 ms, `cubic-bezier(0.23, 1, 0.32, 1)`;
      - it runs on the UI thread, so it keeps playing while JavaScript saves a quote;
      - `hitSlop` and `pressRetentionOffset` keep 48 px targets forgiving;
      - wide surfaces keep their background change instead of shrinking.
    - **Curves:** the theme's exit curve `bezier(0.55, 0, 1, 0.45)` is an ease-in, which both skills forbid on UI. Exits become ease-out and 20–30 % shorter than entrances. The entrance curve (0.32, 0.72, 0, 1) stays for notices.
    - **Reduced motion:** fewer and gentler, as the skills say. No scale or translation; only opacity changes of 150 ms or less that explain a state. The final state is the same.
    - **Haptics** (`expo-haptics`):
      - a selection tick on − and +;
      - success when a quote is sent or accepted;
      - nothing on autosave, scroll or entrances;
      - always fired on the same frame as the visual change, and never the only feedback;
      - on Android, the haptics API that respects the phone's touch-vibration setting, when `expo-haptics` 57.0.3 exposes it (checked at apply); nothing on the web.
    - **No custom bottom sheet and no Gesture Handler.** Sharing uses the system sheet (Jakob's law, plan 9), and every in-screen choice is an inline section, as in «Ramo». `react-native-gesture-handler` enters with the first real gesture.
    - **Labels:** the small gold label above a title stays only on the first screen of each flow: Cotizar and the quote editor (Hallmark lesson, doc 06).
    - **Review:** `review-animations` judges every motion of the change. Feel is checked on a release APK on the S21, with Android's animator scale at 10×, mid-press interruptions and reduced motion on.
    - **Demo photos:** fictitious bouquets photographed with ComfyUI; no MACA photo is versioned.

12. **Web that feels installed** (`mobile-native`). Each fix answers a symptom found in the current web build:
    - `public/index.html`:
      - `viewport-fit=cover` and `interactive-widget=resizes-content`, without disabling zoom;
      - `theme-color` `#7998B5`, the header blue: today it is a leftover `#7a3b5e` that tints the status bar purple;
      - `color-scheme: light`, because the app has one light theme;
      - the root at `100dvh` instead of `100%`.
    - Base CSS:
      - `-webkit-tap-highlight-color: transparent`;
      - `-webkit-text-size-adjust: 100%`;
      - `overscroll-behavior: none` on `html` and `body`;
      - `touch-action: manipulation` and `user-select: none` only on buttons, tabs, switches and radios. Text stays selectable.
    - The catalog search input is 15 px and makes iPhone zoom on focus. It becomes 16 px, like every field.
    - Amounts use `inputMode="decimal"`, the phone uses `tel`, and the return key says what it does.
    - No `:hover` style exists in the kit today; any future one goes under `(hover: hover) and (pointer: fine)`.
    - **Hardware check:** S21 Chrome through `chrome://inspect`. iPhone Safari stays a recorded gate (D-041).

13. **Test environment, demo catalog and APK.**
    - **Worker and web:** the same Worker (`wrangler.app.jsonc` shape) is deployed with D1 and KV in Ignacio's Cloudflare account. The real identifiers live in the ignored `wrangler.deploy.jsonc`.
    - **Accounts:** a test Firebase project allowlists two fictitious accounts.
    - **Cost:** USD 0, with no card on any service (D-037). Ignacio signs in to `wrangler`, Firebase and EAS himself.
    - **APK:** a `preview` profile in `eas.json` builds an internal release APK. Release, not development: it does not need Metro, and it is where feel is judged.
    - **Fallbacks:**
      - if the build queue fails, the session uses the deployed web on the S21;
      - if the deployment fails, the app's unlinked local mode works on one phone.
    - **Demo catalog:** a fictitious list, versioned, with 8–10 bouquets, round prices and ComfyUI photos. It is loaded with «Cargar mi lista» and the photo buttons.

14. **Validation cases through the quote.** The private suite of E-013 builds each case as a quote snapshot, then compares cost and references to the cent. Only «coincide» or «no coincide» per case is versioned (D-030, CA-COT-03).

### Rules taken from the installed skills

| Skill | Rule | In this change |
|---|---|---|
| `animate-expo` | Should it animate at all? Gate by how often it is seen; tabs never slide | Yes (decision 11 table) |
| `animate-expo` | Reanimated, not core `Animated`; keep motion on the UI thread; a press is a CSS transition, not a shared value | Yes: `Tap` and notices |
| `animate-expo` | Press feedback 100–150 ms, scale 0.97, `hitSlop`, `pressRetentionOffset`, feedback on press-in | Yes |
| `animate-expo` | Haptics: selection for steps, success for commits, same frame, one per event, never alone | Yes: − and +, send, accept |
| `animate-expo` | Screen changes through the native stack; never rebuilt in JavaScript | Partly: no transition at all until Expo Router (decision 10) |
| `animate-expo` | Sheets as `formSheet`, or a gesture sheet with velocity and rubber-band | No: the system share sheet covers it, and no in-screen sheet is needed |
| `animate-expo` | No `entering` on rows of daily or virtualized lists | Yes: lists appear at once |
| `animate-expo` | Judge feel on a release build on the slowest supported phone | Yes: preview APK on the S21 |
| `animate-expo` | `CADisableMinimumFrameDurationOnPhone` for 120 fps on iPhone | No: there is no native iPhone build without the Apple account (D-032) |
| `emil-design-eng` | Strong custom ease-out; never ease-in on UI; exits faster than entrances | Yes: exit token replaced |
| `emil-design-eng` | Never animate from `scale(0)`; reduced motion is gentler, not zero | Yes |
| `emil-design-eng` | Review the motion again the next day, in slow motion | Yes: 10× animator scale on the S21 (task 5.1) |
| `mobile-native` | The baseline: viewport, tap highlight, 16 px inputs, `touch-action`, `user-select` on controls, `overscroll-behavior`, `dvh`, `theme-color`, safe areas | Yes (decision 12) |
| `mobile-native` | Hover only under `(hover: hover) and (pointer: fine)` | Yes, as a rule; the kit has no hover today |
| `mobile-native` | Carousels with `touch-action: pan-y` or scroll snap | No: there is no carousel |
| `mobile-native` | Test on real hardware; emulation does not count | Yes: S21 Chrome. iPhone Safari stays a gate |
| `review-animations` | Ten standards; the verdict must be «Approve» | Yes: task 5.1 evidence |

### New dependencies

Versions come from `node_modules/expo/bundledNativeModules.json` of the installed `expo` 57.0.26 and from the npm `sdk-57` dist-tags (checked 26 November 2026). They are installed with `npx expo install` and then pinned exactly, as the rest of the app.

| Package | Exact version | License | Use | Note |
|---|---|---|---|---|
| `react-native-reanimated` | 4.5.1 | MIT | Press feedback on the UI thread, notice entrances, `useReducedMotion` | Pinned by SDK 57. Peer `react-native` 0.83–0.86 (the app has 0.86.3) and `react-native-worklets` 0.10.x. Needs the New Architecture, which SDK 57 uses |
| `react-native-worklets` | 0.10.1 | MIT | Runtime of Reanimated 4 | `babel-preset-expo` adds its plugin by itself (checked in `configs/expo.js`); no `babel.config.js` |
| `expo-haptics` | 57.0.3 | MIT | Ticks and success | `sdk-57` tag. Android may merge the `VIBRATE` permission, a normal one without a prompt |
| `expo-sharing` | 57.0.27 | MIT | Share the card PNG on Android and iPhone | `sdk-57` tag (range `~57.0.22`) |
| `react-native-view-shot` | 5.1.0 | MIT | Capture the card as a PNG | Pinned by SDK 57. On the web it brings `html2canvas` ^1.4.1 (MIT), bundled with the app, so the strict CSP is unaffected |

**Not added:**
- `react-native-gesture-handler` 2.32.0: no custom gestures;
- `expo-router` 57.0.24: decision 10;
- `expo-clipboard` 57.0.2: the web uses `navigator.clipboard`, and the native share sheet has «Copiar»;
- `expo-print`: no PDF.

These dependencies add native code, so EAS Update cannot deliver them: the APK is rebuilt and checked for 16 KB alignment with `scripts/check-16kb-alignment.mjs`.

## Risks / Trade-offs

- **[Calendar: about 45 hours of work in five days, plus Ignacio's sign-ins and phone tests]** Tasks are ordered by value: the quote path first, then sharing, history and the client, then motion and the environment. Each group leaves the app usable. The session has fallbacks for each risky part (decision 13). Calendar risk is accepted by D-024; open-questions lists the critical path.
- **[The new dictionary breaks the spike-style fixtures]** About ten server tests and the simulator create loose quotes and clients. A fixture factory and phone normalization fix them, and the simulator must stay green, because it is the convergence proof of D-035.
- **[Two phones edit the same draft]** The second gets a visible conflict and keeps its copy in the notice. Drafts belong to one conversation, so this is rare. «Hacer otra versión» is the way out.
- **[A share that was dismissed still marks the quote as sent]** Android gives no cancel signal. Sharing again reuses the same frozen text, and «Hacer otra versión» starts fresh. The validity date makes a forgotten one show as «Vencida» instead of staying «Por responder» forever.
- **[html2canvas draws the card differently on the web]** The card uses plain boxes, the bundled fonts and a data-URI photo. A capture test runs in Edge and in Chrome on the S21. If it fails, the web shares text only.
- **[Haptics are silent on many Android phones, or off]** They are never the only feedback.
- **[A new native build is on the critical path]** The APK is queued as soon as the dependencies land (task 1.3), not at the end.
- **[Server CPU for the consistency check]** At most 60 lines of rational arithmetic per quote op. It is measured with the pull CPU in the deployed environment, and over 10 ms is a defect.
- **[Personal data of clients]** Fictitious only, in a test environment. Real names and phones wait for MACA's retention confirmation (D-019, D-039). A mistaken client can be edited, but not deleted, until #97.
- **[«Excluir ramos del recálculo» stays open in #46]** It is a promise without an acceptance criterion and needs a per-bouquet price lock. It is designed in a later block. It is not dropped (D-024).

## Migration Plan

1. Deploy the Worker with the new dictionary first, then the web and the APK that send the new fields (data model §8).
2. The test environment starts empty, so there is nothing to migrate.
3. **Rollback:** roll back to the previous Worker version, or delete the test D1, KV and Worker, which hold fictitious data only; install the previous APK; revert the PR.

## Open Questions

See `open-questions.md`: one order decision for Ignacio after the session, his manual gates, and the preloaded values MACA reviews in the session.
