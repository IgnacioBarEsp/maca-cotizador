# Línea base de program-delivery-shifts-zones (#95)

Leída en `main` 1bd5eb6 el 11 de diciembre de 2026.

- `setting.shifts` es una lista JSON `[{id, label, start, end, weekdays}]` de 1 a 10 filas; `zones` admite 30 y `noDeliveryDates`, 60. `isShift` no exigía que el turno empezara antes de terminar ni conocía `off`, `replacedBy` o `lastWeekdays`.
- En el Worker, un update de `setting` se fusiona por campo y una lista cuenta como un campo: gana la última escritura. Solo `factors` y `pricingMode` exigían `baseRevision`.
- `SyncEngine.update` encadenaba `baseRevision` solo para entidades protegidas y precios.
- El asistente del pedido filtraba los turnos solo por día de la semana y nadie leía `noDeliveryDates`.
- El pedido guarda solo `shiftId`; detalle, comprobante y recordatorios buscan el turno en el ajuste actual.
- Pruebas en verde antes del cambio: App 814 en 66 archivos, Shared 125 en 12, Worker 164 en 18.
