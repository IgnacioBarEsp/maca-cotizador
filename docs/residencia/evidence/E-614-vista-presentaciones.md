# E-614 · Preferir vista de insumos y ramos

[#614](https://github.com/IgnacioBarEsp/maca-cotizador/issues/614) · F-21 y F-11 · P-124.

**C-R2 elegida por delegación.** Más → Preferencias → En este dispositivo → «Cómo ver insumos y ramos». Agrupadas inicia el navegador. Por separado muestra las opciones en la lista y los selectores. Volver al control revierte la elección. El catálogo del boceto muestra el resultado. La app lo presenta al abrir sus pantallas de trabajo.

| Variante | Qué se comparó a 360 × 800 |
|---|---|
| [A](../ux/propuestas/preferencia-presentaciones/a-r2-agrupadas.png) | Junto a Apariencia en Ajustes del taller. La elección local comparte espacio con datos de todo el taller. |
| [B](../ux/propuestas/preferencia-presentaciones/b-r2-agrupadas.png) | Bajo búsqueda. Cercanía en una lista con un control recurrente y alcance local aparente. |
| [C](../ux/propuestas/preferencia-presentaciones/c-r2-agrupadas.png) | En Preferencias, junto a los demás valores del navegador. Repinta las pantallas en cuanto se usa la nueva vista. |

[Por separado](../ux/propuestas/preferencia-presentaciones/c-r2-por-separado.png) · [C al 200 %](../ux/propuestas/preferencia-presentaciones/c-r2-200.png)

| Revisión visual | Resultado en ronda 2 |
|---|---|
| Huecos y ubicación | Control en el bloque de preferencias del dispositivo. La lista y cotización tienen los mismos pasos de trabajo. |
| Alcance del patrón | El valor se guarda con las preferencias del navegador. Se puede llegar desde Más o por el enlace existente en Ajustes. |
| Símbolo y significado | La flecha nativa abre las dos opciones. Cada fila muestra la presentación o tamaño que abre. |
| Familia visual | Control en el panel v1.17, texto del taller y radio 4. Sin nueva pantalla de trabajo. |
| Elegido por delegación | P-124 C-R2. Preferencias › En este dispositivo. |
| Contraste, área y reflujo | Selector medido 136 × 48 en las tres variantes. Borde #586B7A sobre blanco. Al ampliar las fuentes al 200 %, las tres variantes miden 360 px de ancho visible y total. La búsqueda compuesta conserva las coincidencias en ambos modos. |

La crítica independiente encontró que B aparentaba ser un filtro de una sola lista. En las tres variantes pidió corregir radios y contraste. En A y C pidió reflujo del encabezado al 200 %. La segunda ronda corrige esas condiciones.

## Cierre de implementación

El recorrido de la app compilada pasó en Edge PC y WebKit móvil a 360 × 800. Desde Más se elige Por separado, se recarga, se selecciona la misma presentación desde la receta y se abre el tamaño Grande real desde Inicio. El escenario repite las selecciones en Agrupadas. Las opciones sin precio se indican como pendientes y las búsquedas compuestas conservan sus coincidencias. Otro contexto de navegador conserva el valor inicial. Volver a Agrupadas comprueba la reversión.

| Motor | Evidencias de trabajo |
|---|---|
| Edge PC | [Preferencias al 200 %](../ux/propuestas/preferencia-presentaciones/edge-prefs-separate-200.png) · [Catálogo](../ux/propuestas/preferencia-presentaciones/edge-catalog-separate-200.png) · [Tamaño](../ux/propuestas/preferencia-presentaciones/edge-bouquet-separate-200.png) · [Selector](../ux/propuestas/preferencia-presentaciones/edge-chooser-grouped-expanded.png) · [Receta](../ux/propuestas/preferencia-presentaciones/edge-quote-separate-200.png) |
| WebKit móvil | [Preferencias al 200 %](../ux/propuestas/preferencia-presentaciones/webkit-prefs-separate-200.png) · [Catálogo](../ux/propuestas/preferencia-presentaciones/webkit-catalog-separate-200.png) · [Tamaño](../ux/propuestas/preferencia-presentaciones/webkit-bouquet-separate-200.png) · [Selector](../ux/propuestas/preferencia-presentaciones/webkit-chooser-grouped-expanded.png) · [Receta](../ux/propuestas/preferencia-presentaciones/webkit-quote-separate-200.png) |

Se duplicaron los tamaños e interlineados efectivos. Controles de al menos 48 px, contraste de texto del selector día 13.29 y noche 11.61, foco visible y Escape devuelve el foco a «Añadir flores e insumos». Se validó el selector con una ficha pendiente y con filtros sin coincidencias. El guardado de la preferencia es local, sin enviar cambios al taller. WebKit registró el aviso conocido de compatibilidad de `interactive-widget` y completó el recorrido. iPhone físico diferido por Ignacio.

App 820 pruebas y tipado. Dominio 18 pruebas y tipado. La revisión de código cerró los hallazgos de fichas inactivas, costo vigente, búsqueda que excluye tamaños pendientes y conservación de la medida paquete. En diseño se registraron y ajustaron la ampliación efectiva y el margen móvil de la fila. La muestra de datos fue ficticia.

La revisión de diseño cerró con cero Blockers y Majors. A 360 × 800, fila y selector miden x=20 a 340 en Edge y WebKit. El alto del selector pasa de 50 a 67 px en Edge y de 53 a 75 en WebKit cuando el texto se duplica. Dos contextos del mismo taller prueban independencia y alternancia sin conexión. La revisión de código cerró con cero Blockers y Majors.
