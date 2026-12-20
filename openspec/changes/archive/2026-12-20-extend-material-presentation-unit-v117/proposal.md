## Why

La presentación de compra de #176 ya identifica costos y cantidades, pero todos sus renglones comparten la unidad base. #606 necesita unidad propia y decoración persistida por insumo con paridad para los datos anteriores. [#607](https://github.com/IgnacioBarEsp/maca-cotizador/issues/607)

## What Changes

- Admitir unidad opcional por presentación. La lectura de una presentación existente sin unidad hereda la del insumo.
- Guardar icon y color como metadatos opcionales del insumo. Ausencia se lee como null.
- Conectar los campos a los mapeos del dominio y al guardado existente. Conservar precios, cantidades y referencias anteriores.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-catalog`: contrato aditivo de la unidad de presentación y los metadatos del insumo.

## Impact

Dominio compartido, diccionario de sincronización, repositorio y lectura de catálogo web. Se mantienen las interfaces visibles y los datos almacenados en este corte.
