## Context

La retención (#97) es el único proceso que borra datos personales, y decide con fechas que escribe el teléfono. El diseño de #97 dice que solo el servidor decide el vencimiento, pero hoy el teléfono decide desde cuándo cuenta. #268 pide que el plazo cuente desde la más reciente entre la fecha del registro y el momento en que el servidor lo recibió, sin perder la fecha real que ve la florista y sin alargar plazos por ediciones que no son personales.

## Goals / Non-Goals

- **Goals:** reloj atrasado sin borrado anticipado; registro creado sin internet que sube semanas después sin borrado anticipado y con su fecha real; plazo vencido de verdad borrado igual que hoy; datos existentes sin cambio de comportamiento.
- **Non-Goals:** cambiar los plazos; rechazar fechas pasadas; cambiar el protocolo o la app; recalcular horas de llegada de datos viejos.

## Decisions

- **D1. Una hora de llegada por fecha, no por registro.** `received` es un objeto JSON `campo → instante ISO del servidor` para las fechas de retención: clienta `createdAt`; cotización `createdAt`, `sentAt`, `acceptedAt`, `closedAt`; pedido `createdAt`, `deliveredAt`, `cancelledAt` (`RETENTION_DATE_FIELDS`). Una sola hora por registro (la de la última escritura) alargaría el plazo con cualquier edición, y el issue lo prohíbe.
- **D2. Cuándo cambia.** `receivedInstants` compara con lo guardado: una fecha nueva o distinta toma la hora de la escritura; una igual conserva su hora; una que desaparece (P-06 «No la mandé» borra `sentAt`) pierde la suya. En `update` se compara contra los campos guardados y no contra la cotización que reconstruye `acceptedBeforeUnsend`, para que el envío repetido cuente como recibido ahora.
- **D3. La más reciente de las dos.** En SQL, `MAX(COALESCE(teléfono, servidor), COALESCE(servidor, teléfono))` sobre `julianday`, para que un nulo no anule al otro valor (el `MAX` de varios argumentos de SQLite devuelve nulo si alguno lo es). Se aplica a todos los plazos y también a la actividad que mantiene ocupado el grupo de una clienta.
- **D4. Datos de antes del cambio.** La migración solo agrega la columna, nula. Sin hora de llegada, el plazo cuenta desde la fecha del teléfono, como hoy, y una edición posterior que no cambia la fecha no le agrega hora. Así no se borra ni se conserva nada de más respecto de hoy. No se reconstruye la hora con `change_log`, porque sus entradas no dicen qué fecha cambió y podría alargar plazos ya vencidos.
- **D5. Reloj adelantado.** Se sigue aceptando hasta 6 horas adelante (`FUTURE_DATE_MARGIN_MS`); en ese caso manda la fecha del teléfono, así que un plazo puede durar como mucho esas horas de más. Más allá se rechaza como hoy.
- **D6. Privacidad.** `received` solo guarda instantes, nada personal. No se envía en el pull ni en las respuestas del push; la retención no lo toca al anonimizar.

## Risks / Trade-offs

- **Respaldo y restauración:** la columna entra en los respaldos diarios y mensuales porque se copian con `SELECT *`. Un respaldo anterior al cambio se restaura con `received` nulo (regla de hoy). Restaurar un respaldo nuevo exige la migración 0004 aplicada antes, como ya indica el runbook 06 al aplicar las migraciones.
- **Retención más lenta:** cada comparación lee dos `json_extract`; el número de consultas por página no cambia (2 lecturas y 4 sentencias por registro).
- **«No la mandé» y una aceptación que llega después (P-06):** al quitar `sentAt`, su hora se pierde; si luego llega la aceptación sin conexión con el mismo `sentAt`, toma la hora de esa llegada. El grupo de la clienta queda ocupado, como mucho, el tiempo entre el envío original y esa llegada. Se acepta porque se equivoca del lado de conservar y es un caso raro.
- **Borrados:** un borrado o una fusión dejan `received` en nulo, igual que `fields`.
- **Datos existentes:** un registro viejo subido con el reloj atrasado antes de este cambio no queda protegido. El issue lo acepta («no se conserva nada de más») y los datos de hoy son ficticios (D-039).

## Migration Plan

1. Aplicar `0004_record_received.sql` con `wrangler d1 migrations apply` (el despliegue a QA ya lo hace) antes de desplegar el Worker.
2. Desplegar el Worker. Desde ahí, cada escritura guarda su hora de llegada.
3. Reversa: revertir solo el código (`product/server/src/` y la prueba) y **conservar** `migrations/0004_record_received.sql`. La columna queda sin uso y la retención vuelve a contar desde la fecha del teléfono. No se debe borrar la migración: los respaldos hechos con el cambio ya traen `received`, y la restauración del runbook 06 crea la base con las migraciones del repositorio, así que sin 0004 fallaría con «no column named received».
4. Si después se vuelve a desplegar, las fechas que cambiaron mientras el código estaba revertido conservan su hora anterior o ninguna. Como el plazo usa la más reciente de las dos, eso nunca adelanta un borrado; solo deja esas horas inexactas.

## Revisión adversarial

Claude (nube), en un contexto limpio, el 11 dic 2026: 0 Blocker, 1 Major corregido (el plan de reversa) y 5 Minor o preguntas, corregidos o aceptados con su razón; el detalle queda en [E-063](../../../docs/residencia/evidence/E-063-retention-server-receipt-time.md#revisión-adversarial).
