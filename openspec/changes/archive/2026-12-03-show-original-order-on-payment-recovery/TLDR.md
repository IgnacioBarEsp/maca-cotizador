# Mostrar el pedido real al recuperar un pago ya anotado

Al recuperar un pago que ya estaba anotado en otro pedido o rechazado con `id_in_use`, «Pagos por revisar» muestra «Pago ya anotado» con los datos del pedido real y la acción «Ver el pedido» aprobada por Ignacio, evitando confundir al usuario con un nuevo abono mientras mantiene reintentos seguros ante fallos previos a escribir. La evidencia se registra en [E-028](../../../../docs/residencia/evidence/E-028-show-original-order-on-payment-recovery.md).
