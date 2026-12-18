## Why

El catálogo proyecta recetas por tamaño en #474. La cotización conserva en cada línea la unidad, presentación y costo observado. El HTML v1.17 permite editar en la receta, sumar por pasos y deshacer una retirada. El escritor actual y las opciones enviadas quedan fuera del cambio.

## What Changes

- Editar las cantidades de una receta de borrador por identidad de línea en memoria. Añadir o incrementar la misma elección de insumo y mantener separadas presentaciones distintas.
- Comprobar cantidades decimales exactas y el rechazo de eventos tardíos o de otra sesión, opción o taller. Permitir deshacer la retirada sin restaurar una copia ajena.

## Capabilities

### Modified Capabilities

- `product-quoting` · Cantidades de la receta de cotización.

## Impact

[#484](https://github.com/IgnacioBarEsp/maca-cotizador/issues/484). Dominio compartido y pruebas sin persistencia ni presentación. Cambiar pantallas, calcular el precio final, compartir, escribir, migrar datos o activar el nuevo editor.
