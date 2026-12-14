# Promesas del producto

Esta lista transforma el deck final y las decisiones posteriores en una sola lectura del alcance.
- **Promesa interna:** parte real de la residencia.
- **Alcance público:** conserva las posibilidades condicionadas del deck y registra su avance.
- **Fuera de alcance.**

Las ampliaciones del 29 de septiembre de 2026 vienen de [E-007](evidence/E-007-maca-process-reconciliation.md) y de las [decisiones D-012 a D-030](03-decisions.md). Las promesas internas describen el alcance acordado. El código y su evidencia registran el avance de cada función.

## Promesas internas reales

| Área | El sistema permitirá |
|---|---|
| Cuentas de trabajo | Que Mayra y Stephanie entren con cuentas separadas y hagan lo mismo. Cada registro guarda quién lo capturó (D-014). |
| Catálogo interno | Organizar flores, insumos, adicionales (regalos de otras marcas), precios, fotografías, modelos y sus recetas. Cada material tiene su unidad de compra y un precio de temporada opcional, y cada adicional indica si se multiplica por el factor (D-027). |
| Modelos y recetas | Crear un modelo, editar de manera permanente su foto, nombre, flores, insumos y cantidades, y reutilizar su receta en cotizaciones futuras. |
| Precio de venta | Ver el costo y los precios de referencia con factores configurables, fijar el precio final y conocer el factor efectivo resultante, con un motivo opcional (D-012). |
| Cotizar de tres formas | Partir de un modelo, construir un ramo desde cero o comenzar desde el presupuesto del cliente. |
| Cotizar por presupuesto | Ver los modelos y sus tamaños cuyo precio más bajo normal de la regla, sin promociones, no pasa del presupuesto (también los que al 100 % quedan por debajo), con el último precio cobrado como dato, y ajustar una opción para acercarla a lo que pide el cliente. Se cobra el presupuesto o el 100 %, lo que sea menor (D-012, CA-COT-05, #48). |
| Cambios especiales | Conservar un ajuste solo dentro de una cotización o guardarlo como un nuevo modelo reutilizable. |
| Precios relacionados | Recalcular de forma automática los modelos afectados por un cambio de precio, con confirmación o aviso y una opción avanzada para excluir modelos seleccionados. Una cotización en borrador conserva sus precios y avisa si quedaron desactualizados (D-012). |
| Clientes | Consultar la ficha mínima de cada cliente (nombre, teléfono, canal y notas) con su historial de cotizaciones y pedidos, fusionar fichas duplicadas y registrar descuentos manuales con motivo (D-013). |
| Cotizaciones | Ligar la cotización a su cliente, adjuntar la imagen de referencia de uso interno (D-022), ver el detalle sin mostrar costos internos al cliente, consultar historial y usar los estados borrador, enviada, aceptada, rechazada o vencida. |
| Compartir | Compartir una cotización, o el comprobante de un pedido con su folio, desde un botón genérico en varios formatos y por WhatsApp u otra vía disponible, sin costos ni márgenes (D-016). |
| Pedido | Marcar una cotización aceptada y convertirla en pedido sin volver a capturar lo ya cotizado. También capturar a mano un pedido de una plataforma externa con su origen (D-017). |
| Seguimiento | Registrar el folio, fecha, turno, entrega a domicilio o recolección, costo de envío del pedido, notas y el estado (pendiente de anticipo, confirmado, en producción, listo para recoger o en espera de envío, en camino, entregado o cancelado). Al entregar se registran el nombre y el parentesco de quien recibe, y la fecha y hora, sin fotos ni firmas. Al cancelar se registra el resultado. Ver una agenda Hoy/Mañana/Semana con avisos locales en el dispositivo (D-015, D-016, D-027, D-028). |
| Pagos informativos | Registrar anticipo, pagos posteriores, importe, forma de pago (efectivo, transferencia, depósito o tarjeta), fecha efectiva y saldo pendiente, sin procesar pagos (D-014). |
| Reglas operativas | Configurar las reglas que MACA publica (anticipo, anticipación, turnos, zonas, liquidación antes de enviar y cancelación), precargadas con sus publicaciones (D-027). El sistema las usa para advertir sin bloquear, registrando un motivo (D-018). |
| Protección de datos | Cifrar los datos en tránsito y en el dispositivo, bloquear la app con PIN o biometría, revocar un dispositivo, anonimizar datos personales según el plazo que MACA confirme (propuesta de D-029) y borrarlos a petición (D-019, D-020). |
| Conectividad | Mantener el mismo trabajo sin conexión y sincronizar al reconectarse, incluso cuando ambas cuentas hayan hecho cambios. En web, trabajo sin conexión acotado y con aviso de pendientes (D-021). |
| Información operativa | Incorporar un resumen de materiales y reportes de temporada útiles para MACA. |

## Alcance público

**Catálogo público.** El deck registró esta posibilidad condicionada:

> Si terminamos bien la parte interna, intentaré incluir también una página para que sus clientes vean el catálogo. Podemos hacer que la solicitud llegue por WhatsApp o que aparezca directamente dentro del sistema.

Al 4 de diciembre de 2026, la [landing](../../landing/README.md) permite explorar y filtrar ramos. Desde la ficha se prepara un mensaje de WhatsApp con el nombre del ramo para que el cliente lo envíe. La comprobación local en Edge móvil cubrió las 22 fichas, el filtro y el texto del enlace de una ficha. GitHub registra la implementación del catálogo y de la solicitud por WhatsApp. El pase final, el permiso escrito y la publicación se siguen por separado. [#74](https://github.com/IgnacioBarEsp/maca-cotizador/issues/74) · [#75](https://github.com/IgnacioBarEsp/maca-cotizador/issues/75) · [#142](https://github.com/IgnacioBarEsp/maca-cotizador/issues/142).

**Enlace público de seguimiento del pedido** (D-016): una página por pedido para que el cliente consulte su estado. Mientras tanto, la necesidad se cubre con el comprobante compartible. Si algún día se activa, requiere un token no adivinable, límite de peticiones y datos personales mínimos.

La evaluación del [enlace de seguimiento #98](https://github.com/IgnacioBarEsp/maca-cotizador/issues/98) queda condicionada al cierre de la parte interna y carece de horas oficiales reservadas.

## Fuera de este alcance

- Punto de venta o caja.
- Procesamiento de pagos, cobro con tarjeta, reembolsos, créditos a favor o conciliación bancaria.
- Facturación electrónica.
- Inventario en tiempo real, compras, proveedores, mermas o producción.
- Un CRM con campañas, puntos, cupones, cumpleaños o créditos a favor. La ficha mínima de clientes de D-013 sí está dentro del alcance; la decisión anterior D-004 queda como historia.
- Integración automática con plataformas externas de pedidos. Sus pedidos se capturan a mano (D-017).
- Notificaciones push desde un servidor (D-015 usa avisos locales).
- Mensajes automáticos a los clientes. La cotización y el comprobante se comparten manualmente desde el dispositivo (D-016).

Si una necesidad futura toca alguno de estos límites, se crea una decisión y un cambio aparte; no se introduce por accidente en una tarea de la residencia.
