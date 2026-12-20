# E-096 · Avisos del taller

[#96](https://github.com/IgnacioBarEsp/maca-cotizador/issues/96) · P-130 · [F-31](../ux/10-flujos.md).

| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | Bandeja «Avisos» del HTML v1.17. Referencia `notices()` en la línea 5187. Se conserva la lista, el contador, el estado vacío y el enlace de recuperación. |
| Huecos y ubicación | La campana abre la bandeja en un toque. La fila abre el dato en otro. El descarte está en la misma fila y la recuperación al pie. |
| Alcance | Descartar y recuperar solo afecta a la bandeja personal. «Deshacer» recupera el último aviso descartado. «Recuperar avisos descartados» conserva su lugar al retirar la simulación telefónica. |
| Símbolo | Cada aviso conserva el título y una etiqueta accesible de descarte vinculada al aviso. Al recuperar, un estado anuncia el resultado. |
| Familia | Cabecera, paneles y filas v1.17. El foco vuelve al aviso cuando se regresa desde su dato y a la campana o la fila al salir de Avisos. |

El HTML se recorrió en Edge y WebKit a 360 × 800 y al 200 % con ocho avisos ficticios. Campana, pedido, apartado, calendario, descarte y recuperación se alcanzaron desde sus destinos. Margen 20 px, objetivos de 48 px o más. El contenido de Avisos conservó todos sus controles al 200 %. Contraste de texto y descarte de 5,99:1 o más de día y de 9,97:1 o más de noche.

[Edge](../ux/propuestas/avisos-96/edge-avisos-100.png) · [Edge al 200 %](../ux/propuestas/avisos-96/edge-avisos-200.png) · [WebKit](../ux/propuestas/avisos-96/webkit-avisos-100.png) · [Recuperar descartados](../ux/propuestas/avisos-96/webkit-recuperar-descartados.png).

La revisión detectó el salto de foco a otro botón de descarte y los quince Tab para llegar a Deshacer antes de vencer el aviso. P-130 le da foco inmediato a Deshacer, evita el descarte en cadena y anuncia cuántos avisos se recuperan. La revalidación se hará en la aplicación conectada. El riel al 200 % sigue en #392.

## Verificación en la app

Edge PC, Edge y WebKit a 360 × 800 con texto al 200 % verificaron la misma bandeja desde Campana y Más. El descarte actualiza el contador y se conserva tras recargar. «Recuperar avisos descartados» vuelve a mostrar los vigentes y anuncia su cantidad. El descarte no envía una escritura de dominio.

«Hoy» abre el resumen del pedido y lo enfoca. «Volver a Avisos» devuelve el foco a la misma fila. El aviso de Cobros enfoca el pago exacto en la bandeja de revisión. El ámbito es la cuenta y taller vigentes. Las pruebas de permisos verifican que una colaboradora sin permiso de pedidos y administración no ve avisos de esas categorías.

Al 200 %, «Deshacer» mide 169 × 48 px y recupera la fila. El texto contrasta 12,14:1 en Día y Noche. El anillo alcanza 12,14:1 en Día y 9,03:1 en Noche. [Detalle en Edge](../ux/propuestas/avisos-96/edge-detalle-avisos-200.png) · [Vuelta en WebKit](../ux/propuestas/avisos-96/webkit-retorno-avisos-200.png) · [Deshacer de Día](../ux/propuestas/avisos-96/edge-dia-deshacer-200.png) · [Deshacer de Noche](../ux/propuestas/avisos-96/webkit-noche-deshacer-200.png).

La prueba física de iPhone queda diferida. Los recorridos en navegador usaron datos ficticios. Las solicitudes de acceso y el calendario se verificaron en pruebas de destinos y permisos.

## Cierre técnico

El candidato integrado con Editar entrega pasó tipado, lint y 3 173 pruebas de app. «Falta apartar» usa la opción aceptada de la cotización enviada. El recorrido real de dominio acepta A de $14 aunque B de $9 esté activa, muestra $14 y abre la cotización exacta. Un rechazo, una respuesta ausente o una cuenta, propuesta o taller ajenos quedan fuera.

La revisión independiente de código y diseño terminó con cero Blockers y Majors. Abandonar una sesión vacía su bandeja anterior. La persistencia conserva el identificador necesario y su versión por ámbito. Si almacenar el descarte falla, el aviso sigue visible. El ensayo recuperó el último descarte y los descartados vigentes en los dos motores. El cambio se puede revertir a la navegación previa sin restaurar pedidos ni pagos.
