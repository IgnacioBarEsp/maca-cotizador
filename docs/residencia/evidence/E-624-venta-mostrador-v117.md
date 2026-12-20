# E-624 · Venta en mostrador

[#624](https://github.com/IgnacioBarEsp/maca-cotizador/issues/624) · F-08 · P-129.

Elegido por Ignacio. Hoja v1.17 con ramo, tamaño, total, método y dos confirmaciones según entrega. El recorrido habitual cuesta tres acciones. Cambiar Efectivo por Tarjeta, Transferencia o Depósito añade una. La hoja no aparece en cotizaciones externas o con apartado vigente. Escape vuelve al menú de origen sin registrar venta.

Revisión independiente del HTML en Edge y WebKit, 360 × 800, texto al 100 % y 200 %. Margen 20 px, áreas de 48 px, sin desborde horizontal y CTA completos al desplazar. Contraste mínimo de CTA 7,90:1 y del límite inferior del selector 3,74:1. El aviso original dura siete segundos y se alcanza tras nueve Tab desde el foco posterior al cobro. P-129 conserva la hoja y coloca el foco en Deshacer, con tiempo suficiente y retorno al menú al revertir. Aplica los radios vigentes a los controles que se añaden.

Comprobación del HTML con datos ficticios. Ambas decisiones registran saldo cero. Recogido consume existencias y entrega comprobante. Listo conserva reserva o consumo según el ajuste del taller. La reversión probada restituye folio, borrador e inventario, anula el pago y deja el pedido cancelado.

| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | Hoja «Venta en mostrador» del HTML v1.17, abierta desde el ⋮ del borrador. |
| Huecos y ubicación | Ramo, tamaño, total, selector y dos decisiones se resuelven en una sola hoja. |
| Alcance | El aviso con Deshacer queda sobre el detalle. La reversión no se ofrece antes del acuse. |
| Símbolo | «Sí, cobrar y entregar», «No, cobrar y dejar listo» y «Deshacer» nombran sus acciones. |
| Familia | P-129 conserva radios de borde, formulario y pie v1.17. Tras el acuse el aviso recibe el foco. |

## Verificación en laboratorio

Desde el ⋮ único, «Venta en mostrador» abre la hoja con el selector de Efectivo, Tarjeta, Transferencia o Depósito. Edge y WebKit a 360 × 800 y texto al 200 % conservaron el nombre de la opción activa en la hoja, el pedido y Agenda. La salida con Escape recuperó el menú. [Hoja en Edge](../ux/propuestas/mostrador-624/edge-ready-hoja-200.png) · [Agenda](../ux/propuestas/mostrador-624/edge-ready-agenda-listo.png).

La entrega inmediata quedó Entregada. La otra quedó Lista y Pagada en Agenda. Antes del acuse no aparece «Deshacer». Después, el foco llega directamente al control visible. Con clic y toque reales la reversión esperó su acuse, compensó $260, dejó el pedido cancelado y devolvió el foco a «Venta en mostrador». [Espera](../ux/propuestas/mostrador-624/webkit-ready-antes-ack-200.png) · [Foco después del acuse](../ux/propuestas/mostrador-624/webkit-ready-despues-ack-200.png) · [Reversión Edge](../ux/propuestas/mostrador-624/edge-immediate-deshecha.png) · [Reversión WebKit](../ux/propuestas/mostrador-624/webkit-immediate-deshecha.png).

Un rechazo sintético mantuvo la hoja para revisar el cobro, sin pedido ni pago confirmado. Se probó en navegadores con datos ficticios. La compatibilidad de escritura sigue pendiente del corte D-063 en #628.

En el paquete v8, un pull sintético adelantó la revisión del pedido Listo y cambió su entrega al 21 de diciembre a las 18:15. «Deshacer» no envió ninguna reversión. El pedido conservó la entrega nueva y el único cobro. [Cambio remoto en Edge](../ux/propuestas/mostrador-624/edge-ready-pull-remoto-hora-200.png).

D1 revalida la cuenta, el dispositivo, el taller, el permiso y la época antes del lote de cobro o reversión. Una revocación durante el plan deja el pedido y los pagos intactos y responde sin devolver registros de la operación. Las pruebas también comprueban que el carril respete el presupuesto de sentencias y devuelva un prefijo cuando no alcanza para iniciar una nueva operación.

El paquete v9 enfoca y mantiene visible «La venta o la cotización cambiaron. Revisa el estado antes de deshacer.» en ambos motores al 200 %. No envió reversión. En WebKit, el toque en «Volver al menú» cierra el aviso, enfoca el menú y mantiene la cita actual y el único cobro. [Edge](../ux/propuestas/mostrador-624/edge-ready-rechazo-deshacer-200.png) · [WebKit](../ux/propuestas/mostrador-624/webkit-ready-rechazo-deshacer-200.png) · [Toque en WebKit](../ux/propuestas/mostrador-624/webkit-ready-tap-de-volver.png).

La última combinación pasó tipado, lint de app y 73 pruebas focales de app, 54 de dominio y motor y 59 de Worker. El acuse exige el estado final, un solo cobro canónico y ambos registros vigentes. «Revisar confirmación» reanuda el mismo pedido cuando procede. Si el pedido tiene cambios locales pendientes o revisiones posteriores, la reversión se rechaza sin encolar. El Worker exige ambas revisiones exactas y corta el resto del envío si detecta la revocación del dispositivo. Se verificaron la reactivación en Papelera, el prefijo sin saldo de presupuesto y el intento repetido sin otro pago.

La revisión independiente cerró con cero Blockers y Majors. Verificó el contrato de reversión en el motor, el límite D1, el confinamiento de las filas, el estado de la venta, su acuse y la reversión tras cambios de revisión. El iPhone físico sigue diferido.


La revisión focal v10 confirmó el aviso de reversión bajo el controlador de bloqueo. Edge y WebKit (360 × 800, texto al 200 %) mostraron el aviso encima del detalle y enfocaron «Deshacer». El clic y el toque recuperaron el borrador tras el acuse y dejaron un cobro compensado de $260. La prueba de componente comprobó que el aviso no se monta cuando la app está bloqueada.
