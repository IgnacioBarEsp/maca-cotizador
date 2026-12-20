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
