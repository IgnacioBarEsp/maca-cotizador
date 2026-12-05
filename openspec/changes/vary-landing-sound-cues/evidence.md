# Evidencia de audio de la landing

4 de diciembre de 2026, revisión local de [#142](https://github.com/IgnacioBarEsp/maca-cotizador/issues/142).

- **PASS · Archivos.** 16 archivos nuevos en AAC mono a 48 kHz, 111 542 bytes en total. La duración indicada por FFprobe difiere como máximo 22 ms entre las variantes y sus referencias. En ramos, cortina y firmas, el mayor desvío RMS fue 0,2 dB y el mayor desvío medido por bandas amplias fue 1,7 dB (hasta 300 Hz, 300–2000 Hz y 2000–8000 Hz). El nuevo golpecito del mapa tiene menos pico que el pin previo con prácticamente el mismo RMS.
- **PASS · Navegador.** Chrome 158, `node qa-rendimiento-maca.mjs --sonido --medir despues` desde la landing con el servidor en 8090. Cero errores de consola. Con sonido desactivado se observaron cero descargas iniciales y cero disparos. El acordeón alternó folios, Ramos y Reseñas compartieron el mismo banco sin repetir consecutivamente y se reprodujeron las 5 cortinas y 4 firmas. El registro comprobó caja, listón, tres tomas del viaje, cierre, mapa, turnos, pago y políticas. En modo de movimiento reducido se verificaron señales puntuales en la guía y la firma final.
- **PASS · Rueda.** P95 del intervalo entre cuadros de 4,30 ms a 1× y 12,50 ms con CPU limitada a 4× en Chrome local. Dos cuadros superaron 32 ms a 1×. Cero inversiones de scroll en ambos perfiles.
- **PASS · OpenSpec y harness.** Validación estricta de 18 ítems y sincronización en modo de comprobación sin drift.
- **Pendiente · Escucha.** Afinidad con los originales y mezcla percibida por Ignacio. Las cifras describen los archivos y el recorrido automático.

## Integración de «The Quiet Bloom»

- **PASS · Diseño acotado.** La captura de Ignacio fijó la portada, navegación y catálogo vigentes. En Chrome, las dimensiones y posiciones de la portada, el conjunto de ramos y la navegación coinciden antes y después a 320, 360 y 1440 px, dentro de 2 px de tolerancia (5 px para la navegación). A 320 px la imagen del logo reduce su ancho para hacer sitio a tres áreas táctiles de 48 px. Conserva su caja de alineación vertical.
- **PASS · Audio.** Los tres iconos tienen 19 px de ancho. La diagonal aparece solo con música apagada. En una visita nueva los efectos se muestran activos y la pista se mantiene sin fuente ni reproducción. Se verificaron el fundido, la persistencia de volumen y silencio de efectos y la continuidad de la canción al navegar del catálogo a Reseñas.
- **PASS · Interacción.** El engrane abre los dos niveles y Escape devuelve el foco al control. Mover uno conserva el nivel y el estado del otro. Los pétalos se desmontan tras la primera apertura y no aparecen con movimiento reducido.

## Corrección del panel y los estados de música

- **Reproducción.** Sirviendo el HTML y JS locales con el `styles.css` de HEAD por medio de Chrome, el panel de volumen quedó en flujo y el encabezado creció de 131,86 a 260,31 px. Esta combinación reprodujo el patrón de la captura de Ignacio.
- **PASS · Posición.** Normalmente, a 320, 360 y 1920 px los rectángulos del encabezado, navegación, logo, título y catálogo permanecieron iguales al abrir Volumen. La prueba con CSS general anterior a 1440 px mantuvo el encabezado en 131,86 px. El panel fue fijo en los dos casos. A 1920 px el panel queda a la derecha del engrane, y a 360 px queda debajo, alineado a su lado derecho.
- **PASS · Icono y animaciones.** Diagonal ascendente visible en estado apagado y ausente al reproducir. Se comprobó el realce tras la entrada y después de una recarga, la animación activa de pétalos en la primera reproducción y su ausencia al pausar y volver a encender. Movimiento reducido conserva el realce estático y omite la caída.
- **Estilo de la casa.** El aviso sigue siendo la nota. El panel consta de título, dos rótulos, dos niveles y dos cantidades editables. Usa la serif, el papel y el dorado de la landing. Se examinó la categoría multimedia de [Lucide](https://lucide.dev/icons/categories) como referencia de legibilidad. La corchea es un trazado local.

## Luz de tarde

5 de diciembre de 2026. Ignacio aprobó la ronda 4 el 4 de diciembre y pidió que los rayos de la luna entren animados como los del sol.

- **PASS · Integración.** `node qa-luz-de-tarde.mjs` en Chrome sin ventana, sobre la landing servida en 8090. Cero errores de consola. Se verificaron:
  - los seis sonidos de transición y su silencio con Efectos apagado;
  - los cambios rápidos sin capas colgadas y la pausa a mitad de secuencia;
  - el error de audio y el movimiento reducido;
  - la hora local en 19:29, 19:30, 05:59 y 06:00, y la elección manual de noche;
  - el encabezado sin choques a 1920, 1440, 1280 y 960 px.
- **PASS · Sin regresión del audio.** `node qa-rendimiento-maca.mjs --sonido` repitió el recorrido de efectos con el puente activo: variantes sin repeticiones consecutivas, la guía completa y movimiento reducido. Cero errores de consola.
- **PASS · Contraste en Noche.** La auditoría privada de las 3 luces, 5 páginas y 4 anchos no dejó fallas de contraste en Catálogo, Reseñas ni Nosotras.
- **Prueba en frío.** PASA en Noche a 1920 px, en el ramo abierto y en el engrane a 360 px, con el evaluador local.
- **Pendiente.** La pregunta de Cómo pedir en Noche queda fuera de este cambio.

## Ajustes de la auditoría

5 de diciembre de 2026. Ignacio pidió aplicar las mejoras de la auditoría general de la landing. Este cambio aplica solo las que se resuelven con un valor (protocolo 08, paso 0). Las que cambian la forma de una pantalla quedan en un tablero privado de decisiones para que él elija.

- **PASS · Letra mínima.** A 320 px no queda ningún texto visible por debajo de 12 px en las 5 páginas, medido en Chrome. Antes había textos de 10,2 a 11,8 px: la barra inferior, el índice de pasos, «Paso 1 de 4», las notas de «Seis tiempos» y las etiquetas de Nosotras. La barra inferior sigue cabiendo a 320 px, con `scrollWidth` igual a `clientWidth`.
- **PASS · Ancho de lectura.** Con las políticas abiertas a 1280 px, el máximo baja de unos 97 a 76 caracteres por línea (`max-width: 37rem`).
- **PASS · Tipografía.** «Clientes felices» usa la serif de la casa con el tamaño del título de Redes (`chroma-display`).
- **PASS · Áreas táctiles.** Las flechas del mazo miden 48 × 48 y «Abrir ↗» de Redes mide 48 px de alto.
- **PASS · Color.** La burbuja de WhatsApp es verde en las 5 páginas. En Noche, las flores del encabezado bajan a 0,14 de opacidad. La barra del navegador sigue la luz: `#7998B5` en Día y Atardecer, `#13212E` en Noche.
- **PASS · Sin desborde ni errores** de 320 a 1280 px.
- **PASS · Sin regresión.** `qa-luz-de-tarde.mjs` y `qa-como-pedir.mjs` terminan sin errores.
- **WARN · `qa-nosotras-taller.mjs`.** Falla en `founders`: a 0,69 del recorrido, el panel activo es `taller-maca-titulo` en vez de `founder-stephanie`. No lo causa este cambio: falla igual con los ajustes apartados y con Luz de tarde desconectada. Queda para revisar la expectativa del recorrido.

## Revisión adversarial

5 de diciembre de 2026. Codex revisó el código y el diseño desde un contexto limpio y solo lectura: 0 Blockers, 2 Majors y 1 Minor. Triaje:

| # | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| 1 | Major (código) | Un CTA de WhatsApp de Cómo pedir tendría dos listeners y sonaría `liston` junto a la señal de la escena | **Refutado.** `app.js` enlaza `[data-whatsapp-cta]` en su `init()` síncrono. `landings.js` se ejecuta después y construye cada sublanding bajo demanda con `ensureViewBuilt()`; antes de eso, los contenedores `#view-*` de `index.html` están vacíos. El listener global solo cubre la portada, la burbuja y el ramo abierto, y cada CTA de sublanding tiene un único listener. |
| 2 | Major (diseño) | La portada y el catálogo tienen líneas de ayuda, píldoras y un botón dorado | **Fuera de alcance.** Este cambio no toca la portada ni el catálogo. Ignacio fijó la página original como referencia ([proposal](proposal.md#impact)). Las líneas de ayuda y el primer vistazo en celular quedan como sugerencias de la auditoría de la landing, para que él las elija. |
| 3 | Minor (diseño) | El panel del engrane a 360 px compite con el fondo | **Aceptado como está.** La prueba en frío del engrane a 360 px PASA y el panel tiene como máximo 12 elementos. |



La revisión de control se limitó al encabezado y los pétalos. Las señales del prototipo anterior se conservan como histórico. Ignacio pidió cambiar su X lateral por una diagonal, y fijó la página original como referencia. La revisión visual de cierre requiere señales actuales y la revisión independiente.

| Medida | Evidencia |
|---|---|
| Modelo de uso y alcance | Ignacio pidió apartar el volumen del encabezado, con un nivel por pista sin alterar la vitrina. Un cambio de valor o nombre no resuelve el flujo ni la distinción de estados. |
| Elementos y copy | Siete elementos en el panel: título, dos etiquetas, dos niveles y dos importes. Cero líneas de ayuda y adornos añadidos. |
| Patrones y tamaños | Serif, superficie de papel, cifras editables subrayadas y gesto dorado ya presentes en la landing. Se conservan hitboxes de 48 px. |
| Prueba en frío | A 360 px, PASA: el evaluador local identificó el ajuste de Música y Efectos. A 1920 px, FALLA respecto al criterio del panel: nombró primero la vitrina, aunque describió correctamente que la barra de Música sube y baja su volumen. Fue un modelo local con la captura, no una florista. FALLA aceptada por Ignacio: es el panel a la derecha que él eligió (decisión 4). |
| Primer vistazo | PASA según el evaluador local a 360 y 1920 px. El panel lateral no desplazó la jerarquía visual de la vitrina de escritorio. |
