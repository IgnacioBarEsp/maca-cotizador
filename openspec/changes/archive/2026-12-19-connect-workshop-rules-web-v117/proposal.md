## Why

Más enumera Reglas y precios sin destino conectado en la web v1.17. Las floristas no pueden ajustar desde la web el anticipo, la anticipación, los turnos, las zonas, el cambio de turno, la liquidación, los precios de referencia ni el plazo de retiro de datos de entrega, aunque el taller ya guarda esos valores y Apartar y la cotización los usan.

## What Changes

- Abrir Reglas y precios desde Más con el orden de v1.17: «Cómo sale el precio», «Un ejemplo con tus ramos», «Cómo comprar», los campos de reglas, «Precios de referencia», «Días antes de retirar datos de entrega» y las acciones «Descartar cambios» y «Guardar reglas».
- Validar cada campo antes de guardar y mostrar en cada fila de precio el porcentaje sobre el costo, el multiplicador y el ejemplo con $100. «Probar con 2.6, 1.8 y 1.75» llena las filas sin guardar.
- Guardar los campos escalares sobre la revisión leída del registro `setting` y las filas de turnos y zonas como operaciones por id con `saveDeliveryOps` y `DELIVERY_OPS_META`, reutilizando los factores existentes. Pedir confirmación al bajar el plazo de retiro.

## Capabilities

### Modified Capabilities

- `product-experience` · Reglas y precios del taller en la web v1.17.

## Impact

[#549](https://github.com/IgnacioBarEsp/maca-cotizador/issues/549). Toca la pantalla web de Más y su guardado; el dominio, el protocolo y el servidor se reutilizan sin campos nuevos de primer nivel. Fuera de alcance: recalcular cotizaciones enviadas, cambiar la retención del servidor, editar horarios de turnos fuera de su pantalla y las preferencias del dispositivo (#548).
