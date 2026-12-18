## Why

La ficha de #527 guarda una respuesta previa a la reserva. El motor de pedidos ya une cotización, pedido, folio y pago inicial para los recorridos anteriores. El servidor exige aceptación comercial y la proyección de la opción activa de la ficha anterior. El HTML permite elegir otra opción, recuperar el ramo acordado, completar la entrega y anotar un anticipo. La web debe poder hacer esa operación sin confundir la elección con el ramo visible ni registrar un pago sin pedido.

## What Changes

- Conectar la aceptación desde la web al formulario Apartar el pedido de v1.17. Conservar importe, versión y elección. Incluir encargo, persona que pide, recogida o envío, fecha, hora o turno, datos de entrega, mensaje, costo de envío, condiciones del anticipo y confirmación.
- Usar la vía de guardado atómico de pedido, folio y pago inicial. Proteger la integridad de la opción aunque se elija la segunda. Mantener la propuesta pública original y cerrar el cambio de respuesta si existe pedido.
- Recuperar la reserva desde la aplicación después de recargar, sin duplicarla. Conservar respaldo, rechazo de taller distinto, corrección de pago y compatibilidad con pedidos anteriores.

## Capabilities

### Modified Capabilities

- `product-experience` · Apartar un pedido desde el acuerdo de la cotización web.

## Impact

[#529](https://github.com/IgnacioBarEsp/maca-cotizador/issues/529). El acuerdo de la ficha web se convierte en un pedido recuperable, con el ramo elegido, los datos de la entrega y el pago inicial. La reserva se valida en el taller y no publica información del encargo. Procesar tarjetas reales, enviar mensajes o usar datos privados en las pruebas. La gestión de entregas posteriores, la venta de mostrador y la actividad de Club tienen recorridos propios.
