## Why

La app anterior administra insumos y costos por paquete. La variante v1.17 permite usar insumos al cotizar, pero todavía no da acceso al mantenimiento desde Más. #60 cubre planificación de compras por periodo y requiere un recorrido aparte.

## What Changes

- Abrir Más y Flores e insumos en la web del taller. Buscar y editar costos, dar de alta, revisar la unidad y calcular por paquete. Respetar los precios de temporada con vigencia.
- Conectar los cambios a la receta y al cálculo al cotizar. Evitar que se sobrescriban costos al editar con datos antiguos.

## Capabilities

### Modified Capabilities

- `product-experience` · Más y mantenimiento de insumos en web.

## Impact

[#535](https://github.com/IgnacioBarEsp/maca-cotizador/issues/535). El taller necesita corregir el costo de una flor, reconocer unidad y paquete y comprobar el resultado al crear una cotización. Pedidos de compra, existencias, administración de ramos y otras opciones del menú se conectan por sus flujos. Sin importaciones privadas ni comunicaciones externas.
