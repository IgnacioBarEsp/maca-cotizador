## Why

La web v1.17 busca y edita por compra base, aunque #176 ya almacena presentaciones. Ignacio eligió A para elegir junto a la ficha en el selector. [#608](https://github.com/IgnacioBarEsp/maca-cotizador/issues/608)

## What Changes

- Expandir las presentaciones debajo del insumo en la lista y elegir desde ahí.
- Conservar el ID y costo unitario en el editor de cotización y el de ramos.
- Editar presentaciones desde la ficha y pegar desde Excel filas agrupadas por insumo. Avisar cuando falte costo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: variante A de selector, ficha e importación.
- `product-catalog`: registros por presentación en ficha y Excel.

## Impact

Ficha, selector visible, resultados y recetas web v1.17. Protecciones de escritura y compatibilidad del contrato #607 antes de integrar. Fuera de este cambio la adopción de saldos y recuperación de #609.
