## Why

**TLDR.** Ignacio eligió el 15 de diciembre de 2026 rehacer la experiencia de la app y conservar el motor. La [auditoría](auditoria.md) encontró cuatro entregas vencidas fuera de la agenda, una clienta escrita que se perdía y un anticipo que cambiaba al sumar el envío. [#416](https://github.com/IgnacioBarEsp/maca-cotizador/issues/416) concreta el [plan de rediseño #127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127) y reemplaza a `restyle-base-system-sin-slop` y a los PR #414 y #415, en pausa sin fusionar. La elección es [P-55](../../../../docs/residencia/ux/11-galeria.md).

## What Changes

Desde la [línea base 6aa93ed3](brownfield-baseline.md), F0 corrige las reglas del pedido y el alta de clientas. F1 a F6 reconstruyen la experiencia por flujo según el [diseño](design.md) y las [tareas](tasks.md). La prueba de entrega son tres encargos sin ayuda (ramo conocido, presupuesto y foto de la clienta), todos los pendientes visibles, fechas elegibles sin escribir y los mismos botones y campos en toda la app.

## Capabilities

### New Capabilities

Ninguna. Los deltas de esta entrega se limitan al motor de F0.

### Modified Capabilities

- [product-orders](specs/product-orders/spec.md) incorpora atrasados, saldo positivo, anticipo prometido, recepción explícita del pago y aviso de 48 horas.
- [product-quoting](specs/product-quoting/spec.md) conserva el nombre y el teléfono de la clienta sin atribuirle WhatsApp.

## Impact

- **Superficies.** Documentación y `ui`. F0 reutiliza los registros de cotización, pedido, pago y clienta. Si cambia la forma guardada en un flujo posterior, declarar `data-migration-sync` y su evidencia antes de aplicarlo.
- **Dependencias.** Ignacio es el dueño de la decisión. F1 define las piezas comunes que consumen F2 a F6. F0 usa la hora de la tienda, el porcentaje enviado y el saldo derivado. Sin alta de servicios, compras, licencias nuevas ni dependencias nuevas en F0.
- **Riesgos.** El plazo de residencia y la cuota limitan las rondas. Se revisa cada flujo completo en teléfono con 6 a 8 capturas ficticias y se exige CI verde por PR. En Android la foto puede abrirse con la transición normal.
- **Fuera de alcance.** Fórmulas de precios, cuentas, seguridad, sincronización, landing y reescritura de datos históricos. F0 conserva las pantallas anteriores salvo el cableado de agenda y reserva.
- **Rollback.** Revertir el merge del flujo afectado con `git revert -m 1 <merge>`, en orden inverso si hay dependencias. Volver a probar apertura, saldo y agenda con los registros existentes. Un pago real mal capturado se anula por la vía habitual, nunca borrando el historial.
