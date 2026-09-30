# TL;DR — sanitizar la receta del README histórico

## Intención

Quitar del README histórico anterior al bootstrap las cantidades de la receta de un modelo de MACA, que contradicen D-007, sin reescribir el historial de Git.

## Enfoque

- Sustituir el pasaje por una descripción genérica con una nota visible de sanitización.
- Registrar la regla en D-031.
- Actualizar la historia.
- Agregar un escenario al requisito *Private source boundary*.
- Registrar la evidencia E-008, sin valores.
- Verificar con un barrido privado de firmas de receta.

## Resultado esperado

Ningún archivo rastreado contiene recetas de MACA, y queda una regla versionada para casos futuros.

## Límite

- No se reescribe el historial de Git: el texto anterior sigue en commits previos. Es un riesgo aceptado porque el repositorio es privado.
- No se cambia nada más del README histórico ni del alcance del producto.
