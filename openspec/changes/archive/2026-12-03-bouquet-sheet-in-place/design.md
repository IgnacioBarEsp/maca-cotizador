## Context

Según `RONDA1-FILTROS-Y-RAMO.md` y [#168](https://github.com/IgnacioBarEsp/maca-cotizador/issues/168), Ignacio aprobó el 1 de diciembre de 2026 la alternativa A para la ficha del ramo (`RamoScreen`) combinada con tamaños de multiplicador editable en fila y las correcciones de la crítica externa. Paso 0: renombrar «Receta» o quitar `Chips` por separado no resuelve que la florista abandone la pantalla con `InsumoPicker` o vea más de 12 elementos en reposo.

## Goals / Non-Goals

Toda edición de nombre, foto, receta (agregar, reemplazar, cambiar unidad/nota/alternativas o quitar), tamaños (agregar, editar nombre/multiplicador o quitar) y opciones secundarias ocurre en el lugar sin abrir `InsumoPicker` ni usar `Chips` o `Eyebrow`, conservando exactitud al centavo vía `modelCost` y la guarda de salida con cambios sin guardar. No cambia el esquema de modelos/variantes ni `QuoteFlow` (#164).

## Decisions

- **D1. Cabecera editorial y foto.** La foto permanece arriba con acción «Cambiar foto» (y «Elegir de tus fotos» / aviso visible de forma directa cuando `rejectedPhotoKeys` contiene `photoKey`). El título muestra el nombre subrayado con lápiz (editable en el lugar) a la izquierda y el precio base calculado en serif tinta a la derecha.
- **D2. Receta en el lugar (paridad #164).** Lista separada por filetes sin tarjeta (`styles.recipe`), máximo 3 filas visibles en reposo con fila «Ver N más» cuando hay 4 o más, nombres subrayados con lápiz que despliegan debajo búsqueda en el lugar, selección de unidad (`PaperRow plain`), nota y alternativas en el lugar. Los resultados de búsqueda nunca van subrayados.
- **D3. Tamaños por multiplicador en fila.** «Normal · base · <precio>» como referencia fija, seguido de cada tamaño editable (nombre + multiplicador `× <n>` subrayado editable + precio calculado en vivo vía `modelCost`) y «+ Agregar tamaño».
- **D4. Opciones secundarias en el lugar.** Referencias de costo/ganancia, descripción, «Se ofrece al cotizar» y borrado con confirmación quedan bajo el desplegable «Más opciones», y el pie muestra «Cotizar este ramo» o «Guardar ramo» en estilo de texto tranquilo.

## Risks / Trade-offs

- Mostrar múltiples campos de tamaño inline exige validar multiplicadores al instante y conservar el mismo cálculo de `modelCost`, mitigado con pruebas unitarias de paridad al centavo y pruebas en Edge a 360 × 800 y 320 × 560.
