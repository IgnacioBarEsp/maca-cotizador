## Why

La ficha del ramo en Catálogo (`RamoScreen`) abre otra pantalla (`InsumoPicker`) para elegir o cambiar una flor, usa `Chips` para cambiar la unidad de cada línea y previsualizar tamaños, usa `Eyebrow` en «Receta» y «Tamaños», envuelve la receta y los tamaños en tarjetas separadas y pasa de 12 elementos. La alternativa A aprobada el 1 de diciembre de 2026 junto con la edición de tamaños como filas de multiplicador editable replica la edición en el lugar de #164 (`QuoteFlow`).

Issue de origen [#168](https://github.com/IgnacioBarEsp/maca-cotizador/issues/168).

## What Changes

- Rehacer `RamoScreen` en el lugar bajo la alternativa A aprobada: foto con «Cambiar foto», nombre del ramo subrayado con lápiz junto al precio calculado de solo lectura, y receta con el stepper de la casa (círculos completos), nombres subrayados que reemplazan o ajustan la flor en el lugar, 3 filas y «Ver N más», y «+ Agregar flor o insumo» con búsqueda en el mismo lugar (resultados sin subrayar).
- Mostrar los tamaños como filas editoriales (`Normal · base · <precio>` y filas con nombre editable, multiplicador subrayado editable en el lugar y precio calculado de solo lectura al centavo mediante `modelCost`), más «+ Agregar tamaño».
- Conservar en el lugar la descripción, «Se ofrece al cotizar», borrar ramo con confirmación en el lugar y «Cotizar este ramo», además del aviso de foto rechazada.
- Eliminar `InsumoPicker`, `Chips`, `Eyebrow`, `PriceBox` (`softGold`), tarjetas de receta y etiquetas de guardado en cabecera; reforzar `designContract.test.ts` con controles negativos.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-catalog` adopta la edición de receta y tamaños en el lugar sin pantalla aparte ni chips.

## Impact

Superficies declaradas de documentación e interfaz (`product/app/src/ui/RamoScreen.tsx`, `RamoScreen.test.ts`, `designContract.test.ts` y recorrido en Edge). No altera `product/shared`, `modelCost`, el almacenamiento de modelos/fotos ni el Worker.

La evidencia se registra en [E-026](../../../../docs/residencia/evidence/E-026-bouquet-sheet-in-place.md). El retroceso consiste en revertir el PR; el formato de modelos, recetas y variantes no cambia.
