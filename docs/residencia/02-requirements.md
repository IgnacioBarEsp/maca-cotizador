# Requisitos de trabajo

Los requisitos describen el resultado observable, no seleccionan una tecnología. Las especificaciones OpenSpec activas los convertirán en escenarios verificables antes de implementar producto.

## Recorrido principal

1. La usuaria elige un ramo del catálogo, lo ajusta o crea uno desde cero.
2. El sistema calcula y deja lista la cotización con la información pertinente.
3. La usuaria la comparte por WhatsApp u otra vía desde un botón genérico.
4. Cuando el cliente confirma, la usuaria la marca como aceptada y elige convertirla en pedido.
5. El pedido conserva lo cotizado y permite registrar preparación, entrega, pagos y saldo hasta terminarlo.

## Requisitos funcionales agrupados

### Catálogo y recetas

- Los materiales y modelos deben poder encontrarse y administrarse desde el catálogo interno.
- Una receta de modelo debe conservar sus componentes y cantidades, y poder actualizarse de forma permanente.
- Cambiar una receta en una cotización no debe alterar el modelo de catálogo a menos que la usuaria decida guardarla como modelo nuevo.
- Un cambio en el precio de un insumo debe poder repercutir en modelos relacionados sin obligar a rehacerlos manualmente.

### Cotización

- Deben existir tres puntos de entrada: modelo, ramo desde cero y presupuesto del cliente.
- Una cotización por presupuesto debe ofrecer modelos cercanos o un camino para ajustar una propuesta.
- La cotización debe conservar los datos de cliente que correspondan a esa operación, sin requerir una libreta de clientes separada.
- La información compartida con el cliente no debe incluir costos ni márgenes internos.
- La cotización debe poder compartirse por la capacidad de compartir del dispositivo y conservar su historial y estado.

### Pedido y pago informativo

- Solo una cotización aceptada puede convertirse en pedido.
- El pedido debe conservar su origen, datos de entrega o recolección, notas, fechas y estado operativo.
- La usuaria debe poder registrar anticipo, abonos, importe, forma de pago y saldo restante.
- Registrar un pago no debe cobrar, procesar tarjetas ni hacer conciliación.

### Uso compartido y conectividad

- Mayra y Stephanie deben tener identidad separada, con el mismo nivel de capacidades en esta primera versión.
- Las acciones esenciales deben conservar la misma experiencia sin conexión.
- Las modificaciones pendientes deben sincronizarse al reconectar. El diseño deberá establecer qué ocurre ante dos cambios sobre el mismo dato y cómo la usuaria lo ve o confirma.

## Criterios de calidad a decidir y probar

- Claridad para una florería que cotiza mientras conversa con un cliente.
- Exactitud y trazabilidad del cálculo una vez que las reglas sean confirmadas.
- Privacidad: los costos internos no salen en lo compartido y los datos de cliente se usan solo para sus operaciones.
- Compatibilidad real en Android, iPhone y web de acuerdo con la decisión técnica aprobada.
- Recuperación segura después de falta de red, cierre de la aplicación o un intento de sincronización incompleto.
