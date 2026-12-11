# Línea base

En `f418875`, `OrderWizard` comparte el formulario entre Apartar y Venta en tienda. La fecha inicial es hoy, el anticipo está al final del formulario y el regreso del guardado ya abre el detalle. Los recorridos históricos cuentan 6 toques en Apartar y 7 más 4 de cierre en la venta usual. La agenda incluye el pedido de mostrador abierto.

`SyncEngine.createOrder` y el Worker registran el pago inicial con el pedido confirmado. El cierre de recolección usa las transiciones confirmado, en producción, listo y entregado. El detalle P-01 ya permite corrección con motivo y reversión del pago. La agenda ofrece búsqueda global para recuperar un pedido por folio.
