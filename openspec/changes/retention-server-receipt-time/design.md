## Context

La retención (#97) es el único proceso que borra datos personales, y decide con fechas que escribe el teléfono. El diseño de #97 dice que solo el servidor decide el vencimiento, pero hoy el teléfono decide desde cuándo cuenta. #268 pide que el plazo cuente desde la más reciente entre la fecha del registro y el momento en que el servidor lo recibió, sin perder la fecha real que ve la florista y sin alargar plazos por ediciones que no son personales.

## Goals / Non-Goals

- **Goals:** reloj atrasado sin borrado anticipado; registro creado sin internet que sube semanas después sin borrado anticipado y con su fecha real; plazo vencido de verdad borrado igual que hoy; datos existentes sin cambio de comportamiento.
- **Non-Goals:** cambiar los plazos; rechazar fechas pasadas; cambiar el protocolo o la app; recalcular horas de llegada de datos viejos.

## Decisions

- **D1. Una hora de llegada por fecha, no por registro.** `received` es un objeto JSON `campo → {"v": fecha del teléfono, "at": instante del servidor}` para las fechas de retención: clienta `createdAt`; cotización `createdAt`, `sentAt`, `acceptedAt`, `closedAt`; pedido `createdAt`, `deliveredAt`, `cancelledAt` (`RETENTION_DATE_FIELDS`). Una sola hora por registro (la de la última escritura) alargaría el plazo con cualquier edición, y el issue lo prohíbe. `v` dice a qué fecha pertenece la hora: si el registro ya tiene otra fecha, la entrada quedó vieja y no cuenta (D7).
- **D2. Cuándo cambia.** `receivedInstants` compara con lo guardado: una fecha nueva o distinta toma la hora de la escritura; una igual conserva su entrada; una que desaparece (P-06 «No la mandé» borra `sentAt`) pierde la suya. Además, **volver a entrar a la transición que la escribe renueva la hora aunque la fecha se repita**: entregar (`deliveredAt`), cancelar (`cancelledAt`), enviar (`sentAt`), aceptar (`acceptedAt`) y cerrar (`closedAt`). Así, corregir a «En camino» y volver a entregar con la misma fecha cuenta desde la segunda entrega y no borra a la nueva receptora. En `update` se compara contra los campos guardados y no contra la cotización que reconstruye `acceptedBeforeUnsend`.
- **D3. La más reciente de las dos.** En SQL, `MAX(teléfono, COALESCE(servidor, teléfono))` sobre `julianday`. Si la fecha del teléfono no se puede leer, el resultado es nulo y el registro no vence, igual que antes de #268 (`julianday` nulo nunca es menor que el corte). Se aplica a todos los plazos y a la actividad que mantiene ocupado el grupo de una clienta.
- **D4. Datos de antes del cambio.** La migración agrega la columna, nula, y guarda en `meta.received_since_seq` el último `seq` de `change_log` antes de #268. Un registro escrito por última vez hasta ese `seq` y sin entrada cuenta desde la fecha del teléfono, como hoy. Si el código nuevo lo edita sin cambiar la fecha, escribe una marca sin hora (`{"v": fecha}`) que conserva esa regla, así que ni se borra ni se conserva nada de más.
- **D5. Reloj adelantado.** Se sigue aceptando hasta 6 horas adelante (`FUTURE_DATE_MARGIN_MS`); en ese caso manda la fecha del teléfono, así que un plazo puede durar como mucho esas horas de más. Más allá se rechaza como hoy.
- **D6. Privacidad.** `received` solo guarda fechas e instantes, nada personal. No se envía en el pull ni en las respuestas del push; la retención no lo toca al anonimizar.
- **D7. Lo que escribe un Worker revertido.** Un registro escrito después de 0004 (`seq` mayor que `received_since_seq`) cuya fecha no tiene entrada, o cuya entrada es de otra fecha, pasó por código que no mantiene la columna. Su plazo cuenta desde la hora de su última escritura en `change_log` (la fila de su propio `seq`, que siempre existe). Si esa hora no se pudiera leer, el registro no se borra. Cuando el código nuevo vuelve y edita ese registro, guarda esa misma hora como entrada, así que el plazo no se mueve otra vez.
- **D8. La clienta se revisa dentro de la misma escritura.** Antes de anonimizar a una clienta, el mismo lote vuelve a calcular su grupo y su actividad con la misma consulta que eligió a las candidatas; si ya está ocupada (llegó una cotización o un pedido mientras corría la limpieza), un guardia aborta el lote y la clienta se salta.
- **D9. Las fotos se borran después y solo si la escritura se aplicó.** La retención anonimiza primero; las llaves de imagen del registro entran en el mismo lote a una lista pendiente (`meta.retencion_imagenes_pendientes`, solo llaves de contenido). Después borra de KV la lista, dentro del presupuesto de la corrida, y vuelve a comprobar que ninguna sea foto del catálogo o compartida. Si la escritura se abortó (la cotización cambió), la foto no se toca. Si KV falla, la llave sigue en la lista, el estado queda «incompleto» y la siguiente corrida la reintenta. La lista vive en `meta`, que ya entra en los respaldos, para no agregar una tabla que el código anterior no sabría restaurar.

## Risks / Trade-offs

- **Respaldo y restauración:** la columna entra en los respaldos porque se copian con `SELECT *`. Un respaldo anterior al cambio se restaura con `received` nulo; la restauración agrega `received_since_seq` si falta, así que lo restaurado sigue la regla de hoy. Restaurar un respaldo nuevo exige la migración 0004 aplicada antes. Un Time Travel a un instante anterior a 0004 exige volver a aplicar las migraciones antes del SQL posterior y de abrir la app (guía 06). Al reaplicar los borrados de un respaldo, `received` queda nulo junto con `fields`.
- **Consultas por página:** 3 lecturas, 5 sentencias por registro (la revisión de la clienta o la lista de fotos) y 2 para las fotos: 45 de las 50 de Workers Free.
- **«No la mandé» y una aceptación que llega después (P-06):** al quitar `sentAt`, su hora se pierde; si luego llega la aceptación sin conexión con el mismo `sentAt`, toma la hora de esa llegada. El grupo de la clienta queda ocupado, como mucho, el tiempo entre el envío original y esa llegada. Se acepta porque se equivoca del lado de conservar.
- **Borrados:** un borrado o una fusión dejan `received` en nulo, igual que `fields`.
- **Datos existentes:** un registro viejo subido con el reloj atrasado antes de este cambio no queda protegido. El issue lo acepta («no se conserva nada de más») y los datos de hoy son ficticios (D-039).
- **Worker revertido:** lo que escribió cuenta desde su última escritura, no desde que llegó cada fecha. Puede conservar de más, nunca borrar antes.

## Migration Plan

1. Aplicar `0004_record_received.sql` con `wrangler d1 migrations apply` (el despliegue a QA ya lo hace) antes de desplegar el Worker.
2. Desplegar el Worker. Desde ahí, cada escritura guarda la hora de llegada de cada fecha.
3. Reversa: revertir solo el código (`product/server/src/`, la prueba y el paso de la guía 06) y **conservar** `migrations/0004_record_received.sql`. La columna y la fila de `meta` quedan sin uso y la retención vuelve a contar desde la fecha del teléfono. No se debe borrar la migración: los respaldos hechos con el cambio ya traen `received`, y la restauración crea la base con las migraciones del repositorio, así que sin 0004 fallaría con «no column named received».
4. Vuelta a publicar después de una reversa: lo que el código anterior escribió sin entrada, o con una entrada de otra fecha, cuenta desde su última escritura en `change_log` (D7). Nada de lo que entró durante la reversa se borra antes de su plazo completo contado desde esa escritura. Si quedaron imágenes pendientes en `meta`, la primera corrida las borra.

## Revisión adversarial

1. Claude (nube), en un contexto limpio, sobre `954c48a`: 0 Blocker, 1 Major corregido (el plan de reversa) y 5 Minor o preguntas, corregidos o aceptados.
2. Orquestador (otro asiento) sobre `dab4bc6`: 0 Blocker, 4 Major y 2 Minor, todos corregidos (D2, D7, D8, D9, D3 y el borrado de los respaldos), más el paso de la guía 06.

El detalle queda en [E-063](../../../docs/residencia/evidence/E-063-retention-server-receipt-time.md#revisión-adversarial).
