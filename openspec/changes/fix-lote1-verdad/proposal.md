## Why

Un equipo externo de calidad y diseño (Fable, Astra y Gemini) revisó 227 capturas sin ver el código y marcó que la app miente sobre saldo y guardado a dos días del piloto (16 de diciembre). La lista V1 a V19, comprobada en el código, separa los bugs reales de los artefactos de la fixture (`V-LISTA-LOTE1.md`). Ignacio dio al equipo libertad creativa total: su especificación manda sobre 08.

## What Changes

- Cobro: «Falta $X» arriba de la hoja, «Guardar pago» lleno y bloqueado en el primer toque, mensaje con importe y saldo nuevo; atajos con su cifra.
- Cancelación: la hoja muestra folio y lo pagado; el pedido cancelado muestra «Pagado» y su acuerdo y no admite un pago nuevo (V2, con prueba).
- Guardado (#399): «Guardado», «Sin conexión · N solo en este teléfono» o «N por resolver», con el mismo conteo que las filas; la web escucha `offline`.
- Importes: un formato (`$1,040.00`) también en los campos y en Precios.
- Acceso: un mensaje por causa y el error se borra al cambiar de paso.
- Apartar: la fila dice «Sugerido $375.00» y «Confirmar pedido» es la única salida llena.
- Precios: la tarifa «Al N %» toma su porcentaje real al guardar y en la edición; la diferencia en la cotización sale de los multiplicadores.
- Cantidad: solo números. «Precios de temporada» solo aparece si algún insumo tiene precio de temporada (V6).
- Fixture y scripts de captura dicen la verdad (V1, V9, V13, V14, V18).

## Non-goals

- «Abrir y corregir» un rechazo (lote 6, con prueba del motor antes).
- Componentes del sistema base (lote 2) y rediseño de pedidos (lote 3).
- Bloquear en el servidor un pago que llega tarde a un pedido cancelado: es dinero recibido.

## Surfaces

`ui`, `data-migration-sync`, `documentation`. Sin cambio de esquema, protocolo ni Worker.

## Rollback

Revertir el PR; no hay datos ni esquema que deshacer.
