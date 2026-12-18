## Why

El editor permite variar cantidades y solicita añadir materiales. El catálogo autorizado ya aporta sus compras. Falta filtrar las flores e insumos por nombre e insertar la selección en la opción activa, incluso al comenzar desde cero.

## What Changes

- Preparar resultados en memoria según stockList y aplicar la selección de insert de la referencia v1.17 a la opción activa con los precios, unidad y presentación vigentes.
- Conservar cantidades fraccionarias, opción inactiva, motivo y precio manual. Excluir insumos sin confirmar y rechazar la selección obsoleta o ambigua.

## Capabilities

### Modified Capabilities

- `product-quoting` · Flores e insumos de la opción activa.

## Impact

[#500](https://github.com/IgnacioBarEsp/maca-cotizador/issues/500). Adaptador en memoria de la aplicación sin cambio visible ni escritura. Queda fuera del alcance Diseñar pantallas nuevas, modificar la referencia, alta de insumos, comparar paquetes, escribir en el almacén, activar la interfaz o publicar datos privados.
