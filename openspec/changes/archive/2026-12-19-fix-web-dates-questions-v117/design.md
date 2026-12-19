## Context

La revisión adversaria de #547 dejó Minor en las preguntas entre dos teléfonos de Fechas web v1.17. El motor compartido ya conserva operaciones y preguntas, y el guardado de fechas ya encola antes de leer de nuevo. La corrección debe conservar los cambios de la otra persona y no alterar el formato de los ajustes.

## Goals / Non-Goals

Mostrar en Fechas la pregunta de lista llena de días sin envío con su texto y su botón. Evitar que responder una pregunta de calendario escriba el JSON completo sobre cambios ajenos: la cola vieja sin `base` pregunta por fila sin escribir nada, y cuando el límite de 30 fechas propias impide recuperar una fecha se rechaza con un aviso claro. Con una lista llena, conservar siempre las filas y los días del otro teléfono y nombrar solo los propios que no cupieron. Hacer caducar las preguntas cuando su fila cambia o desaparece, conservar como máximo 20 por lista y descartar las más viejas de esa lista. Mostrar las preguntas de fechas especiales aunque su sección esté cerrada. Decir «En el otro teléfono se quitó X.» y explicar «Quitarla también» y «Conservarla» cuando hay una fila borrada. Usar un anuncio cortés que se lea una vez y mantener el filete entre secciones aunque haya un aviso intercalado. Corregir el comentario de `dateStore117.ts` para no prometer una recarga que el guardado no hace. Queda fuera el `load` de Dates con `isCurrent` (#574), así como cambiar el formato de los ajustes, las notificaciones fuera de la aplicación o la edición de pedidos.

## Decisions

La lista llena de `noDeliveryDates` se filtra como pregunta de días y también la recibe `Dates117` desde `ConnectedQuote117`. La cola vieja sin `base` no fusiona: compara los dos lados y cada fecha, promoción, día sin envío o interruptor de avisos distinto queda como su propia pregunta, marcada `noBase`, sin escribir nada; el texto dice lo que hay en cada teléfono y no quién agregó o quitó. Responder una de esas preguntas escribe solo su fila o su día sobre el ajuste actual; si `encodeDates547` falla por pasar de 30 fechas propias, se lanza `DeliveryRefusedError` con el texto exacto y no se quita la pregunta. `readDeliveryQuestions` contrasta cada pregunta de calendario con el ajuste vigente y descarta las caducadas; el tope de 20 es por lista (`questionListKey`), no de todo el calendario.

Con base, la fusión de `noDeliveryDates` parte de los días del otro teléfono, quita los que este teléfono quitó y agrega los propios mientras haya lugar, primero los de hoy en adelante y después los pasados; la pregunta de lista llena lleva en `dates` solo los propios que no cupieron. En `dates117`, `fitOwnRows` deja fuera de cada lista llena las altas propias más recientes, nombra cada una en `names` y guarda el resto del cambio. Una pregunta de campo completo guarda `theirsRevision` y `theirsBy`: una revisión nueva escrita por este teléfono la conserva y solo una del otro teléfono la hace caducar; su «Usar la mía» aplica lo propio sobre las ediciones posteriores y, si la pregunta ya caducó, avisa que ya no aplica en vez de fallar siempre. Los avisos de lista llena guardan y leen como máximo los 20 más nuevos.

El resumen de «Fechas especiales» muestra cuántas preguntas del otro teléfono esperan dentro y la sección se abre sola cada vez que llegan más. La región viva lee solo las preguntas que acaban de llegar y nombra las que caducaron. El texto de una fila borrada distingue qué lado la quitó y nombra los botones por lo que conservan o quitan. El aviso usa `role="status"` y `aria-live="polite"`, y el filete usa un selector de hermanos que no depende de que las secciones sean adyacentes. `dateStore117.ts` conserva la lógica y corrige el comentario: no hay recarga.

## Risks / Trade-offs

Sin `base` no se puede distinguir una baja propia de un alta ajena: por eso se pregunta por fila y no se escribe nada hasta que ella responde. Si el calendario pasa de 16 KiB aun con las filas que caben, se conserva el del otro teléfono completo y la pregunta es la de lista llena de fechas. Las preguntas caducadas dejan de ofrecerse aunque sigan en el meta hasta la siguiente escritura. La prueba de límite usa 30 fechas propias válidas y comprueba que no se encola nada.

## Migration Plan

No hay migración de datos ni campos nuevos en los ajustes. Las preguntas y los avisos guardados en el teléfono ganan campos opcionales (`theirsBy`, `noBase`, `names`); los guardados antes se leen igual. Si hiciera falta revertir, se retira el cambio de las pantallas y del motor compartido; los ajustes guardados siguen siendo válidos y se leen igual.
