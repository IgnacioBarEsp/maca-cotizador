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
- **WARN · `qa-nosotras-taller.mjs`.** Falla en `founders`: a 0,69 del recorrido, el panel activo es `taller-maca-titulo` en vez de `founder-stephanie`. No lo causa este cambio: falla igual con los ajustes apartados y con Luz de tarde desconectada. Queda para revisar la expectativa del recorrido. **Resuelto en la ronda 3:** el QA se actualizó a las ventanas actuales de Nosotras y ahora pasa.

## Decisiones de Ignacio (ronda 2)

5 de diciembre de 2026. Ignacio eligió en el tablero privado de decisiones: D1 B (Cómo pedir oscuro en Noche, y en penumbra en Atardecer), D2 C (en celular, la foto antes de los botones, sin «Cómo pedir»), D3 A (Redes sigue igual), D4 C (sin líneas de ayuda en catálogo y vitrina, con textos más cortos en Reseñas), D5 C (en celular, el engrane deja solo el interruptor de Luz). D6, el precio en el ramo abierto, queda pendiente para MACA. También pidió corregir la luz del escaneo en las orillas y renombrar «Preguntas de políticas» a «Preguntas frecuentes».

- **PASS · D1, Cómo pedir sigue la luz.** Las bandas claras y el pie usan variables por luz en `luz-de-tarde.css`. El fondo del recorrido usa una tabla por luz en `landings.js` y se vuelve a pintar con fundido cuando cambia la luz. Con movimiento normal y reducido, a 360 y 1280 px, el medidor de contraste da 0 textos por debajo de 4,5:1 en Noche y Atardecer. Aparece una marca a 360 px con movimiento reducido: «Llegamos a tu puerta» y «Tarjeta.» quedan bajo la barra inferior, y la misma marca sale en Día. Es un artefacto de la medición, no un cambio de este ajuste. El botón dorado conserva su tinta azul (`#243A4E`).
- **PASS · D2, primer vistazo en celular.** A 360 y 768 px, la foto (y 262 y 283) queda antes de los botones (y 528 y 601), y el botón de la guía no se muestra. A 1280 px no cambia. Desborde 0.
- **PASS · D4, líneas de ayuda.** Se quitaron las líneas del catálogo y de la vitrina. La regla CSS que queda sin uso no se borra. Reseñas dice «Mensajes auténticos de quienes ya enviaron un d'tallito.» y el mazo dice «6 seleccionadas».
- **PASS · D5, engrane en celular.** A 360 px, las tres opciones de luz no se muestran (`display: none`). El interruptor mide 72 × 48 y su nombre accesible es «Luz actual: Día. Cambiar a Atardecer», y cambia al tocarlo. 0 errores de consola.
- **PASS · Luz del escaneo.** El resplandor y la estela eran rectángulos que terminaban de golpe en las orillas, y en Noche se notaba más. Ahora son elipses que adelgazan y se apagan hacia los lados. Capturas a 1280 px en Día, Atardecer y Noche.
- **PASS · Preguntas frecuentes.** El título de la sección de Cómo pedir dice «Preguntas frecuentes».
- **PASS · Sin regresión.** `qa-luz-de-tarde.mjs` y `qa-como-pedir.mjs` terminan con `errors: []`.
- **Prueba en frío (señal).** Portada a 360 px: PASA. El evaluador entendió que es para ver los ramos y pedir por WhatsApp. El primer vistazo marca FALLA porque el orden fue ramos → botón → burbuja, no título → ramos → botón. Según la regla del protocolo, solo cuenta como falla si la acción se ve antes de lo que importa. Aquí los ramos se ven antes que el botón. FALLA aceptada por Ignacio: es la alternativa C que él eligió (D2). Cómo pedir en Noche a 1280 px: PASA, y el primer vistazo también PASA. Evaluador local, no una florista.
- **PASS · Música y Redes.** Prueba en Edge con un iframe dentro de la primera tarjeta de Redes. Al enfocarlo, la ganancia de la música baja de 0,22 a 0 y el anuncio dice «Música en pausa mientras ves la publicación.». Al tocar la página con la tarjeta visible, sigue en 0. Al bajar hasta que la tarjeta sale, vuelve a 0,22. Al enfocar de nuevo y cambiar a Inicio, también vuelve a 0,22. Los únicos errores de consola son «Permissions policy violation: unload» de los iframes de Facebook e Instagram: son de terceros y ya existían.
- **PASS · Cambio rápido de luz.** En Cómo pedir, con Día → Atardecer → Noche en 1 s, el fundido sigue activo a los 2 s y se limpia al terminar. Antes, el primer temporizador lo cortaba (hallazgo 2 de Codex).
- **Capturas** en el tablero privado `docs/residencia/private/diseno/auditoria-decisiones/img/r2/`, sin versionar.

### Auditoría del paso 5 (ronda 2)

| Medida | Evidencia |
|---|---|
| ¿Se arregla con el dato? | Sí en el escaneo, en «Preguntas frecuentes», en el texto de Reseñas y en el mazo: son valores y nombres. D1, D2 y D5 cambian la forma de una pantalla, así que pasaron por el tablero y Ignacio eligió antes del código. |
| Modelo de la florista | Quien entra por el celular busca primero los ramos y luego cómo pedir (auditoría de la landing). Por eso la foto va antes de los botones. De noche, una página clara en medio de la luz oscura se siente como un error (comentario de Ignacio). |
| Elementos | Portada a 360 px: título, frase, foto y dos botones, más el encabezado y la barra inferior. Engrane a 360 px: 7 elementos (título, Música, Efectos, dos niveles, Luz y su interruptor). Ninguno pasa de 12. |
| Líneas de ayuda | Se quitaron dos y no se agregó ninguna. |
| Patrones y tamaños | Las bandas nocturnas usan los tonos de Noche de Catálogo y Reseñas. El interruptor de Luz es el mismo del encabezado. El botón dorado sigue siendo el único gesto dorado de cada pantalla. |
| Prueba en frío | Portada a 360 px: PASA. Cómo pedir en Noche a 1280 px: PASA. |
| Primer vistazo | Cómo pedir en Noche: PASA. Portada a 360 px: la herramienta marca FALLA (ramos → botón → burbuja). Por la regla del protocolo no es falla, porque la acción no se ve antes de lo que importa. FALLA aceptada por Ignacio: es la alternativa C que él eligió (D2). |

### Revisión adversarial (ronda 2)

Codex revisó el diff, la spec y las capturas, desde un contexto limpio y en solo lectura: 0 Blockers, 2 Majors y 1 Question.

| # | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| 1 | Major → Minor (código y diseño) | En celular, `display: contents` muestra la foto antes de los botones, pero el lector de pantalla y el teclado siguen el DOM: botones y luego fotos. | **Reclasificado.** El orden del DOM es el orden de importancia: el lector llega primero a la acción, y el sentido no depende del orden (WCAG 1.3.2). El desfase solo afecta a quien usa teclado con la pantalla a menos de 960 px, con el foco visible. Mover los botones en el DOM cambiaría la composición de escritorio que Ignacio aprobó. El comentario del CSS ya dice que el DOM no cambia, así que la afirmación de que dice lo contrario se refuta. |
| 2 | Major (código) | Dos cambios de luz seguidos: el temporizador del primero cortaba el fundido del segundo. | **Corregido.** Un solo temporizador (`cpAtmoFadeTimer`) que se cancela antes de crear otro. Verificado en Edge. |
| 3 | Question (diseño) | Faltaba la tabla del paso 5, y 2.2 y 2.3 siguen abiertas. | **Atendido.** La tabla está arriba. Las capturas quedan fuera del repositorio, como las de las pruebas de QA (`landing/capturas/` también está ignorada). 2.2 (el oído de Ignacio) y 2.3 siguen abiertas a propósito, antes de archivar. |

## Decisiones de Ignacio (ronda 3)

5 de diciembre de 2026.

- **PASS · Escucha (tarea 2.2).** Ignacio aprobó los sonidos, las seis transiciones de luz y la música: «pasa todo lo relacionado al sonido».
- **Descripciones del catálogo: A.** En Edge, a 360 px se cortaban las 22 descripciones y a 1280 px se cortaban 21. Ahora la tarjeta muestra el nombre y el estilo («Ramo redondo», «Bouquet abierto», «Ramo con base»), y la descripción completa queda en el detalle y en el texto alternativo de la foto. Medido en el navegador: 0 de 22 cortadas.
- **Revelado de Nosotras: corregir.** Gemini notó que el área alrededor del retrato se veía vacía al entrar. Ahora el texto de las cinco notas se ve desde el primer encuadre (opacidad 1 en las cinco a 1280 y a 360 px), y solo las flechas se dibujan con el scroll, con su lápiz.
- **Velocidad de las transiciones:** se queda como está.
- **Redes:** se queda como está, sin fachada.
- **D6, precio:** se decide cuando se acuerde con MACA.
- **Luces de Día y Atardecer en toda la página:** son observaciones nuevas de Ignacio. Van en su propio issue, con ronda de diseño.
- **PASS · QA.** `node qa-luz-de-tarde.mjs` termina con `errors: []`. `qa-nosotras-taller.mjs` fallaba antes de este cambio, también con el CSS anterior, porque seguía la estructura de cuando «El taller» vivía en la portada y las paradas eran otras. Se actualizó a las ventanas actuales de Nosotras: Stephanie en 0.30–0.57, la parada en 0.50 y el taller dentro de Nosotras. Ahora pasa en 1440, 1280 y 390 px y con movimiento reducido, sin errores.
- **Prueba en frío (señal, Gemma 4 12B local, no una florista).**
  - Catálogo a 360 px: PASA. Entendió que es para elegir un ramo, y que al tocarlo se abre el detalle. El primer vistazo marca FALLA porque la burbuja verde de WhatsApp se ve primero, antes que las fotos. La burbuja ya estaba antes y no cambió aquí. FALLA aceptada por Ignacio: es la burbuja verde que aprobó en los ajustes de la auditoría (4.1).
  - Nosotras a 360 px, entrada de Daniela: PASA, y el primer vistazo también PASA (retrato → datos).
- **Observación previa.** En Nosotras a 360 px, la foto tapaba «Cofundadora de MACA», también con el CSS anterior. Se corrigió tras la revisión de Codex (ver abajo). La burbuja de WhatsApp todavía roza el final de «Su sueño». Es la burbuja que Ignacio aprobó en 4.1, y queda anotado para él.

### Auditoría del paso 5 (ronda 3)

| Medida | Evidencia |
|---|---|
| ¿Se arregla con el dato? | No en las tarjetas: reescribir 22 textos de MACA requería su validación. Ignacio eligió mostrar el estilo, que ya era un dato existente (A). En Nosotras sí: se quitó una regla de opacidad. |
| Modelo de la visitante | Quien recorre el catálogo reconoce el ramo por la foto y abre el detalle para leer las flores. Quien entra a Nosotras espera ver de inmediato quién es cada florista (comentario de Gemini). |
| Elementos | Tarjeta: foto, nombre, estilo y, si aplica, «También en versión jumbo»; antes eran foto, nombre y descripción. Nosotras no agrega elementos. |
| Líneas de ayuda | Cero agregadas. |
| Patrones y tamaños | El estilo usa la misma clase y el mismo tamaño que la descripción anterior (`.bouquet-desc`). En Nosotras no cambian las letras. En celular, el retrato se ajusta a su fila con su propia proporción, así que en pantallas bajas se ve más chico en lugar de tapar el nombre. |
| Prueba en frío | Catálogo: PASA. Nosotras: PASA, antes y después de ajustar el retrato a 360 px. |
| Primer vistazo | Nosotras: PASA. Catálogo: FALLA por la burbuja de WhatsApp. FALLA aceptada por Ignacio: es la burbuja que aprobó en 4.1. |

### Revisión adversarial (ronda 3)

Codex revisó el diff, la spec y las capturas a 360 px, desde un contexto limpio y en solo lectura: 0 Blockers, 2 Majors, 1 Minor y 1 Question.

| # | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| 1 | Major (diseño) | A 360 px, el retrato tapa parte de «Cofundadora de MACA». | **Corregido.** Ya pasaba con el CSS anterior. La foto de Daniela, más su frase, medía 308 px y su fila solo 259, así que se desbordaba hacia el nombre y hacia las notas. En celular, el retrato ahora se ajusta a su fila y la foto se reduce con su misma proporción (1.000 y 1.029, medidas). Medido en Edge a 360×800, 360×740, 375×700, 390×844, 412×915 y 320×680: el retrato no se encima en ninguna. Daniela a 360×800 pasa de 264 a 216 px. Prueba en frío otra vez: PASA. |
| 2 | Major (código) | El QA no comprueba que las cinco notas se vean desde el primer encuadre. | **Corregido.** `qa-nosotras-taller.mjs` ahora revisa cada posición del recorrido, empezando en 0. Comprueba que el retrato activo tenga sus 10 textos (título y texto de cinco notas), con opacidad efectiva mayor a 0.99 hasta el panel, visibles y con altura. También comprueba que el retrato no tape el subtítulo. Ahora corre a 1440, 1280, 390 y 360 px, y pasa en las cuatro y con movimiento reducido, con `errors: []`. Con el CSS anterior, la nueva aserción del subtítulo habría fallado en 0 a 360 px: se medían 18 px de encime. |
| 3 | Minor (código) | El QA repite las fracciones de `FOUNDER_WINDOWS` en lugar de leerlas. | **Aceptado como está.** `landings.js` no expone esas constantes, y exponerlas solo para la prueba agregaría API. El comentario del QA nombra su origen. Si cambian las ventanas, el QA falla y lo avisa. |
| 4 | Question (diseño) | ¿Repetir el estilo en las tarjetas cumple A? | **Sí.** A es «nombre y estilo», y el estilo es un dato propio de cada ramo. Que dos ramos compartan estilo es información real, no relleno. |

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

## Cierre

5 de diciembre de 2026.

- **PASS · Rollback ensayado.** En un worktree temporal sobre `595f79e`, se aplicó el diff inverso contra `main` (`6d67ef0`). `git diff --quiet 6d67ef0` terminó en 0, así que el árbol revertido es idéntico a `main`. El worktree se borró después. El cambio no toca datos, Worker ni la app: revertir el PR deja la landing como estaba.
- **PASS · Enlaces relativos.** Un comprobador de solo lectura revisó los 10 archivos Markdown tocados: 52 enlaces relativos y 0 rotos.
- **PASS · Encontrable en dos saltos.** `README.md` enlaza `landing/README.md`, con el proceso 3D predeterminado, en un salto. `README.md` → `docs/residencia/README.md` → la guía 04, que registra este hito y enlaza esta evidencia.
- **PASS · Neutralidad.** Ningún archivo versionado del cambio está bajo `private/`. Las capturas, las pruebas en frío y las revisiones quedan en carpetas ignoradas. La landing solo usa el material público de MACA que ya estaba en ella.
- **PASS · Accesibilidad y teclado.** Escape devuelve el foco al engrane. Las áreas táctiles miden 48 px. Noche no tiene fallas de contraste. `qa-nosotras-taller.mjs` recorre las pestañas con teclado, el ajuste asistido y el movimiento reducido. `qa-luz-de-tarde.mjs` cubre el movimiento reducido de las luces.
- **PASS · Carga, error y silencio.** Con el sonido apagado no se descarga ningún audio. Con Efectos apagado, las transiciones de luz no suenan. El error de audio no deja capas colgadas, y los cambios rápidos tampoco. Todo está arriba, en «Navegador» e «Integración».
- **PASS · Deriva registrada.** Las decisiones de Ignacio de las rondas 2 y 3 están arriba. Lo que quedó fuera de este cambio está en otros lugares: las luces de Día y Atardecer van en #195, y D6 espera a MACA.
