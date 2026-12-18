## Why

La propuesta en memoria admite encargo, canal y nombre independiente de cada ramo a medida. El escritor protegido de #498 conserva las dos recetas y sus importes pero no estos datos. Antes de conectar Guardar hay que conservarlos en la misma revisión, sin convertir una etiqueta interna en título para la clienta.

## What Changes

- Conservar dentro del borrador protegido el nombre opcional del encargo, el canal del HTML y el nombre de cada ramo a medida por identidad de opción. Validar la proyección y la reapertura local sin modificar el formato previo cuando falten los datos nuevos.
- Evitar regresiones por escritura antigua, sesión cambiada, reintento, edición simultánea y retención. Ensayar sincronización y recuperación en un almacén sintético.

## Capabilities

### Modified Capabilities

- `product-quoting` · Detalles privados de la cotización v1.17.

## Impact

[#508](https://github.com/IgnacioBarEsp/maca-cotizador/issues/508). Se amplía el valor privado de la cotización con lectura compatible y rechazo de la pérdida de los nuevos datos. Sin tabla, nueva autoridad ni activación. Queda fuera del alcance Activar la interfaz, conservar identidades de cliente, adjuntar fotos, cambiar estados, quitar opciones, enviar mensajes, modificar importes, crear pedidos o importar datos reales.
