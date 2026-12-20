# E-609 · Unión de dos fichas de insumo

[#609](https://github.com/IgnacioBarEsp/maca-cotizador/issues/609) · [F-11, F-20](../ux/10-flujos.md) · [P-125](../ux/11-galeria.md).

| Revisión visual | Decisión |
| --- | --- |
| Elegido por delegación | P-125 A-R5. Desde ⋮ de la ficha se busca la segunda ficha y se revisa la unión en una hoja. |
| Huecos | La acción sale junto a la ficha que quedará. Deshacer queda junto al título del resultado y del recibo. |
| Alcance | El menú trata toda una ficha. La hoja muestra las dos fichas, su destino, costos, saldos y recetas antes de confirmar. El recibo sigue accesible tras cerrar. |
| Símbolo | Los nombres de origen, destino y presentación distinguen la acción. ⋮ abre opciones de la ficha. La acción final se llama Unir fichas. |
| Familia | Mantiene tipografía y papel de v1.17. Hoja con radio 24, tarjetas 16 y controles 4. Botones de al menos 48 px. |

## Comparación a 360 × 800

- [A](../ux/propuestas/unir-presentaciones-609/a.png) parte de una ficha identificada. En el caso de dos fichas se usan tres acciones hasta confirmar.
- [B](../ux/propuestas/unir-presentaciones-609/b.png) exige marcar dos filas desde el listado. Es adecuada si la usuaria llega buscando un par sin ficha abierta.
- [C](../ux/propuestas/unir-presentaciones-609/c.png) agrupa candidatas en una vista general. Una coincidencia de nombre sugiere una revisión de identidad.

[Boceto de las tres variantes](../ux/propuestas/unir-presentaciones-609/comparacion.html).

## Verificación de la elección

Crítica independiente y cinco rondas. La hoja separa la plantilla activa que cambia de referencia de los tres registros históricos, con sus importes y recetas conservados. La revisión posterior de esa plantilla bloquea Deshacer sin cambiar el recibo. Se verificaron su persistencia al recargar y el retorno de foco con Escape desde el aviso. Cero Blockers o Majors en R5.

[Detalle del conflicto](../ux/propuestas/unir-presentaciones-609/conflicto-360.png) · [Reversión bloqueada](../ux/propuestas/unir-presentaciones-609/bloqueo-360.png) · [Deshacer al 200 %](../ux/propuestas/unir-presentaciones-609/deshacer-200.png).

La unión en la aplicación web compilada pasó en Edge PC y WebKit móvil con un taller ficticio. Se confirmó el destino, se reabrió el recibo tras recargar, Deshacer recuperó las fichas y un conflicto posterior conservó el recibo. La operadora sin permiso no vio el menú y no emitió una escritura. [Edge previsualización](../ux/propuestas/unir-presentaciones-609/merge-609-edge-03-previsualizacion.png) · [WebKit conflicto](../ux/propuestas/unir-presentaciones-609/merge-609-webkit-08-conflicto-conservado.png) · [WebKit recibo después de recargar](../ux/propuestas/unir-presentaciones-609/merge-609-webkit-11-recibo-tras-recarga.png) · [Edge consulta de operadora](../ux/propuestas/unir-presentaciones-609/merge-609-edge-13-colaboradora-sin-menu.png).

El Worker pasó 40 pruebas de planificación, unión, reintentos y restauración D1 → KV → D1. La revisión independiente cerró la escritura exclusiva del alias en servidor, el listado de recibos del mismo taller tras restaurar y el reintento exacto durante la pausa. La última instancia de laboratorio recorrió el retiro y la recuperación desde Papelera. El candidato de publicación se integra en #615. El iPhone físico fue diferido por Ignacio.

## Retirar una presentación guardada

**A-R2 elegida por delegación.** La acción queda en la presentación, a un toque. El aviso ofrece Deshacer. Papelera conserva la ficha retirada al recargar y presenta la misma compra, saldo e historial. La administradora puede restaurar, con revisión vigente. Una operadora puede consultar el retiro. Si los datos cambiaron, se conserva la ficha retirada y se explica cómo revisar el cambio.

| Revisión del retiro | A-R2 |
|---|---|
| Huecos | Acción de texto junto a Grande. Deshacer junto al dato que se retiró. |
| Alcance | La acción trata una presentación, con recuperación en la Papelera del taller. |
| Símbolo | Retirar, Deshacer y Restaurar nombran la acción y la presentación. |
| Familia | Botón secundario de texto, aviso compacto y jerarquía actual de v1.17. |

Edge y WebKit a 360 × 800 y texto efectivo al 200 %. Márgenes 20 px, controles desde 48 px, foco en Deshacer o en el aviso de conflicto. Restaurar devuelve el foco a Retirar, con una sola opción activa después de recargar. Revisión de diseño de A-R2 con cero Blockers y Majors. Se incorporó el ajuste de texto para hablar de compra, saldo e historial.

[Edge A](../ux/propuestas/unir-presentaciones-609/edge-retirar-a.png) · [Edge B](../ux/propuestas/unir-presentaciones-609/edge-retirar-b.png) · [WebKit A](../ux/propuestas/unir-presentaciones-609/webkit-retirar-a.png) · [WebKit B](../ux/propuestas/unir-presentaciones-609/webkit-retirar-b.png) · [Conflicto al 200 %](../ux/propuestas/unir-presentaciones-609/webkit-retirar-conflicto-200.png) · [Consulta de operadora](../ux/propuestas/unir-presentaciones-609/webkit-retirar-operadora.png).


## Protección del origen de una unión

La ficha origen se archiva con la referencia a la ficha que quedó. Papelera identifica su estado «Unido» y dirige a «Ver recibo de unión». El único Deshacer de esa acción usa el recibo y repone fichas, alias, inventario y recetas sobre la revisión comprobada. El Worker rechaza la recuperación genérica y conserva la revisión del recibo.

El retiro de una sola presentación sigue disponible desde su ficha y se recupera por identidad estable en Papelera. La revalidación de rol, cuenta, dispositivo y taller forma parte de la misma transacción. La revocación o el cambio de rol del caso de prueba conservan la presentación en su estado anterior. Los pedidos y las cotizaciones enviadas mantienen importes y receta.

El recorrido real desde ficha y Papelera pasó con ambos motores. La presentación restaurada recuperó su identificador, compra, precio y estado activo. La otra presentación mantuvo sus datos y ambas persistieron tras recargar. Worker 102/102, compartido 31/31 y App 197/197 en validación dirigida. La vuelta de datos ficticios D1 → KV → D1 conserva alias y recibos. El ensayo de stock cubre apartados históricos y precios congelados.

[Retiro confirmado en Edge](../ux/propuestas/unir-presentaciones-609/merge-609-edge-ar2-01-retiro.png) · [Recuperación confirmada en Edge](../ux/propuestas/unir-presentaciones-609/merge-609-edge-ar2-02-recuperada.png) · [Retiro confirmado en WebKit](../ux/propuestas/unir-presentaciones-609/merge-609-webkit-ar2-01-retiro.png) · [Recuperación confirmada en WebKit](../ux/propuestas/unir-presentaciones-609/merge-609-webkit-ar2-02-recuperada.png).

La prueba de intercalado cambia solo la revisión de la ficha durante la escritura. La confirmación anterior se conserva como conflicto y la lista de presentaciones se mantiene intacta.
