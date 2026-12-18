## Context

El editor permite variar cantidades y solicita añadir materiales. El catálogo autorizado ya aporta sus compras. Falta filtrar las flores e insumos por nombre e insertar la selección en la opción activa, incluso al comenzar desde cero.

## Goals / Non-Goals

Buscar por nombre ignora mayúsculas, tildes y espacios de los extremos, respeta el orden del catálogo y excluye compras pendientes o sin precio válido. La primera selección añade una unidad, la siguiente suma una unidad a la misma línea y recalcula la receta. Se conserva la cantidad fraccionaria previa, la opción inactiva y el precio manual. Un resultado de otro taller, sesión, versión de catálogo, propuesta u opción o una compra incompatible no edita la receta. Una prueba sintética conecta el catálogo, la búsqueda, la inserción y el cálculo. Queda fuera lo siguiente. Diseñar pantallas nuevas, modificar la referencia, alta de insumos, comparar paquetes, escribir en el almacén, activar la interfaz o publicar datos privados.

## Decisions

En stockList la búsqueda normaliza acentos, mayúsculas y espacios de los extremos. Se elige un insumo confirmado con costo positivo. En insert se incrementa una unidad o se agrega una línea con la unidad y el precio vigentes. Se utiliza la compra autorizada, sin escoger automáticamente otras presentaciones. La acción conserva el ámbito de la opción y la versión del catálogo. Ante incoherencias se requiere actualizar la selección.

## Risks / Trade-offs

Sumar una presentación distinta, cambiar el precio acordado, recalcular la opción equivocada o insertar un resultado obsoleto. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Retirar el selector en memoria y sus pruebas mediante PR. Abrir una receta con la ruta previa y verificar sus importes. Sin escritura persistente.
