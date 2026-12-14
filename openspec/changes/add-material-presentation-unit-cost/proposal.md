## Why

Un insumo se compra a veces por pieza y a veces por paquete, a precios distintos. Hoy cada insumo tiene una sola compra, así que el costo de la receta no refleja la presentación que usa el taller. #176 trae aprobados el editor A y la receta B; antes del 18 de diciembre entra solo el corte mínimo del dominio.

Issue: [#176](https://github.com/IgnacioBarEsp/maca-cotizador/issues/176). Depende de #168 (cerrado).

## What Changes

- `material-presentations.ts`: tipo `MaterialPresentation` con ID estable, etiqueta, unidades, precio, temporada opcional y `active`; `isValidPresentation`, `selectablePresentations`, `purchaseFor`, `unitCost`, `unitCostCents` y `consumedCostCents`.
- `Material.presentations` y `RecipeLine.presentationId`, ambos opcionales.
- `recipeLines` usa `purchaseFor`: sin `presentationId` devuelve la compra base exactamente como antes.

## Non-goals

- La pantalla: editor A de compras y elección B en la receta.
- El precio por presentación en la cotización (`linesFromModel` y `lineFromMaterial` siguen con la compra base).
- Persistir presentaciones: diccionario, sincronización, Worker y migración.
- Color y tamaño del insumo, y la precarga de datos reales.

## Capabilities

### Modified Capabilities

- `product-catalog`: presentaciones opcionales de compra y costo por unidad en la receta.

## Impact

`product/shared/src/domain/material-presentations.ts` (nuevo), `catalog.ts`, `index.ts` y `product/shared/test/material-presentations.test.ts`. Sin esquema, sincronización, Worker ni dependencias nuevas. Revertir el PR basta como rollback.
