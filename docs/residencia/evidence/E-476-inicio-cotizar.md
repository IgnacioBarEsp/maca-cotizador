# Inicio de Cotizar · #476

17 de diciembre de 2026 · [#476](https://github.com/IgnacioBarEsp/maca-cotizador/issues/476) · [F-01](../ux/10-flujos.md) · [P-91](../ux/11-galeria.md) · [Navegación](E-472-navegacion.md) · [Diferencias](../descartadas.md).

Ignacio eligió la pantalla de inicio del HTML v1.17. Se conservan las rutas de Hoy mientras el nuevo inicio se prueba en el marco de laboratorio. Reordenar las tarjetas de Hoy no da acceso directo a las recetas ni reúne búsqueda, seguimiento y resúmenes como en la referencia. No se instala una muestra en el taller.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-91. Cotizar del HTML v1.17, elegida antes del código. |
| Huecos | Fecha y estado junto al título. Dos accesos. Resumen en línea o lateral según ancho. Catálogo a continuación. El estado vacío ofrece un paso según los insumos disponibles. |
| Alcance | Cada control pide una sola acción. El favorito es independiente de abrir el ramo. La selección por flor limita el precio y el tamaño inicial. |
| Símbolo | Texto y signo para cada acceso. Flor ornamental sin voz. Favorito y búsqueda con nombre accesible. |
| Familia | Colores, tipografía y botones de v1.17. Día, noche, teclado, texto al doble, foco visible y objetivos de 48 px. |

Se capturó el inicio vacío del HTML en Edge antes de implementar, sin conexión externa, a 320, 360, 390, 768, 850, 851, 911, 912, 1024 y 1160 px, día y noche. Las 20 imágenes y mediciones quedan en privado. A 360 px, el contenido mide 320 px y los accesos miden 154 por 98 px. A 1024 px siguen visibles los enlaces de resumen. A 1160 px la columna de trabajo mide 749,20 px y el lateral mide 336 px. Los estados con datos deben usar ejemplos sintéticos y se evalúan aparte.

## Ensayo de interacción

[Composición](../../../product/app/src/ui/QuoteHomeScreen117.tsx), [estado](../../../product/app/src/ui/quoteHome117.ts), [recorrido](../../../product/app/scripts/test-quote-home-117.mjs) y [medidas](../../../product/app/scripts/quote-home-layout.mjs). Solo datos inventados y fuentes locales. Dos catálogos, uno sin ramos y otro con recetas distintas por tamaño. El segundo se usó también para 20 capturas de referencia y 20 de la hoja de flor en ambos temas.

- Desde cero, Por presupuesto, el guardado y los tres accesos del resumen enviaron una petición cada uno.
- Al combinar Lirio y la búsqueda de Aurora se anunció el precio del tamaño coincidente y la apertura pidió Grande.
- El catálogo vacío ofreció añadir insumos o armar un ramo y una búsqueda sin coincidencias permitió recuperar todos los ramos.
- El cambio de sesión limpió la búsqueda, los filtros y las acciones, y dejó visible únicamente el ramo del nuevo taller.

El ensayo solicita los destinos, sin modificar pedidos. Se validaron favorito independiente, opciones por botón y Mayús + F10, revisión de costos, búsqueda con tildes, Mixtos en un mismo tamaño, límite de filas del resumen y solicitud por identidad. Escape devuelve el foco al filtro. «Ver todos los ramos» dentro de la hoja elimina la selección de flor y conserva el texto externo como en el HTML. «Ver todos» en la lista vacía limpia ambos. El panel recibe los ramos autorizados. La lectura no concede permisos ni comprueba por sí sola la procedencia del catálogo.

## Incidencias corregidas

La primera ronda encontró una colisión de nombres entre archivos al resolver tipos en Windows. El componente se llama ahora QuoteHomeScreen117. La prueba del bloqueo detectó una ventana fuera del control de la aplicación. La hoja pasa por Modal y KeyboardRoom de [sheet](../../../product/app/src/ui/sheet.tsx). La primera ejecución en Edge encontró que el dibujo de los accesos desbordaba 17 px. La ilustración tiene un marco de recorte propio.

La revisión independiente señaló siete problemas importantes. Se corrigieron las entradas sin elementos activos, las columnas a 912 y 1160 px, el precio y la selección comunicados a tecnologías de asistencia, la marca de éxito en estados pendientes, el foco al cerrar la hoja, el contraste del foco en Desde cero y la búsqueda al ampliar. El segundo pase amplió la comprobación del texto al doble a escritorio. También se corrigieron la identidad de cada fila al cambiar de orden, la clave exacta de Mixtos y las aserciones de precio y tipo de acción. La excepción frente a las tres entradas con fotos de «Quoting first» se limita al inicio experimental.

La comparación adicional mostró que faltaban los arcos de las imágenes y que el resumen lateral no tenía las separaciones, el estado vacío ni el orden de símbolos de la referencia. Se comprobó el dibujo del arco en Edge. No se ha comprobado el remate nativo en un teléfono.

## Resultado comprobado

- PASS en Edge. 56 combinaciones de catálogo, ancho, tema y escala. 113 imágenes privadas. A escala doble se ensayaron 320, 360, 1024 y 1160 px. Red externa bloqueada, sin solicitudes inesperadas, avisos ni errores de página. Se verificaron Tab, Enter, Escape, Mayús + F10, activación de botones, foco, cambio de sesión y recuperación tras un filtro vacío. Las pruebas con roles y nombres accesibles no sustituyen al lector físico.
- A 360 px, el acceso mide 154 por 98 px y empieza a 180,11 px. La tarjeta mide 151 por 214 px y empieza a 539,83 px frente a 539,81 px en el HTML. A 1160 px la lista recupera tres columnas y el resumen lateral. Los dos separadores laterales se ajustaron tras la cuarta ejecución. Al comparar medidas finales no se superaron 2 px en la posición y tamaño de las tarjetas, accesos y galería en los diez anchos de día. El contenedor del título ocupa la fila disponible al apilar. El inicio del texto conserva la posición del HTML. Los importes sintéticos pueden diferir al usar otras reglas de taller. No se declara igualdad de píxeles.
- PASS de revisión independiente de código y diseño tras correcciones. Sin hallazgos de gravedad alta pendientes en el alcance. Tipos correctos, 2007 pruebas de aplicación y 63 de scripts. Exportación de laboratorio web y Android sin marcas de esta pantalla ni del ensayo. La salida de Android se comprobó como paquete JavaScript. APK y teléfono quedan fuera de esta prueba.
- Preparación 13/13. Constructor 62/62. Project OS conforme dos veces, OpenSpec estricto 45/45 antes del archivo, 115 enlaces locales válidos y cero señales de secretos en las adiciones. Doctor 14 PASS, 2 WARN por el árbol de trabajo y revisión de deuda en GitHub, 13 SKIP. El aviso de reconstrucción de la caché corresponde al aislamiento intencional. El de color forzado afecta únicamente al formato de consola. Git señala normalización de finales de línea.
- Reversión mediante PR para retirar la pantalla y el ensayo. El canal sin estos componentes mantiene el escritor anterior. El cambio de sesión y la cancelación de la selección se comprobaron sin escribir pedidos. No se activó producción.
