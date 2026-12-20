## Context

«Editar entrega» abre el mismo formulario de entrega usado por «Apartar el pedido» en el HTML v1.17. La web conecta Agenda, el detalle y el formulario de apartado. Falta la entrada y la escritura sobre el mismo pedido. [F-08](../../../docs/residencia/ux/10-flujos.md) · [E-622](../../../docs/residencia/evidence/E-622-editar-entrega-web.md).

## Goals / Non-Goals

**Goals:** conservar el recorrido de v1.17, validar reglas de entrega y mantener el cargo, pagos y receta acordados del mismo folio.

**Non-Goals:** apartar otro pedido, editar ramos, modificar cargos, agregar ventas o tocar los bocetos de Ignacio.

## Decisions

- El enlace vive dentro del panel de entrega de pedidos vigentes. Reutilizar campos y estilos de Apartar con «Editar entrega» y «Guardar entrega». El formulario conserva los datos al volver dentro del mismo taller y pedido. Solo guardar modifica el registro.
- Los turnos y las advertencias se actualizan con las reglas vigentes. El aviso no bloqueante se anuncia al recalcular y el campo de motivo recibe el foco si falta al intentar guardar. Volver del formulario devuelve el foco al enlace.
- Una sola escritura exige la revisión que abrió el formulario y permiso de pedidos en el taller. El Worker protege los campos de precio y pagos. Un conflicto conserva el borrador y ofrece revisar la entrega vigente. Se registra la corrección en el mismo pedido.
- Pasar de «En ruta» a «Recoge» deja «Listo» y limpia los datos de envío que ya no corresponden. Los demás cambios conservan su estado. Se mantiene el historial, el importe y la receta.

## Risks / Trade-offs

- Dos dispositivos podrían registrar una entrega diferente al mismo tiempo. La revisión evita perder un cambio confirmado y permite reintentar después de revisar.
- Agenda y Compras dependen de la misma fecha guardada. Se prueba el movimiento entre fechas y que la receta no cambie.
- Reversión. Retirar el enlace y conservar los pedidos guardados. Si el dato operativo es incorrecto, corregirlo desde el mismo folio con una entrada nueva de historial.
