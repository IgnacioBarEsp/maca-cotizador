Originating issue: [#112](https://github.com/IgnacioBarEsp/maca-cotizador/issues/112). It closes [#45](https://github.com/IgnacioBarEsp/maca-cotizador/issues/45), [#47](https://github.com/IgnacioBarEsp/maca-cotizador/issues/47), [#50](https://github.com/IgnacioBarEsp/maca-cotizador/issues/50), [#51](https://github.com/IgnacioBarEsp/maca-cotizador/issues/51) and [#53](https://github.com/IgnacioBarEsp/maca-cotizador/issues/53), and advances [#46](https://github.com/IgnacioBarEsp/maca-cotizador/issues/46), [#54](https://github.com/IgnacioBarEsp/maca-cotizador/issues/54) and [#91](https://github.com/IgnacioBarEsp/maca-cotizador/issues/91).

Dependencias: [#110](https://github.com/IgnacioBarEsp/maca-cotizador/issues/110), cerrada por el PR #111 (sistema de diseño B; specs `product-experience` y `product-catalog` ya sincronizadas).

Plan maestro afectado: Residencia MACA 2026 ([plan de cierre](../../../../docs/residencia/05-backlog-and-hours.md#plan-de-cierre-d-043)). Las horas están dentro de #45 a #47, #50, #51, #53, #54 y #91.

## Why

The app looks and speaks like MACA since #110, but its first tab still says «Muy pronto»: nobody can quote yet. Quoting is what the two partners do every day, and it is the promise of slides 4 to 10 of the deck: pick a bouquet, see its price at 100 %, decide the final price and send it by WhatsApp.

The session with MACA on 2 or 3 December (#35, #23, #37) measures five quotes with their sheet and five with the app (CA-SES-01). It needs a quoter that works on a phone, with a fictitious catalog, in a deployed test environment. The calculation engine, the catalog and the design system already exist and are validated (E-012, E-013, E-014). This change builds the quoting path on top of them, and adds nothing the session does not need.

## What Changes

- **Quote from a catalog bouquet** (#47, HU-01):
  - from «Cotizar → Desde un ramo» or from «Cotizar este ramo» on the bouquet screen;
  - the price at 100 % appears in two taps, without capturing the recipe again;
  - − and +, sizes, «Cambiar por…», «Quitar» and «Agregar flor o insumo» change the quote, never the bouquet;
  - «Guardar como ramo nuevo» turns the adjusted quote into a new bouquet (CA-COT-04).
- **Final price** (#46, HU-02, D-012, D-013):
  - cost and one reference price per configured price (al 100 %, al 80 %, al 75 %);
  - final price prefilled with the price at 100 %, editable;
  - the effective factor shown in florist words, «tu costo ×2.10», and stored with 4 decimals;
  - a quick reason, required only for a discount or a price below the cost of what is charged at its own price;
  - season prices on request (CA-COT-08).
- **Snapshot, price notice and freeze** (#50, HU-05): a draft keeps its prices and warns when the catalog changed; sending freezes it.
- **States and history** (#50):
  - borrador, enviada, aceptada, rechazada and cancelada, as in the data model;
  - «Vencida» is shown, never stored, when the validity date of a sent quote has passed;
  - a new tab «Cotizaciones» with filters and search, and «Por responder» and drafts on the quoting tab;
  - who made each quote and when (CA-CAL-07).
- **Minimal client file** (#91, part): name, phone in E.164, channel and notes; search by name or phone; the client's quotes. A quote needs a client to be sent.
- **Safe shared quote** (#53, #54, part):
  - «Lista para enviar» shows exactly what the client receives;
  - text for WhatsApp through the phone's share sheet, the browser's share or a copy;
  - an image of the quote card where the platform can share files;
  - no costs, reference prices, reasons, recipe or notes in anything shared;
  - no automatic messages (D-016).
- **Server and dictionary:**
  - the shared dictionary validates `quote` and `client` on both sides;
  - the Worker checks status transitions, the freeze after sending, and that cost, references and effective factor match the snapshot lines;
  - data model deltas: `quote.validUntil`, `setting.quoteValidDays` and `recipeUnit` in the line snapshot.
- **Catalog:** saving a new price says how many bouquets changed price (#46).
- **Motion, haptics and web (D-047):**
  - press feedback with Reanimated on the UI thread;
  - light haptics on − and +, on sending and on accepting;
  - the `mobile-native` fixes for the web on a phone.
- **Test environment and phone** (calendar of D-043):
  - Worker and web deployed in Ignacio's test accounts at USD 0;
  - a fictitious demo catalog;
  - a preview APK for the Galaxy S21, with the tests that #110 and E-012 left for this block: TalkBack, the hallway test, two devices, 16 KB alignment and the contract suite on SQLCipher.
- **Validation cases** (#51, CA-COT-03): the five private cases, run again through the quote path.

## Issues: in and out

| Issue | In this change | Why |
|---|---|---|
| #45 Cost engine | Closes | The engine exists and matches the sheet to the cent (E-012, E-013); the quote path reuses it and case 6.5 proves it |
| #46 Price rules | Advances | References, final price, reason, snapshot, freeze and the price-change notice enter. «Excluir ramos del recálculo» stays open: it has no acceptance criterion and needs a per-bouquet price lock |
| #47 From a catalog bouquet | Closes | First task of the session and the most frequent way MACA quotes |
| #50 History and states | Closes | The session needs sent, accepted and rejected quotes; «Vencida» is derived |
| #51 Five cases | Closes | Re-run through the quote path; only «coincide» is versioned |
| #53 Clear and safe quote | Closes | The share template is reused later by the order receipt |
| #54 Share in several formats | Advances | Text and image enter; the order receipt (D-016) and several options in one message (CA-NOT-02) come later |
| #91 Client file | Advances | File, search and quote history enter. Merging by phone, deletion on request and orders in the history go with retention (#97), which also carries the two-device merge gate of D-041 |
| #48 By budget | Out | Next quoter change. It needs the last price charged and several options in one message |
| #49 Special bouquet | Out | Next quoter change, with #92 |
| #92 Reference image | Out | Next quoter change; also fixes the image-key drift of the data model (open-questions) |

## Capabilities

### New Capabilities

- `product-quoting`: quoting from a bouquet, reference and final prices, snapshot and freeze, states and history, minimal client file, safe sharing, and the server rules for quotes and clients.

### Modified Capabilities

- `product-experience`:
  - «Quoting first» gains the working way, the drafts, «Por responder» and the «Cotizaciones» tab;
  - «Accessible and calm interaction» follows D-047 (Reanimated, haptics and gentler reduced motion);
  - adds «Web that feels installed».
- `product-catalog`: adds the notice of bouquets that changed price.

## Impact

- **Code:**
  - `product/shared`: quote domain, dictionary of `quote` and `client`, and totals consistency;
  - `product/server`: transitions, freeze and consistency in `sync.ts`, with test fixtures rewritten to valid quotes and clients;
  - `product/app`: quote and client repository, five screens, share and haptics adapters, Reanimated in the kit, and `public/index.html`.
- **New dependencies** (exact versions resolved from Expo SDK 57; detail in the design):
  - `react-native-reanimated` 4.5.1;
  - `react-native-worklets` 0.10.1;
  - `expo-haptics` 57.0.3;
  - `expo-sharing` 57.0.27;
  - `react-native-view-shot` 5.1.0.

  All are MIT. They add native code, so a new APK is required.
- **Data:**
  - three dictionary deltas, all optional or inside a JSON line;
  - no D1 migration;
  - the Worker deploys before the app (data model §8);
  - only fictitious data, because D-019 keeps the gate on real personal data.
- **Deployment:** a test Worker with D1, KV and the web, and a test Firebase project, all in Ignacio's accounts and at USD 0. Nothing goes to MACA's accounts (that is block 8–11 December).
- **Rollback:**
  - revert the PR;
  - roll the test Worker back to its previous version, or delete the test resources, which hold fictitious data only;
  - install the previous APK.

  Quotes and clients had no product data before this change.
- **Non-goals:**
  - by budget, special bouquet, reference image, special adjustments and options in one message (#48, #49, #92, CA-COT-07, CA-NOT-02);
  - orders, folio, receipt and counter sales;
  - merging, deleting or anonymizing clients;
  - excluding bouquets from the price update;
  - Expo Router and custom gestures;
  - MACA's accounts and real data.
