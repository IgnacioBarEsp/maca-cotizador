## Why

[#95](https://github.com/IgnacioBarEsp/maca-cotizador/issues/95) pide que las reglas de entrega se puedan editar. La propuesta de diseño [P-11](../../../../docs/residencia/ux/propuestas/P-11/README.md) eligió la variante B′ por delegación (rondas 1, 2 y 2b) y fijó lo que el servidor y la app deben cumplir antes de dibujar pantallas: hoy dos teléfonos que cambian los turnos se borran sin aviso, un pedido apartado pierde su horario si el turno cambia de horas, y el asistente ofrece turnos en fechas que no tienen envío.

## What Changes

- Cada fila de `setting.shifts` admite `off`, `replacedBy` y `lastWeekdays`, y un turno tiene que empezar antes de terminar. No se agrega ningún campo de primer nivel a `setting` ni a `order`.
- Turnos, zonas, `noDeliveryWeekdays` y `noDeliveryDates` se escriben con `baseRevision`. El Worker responde `missing_revision` sin ella y `stale_revision` si la revisión ya cambió.
- Cada cambio viaja como una operación pequeña sobre una fila. Ante `stale_revision`, la app la aplica sobre la lista nueva y reenvía sin preguntar; los dos cambios entran. Solo pregunta si el otro teléfono cambió el mismo dato a otro valor o quitó la fila. Sigue `replacedBy` hasta el turno vigente.
- Cambiar las horas de un turno con pedidos futuros crea un turno nuevo en la misma posición y apaga el anterior, que conserva lo prometido. Un turno con pedidos solo se apaga; uno sin pedidos se quita y «Deshacer» lo devuelve con su id y en su lugar.
- «Copiar a otros días» deja los días elegidos iguales al de origen: reemplaza sus turnos y nombra lo que se va (ronda 2b).
- El día sin envío se cuenta desde los turnos y se escribe igual en `noDeliveryWeekdays`. Las fechas que ya pasaron se limpian al guardar. La app no deja pasar 10 turnos a la vista (contando los apagados), 30 zonas ni 60 fechas. Las filas anteriores escondidas que conservan pedidos no cuentan en los 10; se guardan hasta 30 filas en total, solo para acotar el almacenamiento (D-057).
- El asistente del pedido no ofrece turnos apagados ni turnos en una fecha sin envío, y ordena los turnos por hora de inicio.

## Capabilities

### Modified Capabilities

- `product-data-model` agrega la sincronización por filas de las reglas de entrega.
- `product-orders` agrega qué turnos ofrece el asistente.

## Impact

`shared/src/domain/dictionary.ts`, `delivery.ts` (nuevo), `protocol/types.ts`, `protocol/engine.ts`, `protocol/delivery-sync.ts` (nuevo), `server/src/sync.ts`, `app/src/order/repository.ts`, `app/src/ui/OrderWizard.tsx` y `app/src/shell/useSession.ts`. Sin migración: el seed de `0003_seed_setting.sql` sigue siendo válido.

**Dependencias.** P-07 ya está en `main`. La parte 2 (pantallas «Días y horas de envío» y «Zonas de envío», F-18 en `10-flujos.md` y `flows/registry.ts`) espera a que `nube/262b-cambio-cuenta` deje `registry.ts`.

**Riesgos.** La app anterior no escribe turnos, así que no la afecta que el Worker pida `baseRevision` para ellos; sus guardados de precios suben la revisión y la app nueva reaplica encima. Una escritura de turnos de la app nueva hace que un guardado de precios pendiente en la app anterior llegue como conflicto y quede para revisar, igual que hoy entre dos teléfonos. La app anterior no conoce las fechas sin envío y puede ofrecer un turno en un festivo; D-018 solo avisa.

**Rollback.** Revertir los commits antes de publicar. Si ya se publicó, la versión anterior del Worker vuelve a aceptar escrituras sin `baseRevision`, y los turnos apagados siguen siendo válidos para la app anterior porque tienen `weekdays: []`.

**No objetivos.** Las pantallas de F-18 (parte 2), las fechas con envío en un día cerrado, la hora de corte, zonas por mapa, mover pedidos de turno y las demás reglas con aviso y motivo de #95.
