## Context

El material guarda `recipeUnit`. `MaterialPresentation` guarda id, etiqueta, cantidad y costo. `RecipeLine` ya guarda `presentationId`. Algunos renglones llevan el precio congelado y ya son independientes del catálogo. #176 conserva color de flor por separado en `colors`.

## Goals / Non-Goals

Dar unidad opcional al contrato existente. Permitir metadatos decorativos opcionales en el insumo y conservarlos al leer y editar. Mantener precios, temporada, formatos históricos, permisos y significado de los campos de color anteriores. Sin interfaz, importación, papelera ni migración física.

## Decisions

Resolver la unidad de la presentación seleccionada, con el insumo como origen para la compra base o presentaciones antiguas sin unidad. Mantener el cálculo exacto compartido, la forma de snapshots y las validaciones. Mantener ausencias legales en el protocolo. Los metadatos decorativos se leen como null cuando faltan y nunca desplazan `colors` ni se descartan en guardados comunes. No escribir los campos en registros reales en este corte.

## Risks / Trade-offs

Asegurar que el catálogo para cotizar y las recetas de ramos reciben la misma unidad. Un cliente que no entiende los campos nuevos debe permanecer en el corte anterior protegido hasta activar escrituras para ambos extremos. Probar lectura de forma antigua y nueva antes de preparar publicación.

## Migration Plan

Añadido opcional. Para revertir, deshabilitar el escritor que se habilite en una entrega posterior antes de regresar al contrato anterior. En este corte, ningún dato real se modifica. La adopción por taller y las uniones quedan en #606.
