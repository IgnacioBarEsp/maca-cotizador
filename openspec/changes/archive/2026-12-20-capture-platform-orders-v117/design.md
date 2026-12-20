## Context

El dominio permite `origin: plataforma` sin `quoteId`. El Worker aún responde `origin_not_enabled`. Agenda requiere un camino directo para la receta guardada. [E-94](../../../docs/residencia/evidence/E-094-plataforma-web.md) · [F-08](../../../docs/residencia/ux/10-flujos.md).

## Goals / Non-Goals

**Goals:** reproducir las dos etapas autorizadas y guardar un pedido interno por folio externo activo del mismo taller. Conservar receta, cargo y saldo acordados al guardar.

**Non-Goals:** conectar a la plataforma, crear una cotización intermedia, registrar anticipo, crear venta de mostrador o cambiar los bocetos de Ignacio.

## Decisions

- «Pedido de plataforma» en Agenda abre «Captura manual». «Continuar con la entrega» conserva la receta con los precios de la presentación elegida. «Agendar plataforma» parte de Recoge mañana a las 12:00 y permite el domicilio conforme a reglas.
- El folio de plataforma es obligatorio. La app compara el folio exacto normalizado antes de la advertencia de fecha, comprador e importe. Un folio activo igual ofrece ver el pedido existente. Una coincidencia genérica permite guardar otro pedido tras confirmar. Los cancelados no impiden reutilizar el folio.
- El servicio valida permiso, taller, reglas, receta, importe positivo con dos decimales y unicidad del folio activo en la misma transacción que guarda el pedido. Repetir una operación ya aplicada devuelve su acuse. Un dispositivo concurrente puede volver al pedido existente.
- Un pedido comienza «Confirmado». Componentes de cotización interna, anticipo y pago no se montan. La fecha y la receta compartida quedan disponibles para Agenda, Compras y los avisos.

## Risks / Trade-offs

- Una advertencia genérica nunca permite crear otro pedido activo con el mismo folio externo. La revisión y la escritura comprueban la misma identidad.
- Un fallo de red antes del acuse conserva el borrador. Reintentar usa el mismo identificador de operación.
- Reversión. Retirar la entrada de captura y conservar lectura de los pedidos ya guardados. Si existe un registro duplicado, resolverlo con las acciones trazables de pedido.
