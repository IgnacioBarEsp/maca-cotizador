## Why

Compras pierde la identidad de presentación al preparar ingredientes de un pedido. Compartir unidad mezcla saldos, apartados y faltantes. [#612](https://github.com/IgnacioBarEsp/maca-cotizador/issues/612)

## What Changes

- Mantener la presentación de los renglones congelados que ya la declaran.
- Separar saldo, apartados y compra por insumo, unidad y presentación. Mantener la clave anterior para renglones sin identificación de presentación.
- Mostrar el nombre de presentación en las pantallas existentes de Compras y En el taller.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-data-model`: identidad compatible de saldo de insumos.
- `product-experience`: compras y existencia diferenciadas por presentación.

## Impact

Compras, existencias y dominio de inventario. Compatibilidad de aplicación y Worker antes de publicar. Reconciliar saldos y uniones queda en #609.
