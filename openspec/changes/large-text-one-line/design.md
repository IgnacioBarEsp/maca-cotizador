## Context

Paso 0 del protocolo 08: no se arregla con un dato ni con un nombre. Los textos son correctos y el problema es de distribución cuando `fontScale` llega a 2 en 320 px. La florista primero elige cómo cotizar, después reconoce el total y hasta cuándo vale, y cambia de zona con las pestañas nombradas. La fuente es el análisis de la ronda 1 de #190 y la decisión D-046 (iconos siempre con texto). Ignacio eligió la alternativa A el 8 de diciembre de 2026 ([comentario en #190](https://github.com/IgnacioBarEsp/maca-cotizador/issues/190)).

## Goals / Non-Goals

Con el texto al 200 % en 320 × 560 y 360 × 800, ninguna palabra de la barra inferior, los modos de Cotizar, el total de la vista previa ni el título de Catálogo se parte. Las acciones siguen midiendo 48 px. Con el texto normal, todo se ve igual. Quedan fuera las alternativas B y C, llevar a `rem` el resto de la app y la prueba en el Galaxy S21, que va en el siguiente lote de APK.

## Decisions

- **D1. Escala compartida.** `useTextScale()` en `ui/textScale.ts` devuelve `fontScale` en Android. En la web devuelve cuánto mide 1 rem, con una sola sonda oculta y un `ResizeObserver`. `LARGE_TEXT = 1.5` (#166) y `ONE_LINE_MAX_SCALE = 1.2` viven ahí. Sin `ResizeObserver`, la web vuelve a medir al cambiar el tamaño de la ventana. Catálogo deja su sonda propia y `OrderWizard` importa la constante.
- **D2. Tope de una línea.** `cappedSize(size, max)` devuelve el tamaño en Android, donde se combina con `maxFontSizeMultiplier={max}`. En la web devuelve `min(<rem>, <px × max>)`, así que CSS aplica el mismo tope sin esperar a JavaScript.
- **D3. Pestañas a 1.2×.** Es la A tal como la eligió Ignacio: 13.2 px al 200 %, en una línea dentro de su celda de 64 px.
- **D4. Modos apilados.** Desde `LARGE_TEXT`, cada modo pasa a columna: la foto arriba y el título a todo el ancho. La foto conserva sus tamaños aprobados (64 px si el modo abre, 48 px si es «Muy pronto»). No se usa la tira de 88 px del prototipo, para no inventar un tamaño. El chevron del modo que abre va junto a la foto, porque el título necesita todo el ancho: «presupuesto» a 44 px mide 255 px.
- **D5. Total apilado y precio a 1.2×.** Desde `LARGE_TEXT`, el total apila «Total», el precio y la vigencia, como en el prototipo A. Apilar no basta: «$520.00» a 64 px mide 244 px y la caja dorada deja 222 px en 320 px. Por eso el precio usa el mismo tope de 1.2× que la A fija para las pestañas (38.4 px). La primera versión usaba 1.5× (48 px), pero la revisión adversarial mostró que con un total de cinco cifras el precio se salía del dorado: «$2,480.00» medía 226 px y «$12,500.00» 246 px. A 1.2×, «$12,500.00» mide 197 px. Es una decisión nueva dentro de la A y se le señala a Ignacio en el PR.
- **D6. Título de Catálogo a 1.5×.** Ignacio incluyó el título en la A sin fijar el valor. «Catálogo» a 56 px no cabe junto al «+» (235 px frente a 224). A 1.5× (42 px) queda en una línea y la cuadrícula sube del 36 % al 51 % en 320 × 560. También se le señala.
- **D7. Texto en `rem` en la web.** Los títulos y las líneas pequeñas de los modos, «Total», la vigencia y el precio tachado usan `scalableSize`, y el precio y el título usan `cappedSize`. Así el navegador al 200 % se comporta como Android. En Android no cambia nada, porque esas funciones devuelven el mismo número.
- **D8. Recorridos.** `scripts/large-text.mjs` fija el tamaño de texto del navegador y busca palabras dibujadas en dos líneas o fuera de la pantalla. Lo usan los recorridos de Cotizar, la vista previa y Catálogo. El WARN de Catálogo pasa a compuerta en 320 × 560.

## Risks / Trade-offs

- **Tope de escala.** El tope reduce el texto que pidió la florista en tres piezas: las etiquetas de la barra y el precio crecen hasta 1.2×, y el título de Catálogo hasta 1.5×. El resto del texto crece completo.
- **Montos de seis cifras.** A 1.2×, «$125,000.00» mide 221 px y todavía cabe en el dorado en 320 px, pero sin margen. El recorrido exige que quepa un total de cinco cifras y registra el de seis como señal.
- **Escalas intermedias.** Al 130 % en 320 px, «presupuesto» todavía se parte en la fila de «Muy pronto», porque la A apila desde 150 %. Queda como WARN en E-035 y como pregunta para Ignacio. Bajar el umbral cambiaría la decisión elegida.
- **Imagen compartida.** La tarjeta de la vista previa es también la imagen que se comparte. Con el texto grande, se comparte apilada.
