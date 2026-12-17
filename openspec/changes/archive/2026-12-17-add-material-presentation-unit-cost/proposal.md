## Why

Un insumo se compra a veces por pieza y a veces por paquete, a precios distintos. Antes del primer corte cada insumo tenía una sola compra. La lectura de un insumo y los cambios de temporada pueden perder la compra seleccionada.

Issue: [#176](https://github.com/IgnacioBarEsp/maca-cotizador/issues/176). Depende de #168 (cerrado).

## What Changes

- `material-presentations.ts`: tipo `MaterialPresentation` con ID estable, etiqueta, unidades, precio, temporada opcional y `active`; `isValidPresentation`, `selectablePresentations`, `purchaseFor`, `unitCost`, `unitCostCents` y `consumedCostCents`.
- `Material.presentations` y `RecipeLine.presentationId`, ambos opcionales.
- `recipeLines` usa `purchaseFor`: sin `presentationId` devuelve la compra base exactamente como antes.

- Conservar compra, tamaño y color en catálogo, receta, cotización, temporada y sincronización. Distinguir pendiente y cero.

## Non-goals

- El [editor A y la elección B](../../../../docs/residencia/descartadas.md), aplazados por Ignacio hasta después del prototipo.
- Modificar precios históricos, migrar D1, cargar datos privados o desplegar a producción.

## Capabilities

### Modified Capabilities

- `product-catalog`: presentaciones opcionales de compra y costo por unidad en la receta.

## Impact

La propuesta inicial excluía la instantánea de dominio y el diccionario. En 26415054 ya existen ambas piezas. El alcance vigente del 17 de diciembre cubre cálculo, persistencia, compatibilidad y reintentos entre clientes. Sin escribir en cuentas, cambiar la interfaz ni migrar D1. Ver [base](brownfield-baseline.md) y [reversión](design.md).
