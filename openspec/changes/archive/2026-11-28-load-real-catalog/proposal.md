Originating issue: [#43](https://github.com/IgnacioBarEsp/maca-cotizador/issues/43). Stacked on the quoter change [#112](https://github.com/IgnacioBarEsp/maca-cotizador/issues/112): it merges after #112.

Plan maestro afectado: Residencia MACA 2026 ([backlog y horas](../../../../docs/residencia/05-backlog-and-hours.md)). Las horas están dentro de #43.

## Why

Ignacio wants the app to open with MACA's real catalog already loaded and editable: every flower and supply, and every bouquet with its recipe and photo. Until now the app only imports flowers and supplies from a spreadsheet; each bouquet had to be built by hand. The session with MACA on 2 or 3 December compares their sheet with the app on real bouquets, so the catalog must be there.

The catalog has no personal data, so the retention rule of D-019 does not stop it. The real values must still never reach the repository (D-031): they live in the private folder and reach the app only through a load into the account (D-048).

## What Changes

- **Catalog package format** (`maca-catalogo`, version 1): flowers and supplies, bouquets with recipe lines, sizes and an optional photo.
- **Shared plan** (`catalog-package.ts`):
  - validates every item with the dictionary before anything is written;
  - leaves what the catalog already has, matched by name, so a second load never duplicates;
  - rejects a bouquet whose recipe names a flower that does not exist, instead of creating it half done;
  - takes a photo's type from its first bytes, with a 400 KB limit.
- **App** (`catalog/package.ts` and «Cargar mi catálogo completo» on the web):
  - shows the plan before loading: what is added, what was already there, what has problems;
  - writes through the same repository functions as the screens, so the outbox syncs it;
  - photos go through the existing photo queue.
- **Real catalog:** the private package built from MACA's files is loaded into the test account for the session. Nothing of it is versioned.
- **D-048** records the rule.

## Capabilities

### Modified Capabilities

- `product-catalog`: adds «Load a whole catalog».

## Impact

- **Code:** `product/shared/src/domain/catalog-package.ts`, `product/app/src/catalog/package.ts` and `product/app/src/ui/ImportScreen.tsx`.
- **Dependencies:** none new.
- **Data:** no migration. The real catalog lives in the private folder and in the account's D1 and KV only.
- **Rollback:** revert the PR; delete the loaded records from the app, or recreate the test database (no personal data).
- **Non-goals:**
  - publishing the landing or the public catalog (#74, #75), which needs MACA's permission for photos and the real WhatsApp number;
  - real clients, recipients or orders (D-019);
  - editing MACA's original files.
