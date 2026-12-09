# Evidencia de las luces en toda la landing

Revisión local de [#195](https://github.com/IgnacioBarEsp/maca-cotizador/issues/195). Se llena mientras avanzan las tareas; nada de lo que falta cuenta como PASS.

## Diseño elegido

Ignacio eligió en siete rondas, el 5 y el 6 de diciembre de 2026. La última elección, en el chat del 6 de diciembre, fue «Boton Zzz que solo aparece cuando estas en el modo noche». El prototipo, las capturas, las críticas de Codex y las pruebas en frío están en la carpeta privada de #195, que no se versiona.

## Desvío registrado

La spec de #142 dice que la luz manual se conserva al recargar, pero `luz-de-tarde.js` solo leía `?ambiente=`. Este cambio la guarda.

## Grupos 1 y 2: estado, hora y viaje del cielo (6 dic 2026)

Codex hizo dos pasadas. La primera era un esbozo que no portaba el motor elegido y se rechazó. En la segunda, Claude corrigió tres defectos: dos comentarios que se tragaban una llave, los acentos de los comentarios y `target` sin actualizar. También reescribió `luz-cielo.css`: tenía una regla sin selector, una `@media` sin cerrar, selectores muertos y piezas de otros grupos.

- **PASS · Sintaxis.** `node --check` de `luz-cielo.js`, `luz-de-tarde.js` y `qa-luz-de-tarde.mjs`.
- **PASS · QA de luces.** `node qa-luz-de-tarde.mjs` sobre 8090 en Chrome sin ventana, con `exceptions: []`. La QA se ajustó al diseño:
  - el viaje del cielo cuenta como capa de transición;
  - una visita nueva borra la luz guardada;
  - las horas de prueba son las del sol del 5 de diciembre: 03:00 Noche con Madrugada, 07:30 y 12:00 Día, 17:00 Atardecer, 18:45 y 23:59 Noche;
  - la primera música usa una hora de Atardecer calculada para el día en que corre.
- **PASS · Hora solar.** Sale el sol a las 07:10 y se pone a las 18:09 (430 y 1089 minutos), igual que NOAA.
- **PASS · Viaje de Día a Noche.** La luz visible pasa a Atardecer a los 2,33 s, en 1600 ms, y a Noche a los 3,34 s, en 300 ms. Al llegar, el arco es `#24384A`, los canales de la luna están en 1 y las sombras de noche en 1 y 0,9.
- **PASS · Madrugada a Atardecer.** El astro regresa: termina al centro (0,5 del ancho), con el canal de tarde y sin fase.
- **PASS · Interrupciones.** Cinco casos en el panel terminan en la luz elegida, con un solo radio marcado, sin animaciones ni temporizadores y sin errores en la consola:
  - Día → Noche y luego Atardecer;
  - Atardecer → Noche → Madrugada → Noche;
  - Noche → Madrugada y luego Día;
  - Día → Noche e ir a Cómo pedir;
  - la vuelta al inicio.
- **PASS · Persistencia.** Al elegir Madrugada se guarda `noche` / `madrugada`.
- **Pendiente:**
  - la captura del primer cuadro (1.3);
  - la pestaña oculta y el modo ligero (2.3);
  - el contraste cuadro por cuadro (5.2).
- **Nota:** en reposo, el arco de Madrugada todavía usa el azul de Noche. Su color propio llega con la paleta de Madrugada (grupos 3 y 4).

## Ronda 8: revisión en vivo de Ignacio (6 dic 2026)

Ignacio revisó la landing local en 127.0.0.1:8090 y pidió cambios de alcance, que este cambio adopta como normas:

- Cada luz pinta el fondo de todas las sublandings, como Madrugada.
- El estilo de la píldora de Día (transparente, con borde fino y sombra suave) pasa a todos los botones y tarjetas de todas las páginas, si se leen. Excepciones: la acción principal, la opción elegida, el dock del celular y las polaroids.
- La tinta de cada sección sigue a la luz: en Día y en Atardecer no queda texto blanco, amarillo ni gris azulado.
- Se quitó el aviso de versión jumbo de las tarjetas del catálogo.
- Noche → Día ya no pasa por la madrugada. La luna de Noche queda en espejo del sol de Día.

Codex hizo las rondas 8, 8b, 8c, 8d y 8e. Sus informes y tareas están en la carpeta privada de diseño. Claude verificó cada ronda en Chrome sin ventana y corrigió:
- los botones de sonido, que solo perdían el aro;
- la luna;
- el gancho del guiño de Madrugada (el cielo se arma después de la casa);
- la sombra de Atardecer, más suave y cálida;
- los enlaces de WhatsApp de texto, que el relleno de la acción principal volvía invisibles;
- el contorno del número de paso de Cómo pedir;
- los colores de Día, que solo existían con un parámetro del prototipo.

- **PASS · Contraste en todas las secciones.** Medido a 1280 × 800, en las cinco páginas, de 0,85 en 0,85 pantallas y en las cuatro luces: 2983 textos contra su fondo real, con el texto oculto.
  - Se pasó de 72 grupos que fallaban a 0 fallas reales.
  - Lo que queda son falsos positivos conocidos: textos que salen por arriba bajo la barra de avance, la franja de frases en movimiento, el número de contorno, el texto SVG (la medición lee `color`, pero la tinta está en `fill`) y el hueco de carga de Facebook tapado por su marco.
- **PASS · Luna.** En Noche, el astro reposa en (1408, 224) a 1280 × 800, en espejo del sol de Día, que está en (−128, 224).
  - De Noche a Día sale hacia arriba y a la derecha sin asomarse.
  - Noche ↔ Madrugada se asoma y regresa sin saltos.
  - De Madrugada a Día se esconde desde su lugar.
  - El guiño de Madrugada sale una vez.
- **PASS · Formato.** Codex solo cambió espacios: el código sin espacios es igual, salvo una coma final equivalente. Quedan 3 líneas largas, todas cadenas o trazos SVG.
- **Pendiente:**
  - el punto 9 (un paisaje por luz) y el punto 10 (arrastrar para cambiar de luz): prototipos de Antigravity y críticas de Codex, en espera de que Ignacio elija;
  - actualizar las specs con las normas nuevas antes de archivar.

### Pistas de música para elegir (Ignacio, 6 dic 2026)

Ignacio pidió sumar dos pistas, «The Florist’s Quiet Hour» y «Afternoon Bloom», como alternativas que cualquier visitante
cambie desde los ajustes.

- `landing/assets/sonidos/`: las dos pistas, con el render de «The Quiet Bloom» (cola recortada bajo −50 dB, cruce de
  1,46 s para el bucle, −23 LUFS medidos, AAC de 96 kbps, 174,3 s, unos 2,1 MB cada una).
- `landing/luz-de-tarde.js` y `landing/luz-de-tarde.css`: la fila «Pista» bajo el volumen de Música, con el patrón de la
  fila «Luz» (radio con punto y subrayado). La elección se guarda en el navegador; con la música sonando, se funde a la
  nueva pista.
- **PASS** QA con clics reales en Chrome headless, a 1280 × 800 y a 390 × 844: enciende con la pista elegida, cambia de
  pista sonando (la ganancia baja a cero y vuelve), recuerda la elección al recargar, elegir con la música apagada no la
  enciende, y 0 errores de consola.

### Zzz, Nosotras y la tinta del espectro (Ignacio, 6 dic 2026)

Ignacio pidió cuatro cosas: que la tinta del laboratorio no cambie de golpe, que el botón Zzz no aparezca de golpe al
pasar a Noche, que Nosotras siga a cada luz (sin pétalos de siempre ni la foto del mostrador) y que Nosotras tenga su
entrada como Cómo pedir.

- **Laboratorio del espectro (privado):** la tinta pasa de oscura a clara mezclada en Oklab según la luminancia del
  fondo (ventana de ±0,25), con un halo de lectura que crece a media mudanza; el cambio dura unos 800 ms en vez de saltar.
  Se compara con el botón «Tinta continua». Aún no se porta a `landing/luz-cielo.js`: espera la elección A, B o C.
- `landing/luz-de-tarde.js` y `landing/luz-de-tarde.css`: el Zzz entra con fundido (900 ms, tras 450 ms) cuando la luz ya
  es Noche, y sale con fundido de 420 ms. La primera vez de la sesión parpadea dos veces el aro dorado del aviso de la
  música. Con movimiento reducido aparece y se va sin animación.
- `landing/landings.js` y `landing/landings.css`: Nosotras deja los tonos y pétalos fijos y toma el cielo de cada luz;
  sale la foto del mostrador detrás de «Flor favorita». Al entrar, el título, el nombre, la foto y las notas aparecen
  escalonados en 1,3 s, como la entrada de Cómo pedir; con movimiento reducido no hay entrada.
- **PASS** sondas en Chrome headless: el Zzz está oculto en Atardecer; en Noche sube de 0 a 1 en unos 0,6 s y el aro
  parpadea dos veces; al volver a Día se apaga y queda oculto a los 480 ms. Nosotras, entrando por la cortina: título
  hacia 1,1 s, retrato hacia 1,3–1,7 s y notas hacia 2 s. 0 errores de consola.
- **PASS** capturas a 1280 × 800 y a 390 × 844 en las cuatro luces: el fondo de Nosotras es el de cada luz, sin pétalos ni
  foto del mostrador, también en el primer cuadro.
- **SKIP** prueba en frío de Nosotras: el cambio quita adornos y suma la entrada de la casa; no cambia la tarea de la
  pantalla.

### El hueco del Zzz (Ignacio, 6 dic 2026)

Ignacio aprobó el fundido del Zzz, pero los botones vecinos brincaban al aparecer y al irse. Pidió que se abran para
darle espacio y que se vuelvan a juntar con la misma animación en reversa.

- `landing/luz-de-tarde.js` y `landing/luz-de-tarde.css`: el margen del Zzz se desliza de «debajo» de la música a su
  lugar (480 ms) y después entra el Zzz. Al irse, primero se apaga con fundido (420 ms, por WAAPI: la transición de CSS no
  arrancaba al quitar la animación de entrada) y luego el hueco se cierra igual. Mientras se desliza no recibe clics. Al
  cargar ya en Noche no hay deslizamiento; con movimiento reducido, ninguno.
- **PASS** sonda cuadro a cuadro en Chrome headless (`requestAnimationFrame`), de Atardecer a Noche y de Noche a Día:
  - a 1280 × 800 el mayor paso por cuadro fue de 3,7 px (antes, 16 a 32 px en un cuadro). El engrane, la música y la
    navegación se mueven entre 0 y unos 400 ms;
  - a 390 × 844, 6,7 px;
  - el Zzz sube de 0 a 1 tras abrirse el hueco y baja de 1 a 0 en unos 360 ms antes de que se cierre;
  - 0 errores de consola.
- **Entrada en espejo de la salida.** Ignacio, 6 dic: la salida de Noche a Día se veía limpia; la entrada de Atardecer a
  Noche, brusca. Ahora el hueco se abre 160 ms después del cambio de luz, en 560 ms con inicio y final suaves
  (`cubic-bezier(.65, 0, .35, 1)`). Ya abierto, el Zzz aparece con el mismo fundido de 420 ms de la salida. El aro dorado
  espera a que el Zzz esté visible.
  - **PASS** sonda: el mayor paso por cuadro de la entrada bajó de 3,7 a 1,8 px a 1280 y de 6,7 a 1,9 px a 390, igual
    que la salida (1,3 y 1,9 px); 0 errores.

### Tinta suave, dos pistas más y detalles de Atardecer (Ignacio, 6 dic 2026)

- **Tinta continua en la landing.** Codex la portó del laboratorio. Revisé su primera versión y tenía dos fallas que
  corregí:
  - una transición sobre `body[data-atmosphere] *` pisaba las transiciones propias de los elementos;
  - un halo puesto como animación en todos los elementos reemplazaba las animaciones de la página (estrellas, pétalos,
    Zzz) y se quedaba puesto.

  Ahora `landing/luz-cielo.css` lleva:
  - la transición de `color` con especificidad cero (`:where`), para que cualquier transición propia gane;
  - el halo en una variable registrada (`--ink-halo-a`) que anima una sola animación en `<html>`.

  `landing/luz-cielo.js` pone y quita `data-ink-shift` solo cuando la tinta cruza entre oscura y clara.
  - **PASS** sonda a 1280: el `h1` pasa de #2E4A63 a #F8F3E8 en unos 710 ms, con halo del tono contrario a la mitad; de
    Noche a Día, igual en sentido inverso; 0 errores.
  - **WARN** durante el cruce corren unas 800 a 1000 transiciones de color a la vez; falta medir el costo en el S21.
- **Dos pistas más:** «Sunlight on Petals» y «Petals on Glass», con el mismo render (−23,0 LUFS, AAC de 96 kbps).
  - **PASS** QA con clics: suenan, se funden al cambiar y se recuerdan al recargar; 0 errores.
- **Atardecer como Día:**
  - los botones de sonido y música encendidos llevan el círculo relleno con la acción de la luz y el icono claro
    (`audio-controls.css`);
  - las píldoras de filtros sin elegir y `.btn-secondary` quedan transparentes, como en Día (`landings.css` y
    `luz-de-tarde.css`).
  - **PASS** colores medidos: círculo `oklab(0.497 0.067 0.014)` con icono #FFF8F2; píldora con fondo transparente y
    tinta #253E54.

## Cortinas por luz, legibilidad sin rellenos y la voz de Afternoon Bloom (6 dic)

- Antigravity (Gemini) llevó la cortina entre sublandings al color de cada luz: A por defecto y B con `?cortina=b` (motivo
  por luz). También quitó los rellenos de `.founder-note`, `#view-resenas`, `.portal-pill` y `.deck-meta-row`, con
  legibilidad solo por tinta. Su medición con `contraste-full.mjs` da 0 fallas en las 4 luces a 390 y 1280, salvo un
  borde de carrusel en Madrugada 390 (2,17:1, sin píldora nueva por regla). Informe privado en
  `cortinas-legibilidad/informe.md`.
- Ignacio eligió la cortina B (6 dic). Se retiró la A y el parámetro `?cortina`; `landings.js?v=20261207b`. Sonda a
  390 a mitad de la cortina: pétalos en Día, 10 hojas en Atardecer, 16 estrellas en Noche, 14 estrellas y 2 brumas en
  Madrugada; 0 excepciones.
- Revisión local: `node --check` PASS en `landings.js`, `luz-de-tarde.js`, `luz-cielo.js` y `app.js`; sonda en Día y
  Atardecer sin excepciones. Pendientes: cold-open SKIP; S21 SKIP.
- La versión cantada de «Afternoon Bloom» se separó con Demucs `htdemucs_ft` en CPU (unos 70 min). Instrumental y voz
  quedaron como bucles con cortes y ganancia idénticos (174,199 s, −23 LUFS). Whisper no reconoce palabras en el
  instrumental. La letra con tiempos sale de la energía de la voz y de Whisper large-v3-turbo por frase. Ignacio la confirmó de oído y
  con Gemini. El cambio del instrumental de la landing espera el oído de Ignacio (WARN).

## Dos botones en el inicio y una brisa suave en Día (6 dic)

- Por decisión de Ignacio, el inicio queda con «Pide tu ramo por WhatsApp» y «Ver ramos». Se quitó «Guía, políticas y
  reseñas»; «Cómo pedir» sigue en la navegación y en la barra inferior. También se quitó la regla muerta que lo ocultaba
  bajo 960 px (`styles.css?v=20261207b`).
- La brisa de los pétalos de Día empujaba de 16 a 32 vw cada 20 s y, al terminar, los regresaba de golpe. Ahora es un
  vaivén de 3 a 6 vw que vuelve suave en unos 8 s (`luz-de-tarde.js?v=20261207b`). Sonda a 1280: desplazamiento máximo
  de 38 px y saltos de 1 px o menos entre cuadros; 0 excepciones.
- Cold-open SKIP: son cambios que pidió Ignacio sobre pantallas ya aprobadas, sin alternativas.

## Hover de la navegación (6 dic)

- El hover de las píldoras de la navegación ponía un relleno crema y un contorno; en Noche dejaba la letra blanca sobre
  crema, ilegible. Ahora es un destello suave del color de acción de la luz (9 % de relleno y halo de 16 px al 26 %),
  con transición de 240 a 320 ms (`landings.css?v=20261207b`). Captura en las 4 luces: la letra sigue legible.
  `detalles-r8/hover-4-luces.jpg` (privado).
- Alternativas para que Ignacio elija (sin código todavía), en `detalles-r8/`:
  - fondo de los ramos y del arco del inicio: A transparente, B al 38 %;
  - caja de la foto de las dueñas: A sin caja, B foto sin arco que llena su lado.
- Ignacio eligió la opción A en las dos (6 dic): los marcos de los ramos y el arco del inicio quedan transparentes en
  las 4 luces (Atardecer incluido) y la caja de la foto de las dueñas no lleva borde ni sombra
  (`luz-de-tarde.css?v=20261207b`). `contraste-full.mjs` a 390 en las 4 luces y 5 vistas, con 3605 cajas: la única falla
  nueva cerca de los ramos (`bouquet-desc`, 3,51:1 en Atardecer) es un falso positivo, porque queda detrás del botón
  flotante de WhatsApp.
- Reproductor y letras (prototipo de Antigravity, puerto 8106): Ignacio eligió el panel C («Pétalos») y las letras L3
  («Coro»). Se pidió que las frases entren y salgan con un fundido y que sigan deslizándose hasta desaparecer.

## Todo cambia suave entre luces (Codex, 6 dic)

- Codex extendió la transición de la tinta a fondos, bordes, rellenos, trazos, contornos, sombras, opacidad y filtros,
  solo mientras existe `html[data-ink-shift]`: 800 ms con `cubic-bezier(.37, 0, .63, 1)`. También alargó las
  transiciones propias de botones, navegación, dock, filtros, WhatsApp y sonido. El logo cruza su color y el orbe usa
  `@property`.
- Sonda `landing/qa-transicion-luces.mjs` en 5 vistas, 5 cambios de luz y 390 y 1280: antes, 71/86 saltos en el inicio de
  Día a Atardecer; después, 0 en todas las celdas.
- Rendimiento a 390 con CPU 4× (Día → Atardecer): p95 de cuadro 33,3 ms, 4 intervalos de más de 20 ms y 165 ms de
  recálculo de estilo en total. Sin referencia previa: WARN, por medir en el S21.
- Revisión local: `node --check` PASS en `luz-cielo.js`, `luz-de-tarde.js`, `landings.js`, `app.js` y la sonda. Sondas
  de Atardecer y de la cortina sin excepciones; la cortina B sigue igual en las 4 luces. Versiones en `20261207c`.
  Informe privado en `codex-transicion-total-out.md`.

## Avisos del 3D y Lyla sin jumbo (6 dic)

- «Arrastra para girar» y «Cargando vista 3D…» ya no llevan píldora blanca. Tienen el estilo de los demás botones de la
  luz: fondo transparente, línea fina y tinta de la luz, con la transición de la luz (`luz-de-tarde.css?v=20261207d`).
  Captura en las 4 luces: se leen bien.
- Lyla ya no muestra «También en versión jumbo» ni en la vitrina 3D ni en el detalle del ramo: `tieneJumbo` vale
  `false` en `ramos.json` y en la lista de respaldo de `app.js`. Se corrigió el dato, sin tocar el diseño. `ramos.json`
  se pide con `?v=20261207d` y `app.js?v=20261207d`. Sonda: el aviso queda oculto en los dos lugares y no hay
  excepciones.
- Instrumental: Ignacio oyó artefactos en los primeros 15 s del de Demucs. Se separó también con BS-Roformer Viperx 1297
  y con MDX-Net Inst HQ 4 (`audio-separator`, el motor de Ultimate Vocal Remover, en CPU), con los mismos cortes y −23
  LUFS. En `reproductor/material/comparar-inicio/` quedan los recortes de 20 s para que él elija de oído. La medición
  objetiva no separa a los tres: misma energía en 1 a 4 kHz durante los primeros 15 s. Se agregó
  `afternoon-bloom-cantada.m4a`: el easter egg cruza del instrumental a la mezcla cantada original.
- Letras: Ignacio aprobó el fundido y el movimiento continuo de L3. La siguiente ronda de Antigravity cubre de qué lados
  salen las letras y cuánto las tapa el contenido, la fuente (la de la casa o una única) y los destellos ocasionales.
- Las ramas viejas de Cómo pedir (`.motivo-vines`) quedan apagadas de momento: chocaban con las ramas de los costados de
  Atardecer. La regla que las mostraba quedó comentada y el código no se borró (`landings.css?v=20261207e`). Sonda en
  Atardecer a 1280: `visibility: hidden` y `opacity: 0`, las ramas de los costados siguen visibles, 0 excepciones.
- Ignacio eligió de oído el instrumental de MDX-Net Inst HQ 4 (6 dic). `landing/assets/sonidos/afternoon-bloom.m4a` ahora
  es ese instrumental, separado de la versión cantada: 174,199 s, −23 LUFS, AAC de 96 kbps. La voz y la mezcla cantada
  tienen los mismos cortes y ganancia (−8,04 dB) en `reproductor/material/`, para el easter egg. Las pistas se piden con
  `?v=20261207` para no servir la vieja desde caché (`luz-de-tarde.js?v=20261207e`). Chrome la decodifica con 174,199 s;
  la sonda del panel de música no da errores.

## Letras de Madrugada, ronda 3: elección de Ignacio (6 dic)

- Antigravity probó 3 ubicaciones, 2 fuentes y 3 destellos sobre una maqueta de la landing (`reproductor/letras.html`).
  Oclusión medida de la frase legible (390 portada / 1280 portada / 390 catálogo / 1280 catálogo): A 94,4 / 13,0 / 94,4 /
  50,9 %; B 15,7 / 22,2 / 0 / 63,0 %; C 0 / 0 / 0 / 13,0 %.
- Ignacio eligió **C · Busca-huecos** guionado por sección, la fuente **especial** (Cormorant Garamond 400, OFL,
  subconjunto de 38 glifos, 8.608 bytes, carga diferida) y el destello **C · Halo + estrella**. Sus palabras: «buscar
  huecos puede mejorar». Coincide con la crítica externa (gemma-4-12b).
- Lo que se ve que puede mejorar en las capturas: la frase pequeña se corta en la orilla izquierda a 1280 y queda pegada
  al título «Nuestros ramos»; el eco grande pasa por encima de los filtros; el buscador solo alterna entre los dos
  primeros huecos. Se corrige al pasarlo a la landing.
- Prueba en frío a 360 × 800: PASA en A, B y C. Primer vistazo: FALLA (aceptado por Ignacio el 9 dic) en las tres por el botón durazno «Pedir tu ramo» de
  la maqueta, no por las letras; se vuelve a medir sobre la landing real.
- Pendiente: S21 y altavoz real.
- Ignacio pidió el destello C «más brillante», en luminosidad y no en animación. En el prototipo se subió la luz: núcleo
  claro en el halo, un resplandor fijo en la palabra y una chispa casi blanca. La palabra sigue en `#C9A227` y en
  pantallas P3 la luz usa colores de gama amplia. La animación es la misma. `?brillo=0` muestra la ronda 3; comparación
  en `reproductor/capturas/ronda4-brillo/`. Sin errores de JS a 390 y 1280.
- HSL o HDR: HSL describe los mismos colores sRGB y no da más brillo. Los colores CSS más brillantes que el blanco siguen
  en borrador del W3C, y `dynamic-range-limit` solo afecta imágenes y video. Se anotó como pendiente evaluar fotos HDR
  al cierre.
- Carátulas: Ignacio pidió que la carátula del Panel C gire y que cada canción tenga la suya. El giro va con el paso a la
  landing: una vuelta cada 20 s mientras suena, y quieta con movimiento reducido. Las 5 carátulas son una ronda nueva de
  Antigravity.
- Ignacio aprobó el destello C más luminoso («Así está bien», 6 dic). Es el estilo que Codex pasa a la landing.
- Ignacio pidió quitar el fondo difuminado del destello C: que solo brille la letra con su estrella, o que sea un
  resplandor que sí se sienta. Se hicieron dos versiones; ninguna tiene halo de fondo, la animación es la misma y la letra
  sigue en `#C9A227`:
  - 1, «letra»: un brillo pegado al trazo y la estrella;
  - 2, «resplandor»: detrás de la letra nítida, una copia engrosada y desenfocada de la palabra, que sigue la forma de
    las letras.
  Comparación en `reproductor/capturas/ronda4-brillo/comparar-resplandor-c.png`; 0 errores de JS a 390 y 1280.
  Espera su elección.
- Ignacio eligió la versión 2, «resplandor» (6 dic). Es la que va a la landing; reemplaza al bloque `brillo="alto"`.

## Reproductor, voz y letras de Madrugada en la landing (6 dic)

- Codex empezó a pasarlo a la landing y se quedó sin cuota antes de terminar y sin dejar informe. Dejó:
  - el panel;
  - la carátula con giro y con un hueco `cover` por pista;
  - el motor del easter egg;
  - `letras-madrugada.js/.css`, con la fuente y la cantada en `assets/`;
  - la sonda `qa-letras-madrugada.mjs`.
  Claude revisó y corrigió:
  - **Busca-huecos:** el de Codex solo aceptaba franjas de lado a lado sin nada encima, así que en el inicio nunca salía
    una frase. Ahora busca el hueco libre dentro de cada franja: 24 px a las orillas y 16 px a texto, botones, tarjetas e
    imágenes. Achica la frase a 0,88 o 0,76 o la parte en dos líneas; si aun así no cabe, no sale. Se mueve sin parar
    dentro de su hueco (estrofa horizontal alternando lados, coro con ±7°, puente subiendo) y el eco va al otro lado. Si
    el scroll trae contenido encima, se apaga en unos 150 ms en vez de taparlo.
  - **Sonda:** contaba frases ya apagadas (opacidad 0) como si taparan controles, y medía antes de que la frase se
    apagara.
  - **Panel:** quedó crema en las 4 luces y con un botón «anterior» que no estaba en el Panel C elegido; el nombre se
    partía en 3 líneas y «siguiente» quedaba cortado. Ahora tiene el papel, la tinta y el acento de cada luz del
    prototipo, la carátula y el nombre en una fila, y 3 gestos centrados (inicio, reproducir, siguiente). El aro dorado
    del botón de reproducir es el único dorado.
  - **Carátula:** al pausar se redibujaba y volvía a 0°. Ahora solo se redibuja al cambiar de pista: gira una vuelta en
    20 s, al pausar se queda en su ángulo (57,37° → 57,37°) y sigue desde ahí. Con movimiento reducido queda quieta.
- **Easter egg real** (Edge sin interfaz, `?hora=03:00`, Afternoon Bloom sonando): la voz entra a los 6 s, la cantada se
  pide una vez y las letras se activan. Desfase medido entre el `<audio>` y la cantada: 0,1 y 0,5 ms (el límite era
  30 ms). Sin errores.
- **`qa-letras-madrugada.mjs`**, dos corridas PASS a 390 y 1280, en 5 vistas y 3 alturas de scroll:
  - 0 errores de JS, 0 respuestas ≥ 400;
  - 0 frases sobre controles, 0 cortadas, 0 desbordes;
  - movimiento reducido sin `transform`;
  - `.woff2` y cantada: 0 peticiones antes del egg y 1 después.
  La frase se ve en 7 a 13 de 30 muestras: no sale donde el contenido llena la pantalla (inicio a 390 arriba,
  catálogo a 1280). Es lo esperado: no tapa el catálogo.
- El destello es el resplandor que eligió Ignacio: copia engrosada y desenfocada detrás de la letra en `#C9A227`, sin
  halo de fondo.
- **Versiones:** `audio-controls.css`, `luz-de-tarde.css` y `luz-de-tarde.js` pasan a `?v=20261207f`, y las letras se
  piden con `?v=20261207f`.
- **WARN:** al cambiar de luz desde el propio panel, el brillo suave del papel (un degradado) cambia de golpe; el color
  del papel sí pasa suave.
- **SKIP:** la prueba en frío del panel ya en la landing no se repitió. El diseño es el del prototipo (PASA), comparado
  captura contra captura en las 4 luces (`reproductor/capturas/landing-port/`).
- Pendiente: el S21 y altavoz real, y las carátulas por canción (Ignacio elige entre A, B y C).

### Carátulas «C · Sello» y salida del egg con el Zzz (6 dic)

- **Elección:** Ignacio eligió el juego **C · Sello** entre los 3 de Antigravity (`reproductor/caratulas.html`,
  `capturas/ronda4-caratulas/comparar-caratulas-abc.png`). Cada pista tiene su sello: silueta llena en la tinta de la
  luz, con nervaduras caladas en el papel del panel. Va en `luz-de-tarde.js` (`SEAL_COVERS`, `sealCover`) y en
  `luz-de-tarde.css` (`.cv-*`), sin imágenes y sin dorado nuevo.
- **Captura:** `capturas/landing-port/carátulas-sello-4-luces.png`, con las 5 carátulas en Día, Atardecer, Noche y
  Madrugada a 390. Se leen en las 4 luces y no hay errores.
- **Giro:** 27° → 53,9° sonando (18°/s, una vuelta en 20 s). En pausa se queda en 57,15° y sigue desde ahí. Gira sobre el
  centro del disco: el centro se mueve menos de 1 px, por la asimetría del dibujo.
- **Bug que vio Ignacio:**
  - **Síntoma:** al pasar de Madrugada a Noche con el Zzz, la voz y las letras seguían. Se apagaban solo al cambiar de
    luz, y al volver a Madrugada ya no regresaban.
  - **Causa:** el cielo (`luz-cielo.js`) solo llama a `aplicar()` cuando cambia la luz, no cuando cambia solo la fase.
  - **Arreglo:** `applyAtmosphereAttr` arma o apaga el egg al decidir el cambio (`scheduleMadrugadaEgg()` antes de
    `cielo.viajar`).
  - **Sonda** (`egg-fase.mjs`, Edge sin interfaz, la secuencia de Ignacio):

    | Paso | Resultado |
    | --- | --- |
    | Madrugada | egg y letras encendidos |
    | Zzz → Noche | apagados a los 0,7 s; siguen apagados a los 7,7 s |
    | Día, luego Noche | apagados |
    | Zzz → Madrugada | encendidos de nuevo |
    | Zzz → Noche → Madrugada otra vez | apagados y luego encendidos |

    0 errores de JS.
- **Versiones:** `luz-de-tarde.css?v=20261207g` y `luz-de-tarde.js?v=20261207h`.

### Letras y voz: entrada y salida suaves, como el prototipo (6 dic)

- **Pedido de Ignacio:** «tardan mucho en regresar las lyrics… se cortan muy abrupto al salir». Quiere el fundido del
  prototipo. Es una ronda posterior: solo cambia el tiempo y la suavidad, no el diseño.
- **Lo que hace el prototipo** (`reproductor/letras.js`): cada frase entra y sale con un coseno de hasta 0,75 s, el
  escenario se funde en 720 ms y la voz entra al instante. No tiene salida: la voz no se apaga.
- **Por qué se sentía brusco en la landing:**
  1. Al salir, `stop()` cancelaba la animación: la frase se congelaba a media carrera mientras se apagaba.
  2. Al volver, esperaba otra vez 6 s y la voz cruzaba en 8 s.
  3. Al irse, el volumen de la voz caía de golpe. `cancelAndHoldAtTime` no deja un punto en «ahora» si la rampa anterior
     ya terminó, así que la nueva rampa salía de ese punto viejo. Prueba aislada en Edge: de 1 a 0,52 en 60 ms; con el
     arreglo, de 1 a 0,97. `setMusicGain`, el volumen de la música, tenía el mismo defecto.
- **Cambios:**
  - `letras-madrugada.js` y `.css`: al salir, las frases siguen deslizándose con el reloj de la página mientras el
    escenario se apaga en 1,2 s con curva seno (`cubic-bezier(.37, 0, .63, 1)`). Si vuelves a media salida, siguen desde
    donde iban, sin rehacerse.
  - `luz-de-tarde.js`:
    - el descubrimiento (6 s y cruce de 8 s) queda solo para la primera vez de la visita; al volver es inmediato y la voz
      cruza en 2,5 s, lo mismo que tarda en irse;
    - si vuelves mientras la voz aún se iba, la nueva la releva en el mismo instante;
    - `rampFromNow` fija el valor actual antes de cada rampa;
    - `getState` expone `madrugadaVoiceGain` e `instrumentGain` para la sonda.
- **Medición** (`egg-fade.mjs`, Edge sin interfaz, 1280, Afternoon Bloom desde 0:36):

  | Momento | Escenario de letras | Frase | Voz / instrumental |
  | --- | --- | --- | --- |
  | Zzz → Noche | 1 → 0 en 1,2 s, curva seno | sigue deslizándose (13 → 50 px) | 0,74 → 0 en 2,5 s, sin salto |
  | Zzz → Madrugada | 0 → 1 en unos 0,6 s; egg activo al instante | entra con su fundido | 0 → 1 en 2,5 s |
  | Vaivén de 0,5 s | 0,65 → 1 sin rehacerse | la misma frase | 0,8 → 1, sin salto |

  0 errores de JS.
- **`qa-letras-madrugada.mjs`:** PASS. Sin frases sobre controles ni cortadas, y las peticiones siguen igual: 0 antes del
  egg y 1 después.
- **SKIP:** la prueba en frío, porque no cambian la posición, el tamaño ni el color, solo los tiempos. Falta que Ignacio
  lo escuche con audio real.
- **Versiones:** `letras-madrugada.css` y `.js` pasan a `?v=20261207g`, y `luz-de-tarde.js` a `?v=20261207j`.

### Huecos de los ramos 3D «Gerbera corazón» y «Gerberas redondo» (6 dic)

- **Pedido de Ignacio:** «se ven bien, solo que tienen un hueco en la parte de atrás».
- **Diagnóstico** (`model-viewer` 4.0.0 con los mismos ajustes de la vitrina, cada 45°):
  - TRELLIS hizo los dos ramos como una lámina delgada. Al girarlos, el costado y la parte de atrás se ven como una
    cavidad oscura.
  - Cambiar de versión no lo arregla: la cruda, la de otra semilla y la v1 tienen la misma lámina.
  - Los modelos ya se dibujan por los dos lados (`doubleSided: true`), así que eso no era.
  - **Causa 1, el color:** el vino o gris oscuro que inventa TRELLIS fuera de la foto. En el corazón es 5,5 % del área.
  - **Causa 2, la oclusión horneada:** fuera de la foto tiene una mediana de 0,49 (redondo) y 0,60 (corazón); en el
    frente, 0,86. Con la oclusión apagada en el visor, la cavidad del redondo desaparece.
- **Arreglo:** `landing/3d-fuente/reparar_huecos.py`, un paso nuevo entre `proyectar_foto.py` y
  `optimizar_glb_v2.py` (`REPAIR_HOLES` en `lote_v2.py`).
  - Marca lo que cubre la foto del frente, con la misma prueba de visibilidad de `proyectar_foto.py`, horneada a la
    textura.
  - Fuera de la foto, sube al tono del papel lo más oscuro que el papel, en su tono o gris. Deja fuera los pétalos
    saturados y claros, y conserva parte de la sombra para que se lean los dobleces.
  - La oclusión fuera de la foto conserva el 30 % de su sombra: queda en 0,84 (redondo) y 0,88 (corazón).
  - El frente fotográfico, las flores y la malla no cambian.
- **Resultado:**
  - Antes y después a 0°, 110°, 150°, 200° y 250° en `docs/residencia/private/diseno/luz-195-ronda8/capturas/3d-huecos/`
    (privado: son ramos reales).
  - El costado y la parte de atrás se leen como papel rosa (corazón) y lila (redondo). El frente queda igual.
  - Siguen las flores repetidas atrás, la limitación ya conocida.
- **Peso:** de 1,47 MB a 1,23 MB (corazón) y de 1,75 MB a 1,48 MB (redondo).
- **En la landing:** `modelos3d.json` pide los dos con `?v=20261207`. La vitrina los carga con 0 errores de JS y 0
  respuestas ≥ 400.
- **Respaldo y rollback:** los modelos anteriores quedan en `landing/3d-fuente/v2-antes-de-huecos/`. Para volver,
  se copian a `assets/3d-web-v2/`.
- **No versionados:** los `.glb` y las capturas son material de MACA (D-007, D-019 y D-048). Sí se versionan el script,
  `lote_v2.py`, `modelos3d.json` y el README.

## Estado tras OpenCode y Antigravity, y las cuatro fallas de regresiones (8 dic)

- **Punto de partida:** OpenCode («Mejoras visuales y móviles») y Antigravity (auditoría de rendimiento) se quedaron
  sin cuota a media tarea. Con su código, `qa-regresiones-r10` daba 26 de 30 y `qa-letras-madrugada` fallaba en
  «El último stop retira todas las letras» (1 en vez de 0).
- **Letras:** la sonda de medida (`span.madrugada-measure`, invisible) se quedaba en el escenario y contaba como letra.
  `clearLayers()` ahora la retira; `measure()` la vuelve a poner cuando hace falta.
- **Cortina y `theme-color` en el viaje:**
  - `stepTrip()` y `run()` de `luz-cielo.js` pintaban el cielo sin actualizar `theme-color`. Ahora lo hacen en cada
    cuadro, con el mismo color de arriba del cielo.
  - La cortina leía el cielo con su propio `requestAnimationFrame`, que corría antes del viaje: iba un cuadro atrás.
    Ahora `MacaCielo.onSky(fn)` avisa en el mismo cuadro en que se pinta. En modo ligero se escribe cada 80 ms y
    siempre se escribe el último color.
  - La sonda leía el estilo en línea de `.curtain-wave-front`, pero la cortina escribe en `#view-curtain` y la ola lo
    hereda. La sonda ahora lee `#view-curtain` y registra también el valor heredado por la ola.
- **Hold lunar:** el código ya usaba 600 ms. La sonda pedía Madrugada antes de soltar, pero el diseño la confirma al
  soltar, para que se pueda arrastrar de vuelta. Ahora comprueba que a 350 ms no pasa nada, que a 850 ms la luna ya se
  separó y que al soltar entra Madrugada. Desvío registrado: la evidencia de 6.5 decía «850 ms sí activa».
- **Reproductor de 48 px:** los botones viven en el panel «Sonido y ambiente» y la sonda los medía con el panel
  cerrado (0 px). Ahora abre el panel para medir: los tres botones miden 48 × 48.
- **Caché:** `landings.js`, `luz-cielo.js`, `luz-interacciones.js`, `luz-de-tarde.js` y `letras-madrugada.js` pasan a
  `?v=20261208a`.
- **Resultado (Edge sin interfaz, servidor `127.0.0.1:8090`):**
  - `qa-regresiones-r10`: 31 de 31;
  - `qa-letras-madrugada`, `qa-transicion-luces` y `qa-luz-de-tarde`: PASS.
  - Con Edge sin interfaz en `9229` (`--disable-extensions`, sin frenar temporizadores en segundo plano):
    `qa-como-pedir --pruebas` y `qa-rendimiento-maca --cortina --sonido` en PASS, con 0 errores de consola.
  - `qa-nosotras-taller`: PASS en 3 de 5 corridas, las 2 últimas seguidas. Las 2 fallas fueron distintas y ajenas
    a estos cambios: un mensaje de una extensión de Edge y el ajuste del scroll a 0,50 por tiempo. Queda como prueba
    intermitente.
- **Scripts 3D y de sonido:** Antigravity movió `3d-fuente/`, `sonidos-fuente/`, `assets/3d-crudo/` y
  `assets/3d-proyectado/` a `docs/residencia/landing-archivo/` y `private/landing-archivo/`. Los scripts calculan la
  landing como la carpeta de arriba (`LANDING = dirname(HERE)`), así que el proceso de ramos nuevos quedaba roto.
  Volvieron a `landing/`, y `residency:state:check` sigue en PASS para `private-sources`.
- **Fotos demo de la app:** la limpieza también borraba `landing/assets/fotos/demo-*.webp`. Doce recorridos de Edge
  de la app (`product/app/scripts/test-*.mjs`) copian esas fotos ficticias versionadas, así que se restauraron las
  seis el 8 dic. Solo sigue borrado `assets.manifest.json`, que ningún script usa.


## Pulido de craft (8 dic 2026, grupo 8)

Auditoría y capturas privadas en `docs/residencia/private/diseno/auditoria-craft-landing/` (no versionadas). Edge sin
interfaz con Playwright Core y servidor `127.0.0.1:8090`. Caché de los archivos tocados: `?v=20261208b`, y
`?v=20261208c` tras la revisión adversarial.

- **Contraste por vista** (5 vistas × 4 luces × movimiento normal y reducido, 360 × 800):
  - Cómo pedir con movimiento reducido: antes 17 fallas en Día (1.27:1) y 17 en Atardecer (1.06:1); ahora 0 y 0.
  - Quedan marcas de la sonda que no son fallas: botones con fondo degradado que la sonda no lee (se ven bien en las
    capturas) y los números 01–04 de Noche y Madrugada, que la sonda mide en su contorno; el relleno dorado se ve.
- **Encabezado:** hueco entre logo y círculos en Noche y Madrugada: antes −22 px a 360 y −7 px a 375; ahora 8 px a
  360, 375 y 390. Altura del encabezado: 101 px en las 4 luces a 360.
- **Desborde:** Madrugada desbordaba 27 px a 768 y 1024; ahora `scrollWidth = innerWidth` en 360, 390, 768, 1024, 1280 y
  1440 en las 4 luces.
- **Velo de bienvenida:** fondo y tinta medidos: Día crema e `#2E4A63`; Atardecer `rgba(241,221,212,.78)` e
  `#253E54`; Noche `rgba(18,33,51,.78)` y Madrugada `rgba(34,30,56,.78)` con `#FFFDF9`. Solo se ve cuando la primera
  visita abre en otra luz por un enlace con `?ambiente=`.
- **Movimiento:** panel antes en 1 cuadro; ahora entra de escala .97 a 1 en unos 150 ms y sale en unos 115 ms. Visor de
  reseñas: salida antes en 4 ms; ahora 180 ms con 8 px hacia abajo. Con movimiento reducido solo opacidad (unos 120 ms).
  El foco regresa al botón que abrió el visor.
- **Un WhatsApp por cuadro:** portada, vitrina, zonas y Nosotras en inicio muestran solo su botón; Cómo pedir (4 luces)
  muestra solo el botón verde. «Ver los cuatro pasos ↓» lleva a «Paso 1 de 4» recorriendo la escena.
- **Datos y tamaños:** índice de Nosotras 48 × 48 o más; h2 de Nosotras en inicio 24 px a 360 y 390 (h1 28) y 28 px
  desde 768; destacados «M·S | 48h | 50% | 04 | 15 | Mapa». Corrección de la auditoría: «M·S» (Mayra y Stephanie) y
  «48h» (paso 2, dos días de anticipación) eran correctos y no se tocaron.
- **Pruebas en frío (gemma-4-12b-qat local, persona florista):**
  - Cómo pedir 360 Día: PASA en frío. Primer vistazo: **FALLA** (aceptado por Ignacio el 9 dic) («La acción se ve antes que lo importante», zonas
    0, 0, 3). No se cuenta como PASA: queda para que Ignacio lo acepte o pida otro arreglo (revisión adversarial D-01).
  - Redes 360 Día: PASA y PASA; desapareció la duda de la «varita mágica» y sigue la de los círculos destacados.
- **QA existentes:** `qa-luz-de-tarde`: PASS (4 de 4, 0 errores). `qa-como-pedir --pruebas` con Edge sin interfaz en
  9229: primera corrida con 1 error de conexión rechazada del servidor local al pedir un sonido (WARN, servidor local);
  segunda corrida PASS con 0 errores.
- **Consola:** 0 errores de página en las sondas; los avisos de los embebidos de Instagram y Facebook son de terceros
  (WARN).
- **Pendiente:** revisión de Ignacio (incluye aceptar o corregir el FALLA (aceptado por Ignacio el 9 dic) del primer vistazo) y validación física en el
  S21.

### Revisión adversarial de dos mitades (8 dic 2026)

Revisores independientes en contexto limpio con OpenCode `kimi-k3.1-pro`: una corrida para el código y otra para el
diseño. Codex no corrió porque llegó al límite de uso de ChatGPT hasta el 10 dic. Los informes, las tareas y el diff
revisado están en la carpeta privada, en `revision-adversarial/`. Cada hallazgo se verificó contra el código o con una
sonda antes de clasificarlo.

| ID | Severidad | Hallazgo | Resultado |
|---|---|---|---|
| C-01 | Major | El botón verde apartado seguía recibiendo el foco y el lector lo anunciaba | Corregido: `inert` y `aria-hidden` mientras está apartado; si tiene el foco, se queda visible. Sonda: 40 Tab sin caer en él; lejos del CTA vuelve sin `inert` |
| C-02 | Major | Con movimiento reducido, «Ver los cuatro pasos ↓» con teclado no movía el foco | Corregido: el foco llega a `#guia-pasos-titulo`, y también a `#politicas-titulo` con el otro enlace. Verificado en modo normal y reducido |
| C-03 | Minor | La entrada del dock en la intro mostraba el botón apartado | Corregido: durante `data-intro` el botón apartado queda oculto. Visita nueva: opacidad 0 en las 14 muestras con CTA a la vista |
| C-04 | Minor | El cruce de luz quitaba el gesto de apartarse | Corregido con una regla por id. Transición durante el cruce: `color, background-color, border-color, opacity, transform` |
| C-05 | Minor | El panel invertido a media animación saltaba | Corregido: parte del valor visible. Clic fuera a los 60 ms: opacidad .83 → .83, sin salto |
| C-06 | Minor | El visor cerrado durante su entrada saltaba a opaco | Corregido igual. Escape a los 90 ms: .87 → .87, se cierra |
| C-07 | Minor | Una descripción igual a la técnica dejaba «Con» suelto | Corregido: devuelve vacío. Probado con datos límite |
| C-08 | Minor | Si la preferencia cambia a movimiento reducido durante un cruce, el ancho del logo seguía animándose | Corregido: la regla del cruce aplica solo con `prefers-reduced-motion: no-preference`. Revisión estática |
| C-09 | Minor | Ctrl/Cmd+clic en «Ver los cuatro pasos ↓» no abría otra pestaña | Corregido: con teclas modificadoras decide el navegador. `defaultPrevented = false` en normal y reducido |
| C-10 | Question | ¿Y si el navegador ignora `pseudoElement`? | Respondida: la segunda animación caería sobre el propio visor con la misma opacidad y duración; no hay daño visible y el fondo se va al cerrar |
| C-11 | Question | ¿Una salida pendiente cierra un visor reabierto? | Reforzado: abrir o cambiar de vista cancela la salida pendiente. Sonda: cerrar, cierre directo y reabrir dejan el visor abierto con opacidad 1 |
| D-01 | Major | El FALLA (aceptado por Ignacio el 9 dic) del primer vistazo estaba narrado como mejora | Corregido el registro: FALLA tal cual. Aceptarlo o corregirlo es decisión de Ignacio (tarea 8.11) |
| D-02 | Major | Redes supera 12 elementos | Fuera de este cambio: el conteo es previo y este grupo solo tocó el ícono y el usuario. Queda como deuda para una ronda propia con Ignacio |
| D-03 | Major | El botón verde tapa contenido | Bajado a Minor aceptado: en los pasos 2, 3 y 4 de Cómo pedir no tapa ningún texto (medido por cajas y captura). En Redes pasa sobre tarjetas que se desplazan, el comportamiento normal de un botón flotante; nada queda inalcanzable |
| D-04 | Major | 12 de 22 ramos seguían repitiendo la técnica («Ramo redondo en tonos…», «Bouquet abierto doble…») | Corregido: se muestra desde la palabra siguiente con mayúscula. 21 de 22 sin repetir; «Ramo armado sobre base» no repite la etiqueta «Ramo con base» y se queda |
| D-05 | Major | Interletrado negativo del h2 de Nosotras | Rechazado: el contrato 07 rige las pantallas de la app y la landing usa interletrado negativo en sus títulos serif (12 reglas). El cambio lo acercó a 0. Si Ignacio quiere 0 en toda la landing, es otra ronda |
| D-06 | Minor | Faltaba la autoauditoría del paso 5 | Añadida abajo para el inicio de Cómo pedir, la única pantalla que cambió de composición |
| D-07 | Question | ¿Se sabe que se pide por WhatsApp? | Para Ignacio: el primer cuadro muestra el canal con el botón verde, y el paso 1 dice «Escríbenos por WhatsApp o por DM» |
| D-08 | Question | ¿Parpadea en el 60 %? | Respondida: el observador avisa una vez por cruce y no hay cambio sin scroll. El botón se aparta solo mientras otro WhatsApp se ve al 60 %, así que siempre hay uno a la vista |
| D-09 | Question | Las capturas de movimiento reducido eran anteriores al cambio del inicio | Resuelta: se repitieron las cuatro luces con el código actual (enlaces nuevos, sin la línea vieja) |

**Autoauditoría del paso 5: inicio de Cómo pedir, 360 × 800**

| Medida | Valor |
|---|---|
| Elementos visibles | 11: logo, 3 controles de sonido, título, lead, 2 enlaces, ramo, etiqueta «El viaje del ramo» (asoma) y botón verde |
| Líneas de ayuda | 0 (se quitó «Desliza para envolver tu pedido»; «Ver los cuatro pasos ↓» es la acción) |
| Momentos dorados | 1: el aro del ramo, gesto existente. Ya no hay botón dorado |
| Tarjetas o fondos blancos sin interacción | 0 |
| Píldoras, chips, badges o eyebrows | 1: «El viaje del ramo», patrón previo de la casa (ver CR-05) |
| Datos repetidos | 0 |
| ¿Se arregla con el dato? | Respondido en la decisión 21 |
| Prueba en frío | PASA (registrada) |
| Línea de propósito | 1, previa: «Aparta tu fecha en cuatro pasos.» |
| Primer vistazo | FALLA, aceptado por Ignacio el 9 dic |
| Tamaños de texto | Los de la vista aprobada; los enlaces reusan `.cp-text-link` |
| Contraste | Pasa en las 4 luces, normal y reducido |
| Objetivos de 48 px | Pasa (`.cp-text-link` con altura mínima de 48 px) |

Después de las correcciones: sintaxis válida en los tres JS, 0 errores de página en las sondas y LF en todos los
archivos tocados.

### Primer cuadro de Cómo pedir, ronda 1 (8 dic 2026)

Ignacio no aceptó entonces el FALLA del primer vistazo (D-01); el 9 dic quedó aceptado por Ignacio.

**Ronda 1.** Las alternativas se inyectaron solo en las capturas, sin cambiar `landing/`. Capturas a 360 × 800 en Día
y Noche y pruebas con gemma-4-12b-qat local, descargado al terminar. Comparación en la carpeta privada:
`ronda-cp-inicio/comparacion.html`.

- **El FALLA anterior venía en parte de la configuración de la prueba:** se había puesto el botón verde como «la
  acción» de la vista. Con la acción real, «Ver los cuatro pasos», las cuatro versiones pasan el primer vistazo.
- **Orden de la mirada:**
  - Actual y C: ramo → botón verde → título.
  - A y B: ramo → título.
  - D (propuesta de la crítica): FALLA en frío, porque el revisor creyó que la acción era escribir y perdió los pasos.
- **Crítica externa (kimi, solo texto):**
  - B es la mejor;
  - C repite la jerarquía rechazada y su píldora compite con el aro;
  - a B le falta el toque directo a WhatsApp. Por eso propuso D.
- **Elección de Ignacio:** B + A, con el lead convertido en el botón de contorno de C (decisión 23).

**Versión elegida, programada (caché `?v=20261208e`):**
- **Botón «Aparta tu fecha por WhatsApp»:** contorno en las 4 luces, con fondo transparente y tinta y borde de cada
  luz. Mide 328 × 48 a 360 y 279 × 48 a 768 y 1280.
- **Enlaces:** los dos van juntos debajo del botón a 360, 768 y 1280. Miden 48 px de alto.
- **Botón verde:** apartado e inerte en el primer cuadro en las 4 luces, a 360, 768 y 1280 y con movimiento reducido.
  Al tocar «Ver los cuatro pasos ↓» llega a «Paso 1 de 4» y vuelve a opacidad 1.
- **Desborde y errores:** `scrollWidth = innerWidth` en todos los casos; 0 errores de página.
- **Prueba en frío (Día 360):**
  - PASA: «Abrir un chat de WhatsApp para… reservar su día».
  - Primer vistazo PASA: ramo → título → logo.
- **QA:**
  - `qa-como-pedir --pruebas`: PASS, 0 errores. La prueba de teclado se actualizó al nuevo inicio: botón, primer enlace
    y último enlace.
  - Edge sin interfaz en 9229, cerrado al terminar.

**Autoauditoría del paso 5 (versión elegida, 360 × 800, Día)**

| Medida | Valor |
|---|---|
| Elementos visibles | 9: logo, 3 controles de sonido, título, botón, 2 enlaces y ramo |
| Líneas de ayuda | 0 |
| Momentos dorados | 1: el aro del ramo |
| Tarjetas o fondos blancos sin interacción | 0 |
| Píldoras, chips, badges o eyebrows | 0 (el botón es una acción) |
| Datos repetidos | 0: «cuatro pasos» solo en el enlace |
| ¿Se arregla con el dato? | Sí: el canal se dice en el botón |
| Prueba en frío | PASA |
| Línea de propósito | 0: el lead se volvió el botón |
| Primer vistazo | PASA: la acción no va antes que el ramo y el título |
| Tamaños de texto | Los de la vista aprobada; el botón es el secundario de la casa |
| Contraste | Tinta de cada luz sobre la superficie de Cómo pedir, ya medida en el grupo 8 |
| Objetivos de 48 px | Pasa |

**Pendiente:** que Ignacio vea la versión elegida en la landing local y en el S21 (tarea 8.12).

## Puesta al día de las tareas abiertas (8 dic 2026)

Se revisó cada tarea abierta contra el código y se midió lo que faltaba. Se usó Edge sin interfaz con Playwright Core y el
servidor `127.0.0.1:8090`. La sonda y las capturas están en la carpeta privada `auditoria-craft-landing/capturas/tareas-195/`.

- **1.3 Primera pintura (PASS).** En los tres casos, `body[data-atmosphere]`, `html[data-fase]` y `theme-color` ya están
  puestos cuando aún no existen `header` ni `main`, y el primer cuadro ya sale en Noche. Casos:
  - `?ambiente=noche`;
  - Noche guardada;
  - Madrugada guardada (`#161830`).
- **2.3 Interrupciones y modo ligero (PASS):**
  - **Movimiento reducido:** de Día a Noche, la luz llega en la primera muestra (60 ms o menos) y no hay cruce del cielo.
  - **Pestaña oculta a media travesía** (700 ms después de pedir Noche): a los 150 ms la luz ya es Noche, sin cruce y con
    un solo radio marcado.
  - **`?ligero=1`:** `data-ligero="1"`, 0 pétalos, sin brisa y 0 animaciones de estrellas. Con `ligero=0` hay 5 pétalos
    y brisa a 390.
  - **Interrupciones:** las cinco del grupo 1 siguen como se registraron.
- **3.1 Capas por vista** (1280 y 390, en las 4 luces y las 5 vistas):
  - **Pétalos de Día:** 8 en escritorio y 5 en celular. Caen en Inicio, Cómo pedir, Reseñas y Redes; en Nosotras no hay.
  - **Pétalos fuera de Día:** 0 en Atardecer, Noche y Madrugada.
  - **Atardecer:** ramas en las 5 vistas.
  - **Noche y Madrugada:** estrellas y destellos en las vistas (captura de Nosotras) y rayos de luna en Inicio.
  - **Desvío:** los pétalos tienen **2 formas** (pétalo y hoja) en 6 colores, y la spec pide cinco formas. Queda abierto.
- **3.2 Lianas de Cómo pedir:** están apagadas desde el 6 dic, a pedido de Ignacio, porque chocaban con las ramas de los
  costados. La regla quedó comentada. La spec todavía pide que crezcan. Queda abierto: o vuelven, o se ajusta la spec
  antes de archivar.
- **3.3 Paletas y encabezado (PASS):**
  - **Encabezado:** transparente, sin borde ni sombra en las 4 luces.
  - **Cielo y `theme-color` por luz:**

    | Luz | Cielo | `theme-color` |
    |---|---|---|
    | Día | rgb(242,238,231) | `#DCE6EF` |
    | Atardecer | rgb(241,221,212) | `#E7D3D7` |
    | Noche | rgb(18,33,51) | `#09121F` |
    | Madrugada | rgb(34,30,56) | `#161830` |

  - **Logo:** cruza su color con la luz (Codex, 6 dic).
  - **`emblemSpin`:** solo corre mientras la cortina está en marcha.
  - **`data-chroma`:** las reglas de Atardecer y Noche lo respetan con `:not([data-chroma])`.
- **4.1 Zzz (PASS):**
  - Mide 48 × 48 en Noche y Madrugada y está oculto en Día y Atardecer.
  - Con Enter pasa a Madrugada: `aria-pressed="true"` y un solo radio marcado, Noche.
  - El susurro sale una vez por visita: al volver a Madrugada no se repite.
- **4.2 Ráfaga (PASS):**
  - Un toque en un espacio vacío suelta 6 motivos.
  - Un segundo toque a los 150 ms no suelta nada, y otro a los 450 ms sí.
  - A los 1,3 s no quedan nodos.
- **5.2 Contraste cuadro por cuadro (WARN).**
  - **Medición:** 486 capturas, a 390 × 844, en Inicio y Reseñas, con 8 viajes, cada 120 ms aproximadamente. El fondo es
    la mediana de los píxeles de la caja del texto, y el halo de la tinta no se cuenta.
  - **En reposo y en los viajes sin Noche** (Día ↔ Atardecer, Noche ↔ Madrugada): PASS. El mínimo es 6,4:1.
  - **En los viajes con Noche, de ida o de vuelta:** el h1 y el lead bajan del umbral en 1 a 4 muestras, de 0,1 a 0,6 s,
    justo cuando la tinta cruza de oscura a clara sobre el cielo malva. El mínimo es 1,0:1, en Reseñas de Noche a Día.
  - Es la tinta continua aprobada el 6 dic; se lee tenue un instante. Ignacio decide si se acepta o se acorta ese cruce.
- **5.3 Cuadros lentos de Día a Noche con la CPU 4× más lenta (PASS frente a #142, WARN sin S21).**
  - **Medición:** 390 × 844, 3 corridas por landing; mediana de cada medida. La landing de #142 salió de `22a09d3`, con
    los mismos `assets`.

    | Medida | Actual | #142 |
    |---|---|---|
    | p95 | 20,8 ms | 74,9 ms |
    | Cuadros de más de 50 ms | 13 | 22 |
    | Cuadros de más de 20 ms | 33 | 38 |
    | Cuadro máximo | 200 ms | 171 ms |

  - Falta medirlo en el S21.
- **6.2, 6.6 y 6.8 (PASS):** `qa-regresiones-r10` dio 31 de 31.
  - Controles 3D simplificados, CTA del ramo y reseña en el primer encuadre, a 360 × 800 y 390 × 844.
  - Pétalos reanudados sin duplicados.
  - La ráfaga por punto tocado, con casos positivos (texto) y negativos (botón y movimiento reducido).
  - Nosotras a 390: 0 solapes en 6 puntos del recorrido.
- **6.4 Susurro de Madrugada (FAIL en móvil el 8 dic; PASS con K-16 C, ver «Tanda 2 aplicada»):**
  - **Lo que pasa:** es breve (3,3 s visible) y oculto al lector (`aria-hidden`). Se va con un toque (a los 80 ms ya está
    saliendo) y se retira a los 700 ms.
  - **La falla:** a 390 × 844 no queda junto al Zzz. Como chocaría con el título, sube a `top: 8` y tapa el logo de MACA.
  - **Pendiente:** dónde va en móvil es una decisión de diseño; pasa a la tanda 2 (K-16).
  - **Cierre (8 dic, grupo 9):** Ignacio eligió K-16 C.
    - **Celular:** a 390 × 844 queda centrado, entre x 45 y x 345, a 14 px sobre el dock. Queda dentro de la pantalla
      y no tapa el logo ni el Zzz. Se vuelve a acomodar cuando carga la letra de Madrugada.
    - **Escritorio:** a 1280 queda 10 px bajo el Zzz.
    - **En ambos:** `aria-hidden="true"` y se quita al tocar.
    - **Sonda:** `prototipos/portar/_verificar-k16.mjs`, en la carpeta privada de la tanda.
- **6.7 Letras de Madrugada (PASS tras un arreglo).**
  - **Falla intermitente:** `qa-letras-madrugada` falló en 2 de 3 corridas. El eco de una frase quedaba sobre una polaroid
    de Reseñas a 1280.
  - **Causa:** los obstáculos solo se volvían a medir al hacer scroll o al cambiar de vista, y el mazo se mueve solo.
  - **Arreglo:** `letras-madrugada.js` vuelve a medir cada 250 ms y no en cada cuadro.
  - **Resultado:** 4 de 4 corridas PASS, con 0 frases sobre controles y la frase visible en 13 a 14 de 30 muestras.
  - **Versiones:** `letras-madrugada.js?v=20261208f` y `luz-de-tarde.js?v=20261208f`.
  - Las frases duran como máximo 6 s (`MAX_PHRASE_SECONDS`), y el último stop retira todas las letras.
- **QA existentes tras el arreglo:**
  - `qa-luz-de-tarde` y `qa-transicion-luces`: PASS, con 0 saltos en las 50 celdas.
  - `qa-regresiones-r10`: 31 de 31.
  - `qa-letras-madrugada`: 4 de 4.
- **Consola:** 0 errores de página en todas las sondas.
- **5.4 QA existentes (PASS).**
  - **Edge sin interfaz en 9229, cerrado al terminar:**
    - `qa-como-pedir --pruebas`: PASS, 0 errores, antes y después de la decisión 24;
    - `qa-nosotras-taller`: PASS, 0 errores;
    - `qa-rendimiento-maca --cortina --sonido`: PASS, 0 errores de consola.
  - **Capturas por luz:** portada a 360 en las 4 luces, Nosotras a 390 en las 4 luces y vista por vista a 1280. Coinciden
    con las normas de la ronda 8: fondo de cada luz y tinta de la luz.
- **5.5 Prueba en frío** (gemma-4-12b-qat local, persona florista, modelo descargado al terminar).
  - **Configuración:** la primera corrida usó `?visita=qa`, que muestra el velo de primera visita «Una visita con
    música» sobre la portada. Dio FALLA en Día y Atardecer, pero esa prueba estaba mal configurada y no cuenta. Sus
    capturas quedaron aparte, en `frio-mal-configurado/`. Se repitió con `?visita=recarga`.
  - **Resultados:**

    | Pantalla | En frío | Primer vistazo |
    |---|---|---|
    | Portada, Día | PASA | **FALLA**: el botón «Pide tu ramo por WhatsApp», relleno, se ve antes que el texto |
    | Portada, Atardecer | PASA | **FALLA**, por el mismo motivo |
    | Portada, Noche | PASA | PASA |
    | Portada, Madrugada | PASA | PASA |
    | Cómo pedir, Atardecer, versión de la decisión 23 | **FALLA**: el revisor vio el botón de WhatsApp como la acción y no encontró los cuatro pasos | FALLA |

  - Son señales: la portada con dos botones la aprobó Ignacio el 6 dic. Él decide si acepta el FALLA de Día y Atardecer.
  - Cómo pedir se volvió a medir con la decisión 24 (abajo).
- **6.1 Cortina y viaje sin blanco (PASS).**
  - **Modo normal:** `qa-regresiones-r10`.
  - **Modo ligero:** una copia privada de la sonda con `ligero=1`. Pasan:
    - las 14 estrellas y las 2 brumas;
    - el champán, el durazno y el lila;
    - los destellos animados;
    - un solo dueño de `theme-color`;
    - el espectro de Atardecer a Noche sin blanco.
  - **Fallas esperadas en modo ligero:**
    - la brisa y los pétalos, porque ese modo no los tiene;
    - «la cortina copia el cielo en cada cuadro»: en modo ligero la cortina se escribe cada 80 ms y queda hasta un paso
      atrás del cielo (2 de 7 muestras iguales). El último color sí se escribe (decisión del 8 dic). WARN.

### Primer cuadro de Cómo pedir: B · A sin botón (decisión 24, 8 dic)

Ignacio pidió volver a la variante B · A tal cual: «mejor déjalo como estaba la opción B · A + lead, es lo mejor de
momento».

- **Cambios en el código:**
  - `landings.js`:
    - el lead «Aparta tu fecha por WhatsApp.» vuelve como texto;
    - los dos enlaces quedan en `.cp-s1-actions`, que lleva `data-wa-fab-quiet`;
    - se quitó el botón `.cp-s1-wa`.
  - `app.js`: el apartado del botón verde cuenta `[data-wa-fab-quiet]` como un WhatsApp a la vista.
  - `luz-de-tarde.css`: R8e vuelve a rellenar todo `[data-whatsapp-cta]`.
  - `landings.css`: se quitó `.cp-s1-links`.
  - `qa-como-pedir.mjs`: la prueba de teclado vuelve a recorrer los dos enlaces.
  - **Caché:** `?v=20261208g`.
- **Medición** (360 en las 4 luces, Día a 768 y 1280, y movimiento reducido):
  - **Lead:** con la tinta de cada luz.
  - **Enlaces:** en una fila, de 48 px de alto.
  - **Botones de WhatsApp en el inicio:** ninguno.
  - **Botón verde en el primer cuadro:** apartado e inerte, con opacidad 0. En «Paso 1 de 4» vuelve con opacidad 1, y al
    subir se aparta otra vez.
  - **Desborde:** `scrollWidth = innerWidth` en todos los casos.
  - **Errores:** 0.
  - **Capturas:** `ronda-cp-inicio/ba/`, en la carpeta privada.
- **Prueba en frío** (Día a 360):
  - en frío, PASA: «Ver la explicación detallada de los cuatro pasos»;
  - primer vistazo, PASA: ramo → título → enlace.
- **QA:** `qa-como-pedir --pruebas` PASS, con 0 errores.

**Autoauditoría del paso 5 (B · A, 360 × 800, Día)**

| Medida | Valor |
|---|---|
| Elementos visibles | 8: logo, 3 controles de sonido, título, lead, 2 enlaces y ramo (el dock aparte) |
| Líneas de ayuda | 0 |
| Momentos dorados | 1: el aro del ramo |
| Tarjetas o fondos blancos sin interacción | 0 |
| Píldoras, chips, badges o eyebrows | 0 |
| Datos repetidos | 0 |
| ¿Se arregla con el dato? | Sí: el lead dice el canal |
| Prueba en frío | PASA |
| Línea de propósito | 1: el lead, que dice el canal |
| Primer vistazo | PASA |
| Tamaños de texto | Los de la vista aprobada (`.chroma-lead`, `.cp-text-link`) |
| Objetivos de 48 px | Pasa |

## Tanda 2 aplicada a la landing (8 dic 2026, grupo 9)

Lo que se probó en el demo de la tanda 2 se generó, no se copió a mano. El generador es
`prototipos/portar/portar.mjs`, en la carpeta privada de diseño. Produce `landing/tanda-2.css`, `landing/luz-arco.js` y
los parches de las variantes elegidas. El resto lleva comentarios «tanda 2» en el código de la landing. La tabla por
punto está en el informe privado de la tanda (`INFORME.md`, «Aplicado a la landing»).

**Verificado en la landing real, sin el demo** (`prototipos/portar/_verificar*.mjs`, servidor en 8090):

- **Errores:** 3 anchos × 4 luces × 5 vistas, 0 errores propios. Los 1302 avisos «Permissions policy violation:
  unload» vienen de los embebidos de Instagram y Facebook. Se clasifican como externos.
- **Ola 1:**
  - K-01: Todos · Redondo · Abierto, en 1 fila.
  - K-10: dos flechas de 48 × 48 px con un SVG de 22 px.
  - K-02: sin desenfoque en modo ligero ni en el cruce del cielo.
  - K-03: chips sin barra.
- **Ola 2:**
  - T2-01: 0 glifos de flecha en controles.
  - T2-02: 0 enlaces de Redes de menos de 48 px. Se midieron con `offsetHeight` en Noche y Madrugada.
  - T2-03: 8 tarjetas a 768 y 9 a 1280.
- **Ola 3:**
  - K-06 a K-09: tag «Pedido personalizado · Instagram», título el ramo, flechas solas, «Cotizar uno así». La tinta
    del visor es #2E4A63 en Noche y Madrugada.
  - K-12: Todo · Fotos · Videos en 1 fila; Videos muestra solo reels.
  - K-16: centrado, a 14 px sobre el dock cuando ya cargó la letra.
- **Ola 5:**
  - K-21: el Zzz está en Ajustes; el logo mide 158 px en Noche a 360.
  - K-22: la caja del ramo se mueve 0.3 px después de 900 ms.
  - K-23: Instagram, Facebook y TikTok en el riel; 0 tarjetas de perfil.
  - K-26: el texto.
  - K-27: frase y notas al lado de la foto.
- **K-30 G:** toques, arrastre y sostener la luna; viajes de 1500 a 1900 ms.
- **Z1 y Z2:** sin cajas; repisa de 1 px; `data-catalogo="libre"` la quita.
- **Movimiento:** sondas de la fase 3 repetidas, carpeta privada `capturas/k1x-despues*`.
  - K-11, mazo: salto al soltar de 120/124/64 px a 4/5/14 px, sin vuelta atrás.
  - K-11, vitrina: de 26–59 px con vuelta atrás a 1 px al asentarse. Ahora termina con el muelle en un chip.
  - K-14: tirón final de 4 px y 0.45° a 0.08°. El salto de 6 px del arranque ocurre con la rama invisible.
  - K-13, WARN: Noche ↔ Atardecer ya es fundido cruzado (de 486 a 709 ms). Con los viajes de G la viñeta cambia
    0.15–0.27 por 100 ms, y Madrugada → Atardecer llega a 0.41. El criterio era 0.08. Se revisa en vivo con Ignacio.
- **No se hizo, por no aplicar:** la banda `story-section::before` con `--sync-ms` (K-13). Sus fondos son degradados y
  no interpolan.
- **K-20:** cerrado sin cambio, por decisión de Ignacio.
- **QA:** `qa-como-pedir.mjs` ahora usa el filtro Videos. `qa-como-pedir --pruebas` pasa con 0 errores en Edge sin
  interfaz, con las banderas de antes y sin frenar temporizadores.
- **Prueba en frío y primer vistazo** (360, son señales):
  - **Inicio:** en frío PASA; el primer vistazo FALLA (aceptado por Ignacio el 9 dic) porque se ve el botón dorado antes que el título. Es la misma
    falla con la que Ignacio eligió G.
  - **Redes:** en frío FALLA (aceptado por Ignacio el 9 dic), porque toma como acción el WhatsApp flotante; el primer vistazo PASA.
  - **Visor en Noche:** PASA las dos.
  - **Nosotras:** en frío FALLA, porque toma como acción las pestañas del dock (igual que antes de la tanda); el primer
    vistazo PASA.
  - En los cuatro casos el propósito se entiende bien. Ninguna falla viene de un cambio de la tanda; quedan para que
    Ignacio las vea (9.8).
- **Crítica externa y revisión de dos mitades:** pendientes del orquestador (9.7).

### Errores tras aplicar la tanda 2 (8 dic, noche)

Ignacio revisó la landing aplicada y encontró cuatro errores de código. Los cuatro se arreglaron; el detalle está en el
informe privado de la tanda, sección «Errores tras aplicar la tanda 2».

- **Zzz en la cabecera:** el grupo de sonido reserva 4 × 48 px desde 560 px. Abajo de 560 px, la Luz y el Zzz viven
  en Ajustes.
  - En Ajustes, el arco se alinea a la derecha y ya no se mueve cuando entra el Zzz.
  - 0 choques de 520 a 1920 px, en Día y en Noche.
- **«Dónde y cuándo»:** recupera su secuencia con el scroll, igual que los otros momentos.
- **Cierre del ramo:** el fundido viejo de `luz-de-tarde.js` cede ante K-22 B cuando hay transiciones de vista. La
  tarjeta, su sombra y el velo se van en 120 ms; luego solo vuela la foto. El video muestra una sola secuencia.
- **Filtros de Redes:** usan la lente del catálogo. Se arrastran, y el subrayado toma el color de cada luz.
- **QA:** `qa-como-pedir --pruebas` en PASS, con 0 errores.
- **Caché:** las versiones de los recursos pasan a `?v=20261208t3`.

### Ronda de errores elegida por Ignacio (8 dic, noche): K-31 D, K-32 A, K-33 A, K-34 A, K-35 A, K-36 A

- Generado desde los prototipos aprobados (`tanda-2.css?v=20261208t5`). K-33 A cambia `index.html`: `#dialog-3d-toggle` y
  `#dialog-3d-controls` comparten `.dialog-3d-fila`.
- Estilos internos para MACA, con un atributo en `<html>` (`landing/README.md`): `data-visor="vidrio"` y
  `data-vitrina="arco|repisa"`.
- Arco de la portada con su propio fundido (colores con `@property`, 640 ms y `--light-ease`). Al tocar el arco, el
  color pasa por 37 a 51 cuadros en lugar de saltar en uno.
- Captura en las cuatro luces de lo elegido y de los estilos internos: 0 errores de página.
  - El modal del 3D no crece: 636 px a 390 y 483 px a 1280.
  - Nosotras sube el título a 18 px.
  - El dock lleva una línea de 2 px.
- QA de la landing: pasa sobre t5 (ver «QA de la landing sobre la tanda 2 aplicada (8 dic, noche, versión t5)»), con un WARN intermitente en el teclado de qa-nosotras-taller. Falta repetirla sobre t7 (flechas del visor) y 20261209b (ajustes del celular).

### QA de la landing sobre la tanda 2 aplicada (8 dic, noche, versión t5)

Se corrieron en el servidor local 8090 las QA versionadas sobre `?v=20261208t5`. Las primeras corridas fueron sobre t2
y t3; cada vez que la tanda volvió a editar se pararon y se repitieron.

- **Resultado en t5:**
  - `qa-regresiones-r10` PASS (0 fallas).
  - `qa-luz-de-tarde` PASS.
  - `qa-transicion-luces` PASS.
  - `qa-letras-madrugada` PASS 2/2.
  - `qa-como-pedir --pruebas` PASS, con 0 errores (Edge sin interfaz en 9229).
  - `qa-nosotras-taller` PASS en 1440, 1280, 390 y 360.
- **WARN intermitente, `qa-nosotras-taller`:** el bloque «Teclado, ajuste asistido y movimiento reducido» falló 3 de 10
  corridas completas (t3 y t5). `scroll(span × .42)` no queda en 1332 px a 1280 × 800 a los 410 ms. Con un solo ancho
  (`MACA_QA_WIDTH`) pasó siempre, y no falló ninguna corrida con la sonda de diagnóstico. No se corrigió; se repite
  antes de archivar.
- **WARN intermitente, `qa-letras-madrugada`:** una corrida sobre t2 vio una letra sobre un control (1 contra 0). Las
  6 corridas siguientes pasaron (2 con sonda en t2, 2 en t3 y 2 en t5).
- **QA puestas al día con lo que eligió Ignacio:** solo se quitaron reglas que el diseño elegido reemplaza.
  - `qa-regresiones-r10`, «WhatsApp conserva su verde»: ahora es «WhatsApp lleva el acento de acción de la luz»
    (K-28 D y K-30 G). Exige el mismo fondo que `.btn-primary[data-whatsapp-cta]` y letra de al menos 4.5:1.
  - `qa-regresiones-r10`, visor de reseñas (K-06 a K-09 C): el visor no recorta (`overflow: visible`) y la cruz
    cuelga de la esquina de la polaroid. Por eso se mide que nada del visor salga de la pantalla, en lugar de
    `scrollWidth`.
  - `qa-luz-de-tarde` (K-30 G):
    - Mide y toca el arco en lugar de la píldora. `tapArc` toca el orbe, que pasa a la luz siguiente.
    - Los radios de Luz miden 0 px, así que se tocan en su punto del arco. En escritorio cierra Ajustes antes,
      porque el panel abierto tapa el arco.
    - El objetivo táctil del arco de Ajustes es `.arco-tactil` (52 px; el dibujo mide 40).
    - Se quitó la regla del ala derecha a 1920 px (hueco de al menos 180 px, #142): el arco va junto a los íconos de
      sonido.
  - `qa-luz-de-tarde` (K-22 B): el cierre suave del ramo acepta `.is-saliendo`. `.is-closing` queda solo para
    navegadores sin transiciones de vista.
  - `qa-nosotras-taller` (K-05 C): si la foto de «Dónde y cuándo» está oculta, no se audita, porque es lazy y no se
    descarga. Se exige que la dirección y las acciones quepan en el cuadro.
  - `qa-nosotras-taller` (K-27 C): en el teléfono las notas van al lado de la foto con la flecha larga reflejada. La
    revisión de la flecha corta aplica solo si esa flecha se muestra.
- `npm run openspec:validate`: 19 de 19.
- **Repetidas sobre t7** (flechas del visor de reseñas a los costados en escritorio): `qa-regresiones-r10`,
  `qa-transicion-luces` y `qa-luz-de-tarde` PASS.
- **Repetidas sobre `20261209b`** (ajustes del celular):
  - PASS: `qa-regresiones-r10`, `qa-luz-de-tarde`, `qa-transicion-luces`, `qa-letras-madrugada` y
    `qa-como-pedir --pruebas`.
  - `qa-nosotras-taller` PASS en los 4 anchos. El bloque de teclado repite el WARN intermitente, que ya va en 4 de 11
    corridas completas.
  - La sonda lo reprodujo 2 de 2 veces al correrlo justo después de `qa-letras-madrugada`. `scrollY` queda en 1336 en
    lugar de 1332 (+4 px) y no se mueve en 800 ms; la tolerancia es de 3 px.
  - Parece un ajuste de anclaje del scroll, invisible para quien navega. Se deja como WARN para la revisión adversarial,
    sin aflojar la prueba.
- **Repetidas sobre `20261209c`** (segunda vuelta del celular): todas PASS, con `qa-nosotras-taller` antes de
  `qa-letras-madrugada`. Las seis son `qa-regresiones-r10`, `qa-luz-de-tarde`, `qa-transicion-luces`,
  `qa-nosotras-taller` (los 4 anchos y el bloque de teclado), `qa-letras-madrugada` y `qa-como-pedir --pruebas`. Esto
  apoya que los 4 px vienen del orden de las corridas y no de la landing.
- **Repetidas sobre `tanda-2.css?v=20261209e`**, con `landings.js`, `luz-arco.js` y `luz-de-tarde.js` en `20261209c`.
  Cambiaron el contador de pasos que se funde, las flechas fijas del visor en el celular y la vitrina del celular sin el
  nombre a la vista. Las seis QA pasan, en el mismo orden.
- **Repetidas sobre `tanda-2.css?v=20261209f`** (Z4 A en Redes, accesos sin aro): `qa-regresiones-r10`,
  `qa-transicion-luces` y `qa-como-pedir --pruebas` PASS. Ninguna QA versionada mide el aro de los accesos.
- **Repetidas sobre `?v=20261209g`** (Z4 b de Redes: tres accesos y WhatsApp en la fila):
  - PASS: `qa-regresiones-r10`, `qa-luz-de-tarde`, `qa-transicion-luces`, `qa-letras-madrugada` y
    `qa-como-pedir --pruebas`.
  - `qa-nosotras-taller` pasa los 4 anchos. El bloque de teclado repite el +4 px aunque corrió antes de
    `qa-letras-madrugada`. Ya van 5 de 13 corridas completas, así que el orden de las corridas no lo explica. Sigue como
    WARN.
  - **FAIL, «un solo WhatsApp por cuadro»:** en el primer cuadro de Redes se ven el `.red-whatsapp` de la fila y el
    `#wa-fab` a 360, 390 y 1280. El enlace nuevo no entra en `initWhatsAppFabDedup` (`app.js`). Se lo pasé a la sesión
    de la tanda 2 para arreglarlo con `data-wa-fab-quiet`, como en la decisión 24. Sonda:
    `a[href*="wa.me"]` visibles, sin `inert`.
- **Repetidas sobre `landings.js?v=20261209h`** (`a.red-whatsapp` con `data-wa-fab-quiet`):
  - La sonda en el primer cuadro de Redes ve un solo WhatsApp (el de la fila) y el flotante oculto, a 360, 390 y
    1280. La FAIL anterior queda cerrada.
  - Las seis QA pasan, incluido el bloque de teclado de `qa-nosotras-taller`. El +4 px queda en 5 de 14 corridas
    completas.
- **Repetidas sobre `tanda-2.css?v=20261209l`, `landings.js?v=20261209i` y `luz-arco.js?v=20261209h`.** Cambiaron la
  salida de Madrugada en el arco, la tinta de las flechas de Nosotras, el fundido de K-29 B y la tinta ciruela de
  Atardecer.
  - La sonda de Redes sigue viendo un solo WhatsApp a 360, 390 y 1280.
  - Las seis QA pasan, incluido el bloque de teclado. El +4 px queda en 5 de 15 corridas completas.

### Visor de reseñas: flechas a los costados y la izquierda vuelve a funcionar (8 dic, noche)

- **Error:** con K-32 A, el área de toque `::after` de cada flecha (`inset: -4px`) se estiraba a toda la polaroid porque
  el botón quedaba `static`. La flecha derecha se llevaba los clics de la izquierda.
- **Arreglo:** la casa usa las flechas a los costados (como K-32 C), ancladas al centro del visor. A en fila queda como
  `data-visor="fila"`, con el botón `relative`.
- **Medición de las 15 capturas:** la izquierda funciona (2 → 1 → 15 → 14) y no hay botones tapados. En escritorio, la
  posición de las flechas es una sola con cualquier alto de foto.
- **Capturas:** 24, con 0 errores de página. Caché: `tanda-2.css?v=20261208t7`.

### Ajustes del celular (9 dic): barra de la vitrina, luna del panel y Madrugada al jalar

- **Barra de la vitrina:** debajo de 640 px, la fila de ramos usa la barra del mazo de polaroids (nativa, `thin`, color
  `--cielo-card-ink`, sin fondo). K-03 ya no la oculta en pantallas táctiles.
- **Panel de ambiente abierto, en pantalla táctil:** lo de atrás no recibe el dedo y los arcos no abren el menú
  contextual (CSS más una guarda en `luz-arco.js`).
  - A 360 y 390: 0 imágenes bajo la luna, menú bloqueado y ningún ramo abierto al tocar afuera.
- **Noche → Madrugada:** también se llega jalando la luna más allá del final del arco (aro en 0.9 s).
  - Jalar 1.2 s pasa a Madrugada; jalar 0.4 s se queda en Noche; sostenerla 1.7 s sigue funcionando.
  - El brinco rebota en el horizonte con el ángulo reflejado del arco (unos 7 px) y un rebotito de 2 px al caer.
- **Caché:** `?v=20261209b`. Pendiente: verlo en el S21.

### Ajustes del celular, segunda vuelta, con prueba en el S21 (9 dic)

- **Fila «Luz» de Ajustes (menos de 560 px):** el arco va al centro y el Zzz después de él, también en el DOM. El nido
  queda a 119 px del borde, en lugar de 48.
- **Madrugada → Noche:** desde el nido, jalar a la derecha carga el aro y rebota al arco; soltar antes regresa la luna
  al nido.
- **Vitrina en el celular:** el ramo elegido ya no lleva línea, para no competir con la barra. Su foto sube 3 px y queda
  entera; los demás quedan tenues.
- **Galaxy S21 real** (Chrome, adb, puerto local; capturas privadas):
  - sostener sin menú;
  - ida y regreso jalando;
  - tocar afuera del panel sin abrir ramos;
  - barra nativa visible en la fila del 3D;
  - el ramo elegido cambia con la foto.
  - Resultado: PASS.
- **Caché:** `?v=20261209c`.

### Auditoría Z3 a Z5 y «todo en una vista» en el celular (9 dic)

- **Z3:** la vitrina 3D ya no lleva tarjeta ni píldoras. PASS, medido.
- **Z5:** «Paso N de 4» se funde en 280 ms (sin animación con movimiento reducido). Las demás partes no cambiaban de golpe.
- **Visor de reseñas a 360 y 390:** el marco de la foto guarda su alto, y las flechas quedan en el mismo lugar en las 15
  reseñas (antes saltaban hasta 58 px).
- **Vitrina 3D en el celular:** la fila de ramos va bajo el modelo y el texto del ramo queda solo para el lector de
  pantalla. Del título al botón cabe en una vista del Galaxy S21 real.
- **Barrido a 360 × 716 de las cinco vistas y los dos diálogos:** sin otro control que cambie algo fuera de la vista.
  Redes sigue en revisión (Z4).
- **Caché:** `tanda-2.css?v=20261209e` y `landings.js?v=20261209c`.

### Z4 · Redes sin círculos (9 dic)

- Ignacio eligió la fila de accesos sin círculos.
- Los círculos de antes quedan como estilo interno `data-redes="circulos"`.
- Sonda a 360 y 1280 en los dos modos, con 0 errores de página propios.
- En el Galaxy S21 real, la barrita de la fila se ve y sigue el deslizamiento. Resultado: PASS.
- Caché `tanda-2.css?v=20261209f`.

### Z4 b · Redes con Instagram, Facebook y WhatsApp (9 dic)

- Ignacio eligió B: ícono y nombre lado a lado; desde 1100 px las redes van a la derecha del título.
- Los 9 accesos quedan como estilos internos, `data-redes="nueve"` y `data-redes="circulos"`.
- Sonda en 360, 390, 1024 y 1280 y en los dos modos internos: 0 errores de página propios y ninguna red cortada.
- En el Galaxy S21 real, la fila y la primera publicación caben en la pantalla. Resultado: PASS.
- Caché `?v=20261209g` para `tanda-2.css` y `landings.js`.
- El WhatsApp de la fila de Redes lleva `data-wa-fab-quiet` (decisión 24): un solo WhatsApp por cuadro a 360, 390 y 1280,
  arriba y al bajar. Caché `landings.js?v=20261209h`.

### Arco, Nosotras, sombreado de Noche y tinta de Atardecer (9 dic)

Ignacio reportó dos fallas y pidió dos ajustes.

- **Gestos del arco (falla 1):**
  - Al salir del nido, la luna sigue al dedo por el brinco y por el arco, y cae en la parada más cercana con inercia.
  - Un brinco cortado termina en su lugar, así que jalar otra vez ya no pide un meneo.
  - Sonda táctil a 360 y 1280: Madrugada ←10 se queda; ←32 va a Noche; ←78 va a Atardecer; ←78 y de vuelta → regresa a
    Madrugada. La luna queda a 3–6 px del dedo. La secuencia rápida de 300 ms dio 3 de 3 bien. 0 errores. PASS.
- **Flechas de Nosotras (falla 2):** no se reprodujo, ni en headless ni en el Galaxy S21. Se reforzó: la flecha se recorta
  por su caja y no por su trazo, y al terminar la entrada ninguna nota queda a medias. SKIP como reproducción: falta saber
  en qué equipo y tema pasó.
- **Sombreado de Noche:** el piso, el halo y la sombra del ramo se funden en unos 800 ms al entrar y al salir de Noche,
  sin saltos por cuadro. PASS.
- **Tinta de Atardecer:** en Cómo pedir, Reseñas, Redes y Nosotras todo el texto visible usa el ciruela del catálogo; el
  logo de Cómo pedir también. PASS.
- **Caché:** `tanda-2.css?v=20261209l`, `landings.js?v=20261209i`, `luz-arco.js?v=20261209h`.

### Sin Zzz (decisión 25, 9 dic)

- Todo el cambio pasa por el generador de la tanda 2: `luz-de-tarde.js`, `luz-de-tarde.css`, `luz-cielo.css`,
  `tanda-2.css` y `luz-arco.js`. Ya no queda ningún `.motivo-zzz` ni `.zzz-hogar`.
- **Cabecera (sonda en 360, 400, 560, 768, 1024, 1280 y 1440, Día y Noche):**
  - sin choques ni desborde, y 0 errores de página propios;
  - desde 560 px el grupo mide 144 px;
  - a 1280 y 1440 px el logo recupera 8 px de ancho, y la cabecera crece 4 px.
- **Madrugada sin Zzz:**
  - Con teclado: → desde Noche llega, ← regresa, y el radio marcado es «Madrugada».
  - Con el radio: también llega.
  - El susurro sale bajo el arco a 1280 y sobre el dock a 360.
- **Gestos del arco:** la sonda táctil a 360 y 1280 da los mismos resultados que arriba. PASS.
- `qa-transicion-luces.mjs`: el disparador de Noche a Madrugada es ahora el radio «Madrugada» del arco.
- **Caché:** `luz-de-tarde.js?v=20261209d`, `luz-de-tarde.css` y `luz-cielo.css` `?v=20261209a`,
  `tanda-2.css?v=20261209o`, `luz-arco.js?v=20261209i`.

### TikTok en Redes y luz de la hora al abrir (decisiones 26 y 27, 9 dic)

- **TikTok en la fila (`sonda-z4b-portado.mjs`):**
  - A 360, 390, 1024 y 1280 se ven Instagram, Facebook y TikTok, sin cortes y con 0 errores propios.
  - Los modos `nueve` y `circulos` no cambian.
  - `sonda-z4b-un-wa.mjs`: un solo WhatsApp por cuadro (el flotante), arriba y al bajar.
- **Luz de la hora (`sonda-luz-de-la-hora.mjs`):**
  - La cuenta del `<body>` y `__macaResolveSolar` coinciden en 15 264 de 15 264 momentos (cada 7 días, cada 5 min).
  - Primera visita a las 03:00, 12:00, 18:20 y 21:00: abre en Madrugada, Día, Atardecer y Noche. No pasa por otra luz, y
    tras la música la luz no cambia.
  - Con Día guardado, a las 21:00 abre en Día.
  - Un `ERR_CONNECTION_REFUSED` externo apareció en una sola corrida, cada vez a otra hora: es ajeno al cambio.
- **`qa-luz-de-tarde.mjs`:** los casos de las líneas ~551 y ~623 esperan el viaje de la primera música y quedan por
  adaptar. Se avisó a la sesión principal.
- **Caché:** `landings.js?v=20261209j`, `tanda-2.css?v=20261209q`, `luz-de-tarde.js?v=20261209e`.

### Sombras de Noche en el 3D y fecha del carrusel (decisiones 28 y 29, 9 dic)

- **Ronda 1:** `comparacion.html` con A (hoy), B y C en cada tema. Ignacio eligió B en las sombras y C en la fecha. La
  prueba en frío y la crítica de afuera quedaron en SKIP: LM Studio estaba ocupado con el modelo de otro agente y no se
  carga otro encima.
- **Sombras de Noche (`sonda-sombras-noche.mjs`, a 360 y 1280):**
  - En Día: piso 0.18, halos en 0 y visor 0.55.
  - En Noche: piso 0.62, halos en 1 y visor 0.95.
  - Al cambiar de luz, el halo y el visor suben juntos en unos 900 ms, sin saltos. 0 errores. PASS.
- **Fecha (misma sonda):** las tres primeras barras miden 20–21 px, un renglón a 360 y a 1280. PASS.
- **Caché:** `app.js?v=20261209a`, `landings.js?v=20261209k`, `tanda-2.css?v=20261209r`.

### «Gíralo en 3D» sin saltos (decisión 30, 9 dic)

- **Antes (`sonda-vitrina-salto.mjs`):** al cambiar de ramo, `#showcase-3d-controls` se ocultaba con `display: none`.
  - La tarjeta pasaba de 582 a 524 px a 360 y de 506 a 469 px a 1280.
  - A 1280 el escenario bajaba 11 px y la columna de texto brincaba 12 px cuando la descripción tenía otro número de renglones.
- **Después:**
  - Los controles guardan su lugar y la descripción reserva 2 renglones en la web.
  - A 360, 768, 1024 y 1280 ninguna caja de la maqueta cambia de lugar ni de tamaño; solo los avisos que van encima del escenario.
  - 0 errores. PASS.
- **Caché:** `tanda-2.css?v=20261209t`.

### QA de la landing tras las decisiones 25 a 30 (9 dic, sesión principal)

Se corrieron en el servidor local 8090. La versión final es `tanda-2.css?v=20261209t`, `app.js?v=20261209a`,
`landings.js?v=20261209k`, `luz-de-tarde.js?v=20261209e` y `luz-arco.js?v=20261209i`.

- **PASS:**
  - `qa-regresiones-r10`, `qa-transicion-luces` y `qa-como-pedir --pruebas`, en la versión t.
  - `qa-luz-de-tarde` y `qa-nosotras-taller`, en la versión r, antes del arreglo de la vitrina (decisión 30, solo CSS
    de la vitrina).
  - `qa-letras-madrugada` 5 de 5, con el margen ya corregido.
- **Sonda «un solo WhatsApp»:** en el primer cuadro de Redes solo se ve `#wa-fab` a 360, 390 y 1280. La fila ya no
  lleva WhatsApp (decisión 26).
- **QA puestas al día:**
  - `qa-luz-de-tarde` (decisión 27):
    - A las 21:00 abre en Noche sin viaje, y la primera música no cambia la luz.
    - El viaje Día → Noche con destellos blancos se prueba con el arco desde Día.
    - Media hora antes de la puesta abre en Atardecer; pausar la música no deja capas.
    - Se fue la prueba de «pausa a mitad del viaje de la música», porque ese viaje ya no existe.
  - `qa-letras-madrugada`, «no tapar controles»: ya no cuenta los controles `inert` o con opacidad ≤ 0.05, igual que
    `effectivelyVisible` en la guarda. El falso positivo era el `#wa-fab` oculto al inicio de Cómo pedir (decisión 24).
  - `qa-letras-madrugada`, «no cortarse»: el margen es el de la guarda (`EDGE`), 16 px debajo de 600 px y 24 px arriba.
    La sonda vio una frase entera a 18 px del borde en Redes a 390, mientras aparecía (opacidad de 0.18 a 0.26); la QA
    exigía 24 px en todos los anchos.
- **WARN, letras sobre Instagram:** 2 de 13 corridas de la sonda vieron una frase sobre dos `iframe` de Instagram en
  Redes a 1280 y media página. Las `iframe` cuentan como obstáculo y la guarda apaga la frase con suavidad. Parece una
  carrera con el embebido que crece entre dos mediciones de 250 ms. Queda para la revisión adversarial.
- **WARN, bloque de teclado de Nosotras:** el +4 px sigue en 5 de 17 corridas completas, sin cambio.

## Luz C, Shhh B y Letras C en la landing (decisiones 31 a 33, 9 dic)

Las tres van por los generadores (`node portar.mjs`). Cachés: `luz-arco.js?v=20261209l`, `luz-de-tarde.js?v=20261209g`, `tanda-2.css?v=20261209x` y `letras-madrugada.js?v=20261209a`, esta última dentro de `luz-de-tarde.js`.

- **PASS, Luz C:**
  - el camino es `M 12,24 Q 58,24 104,24` a 1280 y 360;
  - con `data-luz-control="arco"` vuelve `M 12,32 Q 58,-6 104,32` en la web, mientras a 360 sigue la línea;
  - sondas táctiles con 0 errores:
    - jalar a Madrugada (aro 100 %);
    - regreso Madrugada → Noche;
    - teclado y clic a Madrugada en la web.
- **PASS, gestos encadenados cada 300 ms (corregido, `luz-arco.js?v=20261209l`):**
  - Lo que se veía:
    - 3 de 3 corridas terminaban en otra luz; con la variante arco pasaba igual.
    - Con un registro inyectado solo en la sonda (`_depura-rapida.mjs`), el control elegía bien (Atardecer y luego Noche), pero la página se asentaba en Atardecer.
  - Causa: `ir()` decidía con la luz que la página muestra, que sigue en Madrugada mientras el cielo viaja. «Noche» solo quitaba la fase de Madrugada y el viaje a Atardecer seguía.
  - Arreglo: `ir()` usa la luz pedida, `MacaAtmosphere.getState()` (atmósfera y fase).
  - Con el arreglo:
    - Madrugada → Atardecer → Noche termina en Noche (360 ×2 y 1280);
    - Madrugada → Atardecer → Madrugada con 300 ms termina en Madrugada;
    - `sonda-arco-bug1-tactil` (1600 y 300 ms), `sonda-madrugada-regreso` y `sonda-sin-zzz-madrugada` pasan con 0 errores.
  - La lectura a los 300 ms todavía muestra la luz anterior, porque el cielo sigue viajando; la luz final es la pedida.
- **PASS, Shhh B:**
  - en la web sale bajo la luna (`data-donde="luna"`, caja [920, 96, 260, 90] a 1280 y [744, 85, 260, 90] a 1024);
  - en 360 y 390 sale sobre el dock;
  - sin `backdrop-filter`, con las 10 palabras nítidas a los 3.6 s y 0 errores.
- **PASS, Letras C:**
  - un renglón fijo bajo la cabecera a 112 px (360 y 390), 120 px (1024) y 144 px (1280);
  - sigue en el mismo lugar tras bajar 900 px;
  - las palabras se encienden en orden (`--p`) y el escenario queda en z-index 87;
  - `stop()` limpia el renglón y no hay errores.
- **Pendiente:** prueba en frío y crítica externa de las tres (SKIP mientras LM Studio esté ocupado por otro agente); verificación en el S21.

### QA de la landing tras Luz C, Shhh B y Letras C (decisiones 31 a 33, 9 dic, sesión principal)

Se corrieron en el servidor local 8090. La versión es `luz-arco.js?v=20261209l`, `luz-de-tarde.js?v=20261209g`
(letras `20261209a`) y `tanda-2.css?v=20261209x`.

- **PASS:**
  - `qa-regresiones-r10`;
  - `qa-luz-de-tarde`, incluida la luz de la hora a las 21:00 sin viaje;
  - `qa-transicion-luces`;
  - `qa-como-pedir --pruebas`;
  - la sonda «un solo WhatsApp» a 360, 390 y 1280.
- **`qa-letras-madrugada` puesta al día para Letras C:**
  - Por defecto se mide la línea fija en 30 muestras: 5 vistas × 3 alturas × 390 y 1280. Se verifica que:
    - se ve;
    - es un solo renglón;
    - va centrada respecto a `clientWidth`, porque el escenario es fijo y no incluye la barra de scroll;
    - queda dentro de 15 px de margen;
    - va bajo la cabecera y dentro de la pantalla;
    - no tapa la cabecera, Ajustes, el dock ni WhatsApp, comprobado con `elementFromPoint`;
    - no crea overflow.
  - Con movimiento reducido, las palabras de la línea no se mueven, y `stop()` retira la línea y los estados del escenario.
  - Las pruebas de huecos, choques y márgenes de antes siguen corriendo con la variante interna
    `<html data-letras="libres">` (#118).
  - Cada falla de la línea lleva en el mensaje el detalle de su muestra (vista, renglón y coordenadas).
  - Resultado: 10 de 11 corridas PASS. La única falla fue de la variante libres: la frase sobre los `iframe` de
    Instagram, el WARN ya conocido.
- **WARN de entorno, margen de la línea:** la falla volvió una vez con el detalle activo.
  - A 390, la línea salía en `left 0` y `top 17`, sin centrar, y la cabecera medía miles de píxeles. Es la página sin
    una de sus hojas de estilo.
  - Coincide con las cargas que el sistema dejó caer en esas horas: `ERR_NO_BUFFER_SPACE` en Nosotras y una página que
    no terminó de cargar en 10 s.
  - La QA ahora registra `Network.loadingFailed` y falla con la URL caída antes de medir la línea. Así una caída del
    entorno no se confunde con un error de la página.
  - En 6 corridas no hubo cargas fallidas y la línea pasó. La sexta se detuvo por el tiempo de carga.
- **WARN, bloque de teclado de Nosotras:** el +4 px sigue intermitente.
- **Repetidas sobre las elecciones del 10 dic** (Shhh en el dock, viñeta de Atardecer y fundido del fondo del ramo:
  `luz-de-tarde.js?v=20261210a`, `tanda-2.css?v=20261210b`, `luz-arco.js?v=20261209l`).
  - PASS: r10, luz-de-tarde, transición de luces, Nosotras y taller, Cómo pedir, letras 2 de 2 y la sonda de WhatsApp.
  - La caché no cambió durante la corrida.
  - Ninguna QA versionada lee el Shhh, `.cielo-et` ni el `::backdrop` del ramo.
- **Repetidas sobre barra C, arco B y tinta B (10 dic).**
  - **Versión `tanda-2.css?v=20261210e`:** `qa-letras-madrugada` FALLÓ, con razón. A 390 la línea quedaba 12 a 13 px a
    la derecha del centro porque la etiqueta `.barra-tip` de Ajustes ensanchaba la página.
  - **Versión `tanda-2.css?v=20261210f`:** la tanda 2 ya lo había corregido; `.barra-tip` solo existe con hover y desde
    900 px.
  - **PASS sobre la versión f** (`luz-arco.js?v=20261210a`): luz-de-tarde (mide la marca recortada y el diseño a 360),
    r10, transición, Cómo pedir, la sonda de WhatsApp y letras 3 de 4.
  - **Nosotras:** pasó retratos, cierre, taller, tienda y avance en los cuatro anchos. Solo queda el +4 px del bloque
    de teclado.
- **Causa de las caídas del entorno:** el servidor local es `python -m http.server 8090` (desde el 7 dic), con una cola
  de solo 5 conexiones (`request_queue_size`). Cuando las QA y las sondas de la tanda 2 corren a la vez, rechaza
  conexiones. Así se explican:
  - el `net::ERR_CONNECTION_REFUSED` de `luz-arco.js` y `luz-interacciones.js` que vio la QA de letras;
  - el tiempo agotado esperando la foto de Daniela en Nosotras;
  - la línea sin estilo.

  Con la página ya cargada, la foto y `.has-founder-motion` están listas al primer segundo, a 1440 y a 360. No es un
  error de la página.
- **Repetidas sobre las ramas de Atardecer (10 dic):** `ramas-tarde.js?v=20261210c`, GSAP 3.15.1 en `vendor/gsap/` y
  `tanda-2.css?v=20261210g`. Se corrieron después de que la tanda 2 terminó sus sondas, sin compartir el 8090.
  - PASS:
    - `qa-luz-de-tarde`: la rama se ve en Atardecer (opacidad > 0.5) y queda por debajo de 0.05 en Noche y en las
      sublandings;
    - r10;
    - transición de luces;
    - letras 2 de 2;
    - Cómo pedir 2 de 2;
    - la sonda de WhatsApp.
  - **Nosotras:** pasó los cuatro anchos; solo queda el +4 px del bloque de teclado.
  - **Una corrida de Cómo pedir** vio `Could not establish connection. Receiving end does not exist.`, un mensaje de
    las extensiones internas del perfil de Edge en 9229. La página no usa `chrome.runtime`. Repetida dos veces, sin
    errores.
  - **Licencia de GSAP:** Ignacio confirmó en el chat de la sesión principal (10 dic) que autorizó la licencia
    «no charge» de GreenSock para `vendor/gsap/`.
- **Repetidas sobre el «Shhh…» sin corte y una vez por carga (10 dic):** `luz-de-tarde.js?v=20261210b` y
  `tanda-2.css?v=20261210i`, después de que la tanda 2 terminó sus sondas.
  - PASS: r10, luz-de-tarde, transición, Nosotras y taller (los cuatro anchos y el bloque de teclado), letras 2 de 2,
    Cómo pedir (0 errores) y la sonda de WhatsApp.
  - Ninguna QA versionada dependía de la marca `motivo-madrugada-egg` de sessionStorage.
  - La caché no cambió durante la corrida.
- **Repetidas sobre el «Shhh…» anclado desde abajo en el celular (10 dic):** `luz-de-tarde.js?v=20261210c` y
  `tanda-2.css?v=20261210j`.
  - PASS: luz-de-tarde, r10, transición, letras 2 de 2 y la sonda de WhatsApp.
  - Nosotras y Cómo pedir cayeron en la primera corrida por `net::ERR_CONNECTION_REFUSED` de `app.js` en el 8090: el
    servidor de cola corta, sin ninguna página de la QA conectada en ese momento.
  - Repetidas enseguida: PASS las dos, Nosotras en los cuatro anchos con el bloque de teclado y Cómo pedir con
    0 errores.
- **Repetidas sobre filtros cortos, divisor y cabecera +42 px desde 1240 (10 dic):** `tanda-2.css?v=20261210l`.
  - PASS:
    - luz-de-tarde, que toca el arco de la cabecera ya desplazado;
    - r10;
    - transición;
    - Cómo pedir, con 0 errores, el filtro y 22 ramos en «Todos»;
    - la sonda de WhatsApp;
    - letras 1 de 2. La otra cayó en la variante libres por el WARN de Instagram, no en la línea.
  - **Nosotras:** PASS en los cuatro anchos; queda el +4 px del bloque de teclado.
  - **Hallazgo de entorno en el Edge de las QA (9229).** Tenía varias pestañas abiertas y `qa-nosotras-taller` y
    `qa-como-pedir` se conectan a la primera pestaña `page` que encuentran:
    - una de la landing con unas 3 horas en segundo plano;
    - otra que dejó un Cómo pedir cortado por `timeout`;
    - páginas de bienvenida de extensiones.

    El resultado fue un tiempo agotado esperando la foto de Daniela y un Cómo pedir colgado tras «Teclado». Además, el
    perfil trae extensiones: un bloqueador da `ERR_BLOCKED_BY_CLIENT` a `ad.doubleclick.net` desde los embebidos, y
    los mensajes `Receiving end does not exist` vienen de ellas. Se dejó una sola pestaña en `about:blank` y las dos
    QA pasaron.
  - Como regla para las corridas siguientes: una sola pestaña en 9229 antes de correr.

## QA de la landing tras letra H, K-37 B y ramos apagados (10 dic, sesión principal)

Versiones: `tanda-2.css?v=20261210p`, `app.js?v=20261210a`, `ramos.json?v=20261210a`,
`luz-de-tarde.js?v=20261210l`, `letras-madrugada.js?v=20261210l` y `letras-madrugada.css?v=20261210k`.

- **QA adaptadas a decisiones aprobadas, sin aflojarlas:**
  - **`qa-letras-madrugada`:** mide la letra H, que ahora es la predeterminada, y el renglón de Letras C con
    `data-letras="linea"`.
    - Una frase solo cuenta como «encima de un control» si `elementFromPoint` en el centro del cruce cae en la capa
      de letras. Las capas tienen `pointer-events: none`, así que se encienden solo durante la medida. Antes contaba
      que las cajas se tocaran.
    - El silencio largo se mide a los 110 s: la H deja «Ramos hechos a mano…» hasta 8 s, con tope
      `MAX_PHRASE_SECONDS`.
    - Las cargas fallidas ahora fallan la prueba como entorno.
  - **`qa-como-pedir`:** la cuenta de ramos sale de `ramos.json`. Con `"habilitado": false` en `gerberas-redondo` y
    `gerbera-corazn` quedan 20 habilitados y 13 redondos, contados por la técnica escrita. Se agregó que ningún ramo
    apagado salga en la vitrina.
- **PASS:**
  - letras 3 de 3: H visible en 30 de 30 muestras, 0 frases encima de controles, 0 cortes; renglón vivo en 30 de 30,
    0 controles tapados;
  - Cómo pedir con 20 ramos, 13 redondos y 0 errores;
  - r10;
  - luz-de-tarde;
  - transición;
  - Nosotras en los cuatro anchos, esta vez sin el +4 px del bloque de teclado;
  - la sonda de WhatsApp: solo `wa-fab` en Redes a 360, 390 y 1280.
- **Entorno:**
  - Cómo pedir volvió a dar `Receiving end does not exist`, el mensaje que viene de las extensiones del perfil.
  - El Edge de 9229 se relanzó con un perfil nuevo, con `--disable-extensions` y
    `--remote-debugging-address=127.0.0.1`.
    - Sin esa dirección escuchaba solo en `[::1]` y las QA, que se conectan a 127.0.0.1, dieron `ECONNREFUSED`.
    - Con el perfil limpio, Cómo pedir y Nosotras pasaron con 0 errores.
- **Letra H versión m, «nunca dos frases a la vez» (aprobada por Ignacio, 10 dic):** `letras-madrugada.js?v=20261210m`
  y `luz-de-tarde.js?v=20261210m`.
  - `qa-letras-madrugada` suma el recorrido de la canción entera, cada 0.1 s con la posición fija y dos cuadros por
    paso. Cuenta las frases con opacidad > 0.03, sin cajas de medida ni ecos, y falla si en algún paso hay dos.
  - PASS 2 de 2:
    - 1742 pasos, 1166 con frase y como máximo 1 frase a la vez;
    - H visible en 29 de 30 muestras, 0 encima de controles, 0 cortes;
    - renglón vivo en 30 de 30.
  - luz-de-tarde: PASS.
  - Coincide con la sonda de la sesión de la letra: a 4×, 0 cuadros con dos frases (7968 a 360, 8746 a 1280).

## Prueba en el S21 de Luz C, Shhh B, Letras C y el arreglo de gestos (10 dic, madrugada)

Chrome 158 del S21 por adb (`reverse` del 8090 y DevTools por `forward`), sin servicios externos. Toques reales del sistema (`input motionevent`): los toques por CDP no llegan al control en el Chrome de Android. Capturas privadas en `tanda-2-detalles/capturas/s21-9dic-noche/`. Sondas `s21-luz-shhh-letras.mjs` y `_s21-shhh.mjs`. Al terminar se quitaron `reverse` y `forward`.

- **PASS, Luz C:** en Ajustes el control mide 256 × 67 y la luna 40 px. Jalar a la derecha pasa a Madrugada. Madrugada → Atardecer → Noche con 300 ms termina en Noche. 0 errores.
- **PASS, Letras C:** renglón a 112 px; después de bajar 900 px sigue en el mismo lugar con la línea siguiente.
- **PASS, vitrina:** al cambiar de ramo, las 7 piezas medidas se quedan quietas.
- **PASS, Redes:** el enlace de TikTok está visible.
- **PASS, luz de la hora:** sin preferencia guardada, a las 4:18 abre en Madrugada sin música.
- **Atardecer:** la tinta ciruela se ve en la portada y el catálogo (capturas 08 y 09).
- **FAIL → corregido, Shhh tapado por el panel:**
  - Si Madrugada se elige con la luna de Ajustes, el panel sigue abierto y tapaba el «Shhh…»; solo asomaba la frase, sobre «Ver ramos».
  - Ahora sale al cerrar el panel, si sigue la Madrugada (`luz-de-tarde.js?v=20261209h`, por `portar.mjs`).
  - S21: con el panel abierto, 0 susurros en 4 s; al cerrarlo sale sobre el dock, 14 px arriba.
- **WARN, Shhh sobre los botones de la portada (S21, 360 × 717):** sin la caja, el texto crema sobre «Pide tu ramo por WhatsApp» no se lee bien. La sombra del celular se oscureció (`tanda-2.css?v=20261209y`), pero el botón crema sigue asomando. Ronda corta para Ignacio: `prototipos/shhh-movil/comparacion.html` (A sube sobre los botones, B dentro del dock, C en el cielo del domo).

## Shhh dentro del dock y viñeta B «la luz viene del sol» (10 dic)

Ignacio eligió en las rondas `shhh-movil` y `vineta-tarde`: «B Shh dentro del dock» y «B la luz viene del sol». Se pasaron a la landing por `portar.mjs` (`luz-de-tarde.js?v=20261210a`, `tanda-2.css?v=20261210b`). Sondas: `_dock-vineta.mjs` (Edge) y `_s21-dock-vineta.mjs` (S21).

- **PASS, Shhh en el dock:**
  - En Edge a 360 × 717 y 390 × 844, el susurro ocupa el mismo rectángulo que el dock y las pestañas bajan a 0; al irse, el dock pierde `.con-susurro` y las pestañas vuelven a 1.
  - En el S21 (toque real) da el mismo resultado: 8, 644, 344 × 58.
  - En la web sigue bajo la luna.
- **PASS, viñeta B:**
  - En Atardecer, luz cálida arriba a la derecha y sombra abajo a la izquierda; `.cielo-et` oculto.
  - Entra a lo largo del viaje del cielo: 0 → 1 en ~1.3 s, sin saltos, a 360, a 1280 y en el S21.
- **FAIL → corregido:**
  - La transición CSS de 1.4 s del prototipo, puesta sobre la animación del cielo, reiniciaba la viñeta desde 0 al terminar el viaje a 360 px.
  - Se quitó; la viñeta la anima solo `luz-cielo.js`.
- **PASS, ramo abierto:**
  - El `::backdrop` entra con un fundido de 560 ms (`@starting-style`): 0 → .5 → .85 → 1 en 320 ms.
  - Sale en 250 ms con `.is-closing`.
  - Probado en Edge y en el S21.
- **SKIP:** prueba en frío y crítica externa (LM Studio ocupado por el modelo de otro agente).

## Barra superior C, arco B en Noche y tinta B en Atardecer (10 dic, tarde)

Ignacio eligió en las rondas `barra`, `arco-noche` y `tarde-tinta`, que salieron de sugerencias de Gemini: «C», «B» y «B». Se pasaron a la landing por `portar.mjs`: `tanda-2.css?v=20261210e` y `luz-arco.js?v=20261210a`, con las etiquetas de los íconos. Antes de prototipar se midió: el logo ya empezaba donde el título, la luz ya terminaba donde el domo, los íconos ya medían 48 × 48 y la barra no es fija, así que lo de la barra al bajar no aplica. Sonda: `_verificar-10dic-c.mjs`; capturas privadas en `capturas/portado-10dic-c/`.

- **PASS, barra C** (1280 en las cuatro luces, 1024 y 360):
  - El riel de la luz queda en el eje del menú (57 contra 56 px).
  - Los enlaces que no estás viendo quedan al 74 % y hay una línea fina entre el menú y los controles.
  - Arriba va solo «MACA» (alto 73 px en la web y 52 en el celular); el nombre completo sigue en el pie y en el texto alternativo.
  - Los tres íconos tienen su etiqueta: aparece al pasar el mouse o con el teclado, se va al salir y cambia al tocar («Música: apagada» → «Música: encendida»).
  - Sin errores de consola.
- **PASS, arco B:**
  - En Noche y Madrugada el nicho se hunde hacia la base, con foco champaña o perla, repisa, sombra de contacto y ramos al 93 %. Coincide con el prototipo a 1280 y a 360.
  - En Día y Atardecer no cambia: los colores del nicho quedan en 0 y el filtro de los ramos es equivalente al de antes.
  - Entra con el fundido de la luz: de Día a Noche, el fondo del nicho pasa de 0 a .34 y el desenfoque del piso de 0 a 6 px, con valores intermedios.
- **PASS, tinta B** (1280 y 360, en la parte más oscura del catálogo):
  - Tipo de ramo y filtros sin elegir en #5E4647 (entre 5.2 y 6.5:1; antes, entre 4.0 y 5.0:1). El tipo de ramo va a peso 500.
  - La línea bajo cada ramo pasa a rgba(60, 36, 40, .22).
- **FAIL → corregido** (`tanda-2.css?v=20261210f`):
  - En el celular, la etiqueta invisible del ícono de Ajustes se salía por la derecha. La página se ensanchaba (alto de pantalla 856 en lugar de 800) y el dock quedaba abajo, fuera de la pantalla.
  - Las etiquetas ahora solo existen con mouse y a 900 px o más.
  - La sonda comprueba que la página no se ensanche a 1280, 1024, 768, 390 y 360: PASS.
- **SKIP:** prueba en frío. Solo cambian luces y tintas que ya existían, y en el celular la barra solo pierde el subtítulo del logo.

## Ramas de Atardecer portadas (10 dic)

Ignacio eligió en la ronda 2 «1. Las flores = C con B como alternativa […] 5. Ramas u otra cosa? = B con A como
alternativa». En el celular eligió «C, abrazan el arco».

Lo que se porta:
- Gerberas, colores del atardecer, desde abajo, caen con el viento y con su sombra.
- En el celular, la rama abraza el arco del héroe y hay relevo a las orillas, de 128 px y al 50 %.
- Las alternativas quedan como estilos internos (`data-ramas-*`, #118, en `landing/README.md`).
- `data-ramas="casa"` deja las ramas de antes.

Archivos:
- `landing/ramas-tarde.js?v=20261210c`, generado por `portar.mjs` desde `prototipos/portar/ramas.js`, que parte del motor
  de la ronda 3.
- GSAP 3.15.1 en `landing/vendor/gsap/` (núcleo, DrawSVG y MorphSVG) con `LICENCIA.md`; licencia estándar «no charge».
- `tanda-2.css?v=20261210g`: solo agrega reglas.

Sonda `_verificar-ramas.mjs` en Edge: **TODO PASS** (35 comprobaciones).
- **PASS** 1280:
  - las dos orillas crecen al 68 % con hojas, gerberas y sombra;
  - sin microsalto: 0.11 px por cuadro como máximo después de los primeros 300 ms;
  - en Noche caen y quedan en 0 a los 2 s;
  - al volver a Atardecer, también a media caída, crecen enteras otra vez.
- **PASS** 360 y 390:
  - arriba, la rama abraza el arco (0.92) y las orillas quedan en 0;
  - en el catálogo crecen las orillas al 50 %, y en la vista Cómo pedir al 40 %;
  - de vuelta arriba se apagan;
  - en Noche todo queda en 0 a los 2.4 s, cuando mide `qa-luz-de-tarde.mjs`.
- **PASS** movimiento reducido: el arco aparece ya crecido.
- **PASS** variantes juntas a 1280 y 360: rosas, tinta, centro, sin sombra y «regresa» en 0 a los 2.4 s.
- **PASS** `data-ramas="casa"`: quedan las ramas de antes.
- **PASS** la página no se ensancha y no hay errores en la consola en ningún caso.

Fallas propias, corregidas antes del PASS:
- Al volver a Atardecer a media caída, los tallos quedaban a medias: ahora la rama crece otra vez desde la base.
- La caída terminaba a los 2.25 s y en el celular la luz cambia 0.5 s después del toque: ahora la rama se apaga a los
  1.55 s de la salida.

**SKIP** con motivo:
- Prueba en frío: es la combinación que Ignacio ya eligió parte por parte, y las cuatro opciones del celular pasaron la
  prueba en frío y la del primer vistazo el 10 dic.
- S21 real: queda para la tanda de pruebas en el teléfono.

## QA de la vitrina K-38 D y su variante con flechas (10 dic, sesión principal)

Versiones: `tanda-2.css?v=20261210k38`, `app.js?v=20261210k38` (también el `ramos.json`), `luz-de-tarde.js?v=20261210m`.
La sonda está en el scratchpad de la sesión (`sonda-k38.mjs`): Chrome propio sin extensiones, a 390 × 844 y
1280 × 800, sobre D y sobre `<html data-vitrina="flechas">`.

- **PASS, D:**
  - la vitrina abre en Lyla, el ramo con `"vitrina": true`;
  - no se ve la lista;
  - `#showcase-3d-controls` sigue sin el atributo `hidden`;
  - «Pausar» no se ve, pero se alcanza con Tab: al enfocarlo mide 82 × 48, tiene `:focus-visible`, queda dentro de
    la pantalla tras el desplazamiento suave y nada lo tapa;
  - con `app.js?v=20261210k38` tocar el ramo detenía el giro y el botón pasaba a «Girar». Ignacio lo cambió («K-38 D ·
    sigue girando», `app.js?v=20261210k38b`): ahora el ramo sigue girando y el botón queda en «Pausar» con
    `aria-pressed="true"`;
  - sin flechas y sin desborde horizontal.
- **PASS, flechas:**
  - dos flechas de 48 × 48 dentro del escenario y de la pantalla, encima de todo;
  - «siguiente» pasa de Lyla a Alexia y «anterior» vuelve a Lyla;
  - las flechas no detienen el giro.
- 0 errores de JS y 0 respuestas 4xx/5xx en las tres corridas de la sonda.
- **QA versionadas sobre D: PASS**
  - Cómo pedir, con 20 ramos, 13 redondos, la línea dorada 2D→3D y 0 errores, sin cambios en la QA;
  - r10;
  - luz-de-tarde.
- **Falla de la sonda, no de la página:** una corrida agotó el tiempo esperando que «siguiente» cambiara de ramo.
  Tocaba con las coordenadas medidas antes de que el Tab moviera la página. Se mide de nuevo justo antes de tocar;
  después pasaron 2 de 2.
- **Sobre `k38b`:**
  - Cómo pedir: PASS con 0 errores.
  - Sonda: PASS 2 de 2 en las cuatro combinaciones, con 0 errores de JS y 0 respuestas 4xx/5xx.
  - Antes hubo tres corridas con tiempo agotado esperando el modelo a 1280:
    - dos coincidieron con una sonda de la tanda 2 en el 8090;
    - la tercera, sola, quedó en `scrollY` 0 con la vitrina fuera de pantalla.
  - Causa, de la sonda: `Page.navigate` vuelve antes de cambiar de documento, así que la espera leyó la página anterior
    y el desplazamiento se perdió. Un rastreo de `scrollTo` y `scrollIntoView` en 4 cargas limpias no encontró nada
    que regrese la página arriba. La sonda ahora marca la página vieja y espera a que desaparezca la marca.

## Tarea 9.7: prueba en frío, crítica de afuera y revisión de dos mitades (10 dic, sesión lateral)

Incluye lo aplicado después de la QA de K-38:
- «Seis tiempos» se va entero antes de las preguntas (`landings.js?v=20261210s6`);
- en el ramo abierto y en «Gíralo en 3D» ya no se ven «Cargando vista 3D…», «Arrastra para girar» ni «Pausar»
  (`tanda-2.css?v=20261210sh`, `app.js?v=20261210c3g`). Lo pidió Ignacio; los errores sí se ven y «Pausar» aparece con
  Tab.

Las sondas de cada arreglo dieron 0 errores, en las 4 luces y a 360 y 1280. El detalle está en `BITACORA.md`, en la
carpeta privada de la tanda 2.

**Prueba en frío y primer vistazo**
- Son señales, no compuertas.
- Corrieron con Gemma local, con una persona florista que conoce la tienda.
- Capturas a 360 × 800 en Día, en la carpeta privada `capturas/frio-97/`.

| Pantalla | En frío | Primer vistazo | Lectura |
|---|---|---|---|
| Inicio (K-30 G) | PASA | FALLA, aceptado por Ignacio | Ve el ramo y «Pide tu ramo por WhatsApp» antes que el título. Es la misma falla del 8 dic, cuando el botón era dorado |
| Catálogo (Z2 C) | PASA | PASA | Ramos, luego el filtro |
| Resumen «¿Cómo pedir?» (Z1 A) | PASA | FALLA, aceptado por Ignacio | El botón oscuro de abajo va antes que el título y los pasos |
| Ramo abierto en 3D, sin «Pausar» ni avisos | FALLA | PASA | Entiende el propósito y la acción. La falla viene de la persona, que duda si la pantalla es para la clienta o de la app interna; no es un defecto de la pantalla |

**Crítica de afuera de Z1 y Z2 (Gemma local, solo texto)**
- Su ronda la tenía en SKIP.
- Elegiría Z1 A, que es la de Ignacio, y Z2 B.
- Riesgos que señala:
  - Z1 A puede perder jerarquía porque las líneas son muy finas.
  - En Z2 C, la repisa de 1 px puede leerse como error o como caja implícita.
- Z2 B pone el tipo en dorado, lo que choca con «un dorado por vista»; Ignacio eligió Z2 C.
- K-30 ya tenía su crítica (`prototipos/portada/critica-gemma.md`).

Cada FALLA del primer vistazo de 9.7 queda aceptado por Ignacio (10 dic: «acepto las 2 fallas»).

**SKIP, revisión adversarial de dos mitades**
- Las tareas de código y diseño están listas, sin imágenes ni carpetas privadas, en `revision-adversarial/` de la
  carpeta privada de la tanda 2.
- Codex llegó a su límite de uso hasta el 10 dic a la 1:57.
- OpenCode Go llegó a su límite semanal.
- No se usan modelos gratis de terceros con el código del proyecto.
- Ignacio la dejó para después (10 dic: «para después»). La 9.7 sigue abierta.

## QA tras «Seis tiempos», sin «Cargando vista 3D…» y sin «Pausar» ni «Arrastra para girar» (10 dic, sesión principal)

Versiones: `landings.js?v=20261210s6`, `app.js?v=20261210c3g` y `tanda-2.css` de `c3g` a `sh`. La corrida empezó
con `tanda-2.css` en `c3g` y la tanda 2 publicó `sh` a la mitad. Ese cambio es solo CSS; la sonda de la vitrina y del
modal se repitió completa sobre `sh`.

- **QA versionadas, sin cambios: PASS.**
  - Cómo pedir, con el teclado en la guía y las preguntas, 20 ramos y 0 errores;
  - r10, que incluye los controles 3D móviles del modal y «Ver foto»;
  - luz-de-tarde;
  - transición;
  - Nosotras.
  - Ninguna QA buscaba `#dialog-3d-status`, `#showcase-status`, «Cargando» ni el aviso de arrastre.
- **Sonda de la vitrina y del modal, sobre `sh`: PASS 2 de 2.** Corre a 390 y 1280, sobre D y sobre flechas.
  - Vitrina: abre en Lyla; tocar el ramo no detiene el giro; las flechas van de Lyla a Alexia y vuelven.
  - Modal abierto con toques reales:
    - «Ver foto» queda centrada, con 0 px de desvío;
    - «Pausar» no se pinta: `#dialog-3d-controls` queda en 1 × 1 px y recortado mientras nada tiene foco de teclado;
    - ningún aviso de pausa, arrastre o carga queda a la vista;
    - con Tab, «Pausar» del modal aparece en 82 × 48 con `:focus-visible`.
  - 0 errores de JS y 0 respuestas 4xx/5xx.
- **Dos falsos positivos de la sonda, corregidos:**
  - La sonda daba «Pausar» como visible porque el botón conserva su caja aunque el contenedor de 1 × 1 px lo recorte.
    Ahora un ancestro recortado de ≤ 2 px cuenta como «no se ve».
  - Abrir el modal con `.click()` después de usar Tab deja la modalidad en teclado. Ahora se abre con toques reales.
- **Entorno, no la página:** en la sonda, la página de 1280 que sigue a la de 390 en la misma pestaña a veces amanece en
  `scrollY` 0 y hay que volver a desplazarla. La sonda lo anota en `rescroll`, una vez por corrida.
  - No se reproduce en 18 cargas limpias alternando anchos, con `scrollTo`, `scrollIntoView`, `focus`, `hashchange` y
    los saltos de `scroll` rastreados.
  - Cambiar de ancho con la página abierta, de 1280 a 390 y de vuelta, tampoco la regresa arriba.

## Pasada de producción para el celular (10 dic, sesión lateral de rendimiento)

Pedido de Ignacio: dejar la landing lista para producción sin cambiar diseño ni animaciones, con prioridad en el
celular. Sondas privadas `_rendimiento.mjs`, `_perfil.mjs`, `_animando.mjs` y `_luz-vt.mjs` (carpeta `_sondas` de la
tanda 2); resultados en `docs/residencia/private/diseno/rendimiento/` (no versionado). `360×800`, CPU 4×, red de
1.6 Mbps con 150 ms, mediana de dos rondas:

| Momento | Antes | Después |
|---|---:|---:|
| Carga: tiempo bloqueado (TBT) | 2 086 ms | **563 ms** (−73 %) |
| Carga: tareas largas / nodos | 9.5 / 3 709 | **3 / 2 717** |
| Cambio Día → Noche: cuadros por segundo / tiempo bloqueado | 32 / 1 292 ms | **78 / 165 ms** (−87 %) |
| Cambio Noche → Atardecer: cuadros por segundo / tiempo bloqueado | 35 / 1 248 ms | **102 / 15 ms** (−99 %) |
| Cortina entre secciones: cuadros por segundo / tiempo bloqueado | 41 / 1 222 ms | **89 / 234 ms** (−81 %) |
| Ramo 3D del celular / canciones del celular | 41.3 / 10.1 MB | **22.8 / 6.8 MB** |

Causas encontradas y arreglos:
- `stepCosmos` leía `innerWidth` en cada cuadro y obligaba a recalcular toda la página: 1 758 → 25–117 ms por cambio
  de luz. Ahora el tamaño se guarda y cambia con `resize`.
- Las ramas de Atardecer (2 089 piezas SVG) se recalculaban en Día y Noche: se duermen con `display: none` y se
  construyen en un rato libre (`requestIdleCallback`) o al llegar a Atardecer. Elementos por recálculo: 3 237 → 1 148.
- `body:has(#audio-settings:not([hidden])) …` se cambió por `html[data-ajustes]`.
- En el cambio Día → Noche corrían 118 transiciones de color a la vez (`_animando.mjs` a los 700 ms). En el celular,
  `voltearLuz()` usa View Transitions: 0 transiciones propias y un solo fundido en la GPU. Recálculo de estilos
  1 258 → 929 ms y cuadros animados 1 113 → 630 ms en la traza. Las capturas a 0, 180, 360, 560, 1 200 y 3 200 ms
  con y sin el cambio se ven iguales (`rendimiento/vt/hoja-dia-noche.png`).
- Celular: ramas de las orillas quietas y sin sombra (el arco del héroe la conserva); cortina 1 220 → 1 075 ms; copias
  ligeras de los 22 ramos 3D (41.3 → 22.8 MB) y de las canciones (10.1 → 6.8 MB); el huevo cantado de Madrugada y sus
  letras solo en computadora (Ignacio).
- «Lyla» con `reparar_huecos.py`: la mancha negra de atrás desaparece (vistas previas en el scratchpad de la sesión).

Lo que no cambió: la primera pintura (3.4 s con esa red) y el peso inicial (1.6 MB). Lo que sigue pesando y se dejó por
diseño: el crecimiento de las ramas con GSAP y el viaje del cielo. Pendiente: revisión de dos mitades de esta pasada
(5.6/6.9) y la prueba en el S21.

## QA completa sobre la pasada de producción, commit 10e1500 (10 dic, sesión principal)

Versiones: `app.js?v=20261210p10`, `tanda-2.css?v=20261210p10`, `luz-interacciones.js?v=20261210p10`,
`landings.js` y `landings.css?v=20261210co`, `luz-de-tarde.js?v=20261210vt`, `luz-de-tarde.css?v=20261210vt2` y
`ramas-tarde.js?v=20261210lz`. En el árbol solo queda sin commit un comentario de `styles.css`.

- **`qa-letras-madrugada` adaptada a la decisión de Ignacio** (10 dic: voz y letras de Madrugada solo de
  computadora, > 679 px).
  - La H y el renglón se miden a 768 × 1024, el ancho más angosto con huevo, y a 1280 × 800. El movimiento
    reducido se mide a 768.
  - A 390 × 844 la prueba fuerza el huevo y comprueba que no se piden la voz cantada, la fuente ni
    `letras-madrugada.*`, que el escenario no se activa y que no hay ninguna frase.
- **PASS:**
  - **letras, 2 de 2:**
    - H visible en 26 de 30 muestras, 0 frases encima de controles, 0 cortes;
    - renglón vivo en 30 de 30;
    - recorrido de la canción: 1742 pasos y como máximo 1 frase a la vez;
    - celular: 0 cargas del huevo, escenario inactivo, 0 frases.
  - **Cómo pedir:** teclado en la guía y las preguntas, 20 ramos (13 redondos), línea dorada 2D→3D y 0 errores.
  - **Sonda de la vitrina y del modal:**
    - a 390 y 1280, sobre D y sobre flechas, sin ningún reintento de desplazamiento;
    - «Ver foto» centrada, «Pausar» sin pintar y ningún aviso de pausa, arrastre o carga a la vista;
    - las flechas van de Lyla a Alexia y vuelven;
    - 0 errores.
  - **WhatsApp:** solo `wa-fab` en Redes a 360, 390 y 1280.
  - **Las demás QA:** Nosotras, r10, luz-de-tarde y transición.

## Aceptación de los FALLA viejos y prueba en el S21 (9 dic)

Ignacio, 9 dic: «Acepto los falla viejos, ya lo probé en el S21 y si mejoro muchísimo el rendimiento». Cada FALLA
anterior de la prueba en frío y del primer vistazo (rondas del 6 al 8 dic) queda aceptado por Ignacio, y él probó la
pasada de producción (10e1500, 920951d) en el S21.

## Revisión adversarial de dos mitades (red team, 10 dic)

Sesión lateral de Claude en contexto limpio, sobre `sdd/issue-195-landing-lights-whole-page` en `0e7ccae` (diff
`main...HEAD` de `landing/` y de este cambio). Codex no tenía cuota. Solo se buscó refutar: no se corrigió nada. Las
sondas corrieron en un Chrome propio (puerto 9260), una a la vez, contra el servidor de 8090. Las capturas, las sondas y
los registros quedan en el scratchpad de la sesión, fuera del repositorio. Las decisiones de diseño de Ignacio no cuentan
como hallazgos.

Resumen: **0 Blocker, 2 Major, 8 Minor y 2 Question.**

### Hallazgos

| ID | Severidad | Hallazgo | Reproducción | Archivo:línea |
|---|---|---|---|---|
| RT-C01 | Major | El delta de la spec describe un diseño anterior al que se entregó. Si se archiva así, la spec principal pide cosas que ya no existen. | `grep -n Zzz specs/landing-sound-cues/spec.md`: 9 renglones. Sus requisitos contra el código y el diseño: **(a)** «Madrugada en Noche» y sus escenarios piden el botón Zzz, retirado en la decisión 25. **(b)** «Descubrimiento lunar» pide 600 ms, pero el escenario de la línea 236 y el código dicen 1,5 s. **(c)** «Luz en el engrane del celular» pide un interruptor de 48 px por debajo de 520 px; se entregó la línea de Luz C con 4 radios en Ajustes, por debajo de 560 px (decisión 31). **(d)** «Primera música según el sol»: desde la decisión 27, la página abre en la luz de la hora y la música ya no cambia la luz. **(e)** «Guiño de Madrugada» pide «Shhh… las flores siguen dormidas. Tú elige con calma.», anclado al Zzz y que se va al interactuar. El código dice «…las flores duermen hasta las 10:30. Elige con calma.», sale junto a la luna (decisión 32) y no se va al interactuar. **(f)** «Noche en el teléfono de referencia» empieza con «aparece el Zzz». **(g)** «Luz de tarde» habla de un control de tres estados; el control tiene 4 radios. Esperado: el delta dice lo que se entregó. El árbol de trabajo ya corrige pétalos y lianas, pero nada de esto. | `spec.md:5`, `:7-12`, `:32-34`, `:109-132`, `:212-214`; `luz-arco.js:39`; `luz-de-tarde.js:1578` |
| RT-C02 | Major | Contraste durante el viaje: la spec pide que el título pase **a lo más 0,1 s** por debajo de 3:1. Con View Transitions sigue debajo 0,15 a 0,3 s. El WARN 5.2 («Ignacio decide si se acepta o se acorta ese cruce») sigue sin decisión: la aceptación del 9 dic habla de los FALLA de la prueba en frío, no de este WARN. **Cierre (10 dic):** cruce aceptado por Ignacio («acepto los fallos»); la spec pide ahora a lo más 0,35 s (ver «Cierre del red team»). | Sonda con capturas seguidas del h1 de Inicio durante el cruce. El contraste se toma con los percentiles 3 y 97 de luminancia de la caja. Cuatro cruces medidos: **(1)** Día → Noche a 390: unos 160 a 230 ms bajo 3:1, mínimo 1,71. **(2)** Noche → Día a 390: unos 200 ms, mínimo 1,41. **(3)** Atardecer → Noche a 390: unos 300 ms, mínimo 1,01. **(4)** Día → Noche a 1280: unos 150 a 200 ms, mínimo 1,51. En reposo, todo pasa. Dos salidas: Ignacio acepta el cruce y el escenario se reescribe, o se acorta el cruce de la tinta. | `spec.md:86-88`; `luz-de-tarde.js:1333` (`voltearLuz`); `luz-de-tarde.css:1990-1994` |
| RT-C03 | Minor | WCAG 2.2.2 (pausar lo que se mueve): CR-06, en este cambio, quitó la pausa táctil de la marquesina. En el celular la marquesina (32 s y 38 s, sin fin) no tiene ninguna forma de pausarse. Pétalos, ramas y cielo tampoco tienen pausa en la página. Solo queda `prefers-reduced-motion` del sistema. | 390 × 844, Día, Inicio: un toque en la marquesina no la detiene. Con el puntero fino sí se detiene al pasar encima. | `landings.css:1979-1984` |
| RT-C04 | Minor | La luz de la hora compara la hora local del aparato con el sol de Zamora (UTC−6). Un aparato en otra zona abre en otra luz. | Mismo instante (10 dic, 20:00 en Zamora), con `Emulation.setTimezoneOverride` y `MacaLuzDeLaHora`. Ciudad de México: noche. Nueva York: noche. Tijuana y Los Ángeles: atardecer. Esperado (spec y decisión 27): la luz de Zamora para todos, es decir Noche. | `index.html:62-78`; `luz-de-tarde.js:118-141` |
| RT-C05 | Minor | `?ambiente=noche` abre en Madrugada si había una Madrugada guardada. | Guardar `maca_landing_phase_v1 = madrugada` y abrir `?ambiente=noche`: se ve `data-atmosphere=noche` con `data-fase=madrugada`. Esperado: el enlace manda («`?ambiente=` sigue mandando», decisión 27). | `index.html:58-59`, `:82` |
| RT-C06 | Minor | El nombre del control de Luz es `aria-live="polite"`. En reposo escribe la luz real, no la pedida, así que durante el viaje el lector anuncia la luz que cruza el cielo y luego la final. | 1280 × 800, Día: elegir Noche con el radio o con las flechas. `.arco-nombre` cambia más de una vez antes de quedar en Noche. | `luz-arco.js:162`, `:715` |
| RT-C07 | Minor | `enrichRamos` no copia `vitrina`, así que `find((r) => r.vitrina === true)` nunca encuentra nada. La vitrina abre en Lyla solo porque Lyla es el primero de la lista. | Por lectura de código: si Lyla deja el primer lugar de `ramos.json`, la vitrina abre en el nuevo primero. | `app.js:927-958`, `:2510` |
| RT-C08 | Minor | En pantallas de hasta 679 px, las copias del celular se piden sin volver al original si fallan. Viven en carpetas sin versionar (`assets/sonidos/movil/`, `assets/3d-web-v2/movil/`). Si el paquete de publicación las olvida, el celular se queda sin música ni 3D y sin aviso. | Por lectura de código: en un clon nuevo, sin esas carpetas, a 390 la canción pide `assets/sonidos/movil/<id>.m4a`, recibe 404 y no hay respaldo. | `luz-de-tarde.js:97-102`; `app.js:923-926`; `.gitignore:58-59`; `landing/README.md:7` y «Pendientes para publicar» |
| RT-C09 | Minor | `lyla.glb` se reparó (10.6) sin cambiar su URL: no lleva `?v=`. Un navegador que ya lo tenía en caché, como el del S21 de Ignacio, puede seguir mostrando la mancha negra. Las gerberas sí llevan `?v=20261207`. | Comparar `modelos3d.json:3` con las entradas de gerberas. | `modelos3d.json:3` |
| RT-C10 | Question | Al detenerse el huevo cantado, se reasigna `track.currentTime`, aunque la voz no haya cargado. En 8090 la canción vuelve a 0,09 s, cuando se esperaban 8,81 s. El control da lo mismo sin huevo: asignarle a la pista su propio tiempo la regresa a 0,3 s. Así que viene de `http.server`, que no atiende Range, y no del código. ¿El hospedaje final atiende Range? Cloudflare Pages y Netlify sí; con eso no hay efecto. | Sonda G a 1280: voz retenida con `Fetch`, música a 8,7 s, salir de Madrugada. | `luz-de-tarde.js:1715-1719`, `:1852-1854` |
| RT-D01 | Minor (deuda previa) | Contando como el 8 dic (sin el dock), el primer cuadro a 360 × 800 pasa de 12 elementos en dos vistas. **Redes: 13**; ya es la deuda D-02, y TikTok entró por decisión de Ignacio (26). **Nosotras: 13**: logo, 3 de sonido, 4 pestañas, h1, h2, cargo, foto y WhatsApp. Las pestañas son anteriores a este cambio. | Conteo automático de controles, textos e imágenes visibles, sin `aria-hidden`. Las otras vistas: Inicio 10 a ojo (los filtros quedan bajo el dock), Cómo pedir 9 y Reseñas 9. | `index.html` (vistas Redes y Nosotras) |
| RT-D02 | Question | Reseñas, Día, 360: la prueba en frío y el primer vistazo salieron FALLA. La florista entendió el propósito, pero leyó «abrir más reseñas» como la acción. En el primer vistazo, la captura destacada gana, luego el botón verde y luego el título. La composición no cambió en este grupo, solo su luz. ¿La aceptación del 9 dic cubre este FALLA, o va a una ronda propia? **Cierre (10 dic):** FALLA aceptado por Ignacio («acepto los fallos»; ver «Cierre del red team»). | `npm run design:cold-open` sobre la captura `360-dia-resenas-0.png` (veredicto abajo). | — |

Revisado sin hallazgo:
- **Carreras:** Madrugada desde Día con el radio a 1× y a 6× de CPU, y dos flechas a 15 ms desde Atardecer a 4×, siempre terminan en Noche + Madrugada.
- **Fugas:** tras calentar, 3 vueltas de luces dejan 3 785 nodos fijos, 25 → 27 animaciones y 5 pétalos. Al salir no queda `data-luz-vt` ni `data-luz-corte`, y el cielo queda con 0 animaciones.
- **Errores de página:** 0 errores de JS y 0 respuestas malas en todas las sondas. El único aviso es el de `frida.webp` precargada sin usar.
- **Estructura:** 0 ids repetidos, 0 controles sin nombre, 0 imágenes sin `alt`, 0 focos dentro de `aria-hidden`. El anillo de foco está en todos los controles; el `model-viewer` atrapado a opacidad 0 durante su entrada es de tiempo.
- **`innerHTML`:** solo interpola colores y trazos constantes; ninguna escritura usa datos.
- **Desborde:** `scrollWidth` 362 y 392 por la capa del héroe, pero `body` lleva `overflow-x: clip` y `scrollX` sigue en 0.
- **WhatsApp:** un solo botón destacado por cuadro.
- **Celular en Madrugada:** solo pide `movil/afternoon-bloom.m4a`; ni voz, ni letras, ni fuente.
- **Versiones:** los `?v=` del HTML coinciden con el último commit de cada archivo; la única excepción es RT-C09.
- **Choques a 360, 390, 768 y 1280 en las 4 luces:** solo el dock y el botón verde sobre contenido que se desplaza, y los recortes del héroe, que se enciman por diseño.
- **Líneas de instrucción:** 0 en las 5 vistas.
- **Momento dorado:** uno por cuadro en Inicio (el aro) y en Cómo pedir (el aro del ramo).
- **Primer cuadro de Cómo pedir a 360:** una captura de la sonda C salió sin título, pero era del tiempo de la sonda. La sonda H ve la cabecera (0 a 84 px) y «Cómo pedir tu d'tallito» a los 0,5, 1,5, 3 y 5 s, tanto desde el dock como desde `#como-pedir`.

### QA existente

| Prueba | Resultado |
|---|---|
| `qa-luz-de-tarde` | PASS: «QA RONDA 4 PASS» |
| `qa-regresiones-r10` | PASS: 31 de 31, 0 errores y 0 respuestas malas |
| `qa-transicion-luces` | PASS: 49 casos en 0 |
| `qa-letras-madrugada` | PASS: en el celular, 0 cargas del huevo y escenario inactivo |
| `qa-nosotras-taller` | PASS: 4 anchos, teclado y movimiento reducido, `errors []` |
| `qa-como-pedir --pruebas` | PASS: teclado, rueda, cadencia p95 16,7 ms, celular, movimiento reducido, 20 ramos (13 redondos), `errors []` |

### Prueba en frío y primer vistazo (360 × 800, `google/gemma-4-12b-qat`, tal como salieron)

| Vista y luz | En frío | Primer vistazo | Lo que entendió |
|---|---|---|---|
| Inicio, Madrugada | PASA | PASA | Bienvenida para ver ramos y escribir por WhatsApp |
| Cómo pedir, Día | PASA | PASA | Cómo pedir por WhatsApp; la acción muestra los cuatro pasos |
| Reseñas, Día | FALLA | FALLA | Testimonios para dar confianza; tomó «abrir más reseñas» por la acción. Vio la captura negra, luego el botón verde y luego el título Cierre: FALLA aceptado por Ignacio (10 dic). |
| Redes, Día | PASA | PASA | Publicaciones de la casa; abrir el perfil de Instagram |
| Nosotras, Día | PASA | PASA | Quiénes hacen los ramos |

Las dudas de la florista sobre ligar pedidos, subir fotos o ver sus precios vienen de la persona del guion y no son de la
landing. El FALLA de Reseñas queda como RT-D02 para Ignacio.

Las tareas 5.6, 6.9, 9.7 y 10.7 siguen abiertas hasta que RT-C01 y RT-C02 se corrijan o Ignacio acepte RT-C02.

## Cierre del red team: correcciones y QA (10 dic, sesión principal)

Ignacio, en la sesión de la tanda 2: «Ya repetí varias veces que acepto los fallos, que no vamos a esperar a codex y que si
se ocupa más bien usen otra sesión de Claude y que aceptaba todos lo cambios, también ya vi como pedir, todo ya están».
En esta sesión: «todas las desiciones de diseño ya quedaron aprobadas […] ya la landing está lista para producción, ya
probé con el S21».

Con eso, el red team de Claude reemplaza a la revisión de Codex (5.6, 6.9, 9.7 y 10.7).

| ID | Cierre |
|---|---|
| RT-C01 (Major) | **Corregido.** El delta describe lo entregado. Cambios: el control de cuatro radios, en el encabezado y abajo de 560 px en Ajustes; la página abre en la luz de la hora de Zamora y la música no cambia la luz; el enlace `?ambiente=` manda; Madrugada como cuarto radio, sin Zzz; el «Shhh…» actual, que no se quita al tocar; 1,5 s para sostener la luna; frases de a lo más 8 s y una a la vez; la línea en lugar del arco; ramas en vez de lianas; Nosotras sin pétalos. `npm run openspec:validate`: 19 de 19. |
| RT-C02 (Major) | **Aceptado por Ignacio** (citas de arriba). El escenario ya no pide 0,1 s: el título puede pasar a lo más 0,35 s bajo 3:1, solo mientras cruza la tinta. Lo medido fue de 0,15 a 0,3 s. En reposo, todo sigue pasando. |
| RT-C03 | Se queda: la marquesina no tiene pausa táctil por la decisión CR-06. La pausa del sistema (`prefers-reduced-motion`) la detiene. |
| RT-C04 | **Corregido.** `MacaLuzDeLaHora` (index.html) y `resolveTargetForTime` (luz-de-tarde.js) usan la hora de reloj de `America/Mexico_City`. |
| RT-C05 | **Corregido.** Con `?ambiente=` no se recupera una fase guardada, ni en la primera pintura ni en `luz-de-tarde.js`. |
| RT-C06 | **Corregido.** `.arco-nombre` pasa de `aria-live` a `aria-hidden`, y el lector oye el radio marcado. También está en `cambiosArco` de `portar.mjs` (tanda 2). |
| RT-C07 | **Corregido.** `enrichRamos` copia `vitrina`. |
| RT-C08 | Anotado en «Pendientes para publicar» de `landing/README.md`: el paquete debe llevar `assets/sonidos/movil/` y `assets/3d-web-v2/movil/`. |
| RT-C09 | **Corregido.** `lyla.glb?v=20261210`, y `modelos3d.json?v=20261210rt` en `app.js`. |
| RT-C10 | Anotado en «Pendientes para publicar»: probar `Range` una vez en el hospedaje final. |
| RT-D01 | Deuda previa (D-02 y las pestañas de Nosotras); este cambio no la toca. |
| RT-D02 | FALLA aceptado por Ignacio (citas de arriba). |

Cachés: `app.js`, `luz-de-tarde.js` y `luz-arco.js` en `?v=20261210rt`.

### 5.1: las 14 interrupciones en `qa-luz-de-tarde.mjs`

Son los 7 casos de la ronda 7 del prototipo, sin el Zzz (decisión 25). Cada caso corre por dos caminos:
- **Radio:** el radio del arco, como con el teclado o con un lector de pantalla.
- **Toque:** toque real del puntero en el arco. A Madrugada se llega con → desde Noche.

Los dos caminos corren a 1280, y el camino del radio, otra vez a 390.

Al final de cada caso se comprueba:
- la luz y la fase pedidas, en el estado, en `body` y en `html`;
- un solo radio marcado en cada control, y es el pedido;
- 0 viajes del cielo y 0 capas de transición;
- en el caso de Cómo pedir, la vista. A 390 se entra desde el dock.

**PASS:** 21 de 21, con 0 excepciones. El resto de la prueba también pasa («QA RONDA 4 PASS»).

### Sonda de las correcciones (`sonda-rt-correcciones.mjs`, Chrome propio en 9252)

- **PASS, RT-C04:** cuatro instantes, 13:00, 17:00, 20:00 y 05:00 en Zamora, dan Día, Atardecer, Noche y Madrugada. Se repitió en `America/Mexico_City`, `New_York`, `Tijuana`, `Los_Angeles`, `Europe/Madrid` y `Asia/Tokyo`, tanto en la primera pintura como en `luz-de-tarde.js`.
- **PASS, RT-C05:** con Madrugada guardada, `?ambiente=noche` abre en Noche sin fase, y sin enlace vuelve la Madrugada.
- **PASS, RT-C06:** los dos `.arco-nombre` quedan sin `aria-live` y con `aria-hidden="true"`.
- **PASS, RT-C07 y RT-C09:** con Lyla movida al final de `ramos.json` (respuesta reescrita con `Fetch`), la vitrina abre en Lyla y pide `lyla.glb?v=20261210`.
- 0 excepciones y 0 respuestas malas.

### QA completa después de las correcciones

| Prueba | Resultado |
|---|---|
| `qa-luz-de-tarde` | PASS, con las 14 interrupciones (21 corridas) |
| `qa-regresiones-r10` | PASS: 31 de 31, `errors []`, `badResponses []` |
| `qa-transicion-luces` | PASS: 50 casos con 0 saltos |
| `qa-letras-madrugada` | PASS: en el celular, 0 woff2, 0 cantada y 0 letras; un solo escenario sin fugas |
| `qa-nosotras-taller` | PASS: 4 anchos, teclado, ajuste asistido y movimiento reducido, `errors []` |
| `qa-como-pedir --pruebas` | PASS: 20 ramos habilitados (13 redondos), teclado, rueda, p95 16,7 ms, `errors []` |
| Sonda de la vitrina K-38 D (`sonda-k38-foco.mjs`) | PASS: vitrina en Lyla y modal, sin reacomodo |

Con esto se cierran las tareas 5.1, 5.6, 6.9, 7.1, 9.7 y 10.7.
