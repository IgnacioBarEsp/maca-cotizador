## Context

Las recetas de ramo tienen material, medida, cantidad, alternativas y un ID opcional de presentación y color. IDs de presentación son únicos bajo su insumo. Al combinarlos, pueden repetirse entre fichas. La compra base puede no tener ID.

## Goals / Non-Goals

Construir un plan determinista para dos fichas compatibles. Mantener costo exacto, unidades, cantidades, etiquetas, estados y colores. No efectuar la escritura, stock o alias definitivos. Las cotizaciones y pedidos quedan fuera de la entrada del plan.

## Decisions

Validar dos IDs de insumo distintos y compatibilidad de tipo, factor y condiciones de temporada. Marcar para revisión términos que no se pueden reproducir con el modelo vigente. Asignar referencias compuestas por origen y compra para que un ID igual en dos insumos no se confunda. Mantener la presentación y el color correspondientes al reescribir la receta y cada tamaño, sin tocar cantidades, medida o notas. Cuando un dato solo guarda un ID de alternativa y la compra no se puede recuperar de forma inequívoca, emitir un problema verificable. Conservar una copia de antes y revisión de entradas para que la capa de escritura pueda confirmar la operación bajo las versiones leídas.

## Risks / Trade-offs

La previsualización no es licencia para aplicar sobre datos cambiados. La fase ejecutora debe validar revisiones y resguardar el saldo. Ensayar referencias de compra base antigua, colisiones y condiciones incompatibles.

## Migration Plan

No hay mutación. Descartar una previsualización muestra el catálogo original. La confirmación y reversión de un plan aprobado quedan en #609.
