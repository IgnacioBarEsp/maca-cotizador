## Context

- **What works today (main `be5cb31`):** 4 tabs in `Root.tsx`; «Más» (`MoreScreen.tsx`) opens prices, clients, the Excel import and the account screen; reduced motion is read from the phone only (`kit.tsx` `useReducedMotion`); haptics fire through `platform/haptics*.ts`; order reminders have `off`/`ready` states (`order/notifications.ts`). See [the baseline](brownfield-baseline.md).
- **Ground truth:** prototype v4, approved by Ignacio on 2026-11-29. The local copy is in `docs/residencia/private/diseno-126/prototipo-v4.html`, screens 1, 7 and 12, and it is not versioned. It uses the visual language of alternatives 1B, 2C and 3C and the anti-slop direction (`DIRECCION-V3-INVESTIGACION.md`, section 3.1, the 20 indicators).
- **Calendar:** this change opens the reorganization chain #126 → #134 → #121 → #135 before the December pilot and the thesis delivery on December 18.

## Goals / Non-Goals

**Goals:**
- Five tabs, each destination in one place, and the word «Más» gone.
- An Ajustes home in which each entry explains itself with a real datum.
- Preferences for vibration, order reminders and motion that the whole app obeys.
- New screens that pass the visual contract and the anti-slop checks.

**Non-Goals:**
- The prices redesign, percentages and profit warning (#121).
- The clients redesign and new client fields (#134).
- Fechas especiales (#135), dark mode (#136) and onboarding (#137).
- Global motion and haptics (#127), sounds (#116), and any Worker, D1 or shared-model change.

## Decisions

### D1. Five tabs with plain state

`Tab` becomes `'cotizar' | 'pedidos' | 'clientes' | 'catalogo' | 'ajustes'`, with labels `Cotizar, Pedidos, Clientes, Catálogo, Ajustes` and thin-stroke icons in `art.tsx`. A person outline marks Clientes and a small gear marks Ajustes; neither sits in a circle or squircle. Navigation stays plain state; no router is added.
- The brand bar's saving state opens Ajustes → «Tu cuenta y este teléfono» (it replaces `moreOpen`).
- A reminder opens its single still-active order in `pedidos` using the opaque ID in local notification data. Grouped, obsolete and older reminders open the agenda. Reprogramming dismisses obsolete presented reminders. Lock-screen text remains generic.
- A quote opened from a client file returns to «Clientes».

**Alternative rejected:** clients inside Pedidos. It mixes two destinations again, which is exactly what Ignacio objected to.

### D2. Ajustes home as the 1B board

`MoreScreen.tsx` is replaced by `AjustesScreen.tsx`: title «Ajustes», one gold ribbon detail, and a list of rows with the name on the left, the datum on the right and at most one secondary line. The rows are:
- «Precios y descuentos»:
  - on the right, `× {multiplier}` of the base price;
  - below, `{cost} de costo → {price}` for a sample bouquet;
  - the sample is the first catalog bouquet, in catalog order, whose price can be computed, using `basePriceOf`;
  - without one, the line reads `Tu costo × {multiplier}`.
- «Reglas de tus cotizaciones»: `Vigencia {n} días · anticipo {p} %`.
- «Preferencias»: a one-line summary of the three switches.
- «Tu cuenta y este teléfono»: the plain saving state, for example «Todo guardado».
- «Ayuda»: the technical help that today hides inside the account screen.

The pending-warnings notice stays at the top when there are warnings.

### D3. Prices renamed, rules split

- `SettingsScreen.tsx` keeps its behavior and its 10-price limit. Its title becomes «Precios y descuentos» and its back label «Ajustes». Its redesign belongs to #121.
- Validity days and deposit percent move to a new «Reglas de tus cotizaciones» screen. It writes the same `setting` record fields with the same validation, so no data changes shape.

### D4. The import lives in Catálogo

- `CatalogScreen.tsx` gets a «⋯» button in its header. The menu holds the existing add action and «Cargar desde Excel».
- `ImportScreen.tsx` keeps its plan and load logic but shows three steps (elegir archivo, revisar el plan, cargar) with the order ribbon as progress. It returns to Catálogo and shows the result notice there.

### D5. Preferences stored on this phone

`platform/preferences.ts` (web) and `preferences.native.ts` store `{ vibration: boolean, reminders: boolean, motion: 'sistema' | 'reducido' }`:
- in `expo-secure-store` on the phone, under a fixed key;
- in `localStorage` on the web.

The defaults are vibration on, reminders as they are today and motion `sistema`. Preferences never enter the record store or the sync outbox, so nothing reaches the Worker.

How the app obeys them:
- `useReducedMotion()` returns true when the phone asks for reduced motion **or** the preference is `reducido`.
- `selectionTick` and `successHaptic` do nothing when vibration is off.
- The reminder switch is available in the mobile app after linking an account. Turning it off cancels scheduled and presented reminders through the existing controller and writes the local opt-out flag read by the previous version. Turning it on asks for permission only while the system has no decision.

**Alternative rejected:** a synced setting. Vibration and motion belong to a person and a phone, not to the shop, and syncing them would need a shared-model change.

### D6. Names and the vocabulary test

- **Visible text:**
  - «Más», «Mis precios» and «Este teléfono y tu cuenta» are replaced everywhere: `deviceNotices.ts`, the `QuoteFlow.tsx` stale-draft notice, `useSession.ts`, `kit.tsx` and the back labels;
  - `vocabulary.test.ts` fails if the old visible names come back.
- **Code identifiers** such as `SettingsScreen` may stay.

### D7. Anti-slop checks for the reorganized screens

`designContract.test.ts` scans the new and renamed screens (`AjustesScreen`, `PreferencesScreen`, `QuoteRulesScreen`, `HelpScreen`, the Catálogo menu and the import wizard) and fails when any of them:
- uses `textTransform: 'uppercase'`, `type.eyebrow` or `type.label`;
- has an `rgba(` literal, or a negative `letterSpacing`;
- has a title ending in a period.

The app-wide cleanup of the older screens belongs to #127.

## Risks / Trade-offs

- **Navigation regressions.** Changing the bar could break the brand-bar link, reminders or the Android back gesture. Mitigation: tests for the tab model and the routes, plus a check on the S21.
- **MACA's habits.** MACA may look for Clientes or the import in the old place. Mitigation: each thing sits where its name says, and the release note names the moves.
- **Double work.** This change could overlap #121 or #134. Mitigation: here only names, order and placement change. Screen redesigns stay in their own issues.

## Migration Plan

None for data. App update only. Preferences start at their defaults.

## Open Questions

None. Ignacio approved v4, the 5 tabs, the names and the parked items on 2026-11-29.
