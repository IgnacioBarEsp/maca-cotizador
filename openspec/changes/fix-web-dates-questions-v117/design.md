## Context

La revisión adversaria de #547 dejó Minor en las preguntas entre dos teléfonos de Fechas web v1.17. El motor compartido ya conserva operaciones y preguntas, y el guardado de fechas ya encola antes de leer de nuevo. La corrección debe conservar los cambios de la otra persona y no alterar el formato de los ajustes.

## Goals / Non-Goals

Mostrar en Fechas la pregunta de lista llena de días sin envío con su texto y su botón. Evitar que responder una pregunta de calendario escriba el JSON completo sobre cambios ajenos: la cola vieja sin `base` aplica solo las filas propias sobre el calendario vigente, y cuando el límite de 30 fechas propias impide recuperar una fecha se rechaza con un aviso claro. Hacer caducar las preguntas cuando su fila cambia o desaparece, conservar como máximo 20 y descartar las más viejas. Decir «En el otro teléfono se quitó X.» y explicar «Quitarla también» y «Conservarla» cuando hay una fila borrada. Usar un anuncio cortés que se lea una vez y mantener el filete entre secciones aunque haya un aviso intercalado. Corregir el comentario de `dateStore117.ts` para no prometer una recarga que el guardado no hace. Queda fuera el `load` de Dates con `isCurrent` (#574), así como cambiar el formato de los ajustes, las notificaciones fuera de la aplicación o la edición de pedidos.

## Decisions

La lista llena de `noDeliveryDates` se filtra como pregunta de días y también la recibe `Dates117` desde `ConnectedQuote117`. La cola vieja sin `base` se responde con una fusión aditiva por fila sobre el ajuste actual; si `encodeDates547` falla por pasar de 30 fechas propias, se lanza `DeliveryRefusedError` con el texto exacto y no se quita la pregunta. `readDeliveryQuestions` contrasta cada pregunta de calendario con el ajuste vigente y descarta las caducadas; al añadir preguntas se recortan a las 20 más nuevas. El texto de una fila borrada distingue qué lado la quitó y nombra los botones por lo que conservan o quitan. El aviso usa `role="status"` y `aria-live="polite"`, y el filete usa un selector de hermanos que no depende de que las secciones sean adyacentes. `dateStore117.ts` conserva la lógica y corrige el comentario: no hay recarga.

## Risks / Trade-offs

Una fusión sin `base` no puede distinguir una baja propia de un alta ajena: se conservan las filas del otro teléfono y solo se añaden o actualizan las propias sobre la instantánea. Las preguntas caducadas dejan de ofrecerse aunque sigan en el meta hasta la siguiente escritura. La prueba de límite usa 30 fechas propias válidas y comprueba que no se encola nada.

## Migration Plan

No hay migración de datos ni campos nuevos. Si hiciera falta revertir, se retira el cambio de las pantallas y del motor compartido; los ajustes guardados siguen siendo válidos y se leen igual.
