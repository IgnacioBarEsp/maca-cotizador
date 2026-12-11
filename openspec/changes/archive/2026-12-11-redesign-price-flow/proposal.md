## Why

La auditoría de F-02 en [10 Flujos](../../../../docs/residencia/ux/10-flujos.md) encontró los precios de la florista escondidos en «Precios de temporada · No» y «Quitar» al final del panel «Cambiar». [#241](https://github.com/IgnacioBarEsp/maca-cotizador/issues/241) lleva P-03 al plan de rediseño [#127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127). Se eligió por delegación la variante A con los ajustes de la ronda 2.

## What Changes

- Mostrar bajo el precio final «Precios de tu regla · te cuesta $X» y los precios de la regla como un grupo de una sola elección, sin divisores, con el check de tinta en el elegido.
- Explicar «Tu costo ×… · Entre …» solo cuando el precio escrito no coincide con ninguno, y dejar de repetir «Precio de lista».
- Volver «Precios de temporada» un interruptor de un toque.
- Poner «Quitar» en cada línea y «Quitaste X. Deshacer» en el lugar de la línea, con el foco. El panel del nombre queda solo para reemplazar.
- Dejar pasar el toque al campo del precio a través de su medida oculta en web.

## Capabilities

### Modified Capabilities

- `product-quoting` actualiza la presentación de las referencias, la temporada y la remoción de líneas en el editor.

## Impact

Interfaz y documentación. `QuoteFlow.tsx`, `RecipeRow` en `kit.tsx`, las pruebas del editor y un recorrido nuevo en Edge. No cambian el cálculo, los datos, el Worker ni el esquema. El riesgo principal es cobrar un precio equivocado si el check no coincide con el precio final; las pruebas lo cubren. Revertir el commit devuelve el editor anterior con los mismos borradores.
