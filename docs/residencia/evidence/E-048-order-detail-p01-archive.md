# E-048 — Detalle del pedido P-01 F′

El 10 de diciembre de 2026 se repitieron los recorridos del [cambio #235](../../../openspec/changes/redesign-order-detail-flow/design.md#evidencia-local) en Edge con cuatro pedidos ficticios. La revisión web sigue el alcance de [E-037](E-037-house-notices-cards-and-pills.md) y [E-039](E-039-app-soul-foundations.md).

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Teclado, foco, nombres y roles | PASS · Edge | Espacio seleccionó un método de pago. Escape y Atrás conservaron la hoja durante una escritura en curso. Se verificó un solo diálogo con nombre, el foco inicial en su encabezado y la transición «Cobrar ahora» → «Anotar pago» → «Volver a la entrega», con el foco en el encabezado y el borrador intacto al regresar. El comprobante alternó su casilla con Espacio. |
| Avisos expuestos a tecnología asistiva | PASS · Edge | El fallo de guardado se expuso como `alert`. En la hoja de entrega, el requisito apareció como `status` con `aria-live="polite"`, el campo inicial se vinculó por `aria-describedby` y el árbol accesible reflejó el mensaje actualizado para la relación de quien recibió. La comprobación usa el árbol accesible y la semántica del navegador. |
| Texto ampliado | PASS · Edge | Con 320 × 560 y tamaños de texto duplicados, «18 de diciembre de 2025» cupo al editar y en reposo, sin desborde horizontal ni vertical dentro del campo. Intro terminó la edición y se conservó el formato de la casa. La hoja mantiene margen lateral, objetivo táctil de 48 px y acceso por desplazamiento a «Entregar con saldo pendiente» y «Volver». |
| Revisión visual | PASS · Edge | El orquestador cotejó los tres estados y la hoja contra F′ tras las rondas de Gemini y Gemma. [P-01](../ux/11-galeria.md#pantallas) fue elegido por delegación. La fecha sigue junto a la hora y encima de la confirmación, sin huecos nuevos a tamaño normal. Conserva el subrayado de edición y el patrón de hoja. Los indicadores retienen su significado y la fecha usa la misma tipografía, formato y color de la familia. |
| Huecos y distancia | PASS | La hora y la persona quedan junto al estado; el pie fijo deja el contenido desplazable y la fecha al 200 % no abre huecos. |
| Alcance de los patrones | PASS | Excepciones locales para tarjeta, barra, saldo acentuado y botón principal; una sola hoja a la vez. |
| Símbolos | PASS | Los tres rótulos indican avance sin ofrecer navegación; el saldo se dice con palabras y monto. |
| Familia | PASS | Crema, serif, tinta y contorno de la casa; la fecha usa la misma tipografía, formato y color. |
| Lector de pantalla y Galaxy S21 | SKIP | La escucha de anuncios queda pendiente. El lote de APK debe recorrer en S21 con TalkBack la apertura de entrega, el cambio a cobro, el regreso con el borrador y el anuncio de requisitos y fallos. |
| Pruebas de regresión | PASS | Vitest, 607 pruebas en 56 archivos. TypeScript sin errores. Recorridos de detalle y comprobante en Edge a 360 × 800 y 320 × 560. |
| Conversión y venta en tienda | PASS · Edge | El recorrido anterior a #235 volvió a ejecutarse de principio a fin con un WebP sintético. Se verificaron el encabezado y los nombres de A-21, el rechazo de una fecha inválida, el anticipo persistido, la protección durante la escritura, el saneamiento al cambiar a recolección y la venta en tienda a 320 px. |

Las capturas actualizadas del detalle se conservaron en el lote privado `a01h-edge`. La corrección de la fecha se limita a la presentación web de la hoja P-01. El valor ISO conserva el mismo recorrido de validación y persistencia.
