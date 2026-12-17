## Context

Ignacio escogió v1.17. Registrar P-91 antes del código. Cambiar las etiquetas de Hoy no recupera las posiciones ni los controles del HTML.

## Goals / Non-Goals

Desde cero, Por presupuesto, Agenda, Mis cotizaciones, Por responder y guardado solicitan el destino una sola vez. El resumen de escritorio refleja los pedidos y borradores recibidos. El catálogo refleja vacíos, coincidencias, selección de flor, precio por tamaño y revisión sin inventar datos ni precio. No se comparten filtros entre sesiones. La composición conserva el diseño elegido, día y noche, con anchos de móvil y escritorio, texto ampliado, teclado y red restringida.

Queda fuera de alcance activar el inicio, editar la receta o escribir datos nuevos. El anfitrión decide si puede abrir los destinos y quién puede ver cada dato.

## Decisions

Usar la cabecera elegida. Mostrar accesos y agenda según espacio y escala de texto. Mantener el estado de guardado separado de los controles internos del prototipo. El lector de #474 decide familias, selección e importes. Los datos del taller entran por propiedades, los filtros de la sesión se reinician al cambiar de contexto y las imágenes provienen de la selección autorizada. Una pulsación da lugar a una sola solicitud. Cuando el catálogo está vacío, el acceso ofrecido depende de los insumos disponibles.

## Risks / Trade-offs

Cruzar un cliente o una foto entre talleres, duplicar una solicitud, exponer precios parciales, perder accesos al ampliar o instalar datos simulados. Comparar capturas privadas del HTML con el ensayo en Edge. Ensayar variantes sintéticas sin contacto con datos o servicios de producción.

## Migration Plan

Retirar la composición y sus pruebas en PR sin cambio de escritor. Ante cualquier discrepancia de identidad, acceso o destino, mantener la ruta distribuida. Probar el marco y el menú por separado y comprobar la ausencia de datos de ensayo en la distribución.
