# Historias de usuario

Formato: **Como** [persona], **quiero** [capacidad], **para** [beneficio].

Cada historia incluye criterios de aceptación observables y el respaldo que la justifica:
- una decisión de [03-decisions](../03-decisions.md);
- un requisito de [02-requirements](../02-requirements.md);
- el issue que la construirá.

Los datos de los ejemplos son sintéticos. Las personas están en [01 Protopersonas](01-protopersonas.md).

## Usuaria primaria (P1)

### HU-01 — Cotizar desde un modelo
**Como** florista, **quiero** elegir un modelo y obtener su costo y precios de referencia sin volver a capturar la receta, **para** responder en minutos.
- Al elegir un modelo se muestran su costo y una referencia por cada factor configurado.
- Puedo ajustar cantidades dentro de la cotización sin modificar el modelo del catálogo.
- **Respaldo:** D-012, "Precio y cotización". **Issue:** #47.

### HU-02 — Fijar el precio final con criterio
**Como** florista, **quiero** escribir el precio final y ver el factor efectivo, **para** decidir con mi criterio sin hacer cuentas mentales.
- Con un costo de 100.00 y factores ×2.6, ×1.8 y ×1.75, veo las referencias 260.00, 180.00 y 175.00.
- Si escribo 210.00, el sistema muestra un factor efectivo de ×2.10 y me deja anotar un motivo opcional.
- **Respaldo:** D-012. **Issue:** #46.

### HU-03 — Cotizar a partir de la foto del cliente
**Como** florista, **quiero** adjuntar la foto que manda el cliente y armar la receta desde cero, **para** que producción vea exactamente el diseño.
- La imagen queda en la cotización y pasa al pedido cuando se acepta.
- La imagen no aparece en lo que comparto, salvo que la elija.
- La imagen se guarda comprimida, con un límite por cotización.
- **Respaldo:** D-022. **Issues:** #49 y #92.

### HU-04 — Cotizar por presupuesto
**Como** florista, **quiero** capturar el presupuesto del cliente y ver los modelos que caben en él, **para** proponer opciones rápido.
- Aparece cada modelo, y cada tamaño, cuya referencia normal más baja (sin promociones) es menor o igual al presupuesto, también los que al 100 % quedan por debajo. Se cobra el presupuesto o el 100 %, lo que sea menor.
- Cada modelo muestra, como dato, el último precio cobrado por él.
- Si ningún modelo entra, se muestran los 3 más cercanos; al elegir uno, la receta se ajusta en el editor, que dice cuánto se pasa.
- **Respaldo:** D-012. **Issue:** #48.

### HU-05 — No enviar precios desactualizados
**Como** florista, **quiero** que un borrador me avise si cambió el precio de algún insumo, **para** no enviar un precio con un factor que no elegí.
- El borrador conserva los precios con los que se creó.
- Si el catálogo cambia, aparece un aviso de precios desactualizados. Al actualizar veo el nuevo factor efectivo y mi precio final no cambia sin mi decisión.
- Una cotización enviada ya no cambia.
- **Respaldo:** D-012. **Issue:** #50.

### HU-06 — Reconocer a un cliente recurrente
**Como** florista, **quiero** buscar a un cliente por teléfono o nombre y ver su historial, **para** decidir si le aplico un descuento.
- La ficha muestra nombre, teléfono, canal, notas y su lista de cotizaciones y pedidos.
- El descuento se registra con motivo.
- Si al sincronizar aparecen dos fichas con el mismo teléfono, se me propone fusionarlas y puedo rechazarlo.
- **Respaldo:** D-013. **Issue:** #91.

### HU-07 — Registrar un pago aunque lo haya recibido otra persona
**Como** florista, **quiero** anotar el anticipo con su forma de pago y la fecha en que realmente se recibió, **para** conocer el saldo aunque lo haya recibido la persona de tienda.
- Cada pago guarda importe, forma (efectivo, transferencia, depósito o tarjeta), fecha efectiva, fecha de captura y quién lo capturó.
- El saldo se actualiza al guardar.
- El sistema no procesa ningún cobro.
- **Respaldo:** D-014. **Issue:** #59.

### HU-08 — No olvidar ningún pedido
**Como** florista, **quiero** ver los pedidos de hoy, mañana y la semana con sus pendientes, y recibir avisos en mi teléfono, **para** no olvidar ninguno ni confundir domicilios.
- La agenda muestra por pedido el turno, la modalidad, el domicilio o la recolección y el saldo pendiente.
- Tras cada sincronización se recalculan los avisos locales. Se ve cuándo fue la última sincronización y hay un resumen diario.
- En web aparecen alertas dentro de la app.
- **Respaldo:** D-015. **Issues:** #60 y #96.

### HU-09 — Aplicar mis políticas sin quedar bloqueada
**Como** florista, **quiero** que el sistema me advierta cuando un pedido no cumple el anticipo, la anticipación, el turno o la liquidación antes de enviar, **para** respetar mis políticas y aun así hacer excepciones.
- La advertencia es visible y para continuar debo registrar un motivo.
- Los valores de las reglas son editables en ajustes.
- **Respaldo:** D-018. **Issue:** #95.

### HU-10 — Registrar un pedido de la plataforma
**Como** florista, **quiero** capturar a mano un pedido que llegó de la plataforma de afiliación, **para** verlo en la agenda, en los avisos y en el resumen de materiales.
- El pedido se crea sin cotización ni anticipo, con su origen.
- Aparece en la agenda, en los avisos y en el resumen de materiales.
- **Respaldo:** D-017. **Issue:** #94.

### HU-11 — Vender en mostrador sin pasos extra
**Como** florista, **quiero** crear y aceptar una cotización en un solo paso cuando el cliente compra en tienda, **para** dejar el pedido registrado sin trámites adicionales.
- Una sola acción deja la cotización aceptada y el pedido creado.
- **Respaldo:** D-017. **Issue:** #56.

### HU-12 — Dar certeza al cliente sin escribir notas
**Como** florista, **quiero** generar el comprobante del pedido con su folio y compartirlo, **para** confirmarle al cliente lo acordado sin escribir notas a mano.
- El folio es único aun sin conexión: código de dispositivo más consecutivo.
- El comprobante incluye folio, pagos, saldo, entrega y estado, y no incluye costos, márgenes ni la imagen de referencia, salvo que yo la elija.
- Se comparte con la función de compartir del dispositivo.
- **Respaldo:** D-016. **Issue:** #93.

### HU-13 — Proteger los datos si pierdo el teléfono
**Como** florista, **quiero** abrir la app con PIN o biometría y poder revocar un teléfono perdido, **para** proteger los datos de mis clientes y mis costos.
- La app pide desbloqueo y la sesión caduca.
- Desde la otra cuenta se puede revocar el dispositivo, y este borra sus datos locales al reconectar.
- **Respaldo:** D-020. **Issue:** #64.

## Clientes, atendidos mediante lo que comparte la florería

### HU-14 — Decidir rápido con una cotización clara (C1)
**Como** compradora, **quiero** recibir mi cotización con la descripción y el precio, **para** decidir rápido y apartar.
- Lo compartido no incluye costos, márgenes ni información interna.
- Se pueden enviar dos opciones del mismo pedido.
- **Respaldo:** requisitos de [precio y cotización](../02-requirements.md). **Issues:** #53 y #54.

### HU-15 — Tener constancia de mi pedido (C2)
**Como** clienta que necesita certeza, **quiero** recibir un comprobante con mi folio, pagos y saldo, **para** saber que mi pedido quedó registrado.
- El comprobante muestra folio, anticipo, saldo, fecha, modalidad de entrega y estado.
- La florería lo puede reenviar cuando cambia el estado.
- **Respaldo:** D-016. **Issue:** #93.

### HU-16 — Que reconozcan mis compras (C3)
**Como** cliente recurrente, **quiero** que la florería recuerde mis compras anteriores, **para** recibir un trato acorde a mi historial.
- La florista ve mi historial en la ficha y puede registrar un descuento con motivo.
- **[Supuesto]** Espera un descuento; se valida con MACA.
- **Respaldo:** D-013. **Issue:** #91.

### HU-17 — Saber que el ramo llegó (C4)
**Como** remitente a distancia, **quiero** confirmar que el ramo se entregó y quién lo recibió, **para** quedarme tranquilo sin estar presente.
- El pedido registra el nombre y el parentesco de quien recibe, y la fecha y hora de entrega (D-028).
- El comprobante final muestra el estado "entregado".
- No se guardan fotos ni firmas de quien recibe (D-028).
- Los datos del destinatario y de quien recibe se anonimizan después de la entrega, según el plazo que confirme MACA. La propuesta es de 30 días (D-029).
- **Respaldo:** D-016, D-019, D-028 y D-029. **Issues:** #57, #58 y #97.

### HU-18 — Recoger con mi folio (C1, C4)
**Como** cliente, **quiero** recoger mi pedido, o mandar a alguien con mi nombre y mi folio, **para** cumplir la política de recolección.
- El folio aparece en el comprobante.
- La florista encuentra el pedido buscando por folio.
- **Respaldo:** D-016. **Issue:** #93.

## Trazabilidad resumida

| Decisión | Historias |
|---|---|
| D-012 | HU-01, HU-02, HU-04, HU-05 |
| D-013 | HU-06, HU-16 |
| D-014 | HU-07 |
| D-015 | HU-08 |
| D-016 | HU-12, HU-15, HU-17, HU-18 |
| D-017 | HU-10, HU-11 |
| D-018 | HU-09 |
| D-019 | HU-17 |
| D-020 | HU-13 |
| D-022 | HU-03 |
| D-028 | HU-17 |
| D-029 | HU-17 |
