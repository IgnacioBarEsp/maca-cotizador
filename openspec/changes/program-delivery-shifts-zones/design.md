# Diseño de program-delivery-shifts-zones (#95)

El diseño visual es [P-11](../../../docs/residencia/ux/propuestas/P-11/README.md), variante B′ con la ronda 2b, elegida por delegación del orquestador. Este change programa sus secciones 3 y 4 y la parte de dos teléfonos de la sección 8; las pantallas van en la parte 2.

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

## Lo que queda para la parte 2

Las pantallas «Días y horas de envío» y «Zonas de envío», sus hojas, el aviso de pedidos apartados, la pregunta bajo la fila cuando la hoja ya se cerró y F-18 en `10-flujos.md` y `flows/registry.ts`. `registry.ts` también lo cambia `nube/262b-cambio-cuenta` (P-13), así que no se toca hasta que Orquestador lo coordine.

## Evidencia local

Ver [E-072](../../../docs/residencia/evidence/E-072-delivery-rules-p11-part1.md).
