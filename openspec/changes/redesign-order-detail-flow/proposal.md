## Why

En el detalle, la acción siguiente se desplaza al abrir formularios y el riesgo de entregar sin cobrar queda lejos de la confirmación. [#235](https://github.com/IgnacioBarEsp/maca-cotizador/issues/235) lleva P-01 al plan de rediseño [#127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127).

## What Changes

- Mostrar hora y persona de entrega arriba, con tres etapas de avance y una acción principal fija.
- Destacar el saldo pendiente y devolver a la ficha tras guardar un pago normal.
- Mostrar una hoja corta con la decisión explícita al entregar con saldo.
- Recuperar el recorrido web de conversión y reflejar en la spec el encabezado que ya se usa desde #208.

## Capabilities

### Modified Capabilities

- `product-orders` actualiza el detalle y la confirmación de entrega.

## Impact

Interfaz y documentación. Se reutilizan las transiciones y operaciones locales vigentes. El riesgo principal es dar por entregado un pedido al intentar cobrar. El comprobante, la agenda, las reglas de pago, el Worker, los contratos y el almacenamiento quedan fuera del rediseño. Revertir el commit de interfaz y documentación devuelve la presentación anterior con los mismos pedidos.
