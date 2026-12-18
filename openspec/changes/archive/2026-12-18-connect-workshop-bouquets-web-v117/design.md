## Context

El taller ya puede elegir recetas al cotizar y corregir sus insumos. #42 y #245 cubren el catálogo previo. Faltan en la versión conectada las acciones de Administrar ramos y guardar recetas del editor de v1.17.

## Goals / Non-Goals

La florista guarda un ramo nuevo a partir de su cotización y lo vuelve a encontrar desde Más, también tras una recarga. La ficha muestra receta, costo y precio por tamaño y abre el tamaño seleccionado al cotizar. El favorito se puede revertir. Es posible modificar una receta y sus tamaños, cancelar o descartar sin tocar la receta publicada y volver a cotizar. Una edición desactualizada, sin permiso o con nombres repetidos no debe reemplazar otras fichas. Se conservan las cotizaciones previas y las imágenes privadas del taller. Queda fuera lo siguiente. Mi página, la publicación de fotografías en el catálogo público y la administración por lotes se comprueban aparte. No se importan imágenes ni recetas privadas.

## Decisions

Conservar la receta base y los multiplicadores existentes. Añadir receta explícita por variante cuando corresponda, sin sustituir cantidades antiguas de forma silenciosa. Consultar la unidad y presentación de cada insumo desde el catálogo. Usar el mismo cálculo de importes para la ficha y la cotización. Proteger los cambios con la sesión, permiso de catálogo y base de edición. Conservar fotografías privadas sin publicarlas. Quitar un tamaño requiere recuperación antes de guardar.

## Risks / Trade-offs

Perder una receta, modificar costos anteriores, exponer una foto privada o sobrescribir otro tamaño. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar la variante del taller conservando el catálogo y la lectura compatible. Verificar la ficha por clave y recuperar la última receta válida. No reescribir presupuestos ni pedidos existentes.
