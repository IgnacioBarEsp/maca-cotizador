## Why

[#434](https://github.com/IgnacioBarEsp/maca-cotizador/issues/434) acota el primer contraste de cálculo del plan de recorridos relacionado con [#416](https://github.com/IgnacioBarEsp/maca-cotizador/issues/416). Redondear el costo antes de aplicar el factor cambia la referencia. Una alternativa consultada y una aceptada pueden tener precios distintos.

## What Changes

Una suite de caracterización con dos tamaños y un ajuste fijo, sin cambiar el motor. Compara resultados con [fracciones calculadas aparte](design.md), altera un centavo, retira el precio de un insumo y verifica la proyección de la opción entregada al pedido.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-quoting` incorpora un escenario reproducible de paridad entre receta, precio manual e instantánea del pedido.

## Impact

Afecta solo a pruebas de product/shared, la especificación y sus evidencias. Depende de las funciones identificadas en la [línea base](brownfield-baseline.md) y las herramientas fijadas. El riesgo de validación circular se controla con números literales independientes. Revertir este cambio y ejecutar la suite previa si el oráculo es incorrecto. Quedan fuera reglas comerciales, selector, pantallas, identidad, publicación, API y migraciones.
