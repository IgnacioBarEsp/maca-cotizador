## Context

El catálogo de la referencia permite distintas flores según el tamaño. Dos tamaños monoflorales del mismo ramo no forman un tamaño mixto. Las opciones de la cotización y los tamaños del ramo son independientes.

## Goals / Non-Goals

Cada tamaño usa sus líneas propias o las cantidades escaladas del modelo anterior. La selección conserva claves, notas, colores, presentaciones e importes sin modificar el origen. Solo una flor disponible con cantidad positiva participa en la familia. Cada ramo cuenta una vez por familia y Mixtos exige dos familias en el mismo tamaño. Los filtros se recalculan cuando cambia el catálogo. La búsqueda reconoce nombre, grupo, insumos y familia sin distinguir acentos ni mayúsculas. El precio mínimo se limita a los tamaños coincidentes. Un insumo pendiente, ausente o sin costo en el ramo evita ofrecer un importe incompleto. Este cambio no escribe ni migra. Los datos de familia, favoritos y recetas por tamaño se reciben en memoria.

## Decisions

Adaptar cada tamaño al motor actual conservando la identidad del modelo y la variante. Las cantidades explícitas no se multiplican de nuevo. La misma receta debe alimentar precio y líneas de cotización. El orden de entrada decide el primer tamaño. El precio mostrado es el mínimo de los tamaños coincidentes y no obliga a seleccionar el más barato. Rehacer los grupos en cada lectura y usar claves distintas para Mixtos y los nombres reales.

## Risks / Trade-offs

Duplicar familias al contar tamaños, usar la receta base al cotizar otro tamaño o anunciar un precio incompleto. Evitar la interpretación de campos sin validar o un segundo escritor. Los campos adicionales en variantes antiguas no están validados como recetas independientes. Exigir un contrato explícito separado del formato anterior. Ninguna lectura habilita la escritura en producción.

## Migration Plan

Retirar por PR el lector y sus pruebas aisladas. Cruce de receta, importe, filtro o identidad. Verificar la ruta anterior de cálculo y que el catálogo de entrada permanezca idéntico antes y después.
