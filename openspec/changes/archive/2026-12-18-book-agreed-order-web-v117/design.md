## Context

La ficha de #527 guarda una respuesta previa a la reserva. El motor de pedidos ya une cotización, pedido, folio y pago inicial para los recorridos anteriores. El servidor exige aceptación comercial y la proyección de la opción activa de la ficha anterior. El HTML permite elegir otra opción, recuperar el ramo acordado, completar la entrega y anotar un anticipo. La web debe poder hacer esa operación sin confundir la elección con el ramo visible ni registrar un pago sin pedido.

## Goals / Non-Goals

Desde una aceptación de dos ramos llegar a Apartar el pedido con la opción y el importe acordados aunque se estuviera consultando otra. Poder salir y continuar. La aceptación por sí sola no cobra. Recogida y envío distinguen los campos obligatorios y el costo de envío. Total, anticipo y saldo en centavos. Los movimientos de dinero tienen reversión y la operación irreversible requiere confirmación. Pruebas en WebKit móvil y Edge con datos sintéticos. Verificar reapertura, repetición y rechazos por respuesta cambiada, registro previo o taller distinto sin cobro duplicado. Mantener los contratos anteriores. Queda fuera lo siguiente. Procesar tarjetas reales, enviar mensajes o usar datos privados en las pruebas. La gestión de entregas posteriores, la venta de mostrador y la actividad de Club tienen recorridos propios.

## Decisions

Obtener la proyección de la opción aceptada a partir de la versión fija de la propuesta. Vincular el pedido por propuesta, versión y opción. Si la tarjeta tiene folio, traspasar al pedido solo la reserva exacta de esa propuesta. Si no, mantener el contador propio del equipo. Comprobar el estado actual en el almacén y en D1. El motor existente debe guardar el pedido y el pago inicial en la misma operación. No permitir cambiar una respuesta ya reservada. Conservar las condiciones del taller y las excepciones justificadas. Mantener fuera de la proyección pública la información privada del encargo. Mantener los contratos de los pedidos anteriores. El resultado ofrece acceso al pedido y a la reversión del pago.

## Risks / Trade-offs

Asociar el pago o la entrega a un ramo equivocado, duplicar un pedido, perder el folio público o mezclar encargos de dos talleres. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar el recorrido web y mantener los registros y operaciones pendientes de cada taller. Comprobar restauración de la propuesta desde el mismo origen en el entorno aislado.
