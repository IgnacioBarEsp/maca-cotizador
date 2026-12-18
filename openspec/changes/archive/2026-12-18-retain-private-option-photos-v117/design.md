## Context

La receta de una opción admite una clave de foto privada y el formato interno la codifica. La proyección del borrador v1.17 rechaza cualquier clave. La cola de imágenes, la retención y el respaldo identifican las referencias por imageKeys. Para conservar fotos privadas por opción hace falta concordancia entre estas dos representaciones, sin autorizar una imagen pública.

## Goals / Non-Goals

Una foto privada con clave válida se conserva en su opción al guardar, reabrir y sincronizar. La selección de la otra opción no mueve la foto ni cambia el precio. Un borrador sin fotos anterior se recupera sin migración forzada. Se rechazan las claves inválidas, las combinaciones incoherentes de borrador e índice y las actualizaciones que pierdan adjuntos sin una operación válida. Al reemplazar o quitar una foto solo quedan las referencias vigentes. La revisión y la proyección del cliente no reciben claves ni imágenes. Se prueban sesión y taller, conflicto y reintento, retención local y del servidor, recuperación privada, exclusión del respaldo mensual y anonimización. Solo datos y fotos sintéticos. No se publica el adjunto ni se activa la interfaz. Queda fuera lo siguiente. Seleccionar archivos desde la interfaz, activar la carga del catálogo del taller, publicar fotos o cambiar la política de consentimiento. No se introducen servicios nuevos ni se tocan datos reales.

## Decisions

La referencia de una opción pertenece a su identidad estable, no a la posición en la pantalla. El borrador conserva solo una clave de imagen privada por opción. Los bytes viajan por el servicio de imágenes del taller. Usar el índice imageKeys existente para que la retención y la copia privada conozcan las referencias. Validar el índice contra el contenido del borrador en ambos sentidos. Mantener shareImage desactivado y no escribir claves en la proyección para el cliente. Los borradores sin adjuntos conservan la representación anterior. Al vaciar el último adjunto hace falta una actualización explícita del índice para no heredar claves retiradas al fusionar campos. Evitar que otra versión elimine una referencia en silencio. Ensayar la recuperación antes de cualquier activación.

## Risks / Trade-offs

Asociar la foto a la otra opción, resucitar una referencia retirada, filtrar la clave al cliente o liberar prematuramente una imagen que usa otro borrador. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Dejar desactivada la ruta. Suspender nuevas escrituras de opciones y conservar el lector compatible y el respaldo privado. Retirar por PR la nueva conexión tras verificar que no se pierden borradores. Restaurar en un almacén de laboratorio y comprobar registros previos junto con ambas opciones. No degradar la pareja a una receta ni poner en marcha una migración irreversible.

### Retirada de referencias

Una referencia retirada sale del índice visible. El servidor registra su limpieza en la misma transacción y el trabajo periódico vuelve a comprobar si se utiliza. En el dispositivo, el registro y la purga local comparten escritura. Se protegen conflictos, operaciones pendientes y referencias de otras fichas. Las claves pendientes de limpieza se conservan en el respaldo diario cifrado y se excluyen del mensual anonimizado. Esta separación corrige los hallazgos de la revisión independiente.
