## Context

El catálogo proyecta recetas por tamaño en #474. La cotización conserva en cada línea la unidad, presentación y costo observado. El HTML v1.17 permite editar en la receta, sumar por pasos y deshacer una retirada. El escritor actual y las opciones enviadas quedan fuera del cambio.

## Goals / Non-Goals

La escritura de una cantidad válida, el paso unitario y el medio paquete no cambian el catálogo ni las otras líneas. Las fracciones del catálogo se conservan mientras no se editen. Añadir dos veces el mismo insumo suma una unidad. Una presentación distinta mantiene su identidad. No se mezclan precios antiguos y nuevos. Llegar a cero quita la línea. Deshacer restaura su posición y su instantánea únicamente en la misma revisión, taller, sesión, borrador y opción. Los valores no finitos o mayores que 9999 y las acciones obsoletas no producen cambios. Queda fuera lo siguiente. Cambiar pantallas, calcular el precio final, compartir, escribir, migrar datos o activar el nuevo editor.

## Decisions

La receta del borrador pertenece al taller, sesión, propuesta y opción. Validar su revisión local antes de cada operación. Un insumo idéntico suma uno. Una presentación distinta conserva su propia línea. Los pasos son una unidad o medio paquete. La entrada manual se redondea a centésimas al editar según el HTML. Mantener los decimales de otras líneas. Deshacer solo sobre la revisión que sigue a la retirada. Las claves opacas se reciben del anfitrión y no se calculan por posición.

## Risks / Trade-offs

Mezclar presentaciones, perder una fracción, sobrescribir un cambio posterior o resucitar datos de otra opción. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Retirar el lector y las transiciones puras en un PR. Comprobar la proyección por tamaño y el contrato del editor actual.
