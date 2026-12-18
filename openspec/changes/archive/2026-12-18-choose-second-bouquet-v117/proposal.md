## Why

La aplicación puede mantener dos opciones en memoria y calcular un tamaño. La receta de P-93 muestra la acción de comparación, pero no presenta la lista de modelos de la referencia ni permite recorrer elección, retirada y Deshacer con el motor real.

## What Changes

- Reproducir Elige otra opción del HTML v1.17 y filtrar el catálogo del taller. Mostrar nombre, miniatura autorizada e importe habitual del primer tamaño. Conservar Otra desde cero.
- Vincular la ventana a la receta y recorrer inserción, selección, retirada y Deshacer en memoria con la lógica real. Mantener el importe fijado de la primera opción, el presupuesto de la propuesta y la identidad de ambas opciones.

## Capabilities

### Modified Capabilities

- `product-experience` · Elige otra opción en el editor.

## Impact

[#504](https://github.com/IgnacioBarEsp/maca-cotizador/issues/504). Lista de ramos elegibles, regreso a la receta y reversión local. Sin cambios del almacenamiento protegido. Eliminar opciones persistidas por la vía genérica, transmitir imágenes, compartir o reservar una propuesta, crear cobros o habilitar la ruta de producción.
