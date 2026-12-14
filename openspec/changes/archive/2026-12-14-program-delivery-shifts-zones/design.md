# Diseño de program-delivery-shifts-zones (#95)

El diseño visual es [P-11](../../../../docs/residencia/ux/propuestas/P-11/README.md), variante B′ con la ronda 2b, elegida por delegación del orquestador. Este change programa sus secciones 3 y 4 y la parte de dos teléfonos de la sección 8; las pantallas van en la parte 2.

## Operaciones por fila

`shared/src/domain/delivery.ts` define las operaciones (`shift-add`, `shift-edit`, `shift-replace`, `shift-day`, `shift-off`, `shift-on`, `shift-remove`, `shift-restore`, `date-add`, `date-remove`, `zone-add`, `zone-edit`, `zone-remove`, `zone-restore`) y `applyDeliveryOps`, que las aplica en orden sobre una copia.

- Una edición lleva `was`, lo que vio este teléfono. Si el valor actual es `was`, entra; si ya es el mío, no cambia nada; si el otro cambió otro dato de la fila (el nombre mientras aquí cambiaron las horas), entran los dos. Las dos horas son un solo dato, porque juntas son lo prometido.
- Una operación sobre un turno reemplazado sigue `replacedBy` hasta el vigente.
- Una edición sobre una fila quitada no la inventa: devuelve un conflicto `removed`.
- Un turno apagado guarda sus días en `lastWeekdays`; un `shift-day` sobre él cambia esos días.

Los planes (`planShiftEdit`, `planShiftAdd`, `planShiftRemove`, `planEqualizeDays`, `planZoneRemove`, `planDateAdd`) leen las reglas actuales y devuelven las operaciones y su inverso para «Deshacer».

## Igualar días (ronda 2b)

`planEqualizeDays` deja cada día elegido igual al de origen: enciende en ese día los turnos del origen y apaga los demás. Devuelve lo que cada día deja de tener, para nombrarlo antes del toque, y las operaciones inversas.

## Escritura y reintento

`shared/src/protocol/delivery-sync.ts`:

- `saveDeliveryOps` aplica las operaciones a la vista del teléfono, guarda en el meta `deliveryOps` las operaciones con la llave del parche y luego encola un update con `baseRevision`. La llave es el parche, no el id de la operación, para que el meta se escriba antes y no quede un update sin sus operaciones.
- `rebaseDeliveryConflicts` corre después de cada sincronización con conflictos. Por cada conflicto de reglas de entrega con operaciones guardadas, las aplica sobre la lista que ganó, reenvía lo que entra y guarda en `deliveryQuestions` lo que hay que preguntar. Un conflicto sin operaciones guardadas (de una versión anterior) queda como aviso normal.
- `answerDeliveryQuestion` cumple «Conservar la otra» (no escribe), «Usar la mía» (reescribe sobre lo del otro) y «Volver a ponerlo» (devuelve la fila con la última vista de este teléfono, tomada del parche que se envió).

`useSession` llama al reintento después de `engine.sync()` y, si reenvió algo, sincroniza una vez más.

## Compatibilidad

Ninguna llave nueva de primer nivel. La app anterior filtra por `weekdays` y un turno apagado tiene `weekdays: []`, así que nunca lo ofrece. El validador de la app anterior tampoco rechaza llaves extra dentro de la fila. Un turno apagado con días es inválido, para que la app anterior nunca lo ofrezca.

## Parte 2: pantallas

- `QuoteRulesScreen` abre dos filas: «Días y horas de envío» (`DeliveryScreen`) y «Zonas de envío» (`ZonesScreen`), con su resumen («Lunes a sábado · 2 fechas sin envío», «4 zonas, de $90 a $250»).
- La semana va primero (B′). Cada día abre su hoja con un interruptor por turno, «Agregar turno» y «Copiar a otros días»; igualar días reemplaza (ronda 2b) y dice qué se pierde. Si un día se queda sin turnos, la hoja lo dice en ese momento.
- La hoja del turno guarda horas, apaga o enciende y solo ofrece «Quitar turno» si ningún pedido lo usa. Con pedidos apartados, cambiar horas crea un turno nuevo y apagar avisa cuántos pedidos lo conservan, con «Ver pedidos» y «Deshacer».
- Fechas sin envío y zonas se quitan con «Deshacer» en su lugar.
- La pregunta entre dos teléfonos (`deliveryQuestions` en la sesión) se muestra bajo la fila del turno o la zona y arriba de su hoja.
- F-18 en `flows/registry.ts` y `10-flujos.md`; la pantalla de prueba `settings-routes.tsx` siembra `?turnos` en el mismo commit.

## Preguntas abiertas decididas al preparar el archivo

El orquestador pidió decidirlas aquí con el criterio de lo más seguro para los datos y, para el reintento, un tope de intentos con aviso. Quedan en [D-059](../../../../docs/residencia/03-decisions.md).

- **Q-N1 de la re-revisión: la poda de `keepWaiting` frente a un guardado que espera el candado.** Decidido: la entrada se conserva. `saveDeliveryOps` marca su entrada como en curso hasta que la escritura tiene `opId`; `keepWaiting` no la poda y `entryOf` e `inSavedOrder` no la toman por la de otra escritura con el mismo parche. Además, si al encolar la entrada ya no está (otra escritura del meta la pisó), vuelve con el `opId` de la escritura. Las lecturas y escrituras de `deliveryOps` pasan de una en una por almacén (`withMetaLock`), sin envolver nunca a `engine.update`, para no esperar al motor con el candado del meta. Lo mismo vale para `deliveryQuestions`: el reintento relee las preguntas en cada intento y, si lo deshace, quita solo las que ese intento agregó; «Usar la mía» o «Conservar la otra» quita su pregunta por valor y no por posición (Major 1 de la revisión independiente de D-059).
- **Q-1 de la re-revisión de Q1: un error que se repite hacía reintentar cada 12 s en silencio.** Decidido: tope de `DELIVERY_RETRY_STOPS` = 5 pasadas paradas por escritura, contadas en su entrada (`stops`). Cuenta toda pasada que para en esa escritura salvo `LocalWriteScopeError` (el motor retirado por un cambio de cuenta no dice nada de la escritura). Al llegar al tope, `hasDeliveryRetries` ya no la cuenta, el reintento la salta como si no tuviera operaciones y su aviso de conflicto común se queda en «Tu cuenta y este teléfono»; las operaciones siguen en el meta hasta que la florista quita el aviso. También cuenta una pasada que paró porque la lista se movió tres veces bajo el candado. El conteo no se reinicia solo: si la causa desaparece, la florista vuelve a guardar desde «Días y horas de envío» o «Zonas de envío». Si la tienda ni siquiera puede contar, el conteo no avanza y se sigue reintentando como antes: es el único caso sin tope.
- **Re-revisión de D-059 (APROBADO).** Dos arreglos más, anteriores a D-059 pero del mismo reintento. Una escritura reaplicada que encuentra la lista cambiada al guardarse (un guardado en pantalla cayó entre la lectura del reintento y su escritura) se vuelve a planear como la lista movida de Q1, en vez de quedar como aviso suelto sin pregunta. Un error de la tienda al limpiar ya no tapa el del motor, y si la escritura ya se encoló pero la tienda no puede anotar su `opId`, el reintento no la reaplica dos veces: queda a lo sumo un aviso suelto. Queda como pregunta para la PC: «Usar la mía» y «Conservar la otra» eligen la pregunta por su posición en pantalla; si el reintento quita una pregunta justo antes del toque, la posición puede apuntar a otra.
- **Q-2 de la re-revisión de Q1 (¿3 intentos por pasada bastan?).** Sin cambio: tres movimientos seguidos bajo el candado son muy raros, y si pasan, la pasada cuenta como parada y la siguiente reintenta, hasta el tope de Q-1.
- **Q-N2 de la segunda re-revisión (riesgo de despliegue de D-057).** Decidido por el orquestador: publicar la app nueva en todos los teléfonos antes de que una tienda pase de 10 filas de turnos guardadas. Queda en el rollback de `readiness.json` y en E-072.

## Evidencia local

Ver [E-072](../../../../docs/residencia/evidence/E-072-delivery-rules-p11-part1.md).

- **Límite conocido (revisión del arreglo de D-059, 13 de diciembre):** si la app se cierra entre encolar la reaplicación y guardar la marca `resolved`, al reabrir se reaplican las mismas operaciones y puede salir una pregunta repetida. No se pierde nada: las operaciones originales se conservan hasta esa marca. No hay escritura atómica entre la cola y el meta del teléfono.
