# Brownfield baseline

- `product/app/src/ui/RamoScreen.tsx` en `main` (148d6a26): la fila de la receta dice «Normal» cuando hay tamaños extra; «Agregar otro tamaño» ofrece Chico ×0.75, Mediano ×1.25, Grande ×1.5 u «Otro» (P-33).
- `product/shared/src/domain/dictionary.ts`: `model` acepta `variants` y rechaza cualquier campo desconocido, en el teléfono y en el Worker.
- Spec `product-catalog`, requisito «Recipes with alternatives and variants»: los tamaños extra tienen nombre; el de la receta, no.
- Change abierto sin archivar: `move-bouquet-quote-to-foot` (P-33) toca el mismo archivo; este change no modifica sus requisitos.
