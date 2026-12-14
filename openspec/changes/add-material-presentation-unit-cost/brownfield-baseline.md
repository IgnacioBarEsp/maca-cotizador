# Línea base

En `main`, `Material` (`product/shared/src/domain/catalog.ts`) tiene una sola compra: `packagePriceCents`, `unitsPerPackage` y `seasonPriceCents` opcional. `RecipeLine` lleva `materialId`, `measure` y `qty`; `Variant` es el tamaño del ramo, no del insumo. `recipeLines` toma el precio base o de temporada y `pricing.ts` (`lineCost`) divide precio entre unidades con `Rational` y redondea al final. `quote.ts` (`linesFromModel`, `lineFromMaterial`) arma la instantánea de la cotización desde la compra base. La app (`catalog/repository.ts`) usa `modelTotals` y `recipeLines`; el diccionario (`dictionary.ts`) valida los campos persistidos del insumo y no conoce presentaciones.

No hay presentaciones, ni referencia de receta a una presentación, ni editor.
