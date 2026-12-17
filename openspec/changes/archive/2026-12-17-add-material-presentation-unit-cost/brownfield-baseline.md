# Línea base

Antes del primer corte, `Material` (`product/shared/src/domain/catalog.ts`) tiene una sola compra: `packagePriceCents`, `unitsPerPackage` y `seasonPriceCents` opcional. `RecipeLine` lleva `materialId`, `measure` y `qty`; `Variant` es el tamaño del ramo, no del insumo. `recipeLines` toma el precio base o de temporada y `pricing.ts` (`lineCost`) divide precio entre unidades con `Rational` y redondea al final. `quote.ts` (`linesFromModel`, `lineFromMaterial`) arma la instantánea de la cotización desde la compra base. La app (`catalog/repository.ts`) usa `modelTotals` y `recipeLines`; el diccionario (`dictionary.ts`) valida los campos persistidos del insumo y no conoce presentaciones.

En esa base aún no había presentaciones, referencias ni editor.

## Revisión en 26415054

El dominio ya calcula el costo unitario. La instantánea provisional pierde el ID al usar la base por falta de presentación. Si el paquete llega después, la actualización explícita puede seguir usando la base. El conversor de consumo transforma un entero grande en un número inexacto. Datos sintéticos de control en `product/shared/test/quote.test.ts` y `product/shared/test/material-presentations.test.ts`.

El diccionario ya valida IDs y el Worker lo usa. La app aún omite presentaciones al leer materiales, reconstruye recetas sin la referencia y alterna temporada desde la base. El importador v1 empareja por nombre. La prueba de referencia colgante de `product/app/src/catalog/repository.test.ts` compara costos pero no comprueba la conservación del ID. Estas brechas impiden autorizar #177.
