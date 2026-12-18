## Why

El editor P-93 recibe datos controlados. Su anfitrión sintético solo sirve para ensayo. El catálogo por tamaño, la lectura de presupuesto y las transiciones de receta y precio ya tienen pruebas propias. La composición de dos opciones de #488 y la pantalla de #486 son dependencias de este trabajo. Falta enlazar esas piezas con los datos del taller sin repetir fórmulas del ensayo.

## What Changes

- Adaptar la selección de ramo, tamaño o receta vacía desde Cotizar y Por presupuesto a una propuesta de una o dos opciones en memoria. Leer el catálogo activo, sus compras y sus reglas sin datos de muestra.
- Proyectar los costos y las referencias en el editor existente y traducir los eventos por identidad y revisión a las operaciones de #488. Proteger los valores parciales de precio y la transición a revisión.

## Capabilities

### Modified Capabilities

- `product-quoting` · Enlace del catálogo con el editor de cotización.

## Impact

[#490](https://github.com/IgnacioBarEsp/maca-cotizador/issues/490). Adaptador de aplicación sin vistas nuevas ni activación. Queda fuera lo siguiente. Modificar la estructura visual elegida, activar rutas, cambiar el esquema, escribir en disco, transmitir datos, adjuntar archivos o registrar pagos.
