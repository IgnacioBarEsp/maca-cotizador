# Diseño

P-129 usa la hoja del HTML v1.17 que eligió Ignacio. El recorrido empieza desde el menú de la cotización. 3 acciones con efectivo y una más al cambiar método. Confirmar «Sí, cobrar y entregar» registra Recogido. «No, cobrar y dejar listo» registra Listo. La hoja muestra ramo, tamaño y total. [E-624](../../../../docs/residencia/evidence/E-624-venta-mostrador-v117.md).

El importe y la receta vienen del borrador vigente y se congelan en la venta. El servidor comprueba revisión, permiso y elegibilidad. El mismo intento genera el mismo recibo aunque se interrumpa el primer guardado. Las existencias usan la política de reserva y consumo del taller. El comprobante y Agenda leen el pedido real.

Riesgos principales. Doble cobro registrado, red interrumpida, descuento doble de inventario y perder reversibilidad con teclado. El lote de dominio, el recibo del intento, el recálculo de existencias y una acción de Deshacer con foco directo cubren esos casos. Deshacer restituye borrador y folio previo, anula el pago y cancela el pedido en el mismo contrato. Una revisión posterior pide resolver el cambio en Agenda antes de alterar esos datos.

Reversión de entrega. Retirar la entrada de la hoja y conservar la lectura de pedidos, pagos y recibos ya escritos. El procedimiento de recuperación usa el mismo contrato de Deshacer cuando la revisión sigue vigente.
