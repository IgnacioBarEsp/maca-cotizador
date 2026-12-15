## Why

Apartar es el paso en que una cotización aceptada se vuelve un pedido con dinero. Hoy la fecha se escribe, cada dato es una fila que se abre con subrayado y «Confirmar pedido» queda al final del formulario, lejos del pulgar. El equipo de diseño (Fable de líder) eligió por delegación la variante A de Apartar (`VEREDICTO-LOTES-3-4.md`, una sola pantalla), con sus correcciones: lo elegido en pizarra con palomita, pie estándar «Faltará $520.00» con «Apartar con $520.00», las horas en una fila que se desliza y, sin fecha, la hora no llega elegida y el botón dice por qué está apagado. El veredicto de los lotes 5 y 6 agrega que «Apartar sin anticipo» exige el motivo.

Issue: [#407](https://github.com/IgnacioBarEsp/maca-cotizador/issues/407). Galería: P-52 en `docs/residencia/ux/11-galeria.md`.

## What Changes

- `OrderWizard.tsx`: Apartar se arma con el sistema dentro de `SystemProvider`: `CardTopBar` («‹ Cotización», «Apartar pedido»), el ramo, la clienta y el total arriba, la fecha en chips con «Otra fecha…» en una hoja, «Hora acordada (opcional)» escrita, `Segmented` para la entrega, turno y zona en chips con su precio, domicilio, costo, cómo llegar y teléfono con envío, el anticipo en chips con su cifra («Anticipo 50 % · $X», «Todo · $total», «Otro importe», «Sin anticipo» con motivo obligatorio), la forma de pago en chips, quién recibe, tarjeta dedicatoria, un resumen con «Se anota hoy» y `ActionFooter` con «Faltará $X» o «Quedará pagado» y una sola salida: «Apartar con $X» o «Apartar sin anticipo», con su causa cuando está apagada. Salir con datos escritos pide confirmar en `ConfirmSheet`.
- `orderReserveView.ts`: fechas rápidas desde el día de la tienda, lo que se anota hoy y lo que falta, el pie y la causa del botón; `isValidCalendarDate` y `buildCleanDeliveryInput` se mudan aquí sin cambios.
- Piezas del lote 1 (#402) tal como están: «Sí, anotar de más» con `overpayment` (movida a `overpayment.ts` y reexportada desde `OrderPayments.tsx`, sin cambiar su regla), `StaleViewNotice` y `screenMessage`.
- `flows/contract.ts`, `flows/registry.ts` y `10-flujos.md`: «Apartar con …» y «Apartar sin anticipo» son acciones con dinero vigiladas; se van «Confirmar pedido», «Pagó todo» y «Quitar excepción» del asistente (58 acciones declaradas).
- `scripts/capturar-apartar-pedido.mjs` y `brokenWords` con la opción `slides`: capturas en Edge a 360 × 800 en Día, Noche y 200 %; las palabras de una fila que se desliza no cuentan como fuera de la pantalla.
- `product-orders`: el requisito «Single-screen in-place order conversion and counter sale» deja las formas de P-37 («Confirmar pedido», filas con palomita de tinta, una sección abierta a la vez, interruptor de tarjeta) y describe P-52; la venta en tienda no cambia.
- Mapa de aceptación: CA-PED-03 y su escenario citan la prueba de P-52 y la de la venta en tienda.

## Non-goals

- Venta en tienda (sigue en P-02).
- Cambiar el dominio de pedidos o de pagos, o decidir si el pedido guarda una hora o una franja (pregunta abierta para MACA).
- Una hoja de calendario: «Otra fecha…» se escribe.
- Encender Noche en la app (lote 7).

## Rollback

Revertir el PR: Apartar vuelve a P-37. La entrada limpia y el guardado no cambian. Sin migración de datos.

## Risks

- El rediseño de Fable del aspecto llega después; Apartar solo usa componentes y tokens del sistema y el contrato de diseño falla si escribe colores, radios o fuentes a mano.
- Las filas que se deslizan esconden «Otra fecha…» y las últimas opciones a 100 %; el chip cortado en el borde avisa que hay más.
