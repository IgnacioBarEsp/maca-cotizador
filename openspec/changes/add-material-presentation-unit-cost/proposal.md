## Why

Un insumo se compra a veces por pieza y a veces por paquete, a precios distintos. Antes del primer corte cada insumo tenía una sola compra. #176 trae aprobados el editor A y la receta B; antes del 18 de diciembre entra solo el corte mínimo del dominio.

Issue: [#176](https://github.com/IgnacioBarEsp/maca-cotizador/issues/176). Depende de #168 (cerrado).

## What Changes

- `material-presentations.ts`: tipo `MaterialPresentation` con ID estable, etiqueta, unidades, precio, temporada opcional y `active`; `isValidPresentation`, `selectablePresentations`, `purchaseFor`, `unitCost`, `unitCostCents` y `consumedCostCents`.
- `Material.presentations` y `RecipeLine.presentationId`, ambos opcionales.
- `recipeLines` usa `purchaseFor`: sin `presentationId` devuelve la compra base exactamente como antes.

## Non-goals

- La pantalla: editor A de compras y elección B en la receta.
- Activar escritores, cambiar precios históricos, migrar o desplegar el Worker. El diccionario y la instantánea compartida ya admiten presentaciones en la línea base verificada.
- Color y tamaño del insumo, y la precarga de datos reales.

## Capabilities

### Modified Capabilities

- `product-catalog`: presentaciones opcionales de compra y costo por unidad en la receta.

## Impact

La propuesta inicial excluía la instantánea de dominio y el diccionario. En 26415054 ya existen ambas piezas. El corte del 17 de diciembre cubre la referencia pendiente de una línea en memoria y la conversión exacta de centavos en `product/shared`. Sin escribir en cuentas, cambiar la interfaz ni migrar D1. Ver [base](brownfield-baseline.md) y [reversión](design.md).
