# Requisitos de trabajo

Los requisitos describen el resultado observable y no seleccionan una tecnología. Las especificaciones OpenSpec de producto los convertirán en escenarios verificables antes de implementar. Los agregados del 29 de septiembre de 2026 citan su decisión en [03-decisions](03-decisions.md) y su evidencia en [E-007](evidence/E-007-maca-process-reconciliation.md).

## Recorrido principal

1. La usuaria elige un ramo del catálogo, lo ajusta o crea uno desde cero. Adjunta la imagen de referencia del cliente y lo liga a su ficha.
2. El sistema calcula el costo y los precios de referencia. La usuaria fija el precio final y deja lista la cotización.
3. La usuaria la comparte por WhatsApp u otra vía desde un botón genérico. Puede mandar más de una opción al mismo cliente.
4. Cuando el cliente confirma, la usuaria la marca como aceptada y elige convertirla en pedido. El pedido recibe su folio.
5. El pedido conserva lo cotizado y permite registrar preparación, entrega, pagos y saldo hasta terminarlo. La agenda y los avisos ayudan a no olvidarlo, y el comprobante con folio se comparte con el cliente.

## Requisitos funcionales agrupados

### Catálogo y recetas

- Los materiales, adicionales y modelos deben poder encontrarse y administrarse desde el catálogo interno.
- Cada material tiene su unidad de compra: pieza o paquete con su número de piezas. Si el paquete varía, la cantidad se captura como fracción (D-027).
- Cada adicional indica si su precio se multiplica por el factor o se cobra a su propio precio (D-027).
- Cada material puede tener un precio de temporada opcional, y la usuaria decide cuándo usarlo (D-027).
- Una receta de modelo debe conservar sus componentes con cantidad y unidad (pieza, fracción de paquete, pliego, cuadro o metro), y poder actualizarse de forma permanente.
- Una receta debe poder registrar alternativas entre materiales y variantes de tamaño (por ejemplo, la versión que duplica cantidades).
- Cambiar una receta en una cotización no debe alterar el modelo de catálogo a menos que la usuaria decida guardarla como modelo nuevo.
- Un cambio en el precio de un insumo debe poder repercutir en modelos relacionados sin obligar a rehacerlos manualmente.

### Precio y cotización

- **Tres puntos de entrada:** modelo, ramo desde cero y presupuesto del cliente.
- **Costo y referencias (D-012):** el sistema debe calcular el costo de materiales y mostrar un precio de referencia por cada factor configurado. La usuaria fija el precio final y el sistema conserva el factor efectivo y un motivo opcional.
- **Sin ajustes ocultos (D-027):** el sistema no redondea ni suma mano de obra o merma, igual que la hoja actual. Esos criterios caben en el precio final que escribe la usuaria o en un ajuste especial.
- **Validación del cálculo (D-012, D-030):** hay cinco casos de validación:
  - la cotización observada en el video, la única con precio cobrado;
  - la cotización cargada en la pestaña principal del libro exportado;
  - tres cotizaciones armadas con fichas técnicas.

  En los cinco, el sistema debe reproducir al centavo el costo y los precios de referencia que calcula la hoja. El precio cobrado del primer caso se compara y se documenta, pero no tiene que coincidir. La cotización de la pestaña copia es un caso de diagnóstico: tiene una fila con el precio unitario de otro insumo, así que el sistema debe calcular el costo correcto, y la diferencia con la hoja se documenta.
- **Presupuesto (D-012):** una cotización por presupuesto debe ofrecer los modelos y sus tamaños cuyo precio más bajo normal de la regla, sin promociones, no pasa del presupuesto, también los que al 100 % quedan por debajo, mostrando como dato el último precio cobrado por cada uno, o un camino para ajustar una propuesta. Se cobra el presupuesto o el 100 %, lo que sea menor, nunca menos que ese precio más bajo normal (CA-COT-05, #48).
- **Snapshot (D-012):** una cotización conserva los precios con los que se creó. Si el catálogo cambia mientras es borrador, avisa y permite actualizar mostrando el nuevo factor efectivo. Al enviarse queda congelada.
- **Cliente (D-013):** la cotización se liga a la ficha del cliente.
- **Imagen de referencia (D-022):** se guarda para uso interno y no aparece en lo compartido salvo que la usuaria lo elija.
- **Salidas compartidas:** la información compartida con el cliente no debe incluir costos ni márgenes internos.
- **Compartir e historial:** la cotización debe poder compartirse con la función de compartir del dispositivo y conservar su historial y estado.

### Clientes (D-013)

- La ficha de cliente contiene solo nombre, teléfono normalizado, canal de contacto y notas breves, más la lista de sus cotizaciones y pedidos.
- Si al sincronizar dos fichas comparten teléfono, el sistema propone fusionarlas y conserva ambos historiales. La usuaria puede rechazar la fusión.
- Si una ficha no tiene teléfono, se busca por nombre y la usuaria decide si fusiona manualmente dos fichas, también conservando ambos historiales.
- Un descuento se registra como decisión manual con motivo.
- No hay puntos, cupones, cumpleaños, campañas ni créditos a favor.

### Pedido y pago informativo

- Un pedido nace de una cotización aceptada. Si viene de una plataforma externa, se captura directamente con su origen (D-017).
- Una venta de mostrador puede crear y aceptar su cotización en un solo paso (D-017).
- Cada pedido tiene un folio único aun sin conexión: código de dispositivo más consecutivo (D-016).
- El pedido debe conservar su origen, datos de entrega o recolección (zona, turno, domicilio y referencias, destinatario, mensaje de tarjeta, medio de entrega, quién recibe y hora de entrega), notas, fechas y estado operativo.
- Los estados del pedido son pendiente de anticipo, confirmado, en producción, listo (para recoger o en espera de envío), en camino (solo envíos), entregado y cancelado. Usan las palabras que MACA menciona en sus audios (D-027).
- Como evidencia de entrega se registran el nombre y el parentesco de quien recibe, y la fecha y hora. No se guardan fotos ni firmas (D-028).
- El costo de envío se escribe en cada pedido. Una tabla de zonas con costo sugerido es opcional (D-027).
- Al cancelar se registra el resultado (crédito, reembolso o ninguno) con una nota. El sistema no ejecuta reembolsos ni administra créditos (D-013, D-027).
- La usuaria debe poder registrar anticipo, abonos, importe, forma de pago (efectivo, transferencia, depósito o tarjeta), fecha efectiva y saldo restante (D-014).
- Registrar un pago no debe cobrar, procesar tarjetas, reembolsar ni conciliar.
- El sistema debe generar un comprobante compartible del pedido con folio, pagos, saldo, entrega y estado, sin costos ni márgenes (D-016).

### Seguimiento (D-015)

- La agenda muestra los pedidos de hoy, mañana y la semana, con sus pendientes (saldo, turno, domicilio).
- Después de cada sincronización, el dispositivo recalcula sus avisos locales y muestra cuándo sincronizó por última vez. También ofrece un resumen diario.
- En web solo hay alertas dentro de la app.

### Reglas operativas (D-018)

- Las reglas publicadas por MACA (porcentaje de anticipo, horas de anticipación, turnos por día, zonas con costo sugerido, liquidación antes de enviar, corte de cambio de turno y ventana de cancelación) son ajustes editables.
- Cuando una acción contradice una regla, el sistema advierte y permite continuar registrando un motivo.
- Los valores se precargan con las publicaciones de MACA y ellas los revisan en la prueba del prototipo (D-027).

### Uso compartido, conectividad y protección de datos

- Mayra y Stephanie deben tener identidad separada, con el mismo nivel de capacidades en esta primera versión. Cada registro guarda quién lo capturó (D-014).
- Las acciones esenciales deben conservar la misma experiencia sin conexión. En web, el trabajo sin conexión es acotado: hay un aviso permanente mientras existan cambios pendientes (D-021).
- Las modificaciones pendientes deben sincronizarse al reconectar, incluidas la fusión de clientes y los borrados. El ADR-001 propone qué ocurre ante dos cambios sobre el mismo dato y cómo la usuaria lo ve (protocolo v1, D-035).
- Con conexión y la app abierta, un cambio debe verse en el otro dispositivo en unos 12 segundos como máximo (D-035).
- Los datos viajan cifrados y se guardan cifrados en el dispositivo. La app se abre con PIN o biometría, las sesiones caducan y cualquiera de las dos cuentas puede revocar un dispositivo. El dispositivo revocado borra sus datos locales al reconectar (D-020).
- Se anonimizan, conservando folio, fechas, montos, receta y origen:
  - los datos personales de clientes sin compras en el plazo que MACA confirme;
  - los de destinatarios y de quien recibe el pedido (nombre y parentesco), después de la entrega.

  La propuesta de D-029 es de 24 meses para clientes y de 30 días después de la entrega para destinatarios y quien recibe, como ajustes editables. Un borrado a petición es inmediato y ninguna fusión lo revive (D-019).
- No se cargan datos personales reales hasta que MACA confirme los plazos de retención en la sesión del prototipo (D-019, D-029, D-039). El catálogo y las recetas reales se cargan solo en las cuentas de MACA y después del ensayo de restauración.

## Criterios de calidad a decidir y probar

- Claridad para una florería que cotiza mientras conversa con un cliente, desde teléfono, tablet o computadora.
- Exactitud y trazabilidad del cálculo, comprobadas con los cinco casos de validación (D-030).
- Privacidad: los costos internos no salen en lo compartido y los datos de cliente se usan solo para sus operaciones.
- Compatibilidad real en Android, iPhone y web de acuerdo con la decisión técnica aprobada.
- Recuperación segura después de falta de red, cierre de la aplicación o un intento de sincronización incompleto.
- Avisos confiables dentro de los límites del sistema operativo, sin sustituir a la agenda como fuente de verdad.
