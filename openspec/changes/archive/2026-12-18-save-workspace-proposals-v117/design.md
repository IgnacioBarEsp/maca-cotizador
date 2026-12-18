## Context

El recorrido del editor ofrece una propuesta en memoria y un gesto reversible para quitar una opción. El almacén ya admite detalles privados pero protege ambas opciones frente a cualquier reducción. Falta conectar el estado de trabajo al guardado y la reapertura sin perder nombres, carreras de edición ni el motivo de una retirada explícita.

## Goals / Non-Goals

Una propuesta creada desde el recorrido, guardada localmente y reabierta en una sesión nueva recupera la selección, el precio, las cantidades, los nombres del ramo y el encargo sin confundir el guardado con la sincronización. La acción explícita para quitar la primera o segunda opción deja margen para Deshacer. Deshacer conserva ambas. El paso de dos opciones a una exige la identidad retirada y la revisión previa sin perder el contenido de la que permanece. Una reducción genérica o retiro ajeno o reutilizado, una sustitución, un catálogo obsoleto y un intento fuera de sesión no destruyen datos. El reintento y la edición concurrente conservan una sola versión válida. El respaldo protege lo que permanece y la anonimización excluye los datos privados. Queda fuera lo siguiente. Cambiar pantallas, activar producción, borrar cotizaciones, modificar el editor anterior, enviar mensajes, guardar adjuntos o registrar pedidos y pagos.

## Decisions

El controlador anota la identidad de la opción retirada al recibir el gesto de P-96. Deshacer anula ese permiso. El adaptador entrega solo los nombres de las opciones presentes y no confirma la reducción mientras el aviso ofrece recuperación. Para una reducción de una pareja guardada, la transición lleva el identificador retirado en la sección privada del valor canónico. El receptor acepta el marcador únicamente para el paso de dos opciones a la otra opción original y lo contrasta con la base protegida. No se permite en un alta ni en otra actualización ordinaria. Una operación repetida depende de la idempotencia del motor. El registro no guarda el texto o las líneas retiradas. La base que devuelve el escritor queda separada del editor y de cualquier nueva sesión.

## Risks / Trade-offs

Una actualización corriente no debe poder reducir la propuesta ni conservar nombres retirados. Una respuesta tardía no debe reemplazar otra edición o aparecer en una sesión diferente. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Dejar desactivada la ruta. Suspender nuevas escrituras de opciones y conservar el lector compatible y el respaldo privado. Retirar por PR la nueva conexión tras verificar que no se pierden borradores. Restaurar en un almacén de laboratorio y comprobar registros previos junto con ambas opciones. No degradar la pareja a una receta ni poner en marcha una migración irreversible.
