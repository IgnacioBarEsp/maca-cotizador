# Brownfield baseline

- `product/app/src/ui/CatalogScreen.tsx` en `main` (`631ce773`): pestañas Ramos e Insumos en un paginador, tarjetas `CatalogRamoCard` e `InsumoCard` con el kit viejo (`kit.tsx`, `theme.ts`), búsqueda, carga desde Excel (`ImportScreen`, `catalogLoad.ts`) y fichas que se abren en pantalla completa (`RamoScreen`, `InsumoScreen`).
- `product/app/src/ui/InsumoScreen.tsx`: ficha del insumo en pantalla completa con el kit viejo.
- `product/app/src/catalog/repository.ts`: `active` (archivar y restaurar con `setActive`), nombres repetidos (`duplicateNames`) y `BouquetPriceImpact` al cambiar un insumo.
- El sistema base de los lotes 2 y 4 (`src/ui/system/`) y `quoteScheme.ts` (`EDITOR_SCHEME`).
