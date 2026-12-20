## Why

Agenda muestra cuándo se entrega un pedido guardado. La florista necesita corregir esa entrega desde el mismo folio, como en el HTML v1.17 autorizado. [Issue #622](https://github.com/IgnacioBarEsp/maca-cotizador/issues/622).

## What Changes

- Abrir «Editar entrega» en el panel del pedido vigente y precargar los datos de entrega.
- Guardar fecha, horario, modalidad, zona, dirección y destinatario del mismo folio con las reglas vigentes. Volver conserva el borrador hasta que la florista lo guarde o descarte.
- Mostrar conflictos de dos dispositivos sin sobrescribir la entrega vigente. Conservar la receta, el cargo acordado, los pagos y el saldo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-orders`: editar la entrega de un pedido y conservar su historia económica.
- `product-experience`: recorrido v1.17 desde el detalle del pedido hasta guardar o volver.

## Impact

Detalle y Agenda v1.17, reglas de entrega, sincronización y compras. Reutiliza el modelo de pedidos del taller. Quedan fuera altas de plataforma, venta de mostrador y cambios en ramos apartados.
