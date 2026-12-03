## Context

La auditoría y la crítica externa de la ronda 1 se registraron en «Editor de cotización» de RONDA1-DECISIONES. Ignacio aprobó B con sus correcciones el 1 de diciembre de 2026 en [#164](https://github.com/IgnacioBarEsp/maca-cotizador/issues/164). Aplica el [protocolo 08](../../../../docs/residencia/ux/08-protocolo-de-diseno.md), incluida la auditoría del paso 5 en E-022.

## Goals / Non-Goals

Mantener los ajustes y las cifras de la cotización a la vista. Conservar cálculo, borradores compatibles, validación, referencias y acciones existentes. El alcance de la vista previa es el guardado de la receta como ramo nuevo.

## Decisions

### D1. Ajustar la cotización

Cambiar un nombre arregla el título, pero deja fuera del editor la elección de flores y clientas. La florista parte de un ramo de su catálogo, ajusta tallos, paquetes o insumos según el pedido y revisa el precio y la ganancia antes de mandarlo. Fuente [E-015](../../../../docs/residencia/evidence/E-015-build-quoter.md) según #164 y el flujo «Desde un ramo».

### D2. Receta de la alternativa B

Usar el stepper de la casa, el nombre subrayado con lápiz y la búsqueda en el punto de edición. Mantener disponibles las alternativas de catálogo y la acción de quitar con Deshacer. Mostrar tres filas si hay más de cuatro, con «Ver las N flores e insumos», el texto explícito del issue y del prototipo. Una sola sección de edición se despliega a la vez.

### D3. Precio, ganancia y opciones

Aplicar P1 con $ y monto en serif de 34 y «ganas» con importe de 22. El cálculo de ganancia resta el costo del importe final en centavos. Al ajustar el precio aparece la referencia «Precio de lista». La fila de temporada abre las opciones y permite consultar el costo, los precios de referencia y el factor efectivo existentes. Tamaño y motivo usan filas con check de tinta, siguiendo P2. P3 se aplica a «Ver tarjeta». El título expresa el ajuste y el nombre editable identifica el ramo que saldrá en la tarjeta.

### D4. Clienta y vista previa

Reusar la búsqueda y la fila de alta «+» de 134-A dentro de «Para». Pedir clienta en la misma fila si se pulsa «Ver tarjeta» sin asignarla y continuar a la vista previa al elegirla. La vista previa de un borrador ofrece «Guardar como ramo nuevo» junto a Compartir.

### D5. Salir de la edición

Al regresar tras editar, P6 abre la confirmación junto a Regresar. Guardar borrador conserva el guardado previo, Seguir editando cierra la confirmación y Descartar cancela el borrador si existe. Una consulta sin cambios sale directamente. Se conservan el autosave y las guardas contra cambios de la otra cuenta.

### D6. Correcciones acordadas tras la revisión

«Venta en tienda» pasa dentro de «Para». Al salir hacia la venta, el flujo padre conserva la versión del borrador ya guardada por el editor. Las dos búsquedas del editor usan la caja de B. Los controles devuelven el foco al plegarse y el teclado recorre las opciones. Si una cantidad inválida está plegada, el editor la despliega y enfoca antes de permitir salir o preparar la tarjeta. La franja de regreso suspende la edición y «Seguir editando» rearma la cola tras un fallo de descarte.

El nombre de un ramo nuevo se escribe junto a Compartir con el subrayado y el lápiz de la casa. El motivo obligatorio ofrece solo motivos válidos. El 1 de diciembre a las 23:20 Ignacio eligió «Ver tarjeta» como acción del editor. La vista previa conserva «Lista para enviar». Se conservan el total en «Ver las N», la fila aprobada de temporada y el regreso propio de las vistas internas.

### D7. Aislar escrituras al revocar la sesión (R-01)

El motor cierra la escritura antes de limpiar el almacén al recibir `device_revoked`. Cada mutación comprueba la vigencia dentro de la cola del motor antes de persistir. El guardado del editor queda vinculado al ámbito de datos que lo abrió. Bloquear, desbloquear, volver a renderizar o renovar la credencial del mismo ámbito mantiene ese guardado. La renovación se serializa con el mismo motor. La marca de revocación persistida protege la apertura de otro motor vinculado antes del primer sync. Cuando se reemplaza el ámbito de datos, el editor anterior deja de escribir y solo queda el aviso de sesión que corresponda. Se conservan el formato del almacén y el contrato del Worker.

## Risks / Trade-offs

El precio y el borrador son riesgos de regresión. Comparar cifras en centavos con las mismas recetas ficticias y ejercitar cambios concurrentes y errores. Comparar jerarquía, densidad y foco en Edge a 360 × 800.
