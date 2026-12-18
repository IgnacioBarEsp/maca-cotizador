## Context

La tarjeta confirmada por #524 se recupera en Por responder. Al abrirla se ve la salida pública y se puede deshacer el envío. Falta la ficha de seguimiento de v1.17. En el modelo anterior aceptar requiere cliente y cambia el estado comercial. El HTML permite anotar la respuesta y la opción antes de tener los datos del apartado. No se debe originar una venta por indicar que la persona aceptó.

## Goals / Non-Goals

Dos ramos con importes distintos. Ver el otro no cambia la elección. Elegir, recargar y recuperar la opción aceptada con su precio exacto. Rechazar y deshacer. Reabrir, esperar respuesta y volver a compartir sin repetir el envío ni el folio. No permitir cambiar una propuesta distinta, vencida por revisión o de otro taller. Navegación por teclado, WebKit móvil y escritorio. Sin exposición de datos internos en la tarjeta ni mutación de importes. El registro de respuesta por sí mismo no cobra ni crea pedido. Queda fuera lo siguiente. Registrar anticipos, confirmar el pedido o enviar mensajes reales. La entrega y los cobros corresponden al recorrido de apartado posterior.

## Decisions

La respuesta previa al apartado se asocia a la versión de la tarjeta y al identificador estable de la opción. No altera importes ni se confunde con la aceptación comercial definitiva del sistema anterior. Usar una extensión privada, validada por la aplicación y el servidor. Impedir modificaciones concurrentes, escrituras ajenas, cambios de precio y deshacer el envío con respuesta vigente. Diferenciar explorar otro ramo y elegirlo. Reutilizar la tarjeta pública de #524. Las cotizaciones anteriores continúan con su contrato. El importe a traspasar al apartado corresponde a la opción guardada.

## Risks / Trade-offs

Confundir la opción consultada con la elegida, alterar la propuesta cerrada o duplicar una venta al registrar la respuesta. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar el recorrido web y mantener los registros y operaciones pendientes de cada taller. Comprobar restauración de la propuesta desde el mismo origen en el entorno aislado.
