Issue de origen: [#126, «Más» pasa a «Ajustes» y la app se ordena](https://github.com/IgnacioBarEsp/maca-cotizador/issues/126).

Dependencia: [#123](https://github.com/IgnacioBarEsp/maca-cotizador/issues/123) (`build-orders`), cerrado y archivado. Specs `product-experience` y `product-orders` sincronizadas.

Diseño aprobado: prototipo v4, aprobado por Ignacio el 29 de noviembre de 2026 (copia local en `docs/residencia/private/diseno-126/`, que no se versiona). Las capturas que se versionan son las del Galaxy S21 con datos ficticios, en E-019.

## Why

The fourth tab, «Más», mixes destinations and does not say what each entry is for. On 2026-11-29 Ignacio said that someone opening it «realmente no sabes qué hace cada cosa». «Mis precios» does not say that it sets how every bouquet price is calculated. The Excel import loads the catalog, but it lives outside Catálogo. Clients sit among settings. He approved the visual language (alternatives 1B, 2C and 3C plus the anti-slop rules) and asked for order instead: every thing in its destination, and every screen explained by what it does.

## What Changes

- **Five tabs:** `Cotizar · Pedidos · Clientes · Catálogo · Ajustes`. «Más» disappears from the app.
- **One place per destination:**
  - Clientes becomes a tab, with its current list, file and form;
  - «Cargar mi lista de Excel» moves to Catálogo as «Cargar desde Excel» in a «⋯» menu, and its wizard gets the three steps with a ribbon progress;
  - Ajustes never repeats a catalog entry.
- **Ajustes home in the approved 1B board.** Each entry shows the real datum that explains it:
  - «Precios y descuentos»: «$200 de costo → $500» and «× 2.5»;
  - «Reglas de tus cotizaciones»: «Vigencia 10 días · anticipo 50 %»;
  - «Preferencias»;
  - «Tu cuenta y este teléfono»: its saving state;
  - «Ayuda».
- **Renames:**
  - «Mis precios» → «Precios y descuentos» (title, notices and the stale-draft warning);
  - «Este teléfono y tu cuenta» → «Tu cuenta y este teléfono».

  Validity days and deposit percent move out of the prices screen into «Reglas de tus cotizaciones», with the same stored values.
- **Preferences on this phone:**
  - vibration on or off;
  - order reminders on or off, with the existing reminder controller;
  - motion: «Igual que el teléfono» or «Reducido».

  They are stored locally, never synced, applied across the app and kept after a restart.
- **Visual rules:** new screens follow `07-contrato-visual.md` plus the anti-slop rules approved for this redesign:
  - one gold moment;
  - no pills, eyebrows or tracked capitals;
  - no `rgba` brand shades;
  - no negative tracking;
  - dividers only in lists of four or more rows.

  `designContract.test.ts` checks them on the new screens.

## Issues: in and out

| Issue | In this change | Why |
|---|---|---|
| #126 | Closes | Order of the app, Ajustes, preferences and moving the import |
| #121 Precios y descuentos | Out | Redesign of the prices screen, percentages, profit warning and promo flag; only the name changes here |
| #134 Clientes | Advances | The tab exists; the people-only list, levels, new fields and merging come later |
| #135 Fechas especiales | Out | Its Ajustes entry arrives with that change |
| #116 Sonidos | Out | Its switch will join Preferencias |
| #127 Alma | Out | Global motion, haptics and the app-wide cleanup of tracked capitals and `rgba` |
| #136, #137 | Out | Dark mode and general onboarding, parked |

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `product-experience`:
  - «Quoting first» changes the bottom navigation to five tabs;
  - «Accessible and calm interaction» adds the app's own vibration and motion preferences and the renamed account screen;
  - new requirements set one place per destination, Ajustes explained with real data, preferences on this phone and the anti-slop rules for the reorganized screens.
- `product-maintenance`: «Avisos de mantenimiento» names «Precios y descuentos» instead of «Mis precios».
- `product-orders`: a notification keeps generic visible text and uses opaque order IDs in its hidden local data to open the intended order.

## Impact

- **Code:** only `product/app`, as listed in [the baseline](brownfield-baseline.md#2-superficie-tocada). No change to `product/shared`, `product/server`, D1 or sync.
- **Docs:** `docs/residencia/ux/07-contrato-visual.md` (approved order and anti-slop rules) and evidence E-019.
- **Rollback:** revert the PR and publish the previous app version. The previous version reads the local reminder flag, which is cleared when reminders are disabled. Vibration and motion preferences stay stored for a later upgrade.
