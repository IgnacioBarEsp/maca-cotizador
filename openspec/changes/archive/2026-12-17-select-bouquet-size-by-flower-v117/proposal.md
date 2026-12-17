## Why

El catálogo actual escala una receta base por multiplicadores. #168 editó esos tamaños, #434 verificó el cálculo fraccionario en dos variantes y #176 conservó presentaciones y colores. El HTML v1.17 admite una receta distinta por tamaño. El filtro de Cotizar deduplica familias dentro del ramo, considera mixto solo cuando coinciden varias familias en un mismo tamaño y abre el primero que coincide. La tarjeta muestra el menor precio entre tamaños coincidentes.

## What Changes

- Preparar una lectura pura del catálogo para Cotizar. Adaptar el modelo vigente y admitir tamaños con recetas independientes, con identidad estable. Reutilizar el cálculo y la proyección de líneas sin reinterpretar datos desconocidos de sincronización.
- Derivar búsqueda, filtros, familias, conteos únicos, Mixtos, primer tamaño coincidente y precio mínimo de la selección. Probar el paso a la cotización con casos sintéticos.

## Capabilities

### Modified Capabilities

- `product-catalog` define la selección por flor, tamaño y precio en una lectura independiente.

## Impact

[#474](https://github.com/IgnacioBarEsp/maca-cotizador/issues/474) se limita al dominio compartido sin nuevas dependencias. Duplicar familias al contar tamaños, usar la receta base al cotizar otro tamaño o anunciar un precio incompleto. Evitar la interpretación de campos sin validar o un segundo escritor. Se excluyen del cambio las siguientes operaciones. Escribir o migrar datos, activar el lector en producción, cambiar la interfaz, modificar el contrato de sincronización, incluir datos reales o añadir editores A y B.
