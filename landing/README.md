# Landing interactiva — MACA D'tallitos florales

Sitio estático interactivo de **MACA D'tallitos florales** (Zamora y Jacona, Michoacán; tienda física en Amado Nervo Poniente 79, Col. Centro). Mantiene el catálogo original como vista principal (**Ramos**) e integra 4 sub-landings en una barra de 5 destinos (`Ramos`, `Cómo pedir` —con `#politicas-oficiales` dentro—, `Reseñas`, `Redes` y `Nosotras`), con cortina botánica cinematográfica (`1220 ms`, toque para saltar y sin cortina al volver con el navegador), vitrina **«Gíralo en 3D»** desde `modelos3d.json` y una suite musical de sonidos florales y de papel.

## Qué está en Git y qué no

La landing vive en `MACA/landing` y su código está en Git desde #148. **El material de MACA no se versiona** (D-007, D-019 y D-048) y existe solo en esta carpeta local: las fotos de los ramos (`assets/ramos/` y `assets/ramos-norm/`), los modelos 3D hechos con ellas (`assets/3d-web-v2/` y los intermedios), las capturas de reseñas (`assets/resenas/`), las fotos de las floristas (`assets/fotos/maca-ig/`) y las fotos originales de `3d-fuente/`. Tampoco se versionan las capturas de QA (`capturas/`), los sonidos descartados ni las copias ligeras para el celular (`assets/3d-web-v2/movil/` y `assets/sonidos/movil/`), que se regeneran con `python 3d-fuente/versiones_movil.py`. Un clon nuevo del repositorio muestra la página sin esas imágenes; para verla completa hace falta esta carpeta. El guard `npm run residency:state:check` falla si alguna de esas carpetas llega a rastrearse.

## Qué incluye esta carpeta

- `index.html`, `styles.css`, `landings.css`, `app.js` y `landings.js`: catálogo filtrable (FLIP), vitrina 3D y el avance «Así se hace un d'tallito» (`#home-nosotras`) + cierre editorial en `#zonas` en la vista principal; transición por cortina botánica hacia `#como-pedir` (un solo escenario fijo para la caja floral, los cuatro pasos de «El viaje del ramo», «Dónde y cuándo» y las seis cifras de Políticas, que dan paso a las preguntas en flujo normal), `#resenas` (resaltada + marquee + mazo deslizable Polaroid + cajón de las 15 capturas recortadas por privacidad), `#redes` (carga perezosa automática de embeds oficiales de Instagram solo al abrir Redes + tarjetas editoriales de respaldo) y `#nosotras` (retratos anotados de Daniela y Stephanie, álbum del taller y cierre del Día de las Madres). El encabezado tiene controles de efectos, música y volumen, además de los enlaces reales de Instagram/Facebook/Google Maps y WhatsApp oficial (`351 203 5945` / `523512035945`).
- `publicaciones.json`: lista curada de las 9 publicaciones recientes del día a día de `@maca_dtallitos` (ramos terminados, detrás de cámaras y reels; sin políticas fijadas ni cuentas externas). Al abrir **Redes** (`#redes`), se inyecta de forma perezosa `embed.js` de Instagram para cargar automáticamente las miniaturas/vistas previas sin afectar al Home, manteniendo debajo su resumen editorial y el enlace directo a Instagram (`rel="noopener noreferrer"`).
- `ramos.json`: datos públicos de los 22 ramos reales (`fotoNormalizada`, `tecnica`, `tieneJumbo`).
- `modelos3d.json`: mapa `id → { glb, encuadre }` con la ruta de cada modelo (`assets/3d-web-v2/*.glb`) y su encuadre frontal calibrado (`orbit`, `target`, `fov: "8deg"`) para que la transición 2D→3D nazca alineada con la fotografía de la tarjeta (los 9 ramos `STANDING` usan en `assets/ramos-norm/` la vista de pie normalizada a `720×720`).
- `assets/resenas/r*.webp`: 15 capturas reales de reseñas de clientes en Instagram y WhatsApp (mostradas como tarjetas Polaroid con modo «Álbum de capturas» y visor completo `#proof-dialog` en `#resenas`).
- [Kit de sonido](assets/sonidos/kit/LICENCIAS.md): grabaciones editadas de Sonniss GDC 2026 en AAC mono de 48 kHz y motivos de síntesis propios para la cortina. El documento incluye las fuentes y la receta de las nuevas tomas.
- `assets/3d-web-v2/<id>.glb`: modelos 3D normalizados (1 unidad de alto, centrados y apoyados en el piso) cargados solo bajo demanda; el celular carga la copia ligera de `assets/3d-web-v2/movil/` (ver «Rendimiento para producción»).
- `capturas/`: capturas de QA de cada script `qa-*.mjs` (no se versionan).

## Decisiones de diseño y técnicas (Fase 4)

- **Dirección de marca B («Marca del logo»):** paleta exacta tomada de [`BRIEF.md`](../docs/residencia/landing-archivo/BRIEF.md) y [`theme-app.ts`](../docs/residencia/landing-archivo/referencia/theme-app.ts) (archivados en `docs/residencia/landing-archivo/`) (`#7998B5` encabezado, `#F5F1EA` crema, `#FFFDF9` tarjetas, `#EFE5D8` marcos de foto, `#2E4A63` tinta, `#C9A227` / `#2A2105` botón principal, `#755B00` / `#FBF2D3` acentos dorados y `#7A8B6F` / `#EDF2E9` salvia).
- **Correcciones aplicadas respecto a la Fase 3:**
  - **Aparición rápida y progresiva al hacer scroll:** la clase que oculta (`.js-reveal`) la agrega únicamente el JS y solo a elementos debajo del pliegue actual (si el JS falla, nada queda oculto). El `IntersectionObserver` dispara con `rootMargin: "0px 0px 220px 0px"`, dura como máximo `360 ms` y escalona `40 ms` por tarjeta con tope de 6 por lote.
  - **Visor 3D de alto completo en escritorio:** `.dialog-shell` y `.dialog-media` llenan el 100 % de la altura del diálogo sin muesca blanca inferior.
  - **Vitrina 3D en `360 px`:** pista CSS Grid `minmax(0, 1fr)` + `min-width: 0` en columnas para evitar desbordamiento de la barra horizontal de miniaturas.
- **Scroll que cuenta una historia:**
  - **Entrada de apertura y recarga (~1.2 s):** al abrir o refrescar, un lienzo crema muestra el logotipo MACA centrado mientras una línea dorada fina lo recorre de izquierda a derecha encendiendo su brillo dorado (`0–300 ms`), el mismo elemento del logo sube a su lugar en el encabezado mientras el fondo azul se despliega de arriba hacia abajo (`300–700 ms`) y los elementos del héroe más unos pétalos suaves entran escalonados (`600–1150 ms`). Es totalmente no bloqueante (cualquier toque o scroll adelanta al cierre en `110 ms`), no reproduce sonido, respeta `LCP`/`CLS` pintando el héroe sin escala ni espera bloqueante, no se repite al volver con el historial (`bfcache`), usa una versión corta de `500 ms` si ya se vio en los últimos 5 minutos dentro de la misma pestaña y se reduce a un fundido de `200 ms` con `prefers-reduced-motion`.
  - Transición suave del fondo entre tonos derivados de la paleta B por sección: crema (`#F5F1EA`) en inicio → salvia muy claro (`#EFF4EC`) en catálogo → crema (`#F5F1EA`) en vitrina 3D y pasos → azul muy claro (`#EAF2F7`) en zonas de entrega, combinando `animation-timeline: view()` progresivo con `IntersectionObserver`.
  - Hero con parallax de 2 capas (el trío de ramos normalizados se separa suavemente y el ramo central escala ligeramente al bajar) y pétalos que reaccionan a la velocidad del scroll con `requestAnimationFrame` + `translate3d`.
- **Filtros del catálogo con FLIP:** al cambiar entre **Todos**, **Ramo redondo** y **Bouquet abierto** (el número sale de `ramos.json`), las tarjetas se reacomodan con `document.startViewTransition` (`view-transition-name` por tarjeta) y respaldo FLIP manual con Web Animations API (las nuevas suben `8 px`, las salientes se desvanecen).
- **Tarjetas interactivas:** en escritorio con puntero fino (`@media (hover: hover) and (pointer: fine)`), inclinación 3D sutil siguiendo el cursor (máx. `±6°`), brillo dorado radial siguiendo al puntero y escala `1.02` en la foto. En móvil, únicamente presión táctil (`scale(0.98)`).
- **Entorno de estudio 3D profesional («Gíralo en 3D» y detalle):**
  - **Barrido 2D→3D de respaldo (primera vista por ramo):** desde el 22 de diciembre la entrada es [la foto que se vuelve 3D](#la-foto-se-vuelve-3d-22-de-diciembre-de-2026-675-y-679); este barrido queda para un modelo sin el material `ramo` o un visor que no permita la entrada. En él, cada `<model-viewer>` inicia exactamente en el `encuadre` calibrado de la foto (`camera-orbit="0deg 90deg <r>m"`, `field-of-view="8deg"`, cámara casi ortográfica); tras pintar el primer cuadro WebGL, una línea dorada (`#F3D27A` / `#C9A227`, `2 px`) barre la foto de arriba a abajo (`550 ms`) y regresa de abajo a arriba (`650 ms`) revelando el modelo 3D sincronizado con `clip-path`, se desvanece (`150 ms`), transiciona en `650 ms` (`ease-out` con compensación `hVis`) a la pose de giro, que conserva el ángulo de la foto y abre el campo a `28deg` con al menos `2.58m` de distancia, y arranca el giro automático suavemente de `0` a `18deg/s` en `1.2 s` (al volver a ver un ramo ya revelado, aparece directamente en 3D girando; con `prefers-reduced-motion` hace cambio directo sin línea ni giro).
  - **Giro completo 360° e inclinación `5°–175°`:** sin límite horizontal de `±40°`, postura final con el ángulo de la foto (`28deg`, al menos `2.58m`) y zoom moderado (`1.4 m`–`4.2 m`, `field-of-view` `20°`–`40°`) para mantener el ramo completo sin atravesarlo.
  - **Visor y Draco alojados en `vendor/` (X-02, #247):** `<model-viewer>` `4.0.0` se carga de [`vendor/model-viewer-4.0.0/`](vendor/model-viewer-4.0.0/LICENCIA.md) y `ModelViewerElement.dracoDecoderLocation` apunta a [`vendor/three-0.174.0/draco/gltf/`](vendor/three-0.174.0/LICENCIA.md), los mismos bytes que antes servía jsDelivr, sin peticiones a CDN ni a `gstatic`. Compatible con los `.glb` de `assets/3d-web-v2/` (probando con `?v2=lyla`) y de `assets/3d-web/` anunciados en `modelos3d.json`. Para cambiar de versión, crea una carpeta nueva con la versión en el nombre (el caché de `/vendor/*` es inmutable) y cambia `MODEL_VIEWER_SRC` y `DRACO_DECODER_SRC` en `app.js`.
  - **Iluminación y estética de estudio:** fondo crema con degradado suave (`.studio-surface`), iluminación neutra (`environment-image="neutral"`, `exposure="0.96"`), `tone-mapping="neutral"` para colores fieles sin brillos plásticos y sombra de contacto suave en el piso (`shadow-intensity="0.85"`, `shadow-softness="0.95"`).
  - **Giro de exhibición y controles accesibles:** rotación automática lenta de `18deg/s` (~20 s por vuelta completa, pausada al interactuar y desactivada con `prefers-reduced-motion`), barra de botones de `48 px` (**Frente**, **Desde arriba**, **Girar / Pausar**) con animación suave entre posturas, indicación inicial **«Arrastra para girar»** que desaparece al usarse, foto real de respaldo mientras carga, transición cruzada al cambiar de ramo y etiqueta **«Vista 3D ilustrativa»**.
  - **Rendimiento:** estrictamente un `<model-viewer>` activo a la vez (si se abre el detalle en 3D se desmonta el de la vitrina y se restaura al cerrar), carga perezosa al entrar en pantalla, precarga en baja prioridad de solo el siguiente `.glb` y pausa automática del giro al salir de la vista.
- **Motor de sonido Web Audio («el taller suena», `assets/sonidos/kit/`):**
  - **Carga y variantes:** Web Audio decodifica los efectos cuando una interacción habilita el audio y necesita reproducir una señal. Cada momento elige variante al azar sin repetir la anterior, aplica `±3 %` de tono (`playbackRate`) y tiene enfriamiento propio para evitar ráfagas.
  - **Correspondencias por momento:**
    - `roce` (`roce-sx1..3.m4a`): filtros, miniaturas y controles de la vitrina 3D, chips y pestañas;
    - `roce-amplio` (`roce-sx4..8.m4a`): cinco tomas de papel compartidas al abrir el detalle de un ramo o una polaroid;
    - `transicion` (`transicion-1..5`): cinco variaciones de la tonadita de la cortina;
    - `caja` (`petalos-sx5.m4a`): escena azul de «Cómo pedir», cuando la caja se cierra sobre el ramo;
    - `liston` (`liston-sx2.m4a`): moño de la escena azul y acciones generales de WhatsApp. El moño final del viaje usa su propia tela;
    - `lapiz` (`lapiz-sx2.m4a`): en «Nosotras», tomas granulares cortas cada `120–180 ms` con tono y ganancia variables mientras avanza el trazo de cada anotación de Daniela y Stephanie (se detiene al terminar el trazo o al parar el scroll);
    - `brisa` (`brisa-sx1.m4a`): ambiente en bucle con fundidos cruzados en la escena azul (`0.15–0.25` de ganancia siguiendo la velocidad suavizada del scroll), con atenuación automática (*ducking* de `-6 dB` por `600 ms`) cuando coinciden la caja o el listón, y apagado fuera de la escena;
    - En «El viaje del ramo» alternan tarjeta y papel. «Dónde y cuándo» usa madera suave para mapa y turnos, y una moneda amortiguada para el pago. Políticas alterna dos tomas de folio para el recorrido y los acordeones;
    - `firma`: dos tomas de kalimba y dos de cajita para «Valió cada desvelo», el cierre de «Nosotras»;
    - `petalo` (`petalos-suave1..3.m4a`): se usa en enlaces de Redes. `tijeras` y `agua` se conservan en el kit para la app (`#116`).
  - **Movimiento reducido:** sin brisa continua ni lápiz granular; solo efectos puntuales y una sola toma de lápiz por anotación.
- **Accesibilidad, 60 fps, principios de movimiento y peso:** el visor de capturas de **Reseñas** entra en la dirección del gesto con `transform` y `opacity`; el mazo de Polaroids, los accesos de **Redes** y las miniaturas 3D cuentan con resistencia elástica en los bordes (*rubber-banding*) y resortes que heredan la velocidad del gesto (también al soltar un modelo 3D girado a mano); todos los desplegables de **Políticas** abren con transición suave de altura (`interpolate-size: allow-keywords` / `::details-content` con respaldo); la navegación principal conserva la cortina botánica y los filtros conservan transiciones breves; y `prefers-reduced-motion` elimina movimiento continuo, resortes, rebote y deslizamientos. Peso inicial sin contar `.glb`: **1.42 MB** base (**1.62 MB** sumando los sonidos orgánicos bajo demanda), por debajo del límite de 3 MB.
- **Complemento de animación y principios de UX (Anticipación, Puesta en escena, Fitts, Hick, Miller, Doherty, Jakob):**
  - **Anticipación y continuación:** los botones de WhatsApp y tarjetas de ramo se hunden a `scale(0.97)` al presionar antes de disparar la respuesta y la foto del escaneo 3D hace un pulso sutil de `120 ms` antes de lanzar la línea dorada.
  - **Timing (`<= 300 ms`), volumen y precarga (< 400 ms):** transiciones de interfaz ajustadas a `<= 300 ms`, sombras multicapa con profundidad táctil y precarga anticipada del modelo `.glb` siguiente y de tarjetas tocadas/enfocadas.
  - **Ergonomía y patrones conocidos:** área tocable ampliada con pseudo-elementos `::after` en controles clave (Fitts), una sola acción principal por vista en **Redes** (Hick), bloques cortos de 3–6 elementos (Miller), retorno al inicio desde el logo y botón flotante de WhatsApp (`#wa-fab`) en zona del pulgar móvil (Jakob).

## Cómo pedir

- El fondo ocupa toda la pantalla y cambia con el mismo avance que las escenas. La caja se centra mientras se arma, el listón lleva la cuenta de los pasos y el trazo de cobertura une la tienda con Zamora y Jacona centro.
- El avance visual interpola el destino con un factor de `0.12` por fotograma. El ajuste asistido actúa al pasar el 70 % o quedar por debajo del 30 % entre dos paradas. Los cuatro pasos y cada forma de pago tienen paradas propias.
- En móvil, la pista requiere menos scroll y mantiene la navegación inferior. Con movimiento reducido se muestra toda la guía en flujo normal. Con teclado, Tab y Mayús+Tab recorren las escenas y las acciones. Las flechas izquierda y derecha recorren los turnos y las formas de pago.
- Las preguntas empiezan a entrar antes de que se suelte el escenario. Sus columnas se escalonan 70 ms en escritorio.

Las capturas de [Cómo pedir](capturas/como-pedir-codex/) incluyen el estado previo y el recorrido en `1440×900`, `1280×800` y `390×844`. El script `qa-como-pedir.mjs` usa Node.js y una sesión de Chrome con depuración local en el puerto `9229`. Con el servidor de abajo en marcha, ejecuta `node qa-como-pedir.mjs --capturas --pruebas` para reproducir las capturas y verificar el teclado, el movimiento reducido y las demás vistas.

## Luz de tarde

[`luz-de-tarde.css`](luz-de-tarde.css) y [`luz-de-tarde.js`](luz-de-tarde.js) dan a toda la página sus luces (#142; en todas las vistas desde #195):

- **Luces:** Día (pétalos que caen; en Nosotras no), Atardecer (ramas en las orillas, [`ramas-tarde.js`](ramas-tarde.js)), Noche (luna y estrellas) y Madrugada dentro de Noche (montañas y estrellas). El cielo viaja por las horas intermedias ([`luz-cielo.js`](luz-cielo.js)).
- **Control:** una línea con el sol o la luna y cuatro radios, Día, Atardecer, Noche y Madrugada ([`luz-arco.js`](luz-arco.js), Luz C). Va en el encabezado desde 560 px y, abajo de eso, en Ajustes. Tocar el orbe pasa a la luz siguiente; sostener la luna 1,5 s o jalarla al nido lleva a Madrugada; con teclado, las flechas. Cada cambio tiene su sonido de transición, que calla con Efectos apagado.
- **Hora:** la página abre en la luz de la hora de Zamora (`America/Mexico_City`), sin importar la zona del aparato; la música ya no cambia la luz. La luz elegida a mano se guarda en el navegador (`maca_landing_atmosphere_v1` y `maca_landing_phase_v1`) con la parte del día en que se eligió (`maca_landing_light_slot_v1`): dura lo que dura esa parte del día y después vuelve a mandar la hora, también en una pestaña que quedó abierta (#693, [E-693](../docs/residencia/evidence/E-693-la-luz-de-la-hora.md)). Un enlace con `?ambiente=` manda sobre lo guardado, y `?ambiente=noche` no recupera una Madrugada guardada. Para revisar: `?ambiente=noche`, `?hora=21:00` y `?visita=nueva`.
- **Puente:** `app.js` expone su grafo de audio en `window.__macaAudioBridge` y `luz-de-tarde.js` controla la música. `initMusicControl()` sigue definida sin llamarse, como respaldo.
- **QA:** con el servidor en 8090, `node qa-luz-de-tarde.mjs` abre Chrome sin ventana en el puerto 9244 y deja capturas e informe en `capturas/luz-de-tarde/`. Incluye las 14 interrupciones a medio viaje (7 casos con el radio y con el toque a 1280, y con el radio a 390): al final, la luz pedida, un solo radio marcado por control y ningún viaje colgado.

## Detalle fino de la tanda 2

Lo que eligió Ignacio el 8 de diciembre de 2026 (#195, grupo 9) vive en tres archivos y unos parches marcados con
«tanda 2» en `app.js`, `landings.js` y `luz-*.js`:

- [`tanda-2.css`](tanda-2.css) va al final de las hojas de estilo. Reúne el acento único por luz, las sombras de Noche,
  el dock con vidrio, la portada ligera, el resumen de «¿Cómo pedir?» y el catálogo sin cajas, el visor de reseñas en
  polaroid y los ajustes de Redes y Nosotras.
- [`luz-arco.js`](luz-arco.js) dibuja el control de luz en arco, en la cabecera y en Ajustes. El sol o la luna se toca,
  se arrastra y se suelta. Para llegar a la Madrugada se sostiene la luna en Noche 1.5 s.
- `tanda-2.css` y `luz-arco.js` salen del demo de la tanda 2 con un generador de la carpeta privada de diseño. Si se
  editan a mano, se avisa en el informe de la tanda.
- [`ramas-tarde.js`](ramas-tarde.js) dibuja las ramas de Atardecer: crecen desde abajo con gerberas y, al
  dejar Atardecer, las hojas caen. En el celular, arriba, la rama abraza el
  arco de la portada y, cuando el arco ya no se ve, crecen las ramas de las orillas. Se dibujan en un lienzo y se editan a
  mano desde #650: la página ya no usa GSAP.

**Catálogo: repisa o libre.** El catálogo trae una línea fina bajo cada ramo («repisa»). La alternativa sin línea
(«libre») queda lista para que MACA la elija. Se cambia en la etiqueta `<html>` de `index.html`:

```html
<html lang="es-MX" data-catalogo="repisa">   <!-- con línea bajo cada ramo (elegida) -->
<html lang="es-MX" data-catalogo="libre">    <!-- sin línea -->
```

**Estilos internos del visor y de la vitrina.** Ignacio eligió el 8 de diciembre la versión de la casa y dejó otras
listas para que MACA juegue con el diseño. Se activan con otro atributo en la misma etiqueta `<html>`; sin el atributo
queda la elegida:

```html
<html lang="es-MX" data-catalogo="repisa" data-visor="vidrio">     <!-- reseñas: polaroid de vidrio (C) -->
<html lang="es-MX" data-catalogo="repisa" data-visor="fila">       <!-- reseñas: flechas bajo la foto, junto al contador (A) -->
<html lang="es-MX" data-catalogo="repisa" data-vitrina="flechas">  <!-- «Gíralo en 3D»: el ramo de exhibición con flechas a los lados para pasar a otro ramo (K-38 A, sin «Pausar») -->
<html lang="es-MX" data-catalogo="repisa" data-vitrina="lista">    <!-- «Gíralo en 3D»: la repisa de 20 fotos bajo la vitrina (K-37 B, la de antes del 10 dic) -->
<html lang="es-MX" data-catalogo="repisa" data-vitrina="arco">     <!-- «Gíralo en 3D»: el ramo en el arco de la portada (B) -->
<html lang="es-MX" data-catalogo="repisa" data-vitrina="repisa">   <!-- «Gíralo en 3D»: repisa de fotos (C) -->
<html lang="es-MX" data-catalogo="repisa" data-redes="nueve">       <!-- Redes: los 9 accesos sin círculo, con TikTok y los datos (A) -->
<html lang="es-MX" data-catalogo="repisa" data-redes="circulos">    <!-- Redes: los 9 accesos en círculo (los de antes) -->
<html lang="es-MX" data-catalogo="repisa" data-luz-control="arco">  <!-- Luz: el arco del cielo en la web (antes de la línea recta); en el celular siempre la línea -->
<html lang="es-MX" data-catalogo="repisa" data-letras="linea">      <!-- Letras de Madrugada: el renglón bajo la cabecera (Letras C, antes de la letra H del 10 dic) -->
<html lang="es-MX" data-catalogo="repisa" data-letras="coro">       <!-- Letras de Madrugada: la letra H con el coro grande del busca-huecos -->
```

**Estilos internos de las ramas de Atardecer.** Ignacio eligió el 10 de diciembre cada parte de la rama y dejó una
alternativa de cada una. Se pueden juntar varias en la misma etiqueta `<html>`:

```html
<html lang="es-MX" data-catalogo="repisa" data-ramas-flor="rosa">       <!-- rosas en lugar de gerberas (B) -->
<html lang="es-MX" data-catalogo="repisa" data-ramas-color="tinta">     <!-- tallos y hojas en tinta ciruela (C) -->
<html lang="es-MX" data-catalogo="repisa" data-ramas-lugar="centro">    <!-- una rama corta abajo a la izquierda y una alta a la derecha que se abre hacia el centro (C) -->
<html lang="es-MX" data-catalogo="repisa" data-ramas-salida="regresa">  <!-- al salir de Atardecer la rama se recoge (B) -->
<html lang="es-MX" data-catalogo="repisa" data-ramas-sombra="no">       <!-- la rama sola, sin sombra (A) -->
<html lang="es-MX" data-catalogo="repisa" data-ramas="casa">            <!-- las ramas de antes (sin el lienzo) -->
```

Estas variantes son las que el sistema interno de MACA podrá cambiar (issue #118).

## Auditoría de calidad (QA final)

Se auditó la landing con **Lighthouse 13.6.0** (móvil `360x800` con red/CPU limitadas y escritorio) y recorrido manual de teclado, accesibilidad y consola:

| Perfil | Métrica | Antes | Después |
|---|---|---:|---:|
| **Móvil (`360x800`, 4G/CPU limitadas)** | Rendimiento | 76 | **92** |
| Móvil (`360x800`) | Accesibilidad | 100 | **100** |
| Móvil (`360x800`) | Buenas prácticas | 96 | **100** |
| Móvil (`360x800`) | SEO | 100 | **100** |
| Móvil (`360x800`) | LCP / CLS | 6.8 s / 0.000 | **3.4 s / 0.000** |
| **Escritorio** | Rendimiento | 87 | **100** |
| Escritorio | Accesibilidad | 100 | **100** |
| Escritorio | Buenas prácticas | 96 | **100** |
| Escritorio | SEO | 100 | **100** |
| Escritorio | LCP / CLS | 1.3 s / 0.198 | **0.8 s / 0.000** |

### Correcciones aplicadas en QA

- **Rendimiento móvil y escritorio:** versión `assets/maca-wordmark-440.webp` (`28.4 KB` frente a `245 KB`), `preload` + `fetchpriority="high"` exclusivo en el ramo central del hero (`frida.webp`), animación de entrada sin `scale` en el elemento LCP, fuentes de Google sin bloqueo de render, dimensiones reales `720x720` en fotos normalizadas, carga diferida con `IntersectionObserver` (`rootMargin: "450px 0px"`) para tarjetas y miniaturas fuera de pantalla (`1.56 MB` → `574.8 KB` iniciales en móvil) y reserva de altura en `.bouquet-grid:empty` (`CLS 0.198` → `0.000` en escritorio).
- **Consola limpia y SEO:** `favicon` SVG en línea (desde #259 también existen `favicon.ico` y `apple-touch-icon.png`) (`0` errores y `0` respuestas no-200) y etiquetas Open Graph (`og:title`, `og:description`, `og:type`).
- **Accesibilidad, teclado y WhatsApp:** nombres accesibles en los iconos de audio y `aria-live="polite"` para sonido, filtros y vitrina 3D. El foco entra en `#dialog-close` al abrir y regresa al ramo origen al cerrar con `Escape`. Los botones y enlaces visibles tienen un mínimo de `48 px` (incluido `.skip-link`); los botones de WhatsApp usan mensajes prellenados (`?text=Hola...`) y el número oficial `523512035945`.

## Cómo verla

### Opción 1: servidor local (recomendado para probar JSON, sonidos y modelos 3D)
Desde una terminal dentro de esta carpeta, ejecuta:

```powershell
python -m http.server 8090 --bind 127.0.0.1
```

Abre `http://127.0.0.1:8090/#como-pedir` para revisar la guía o `http://127.0.0.1:8090/` para entrar por el catálogo.

### Opción 2: abrir el archivo directamente
Puedes hacer doble clic en `index.html`; el catálogo cargará con el respaldo integrado (para cargar `modelos3d.json`, `publicaciones.json` y los `.glb` de `assets/3d-web/`, usa servidor local).

## Cómo agregar o cambiar una publicación real en 1 minuto

Todo el apartado de **Redes** (`#redes`) funciona 100 % en local sin tokens ni servidores propios; el script oficial de embeds de Instagram y los plugins públicos de Facebook se cargan de forma perezosa solo al abrir **Redes** (sin afectar el Home). Para cambiar o agregar una publicación del día a día en Instagram o Facebook (máximo 9 tarjetas):

1. **Copia el enlace exacto** del post o reel público de `@maca_dtallitos` en Instagram (`https://www.instagram.com/p/CODIGO/`) o de la página oficial de **MACA** en Facebook (`https://www.facebook.com/permalink.php?story_fbid=pfbid...&id=61556287291037`).
2. **Edita el arreglo `"publicaciones"` en `publicaciones.json`** indicando `"red": "instagram"` o `"facebook"` (sin políticas fijadas ni cuentas externas):

```json
{
  "id": "fb-nuevo-ramo",
  "red": "facebook",
  "tipo": "Foto",
  "categoria": "ramos",
  "fecha": "2026-12-01",
  "titulo": "Título corto del ramo o arreglo",
  "texto": "Resumen breve para la tarjeta de respaldo.",
  "url": "https://www.facebook.com/permalink.php?story_fbid=pfbid...&id=61556287291037"
}
```

Recarga la página y abre **Redes**: el embed oficial correspondiente cargará con esa publicación exacta y, si el navegador del visitante bloquea embeds de terceros, quedará la tarjeta de respaldo con la fecha y el botón directo a Instagram o Facebook (`rel="noopener noreferrer"`).

## Fotografías de MACA y relatos de Nosotras

Las fotos optimizadas de `assets/fotos/maca-ig/web/` vienen de cuatro publicaciones de `@maca_dtallitos`:

- Presentación de Mayra Daniela y notas de sus diapositivas. [Conoce a tu florista · Daniela](https://www.instagram.com/p/DWFf1n_mYJP/)
- Presentación de Stephanie y notas de sus diapositivas. [Conoce a tu florista · Stephanie](https://www.instagram.com/p/DWC-wtxmYMk/)
- Stephanie trabajando y el letrero de la tienda. [Taller de abril de 2026](https://www.instagram.com/p/DXSDDwtjpoH/)
- El taller en producción, los ramos y la foto de las dos en el mostrador. [Día de las Madres de 2026](https://www.instagram.com/p/DYLvprXjBb-/)

Los perfiles se basan en la transcripción local `assets/fotos/maca-ig/CONTENIDO-FLORISTAS.md`. La foto de las dos juntas es `taller-b-1.webp`. Se usa en el cierre de Nosotras y en su avance del inicio. Los retratos se recortaron de los JPG originales y se sirven como WebP 1× y 2×. El tamaño en pantalla se limita a los píxeles disponibles según la densidad del dispositivo. Entre los retratos y el cierre hay un capítulo con cuatro fotos del taller. Con movimiento reducido, los capítulos y las anotaciones se leen en flujo normal.

MACA autorizó publicar sus fotos y reseñas; lo confirmó Ignacio el 9 de diciembre de 2026 (#227).

Las capturas originales de esta integración están en `capturas/nosotras-taller-codex/`. El recorrido actual se verifica con el comando de abajo.

## Rueda y audio del recorrido

El encabezado conserva su composición y agrupa tres iconos. El altavoz controla los efectos, la nota recibe un destello después de la entrada y solo lleva la diagonal mientras la música está apagada. El engrane abre un panel de volumen flotante a la derecha, o debajo del engrane cuando el ancho es limitado. El panel y sus controles tienen su propia hoja de estilos (`audio-controls.css`). Los efectos se ofrecen habilitados por defecto y esperan la primera interacción. El volumen de cada canal y la preferencia de efectos se guardan en el navegador.

«The Quiet Bloom» es la pista generada por Gemini que entregó y eligió Ignacio para esta revisión local. Se carga al activar Música, se funde al entrar y continúa en bucle al cambiar de sublanding. La primera reproducción muestra una caída de pétalos de unos dos segundos en pantallas que permiten movimiento. Con movimiento reducido, la invitación se muestra como un contorno fijo y se omite la caída. El archivo AAC conserva la pista en estéreo y dura 173,77 s. El render de FFmpeg recortó los silencios externos, cruzó los extremos durante 1,46 s y bajó la ganancia hasta −23 LUFS. El original se conserva fuera del repositorio.

Desde el 6 de diciembre (#195) hay tres pistas para elegir en el panel «Sonido y ambiente», en la fila «Pista»: «The Quiet Bloom» (la de siempre, elegida por omisión), «The Florist’s Quiet Hour» y «Afternoon Bloom». Las dos nuevas las entregó Ignacio y llevan el mismo render: se recortó la cola bajo −50 dB, los extremos se cruzaron durante 1,46 s para el bucle y la ganancia bajó hasta −23 LUFS; quedan en AAC estéreo de 96 kbps, de 174,3 s y unos 2,1 MB cada una. La elección se guarda en el navegador (`maca_landing_music_track_v1`). Si la música suena, la pista se funde a la nueva; si está apagada, queda lista para la próxima vez. Los originales se conservan fuera del repositorio.

«Cómo pedir» usa scroll nativo con una única interpolación visual. El ajuste asistido espera 180 ms de reposo y se interrumpe al volver a usar la rueda o el tacto. El fondo cruza dos capas fijas de color y las posiciones se actualizan cuando cambia el tamaño del contenido.

El motor de efectos decodifica bajo demanda el kit de Web Audio (`assets/sonidos/kit/`). En la escena azul, la brisa en bucle con fundido cruzado sigue la velocidad del scroll (`0.15` a `0.25`), hace *ducking* de `-6 dB` durante `600 ms` debajo de la caja y el listón, y se apaga fuera de la escena. En «Nosotras», el lápiz suena de forma granular cada `120–180 ms` mientras se dibuja cada anotación y cierra con la `firma` en «Valió cada desvelo». Con movimiento reducido solo quedan los efectos puntuales (una toma de lápiz por anotación, sin brisa continua).

Las capturas y las trayectorias de rueda se guardan en `capturas/rendimiento-nosotras-sonido-codex/`. Con el servidor local y Chrome abierto para depuración en el puerto `9230`, ejecuta `node qa-rendimiento-maca.mjs --cortina --medir despues --referencias --visual --snap --accesibilidad --sonido --3d`.

## Rendimiento para producción (10 de diciembre de 2026, #195)

Pasada de rendimiento sin cambiar el diseño ni las animaciones, con prioridad en el celular. Se midió con `_rendimiento.mjs` y `_perfil.mjs` (sondas privadas) en `360×800` con la CPU 4 veces más lenta, red de 1.6 Mbps y 150 ms de latencia. Las cifras son la mediana de dos rondas:

| Momento (celular, `360×800`) | Antes | Después |
|---|---:|---:|
| Carga: tiempo bloqueado (TBT) | 2 086 ms | **563 ms** (−73 %) |
| Carga: tareas largas / nodos | 9.5 / 3 709 | **3 / 2 717** |
| Cambio Día → Noche: cuadros por segundo / tiempo bloqueado | 32 / 1 292 ms | **78 / 165 ms** (−87 %) |
| Cambio Noche → Atardecer: cuadros por segundo / tiempo bloqueado | 35 / 1 248 ms | **102 / 15 ms** (−99 %) |
| Cortina entre secciones: cuadros por segundo / tiempo bloqueado | 41 / 1 222 ms | **89 / 234 ms** (−81 %) |
| Ramo 3D del celular / canciones del celular | 41.3 / 10.1 MB | **22.8 / 6.8 MB** |

La primera pintura (3.4 s con esa red) y el peso inicial (1.6 MB) no cambian: dependen de la red y ya estaban optimizados. El scroll ya no tenía tiempo bloqueado antes ni después.

Qué se cambió:

- **Sin lecturas que obliguen a recalcular:** el motor de estrellas (`luz-interacciones.js`) leía `innerWidth` en cada cuadro y obligaba a recalcular el estilo de toda la página mientras cambiaba la luz; ahora guarda el tamaño y lo actualiza con `resize` (1.7 s → 0.1 s de trabajo en un cambio de luz).
- **Una sola transición para el cambio de luz en el celular** (idea de Ignacio): antes cada texto, botón, borde y fondo llevaba su propia transición de color (118 a la vez). Ahora `voltearLuz()` en `luz-de-tarde.js` usa View Transitions: el navegador fotografía la luz anterior, cambia todo de golpe y funde las dos imágenes en la GPU durante el mismo `--sync-ms`. Tableta y computadora siguen igual.
- **Ramas de Atardecer dormidas:** las 2 089 piezas SVG de las ramas se recalculaban en Día y Noche aunque no se vieran. `ramas-tarde.js` las pone en `display: none` cuando ya se apagaron y las despierta antes de crecer, y se construyen solo al abrir en Atardecer, al llegar a Atardecer o en un rato libre después de cargar.
- **Celular sin lo que no se nota:** las ramas de las orillas no se mueven con el scroll ni llevan sombra; la que rodea el marco del héroe conserva su sombra.
- **Panel de ajustes sin `:has()`:** el bloqueo de toques con el panel abierto usa `html[data-ajustes]`, que pone `luz-de-tarde.js`, en vez de un selector `body:has(...)` que se evaluaba en cada recálculo.
- **Cortina más corta en el celular:** `1220 → 1075 ms` (12 % menos) en `landings.css` (`--cortina-ms`) y en los tiempos de `landings.js` (`cortinaMs()`).
- **Versiones ligeras para el celular:** `3d-fuente/versiones_movil.py` (lo llama `lote_v2.py` al terminar) hace una copia de cada ramo 3D con texturas de color de 1024 px y normal y oclusión de 512 px en `assets/3d-web-v2/movil/` (41.3 → 22.8 MB los 22 ramos; a 330 px se ven igual) y de cada canción en AAC de 64 kbps en `assets/sonidos/movil/` (10.1 → 6.8 MB). `app.js` (`modeloParaPantalla`) y `luz-de-tarde.js` (`SONIDO_MOVIL`) eligen la copia en pantallas de hasta 679 px.
- **Huevo de Madrugada solo en computadora** (Ignacio): en el celular nunca se descargan la versión cantada, las letras (`letras-madrugada.css` y `.js`) ni sus efectos; en Madrugada suena la instrumental de Afternoon Bloom.

Lo que se revisó y ya estaba bien: precarga del ramo del héroe con `fetchpriority`, scripts con `defer`, imágenes con `srcset` y medidas, fuentes sin bloqueo, `<model-viewer>` y los embeds de Instagram cargados solo al usarse. Lo que seguía pesando, el crecimiento de las ramas, se resolvió en [la pasada del 21 de diciembre](#animaciones-en-la-gpu-y-paquete-con-huellas-21-de-diciembre-de-2026-650).

### Paquete de publicación (#230)

- El héroe usa las variantes de 240, 360, 480, 600 y 720 px según el espacio y la densidad de la pantalla. Genera las tres fotos de 480 px y las variantes de 600 px del catálogo con `python landing/3d-fuente/versiones_hero.py <carpeta-de-despliegue>` después de copiar las fotos normalizadas al paquete. La precarga de Frida usa el mismo `srcset` y `sizes` que su imagen.
- Las ramas se descargan al abrir en Atardecer, al elegirlo o al cruzarlo en un cambio de luz. Al abrir en Día, Noche o Madrugada, quedan fuera de la carga inicial.
- `fuentes.css` sirve las mismas variantes WOFF2 de Libre Caslon Text y Plus Jakarta Sans desde `assets/fuentes/tipografia-web/`, con `font-display: swap`. La portada precarga las dos variantes latinas normales que utiliza en el primer encuadre. Incluye esa carpeta completa en el paquete. [Licencia de Libre Caslon Text](assets/fuentes/tipografia-web/OFL-librecaslontext.txt) y [licencia de Plus Jakarta Sans](assets/fuentes/tipografia-web/OFL-plusjakartasans.txt).
- El cielo inicial usa un degradado CSS con las tres paradas del espectro. El lienzo del viaje pinta por primera vez al cambiar de luz o arrastrar su control.

## Animaciones en la GPU y paquete con huellas (21 de diciembre de 2026, #650)

La landing se ve igual y trabaja menos. Las mediciones están en [E-650](../docs/residencia/evidence/E-650-landing-rapida.md). Reglas para no perderlo:

- **Se mueve una caja HTML, no el `<svg>`.** Chrome solo lleva a la GPU la transformación de una caja HTML. La cortina, el emblema y las marcas de luz llevan el dibujo dentro de un `<i>` o un `<span>`, y las animaciones con `composite: "add"` se evitan por lo mismo.
- **Las ramas de Atardecer son lienzos** (`ramas-tarde.js`). Solo piden cuadros mientras crecen o caen.
- **La tinta cambia de golpe bajo la cortina:** `landings.js` pone `data-cortina-corte` en `<html>` durante dos cuadros, cuando la cortina tapa toda la página.
- **El visor 3D espera a que pare el scroll** (`cuandoPareElScroll` en `app.js`) y el dedo que desliza ya no descarga modelos.
- **Los modelos del celular** conservan todos los triángulos y pesan un tercio menos (19.4 → 12.9 MB los 23; Lyla perdió un triángulo de 123 422): `versiones_movil.py` los empaca con Draco y WebP. Quitar triángulos se probó y dejaba puntos blancos entre las flores.
- **Las rosas de `data-ramas-flor="rosa"`** llevan ahora sus dos pétalos de afuera detrás del botón; antes uno quedaba suelto debajo. No es la variante de fábrica.
- **El paquete se prepara con [`empaquetar.mjs`](empaquetar.mjs)**, que trabaja sobre la copia y nunca sobre esta carpeta: minifica, pone la huella del contenido en el nombre (`e/app.<huella>.js`, con caché de un año), junta las hojas de estilo y escribe dentro de `index.html` las reglas que la página usa en reposo. Abre Chrome para medir esas reglas y compara el estilo calculado de cada elemento visible antes y después de la hoja completa, en ocho tamaños y luces; si algo cambia, termina con error y no escribe la página.

## 3D amplio y avisos de PageSpeed (21 de diciembre de 2026, #663)

Mediciones y capturas descritas en [E-663](../docs/residencia/evidence/E-663-landing-3d-y-avisos.md). Las variantes elegidas están en la [galería](../docs/residencia/ux/11-galeria.md) como L-13 y L-14.

- **El ramo abierto es una sola tarjeta para la foto y el 3D** (idea de Ignacio, L-14). `--p` va de 0 (foto) a 1 (3D): `app.js` la mueve con el dedo o con un resorte (`ponerJale`, `llevarJale`) y el final de `tanda-2.css` la reparte entre la foto, el botón, el texto y «Pedir». El acomodo no cambia al pasar de uno a otro.
- **En el celular se jala** el botón o el texto; basta un tercio del camino o un tirón. En 3D solo se jala el botón, porque el dedo sobre el ramo lo gira. Un toque hace lo mismo. En escritorio el botón se pulsa.
- **El 3D se arma antes de pedirlo**, en el celular (#682, [E-682](../docs/residencia/evidence/E-682-luz-al-soltar.md)) y en computadora (#685, [E-685](../docs/residencia/evidence/E-685-luz-al-clic.md)). Medio segundo después de abrir la ficha, `programarPrevio` monta el visor debajo de la foto, con `is-previo` e `inert`; `dialog3dWrap.hidden` sigue diciendo si el 3D está activo. En computadora también lo monta el mouse o el foco al llegar al botón. En el celular, al soltar, `is-entrando` mueve el visor con la foto y la luz sale 0.24 s después; desde 640 px de ancho se da clic y no hay viaje: con `REVELA_AL_CLIC` la luz asoma en cuanto el 3D tapa la foto. Con el celular acostado, la foto baja 24 px y `.dialog-3d-slot` baja con ella; si cambias una transición, cambia la otra. Con ahorro de datos, o si lo piden antes, se arma al llegar. Todo lo que cierre la ficha o cambie de ramo pasa por `resetDialog3DView`, que retira el previo.
- **El botón del 3D va sin relleno**, con el borde y la tinta de «Ver ramos». `is-cerca` le da fondo solo cuando el ramo se acerca y queda detrás del texto.
- **Con letra muy grande** la tarjeta lleva `is-desborda`: se desplaza y el botón vuelve a decir «Ver en 3D» y «Ver foto».
- **En 3D** un dedo gira en los dos sentidos, dos acercan, doble toque acerca o regresa. «Atrás» y Escape vuelven a la foto; la X cierra. Un toque en el ramo de la vitrina lo abre así; arrastrarlo lo sigue girando ahí.
- **`encuadrarAmplio` compensa la forma del visor.** `model-viewer` abre el campo de visión cuando el visor es más alto que ancho; sin la cuenta, el barrido dorado no calca la foto. Si agregas un ramo, gíralo completo a 360 px: el más ancho de hoy usa 98 % del escenario.
- **La página publicada lleva solo los estilos que pinta en reposo.** La hoja completa se pide aparte y se aplica con el primer toque, scroll, movimiento del ratón o tecla. El puntero quieto no cuenta: Chrome manda un `pointermove` al dibujar y PageSpeed lo traía siempre puesto. De una pieza que no se dibuja (Ajustes, el ramo cerrado) solo viaja en reposo lo que la mantiene oculta; por eso todo lo que se abra espera antes a `completos()`. `window.MacaCarga.completos()` la espera; úsalo antes de crear algo que aparece solo, como el «Shhh…» de Madrugada. Quien vuelve con una preferencia guardada la recibe de entrada; las dos marcas que la página escribe sola (el guiño del engrane y la pista de música) no cuentan. Si agregas otra marca automática que no cambie el reposo, súmala a `solas` en `index.html` y a `MARCAS` en `empaquetar.mjs`.
- **Los apartados viven en `landings-vistas.js`** (datos y HTML de Cómo pedir, Reseñas, Redes y Nosotras). `landings.js` se queda con la navegación y lo pide después de cargar (`conVista`).
- **`#maca-carga`**, al final de `index.html`, es la lista de scripts en su orden. Un script nuevo se agrega ahí, no como `<script src>`.
- **Cada script en línea lleva su huella en la CSP.** Con `strict-dynamic`, un `<script>` sin huella no corre. El primero de la página define la política de Trusted Types.
- **`assets/maca-wordmark-372.webp`** es la silueta del logotipo al tamaño en que se ve; el de 440 px queda para la página 404 y el seguimiento.

## La foto se vuelve 3D (22 de diciembre de 2026, #675 y #679)

Mediciones en [E-679](../docs/residencia/evidence/E-679-una-sola-pintura.md) y [E-675](../docs/residencia/evidence/E-675-foto-a-3d.md); variantes elegidas en la [galería](../docs/residencia/ux/11-galeria.md), L-15 y L-16.

- **`foto-a-3d.js`** se descarga junto con el visor. `MacaFotoA3D.preparar(viewer, pose)` recibe la cámara de la foto (`encuadre`) y devuelve `revelar(...)`, o `null` si el modelo o el visor no lo permiten; entonces `app.js` usa el barrido anterior (`runGoldenScanReveal`).
- **Entrada.** El ramo empieza aplastado sobre el plano de la foto, a lo largo de los rayos de su cámara, y por eso se ve idéntico a ella. La luz se abre desde el centro y cada flor se levanta con un resorte. Los tiempos son las constantes `REVELA_*` de `app.js` (`runPhotoReveal`). `pause()` detiene el giro, no la entrada: si se cortara a la mitad, el ramo quedaría lejos y sin sombra.
- **Una sola pintura.** Cada GLB trae una malla y un material, `ramo`. La foto se queda en todo lo que alcanza a ver, y los lados y el revés están pintados a partir de ella. Nada depende del ángulo, así que el ramo no cambia al girar. La malla ya trae la forma que calca la foto; al ajustarla, cada flor se mueve entera, porque si sus pétalos se estiran la flor se deforma de lado. Maite suma piezas propias (una hoja de papel y seis margaritas) y en Berenice algunas hojas usan la pintura de la forma, porque ahí la foto caía sobre otra pieza. El material es `KHR_materials_unlit`: la luz ya va pintada.
- **Los modelos se pintaron con su `encuadre` de `modelos3d.json`.** Si cambias el encuadre de un ramo, hay que volver a pintarlo o la foto dejará de coincidir.
- **Un ramo nuevo** funciona sin el material `ramo`: entra con el barrido anterior. Los guiones que pintan los lados y el revés usan las fotos y rutas de la PC de Ignacio y no se versionan; están en `docs/residencia/private/diseno/ramos-3d-ronda-2/metodo-exacto/una-pintura/`.
- **Fotos corregidas.** 18 fotos de `assets/ramos-norm/` y `360/` llevan `-v2` y Berenice lleva `-v3`: el sello azul dice MACA en dorado y los textos de los listones se leen. Se cambia el nombre, no solo el archivo, porque `/assets/*` se guarda un año en caché. La foto anterior queda al lado.

## Pendientes para publicar

Antes de subir esta página a internet, falta completar con la florería:

1. ~~Confirmar la autorización de MACA para publicar fotos, reseñas y vistas 3D.~~ **Hecho:** MACA lo autorizó; lo confirmó Ignacio el 9 de diciembre de 2026 (#227).
2. **Dominio y hospedaje:** registrar o conectar el dominio oficial y publicar los archivos estáticos con HTTPS (por ejemplo, Cloudflare Pages o Netlify).
3. **Revisión final:** validar descripciones de los 22 ramos, versión jumbo, modelos 3D y zonas de entrega en Zamora y Jacona.
4. **Copias del celular en el paquete (red team del 10 dic, RT-C08):** `assets/sonidos/movil/` y `assets/3d-web-v2/movil/` no están en Git. Hasta 679 px la página pide esas copias sin volver al original si fallan, así que el paquete que se suba debe llevarlas, o el celular se queda sin música ni 3D.
5. **El hospedaje atiende `Range` para audio (RT-C10):** la función de Pages devuelve respuestas parciales; la reanudación real en navegador queda pendiente de verificación. `python -m http.server` no atiende `Range`. La evidencia y sus límites están en [E-049](../docs/residencia/evidence/E-049-landing-publicada.md).

## Modelos 3D (16 de diciembre de 2026)

- Los 22 ramos están en `assets/3d-web-v2/` y `modelos3d.json` apunta a ellos. La altura de referencia es de una unidad y el ramo abre de frente. Frida lleva un encuadre más holgado para que el papel quepa en el visor.
- **De la foto al 3D.** `encuadre.orbit` y `encuadre.target` ajustan el giro lateral, la inclinación, la escala y la posición del ramo para el barrido inicial. La cámara conserva el ángulo de la foto al empezar el giro, al volver a abrir el visor y con movimiento reducido. La comparación de los 22 ramos está en `docs/residencia/private/diseno/galeria/L-04/encuadre/`.
- **Modelos de Tripo.** Lyla usa `assets/3d-crudo/flower bouquet 3d model.glb`, elegido por Ignacio. Los otros 21 se generaron con Tripo Studio MCP desde las fotos de las tarjetas. Las fuentes del lote están en `assets/3d-crudo/tripo-20261216/`. Después cambiaron el reverso de Lyla y el modelo de Berenice, que hoy es `berenice-reconstruido.glb` ([ronda final](#ronda-final-del-escaparate)). Los modelos web llevan Draco y el frente alineado con la cámara; sus texturas se describen en [La foto se vuelve 3D](#la-foto-se-vuelve-3d-22-de-diciembre-de-2026-675-y-679).
- **Ramo de exhibición (10 de diciembre):** «Gíralo en 3D» enseña un solo ramo, sin lista ni «Pausar» a la vista (K-38 D): el que lleva `"vitrina": true` en `ramos.json` (hoy, Lyla). Para cambiarlo se mueve ese dato a otro ramo y se sube el `?v=` de `ramos.json` en `app.js`; si ningún ramo lo trae, sale el primero. Al soltarlo después de arrastrarlo, el ramo sigue girando.
- **3D sin avisos (10 de diciembre):** ni en «Gíralo en 3D» ni en el ramo abierto salen «Cargando vista 3D…», «Arrastra para girar» o «Pausar»; en el ramo abierto «Ver foto» queda solo y centrado. Mientras carga, el aviso queda para el lector de pantalla, y los errores sí se ven bajo el ramo. Con el teclado, «Pausar» aparece al llegarle con Tab.
- **Ramos restaurados (16 de diciembre).** «Gerberas redondo» y «Gerbera corazón» vuelven al catálogo con sus modelos de Tripo.
  - Para apagar un ramo, agrégale `"habilitado": false` en `ramos.json`. Para volver a mostrarlo, quita ese dato y sube el `?v=` de `ramos.json` en `app.js` (parche «Ramos apagados» de `portar.mjs`).
  - Sus fotos, sus modelos y sus entradas en `modelos3d.json` se quedan; `lote_v2.py` solo lee `ramos.json`.
  - Si `ramos.json` no carga, la lista de respaldo de `app.js` muestra los 22.
  - Por ahora esto no se controla desde la app interna de MACA: la landing no está conectada con su catálogo.
- **Publicación.** Los 22 ramos y sus 44 GLB se publicaron juntos en [Cloudflare Pages, `8f2414fa`](https://8f2414fa.maca-floreria.pages.dev/). La revisión visual y las capturas de PC están en `docs/residencia/private/diseno/galeria/L-04/`. La versión anterior era `7d8c02ef`.
- **Publicación de encuadres.** [Cloudflare Pages, `386be89d`](https://386be89d.maca-floreria.pages.dev/) aplica la comparación con las fotos. La versión anterior era `8f2414fa`.
- **Acabado de los 22 ramos (16 de diciembre).** [Cloudflare Pages, `56da06ca`](https://56da06ca.maca-floreria.pages.dev/) incorpora luz y sombra por zonas a partir de cada foto, relieve y rugosidad local por material. Lyla mantiene la malla elegida y los otros 21 conservan la geometría de Tripo. El cambio de perspectiva empieza durante el barrido para que el paso a 3D sea gradual. Se verificaron los 44 GLB servidos (22 por resolución). La versión anterior era `386be89d`. Estos tres despliegues son historia: la versión publicada y su punto de retorno están en [E-650](../docs/residencia/evidence/E-650-landing-rapida.md).

### Proceso predeterminado para un ramo nuevo

1. **Prepara la foto y registra el ramo.** Guarda la foto sin fondo como `assets/ramos/<id>.webp` y agrega el ramo a `ramos.json`. Con `python 3d-fuente/preparar_foto.py <id> --solo-tarjeta` sale `assets/ramos-norm/<id>.webp`, la foto de la tarjeta desde la que empieza el giro (`fotoNormalizada`). Si solo reemplazas el modelo de un ramo que ya está en el catálogo, salta este paso.
2. **Genera el modelo con [Tripo Studio MCP](https://github.com/Tripo-Developer/Tripo-Studio-MCP).** Usa la foto aprobada del ramo en `assets/ramos/<id>.webp` como referencia. Si el trabajo necesita varias vistas, usa fotos del mismo ramo. Exporta el GLB y guarda la fuente en `assets/3d-crudo/`.
3. **Prepara la landing.** Normaliza y optimiza el GLB con `python 3d-fuente/optimizar_glb_v2.py <entrada> <salida> --ratio <proporción>`. La proporción es 125 000 entre los triángulos del original, porque los modelos publicados tienen cerca de 125 mil; sin ese dato usa 0.7 y un original muy denso queda con millones. Conserva la copia de escritorio en `assets/3d-web-v2/<id>.glb`. La versión ligera del celular reduce las texturas y vuelve a empacar la malla; para un solo ramo, desde `3d-fuente/`: `python -c "import os, versiones_movil as v; v.modelo_movil('<id>.glb', os.path.join(v.GLB_DIR, 'movil'), 1024, 512)"`. Copia `asset.extras.AIGC` del GLB original a la copia de escritorio cuando Tripo lo incluya, porque Blender puede omitir ese dato al reexportar; la versión ligera lo conserva. Evita procesar los otros modelos si solo cambió uno. Si el ramo es nuevo, agrega su entrada a `modelos3d.json` con el encuadre inicial `"orbit": "0deg 90deg 8.206m"`, `"target": "0m 0.527m 0m"` y `"fov": "8deg"`.
4. **Comprueba el resultado.** Alinea el frente con la cámara del visor. Ajusta el encuadre en `modelos3d.json` si hace falta y cambia el `?v=` del modelo reemplazado para renovar el caché. Revisa el frente y la parte trasera. Confirma «Ver en 3D» y «Gíralo en 3D» en pantalla estrecha y de escritorio.

### Proceso histórico de TRELLIS

El proceso de la versión 2 corría todo en la PC. Hace falta ComfyUI en `127.0.0.1:8188` con las recetas de `generacion-de-contenido` y Blender 5.2. La GPU hace un trabajo a la vez: antes de empezar, descarga el modelo de LM Studio. Los scripts están en `3d-fuente/`.

La versión anterior proyectaba la foto al frente para recuperar texto y colores. TRELLIS repetía flores en el reverso de las dos gerberas. `reparar_huecos.py` mitigaba cavidades oscuras en sus envolturas y en Lyla. Los respaldos siguen en `3d-fuente/v2-antes-de-huecos/`. Se descartó la envoltura generada con `armar_envoltura.py` porque se veía postiza al girar.

1. **Foto sin fondo:** guarda la foto de MACA sin fondo como `assets/ramos/<id>.webp`. Para quitar el fondo usa la receta `recorte-transparente`. Agrega el ramo a `ramos.json`.
2. **Encuadre de la foto:** `python preparar_foto.py <id>`. Deja la foto como la esperan TRELLIS y la tarjeta: `maca-<id>.png` en la entrada de ComfyUI y `assets/ramos-norm/<id>.webp`. No reemplaza archivos existentes sin `--forzar`.
3. **Malla:**
   - Si la foto muestra el ramo de pie, corre `python lote_3d.py`. Solo procesa los ramos que todavía no tienen modelo.
   - Si la foto está tomada desde arriba o con el ramo acostado:
     1. Corre `python regenerar_de_pie.py <id>` y elige a ojo la semilla más fiel a la foto real.
     2. Corre `python trellis_de_pie.py <id>:<semilla>` y agrega `<id>` a `STANDING` en `lote_v2.py`.
     3. Corre `python preparar_foto.py <id> --desde de-pie/pie-<id>-s<semilla>-alfa_00001_.png --solo-tarjeta --forzar`, para que la tarjeta muestre la vista de pie.
4. **Modelo publicado:** `python lote_v2.py`. Proyecta la foto al frente, optimiza el modelo y deja la previa en `previas-v2/<id>_0.png`, `_1` y `_2`. El script registra el ramo en `modelos3d.json` con un encuadre inicial, la mediana de los 22 ya calibrados. Nunca reescribe una entrada existente.
5. **Revisión:** abre la página en `127.0.0.1:8090` y ajusta a ojo `encuadre` (radio de `orbit` y altura de `target`) hasta que el escaneo nazca sobre la foto de la tarjeta.

### Lo que no funcionó: el experimento del 5 de diciembre

Se buscó un modelo con mejor espalda para Frida y ninguna vía superó a la versión 2. El frente es lo que se ve al entrar y en el vaivén de ±40°, y solo la versión 2 lo conserva como la foto. Las capturas de la comparación no se versionan porque muestran el material de MACA.

| Vía | Resultado |
|---|---|
| Vistas laterales y trasera generadas con FLUX.2 klein | Casi no giró el ramo: devolvió el mismo frente |
| Vistas generadas en Gemini web | Espalda e izquierda creíbles; la «derecha» repetía la izquierda |
| TRELLIS multivista en la PC (`multivista_trellis.py`) | Volumen completo, pero el papel sale en astillas y el frente pierde la foto |
| Gemini web, incluso en Canvas o como prototipo HTML | No entrega mallas 3D |
| ChatGPT web | Un `.glb` de rebanadas apiladas en forma de copa; no se reconocen flores |
| Codex | Cuatro fotos planas cruzadas; al girar se nota que son planos |
| Hunyuan3D-2.1 gratis en Hugging Face | Solo la forma, porque la textura excede la GPU gratuita; con la foto proyectada queda un embudo |

Para quien lo intente de nuevo:

- **Elevación:** las vistas para multivista deben tener la misma altura de cámara. La foto real está tomada desde arriba y las vistas generadas a la altura del ramo; TRELLIS rompe el papel al conciliarlas.
- **Orientación del rig:** en `Pixal3DMultiViewConditioning`, la cámara «left» está en +X, así que en esa vista el frente del ramo debe mirar a la izquierda de la imagen. Con las vistas invertidas el modelo sale ancho y aplastado.
- **Privacidad:** el proceso de TRELLIS es local. En este experimento solo la foto del ramo salió a servicios externos, con permiso de Ignacio. El proceso predeterminado de hoy también envía la foto del ramo a un servicio externo (Tripo): usa solo fotos aprobadas y sin datos de clientas.

## Conectar el dominio en 10 minutos

Necesitas acceso del titular al registrador del dominio y al proyecto de Cloudflare Pages, y tener decidido el nombre que se conectará. Si el dominio aún no existe, su compra requiere aprobación; no hace falta comprarlo para preparar estos pasos. La propagación DNS puede tardar más de diez minutos.

1. En Cloudflare, abre el proyecto Pages de MACA y entra en **Custom domains**. Agrega el dominio elegido. Lee las instrucciones que aparezcan para ese nombre: el dominio raíz y un subdominio pueden requerir configuraciones distintas.
2. En el proveedor DNS autorizado, agrega exactamente los registros que indique Pages. Para un subdominio suele indicarse un CNAME hacia el nombre de Pages; para el dominio raíz Cloudflare puede pedir que la zona use sus nameservers. No borres registros existentes de correo u otros servicios. Cambiar nameservers afecta a toda la zona y debe hacerlo el titular después de revisar sus registros.
3. Espera a que Pages marque el dominio activo y emita el certificado. Abre la dirección con HTTPS y comprueba portada, enlaces, 404, robots y recursos móviles. Si no aparece activo, revisa los registros y espera la propagación; no desactives HTTPS para forzarlo.
4. Conserva la dirección `maca-floreria.pages.dev` y anota el estado previo del DNS. Si falla, restaura los registros anteriores y verifica la dirección de Pages.

### Publicar en Pages

Prepara el paquete completo con los recursos locales ignorados por Git y los archivos versionados de `landing/`, incluida `functions/` en la raíz, **sin los archivos internos** (X-02, #247): este README, las sondas `qa-*.mjs`, los `.py` y las carpetas de fuentes y capturas no se publican. Desde la raíz del repositorio, en PowerShell:

```powershell
robocopy landing <paquete> /E /XF README.md *.mjs *.py capturas-normalizadas.jpg /XD 3d-fuente sonidos-fuente capturas referencia 3d-crudo 3d-proyectado 3d-proyectado-v3 herramientas node_modules .wrangler
python landing/3d-fuente/versiones_hero.py <paquete>
python landing/3d-fuente/imagen_compartir.py <paquete>
npm ci --prefix landing/herramientas
node landing/empaquetar.mjs <paquete>
```

`empaquetar.mjs` necesita Chrome (o su ruta en `CHROME`) y tarda cerca de un minuto; si la computadora está muy cargada y Chrome no responde, termina con error y se repite. Si avisa que cambian estilos, revisa la regla que nombra antes de repetirlo (#688, [E-688](../docs/residencia/evidence/E-688-revision-del-paquete.md)). Para repetirlo sobre el mismo paquete, copia antes `landing/index.html` otra vez.

**Activación de Mi página con el taller v1.18.** El despliegue anterior con cero ramos volvió temporalmente al catálogo del paquete. Para activar F21, prepara Pages con el lector de Mi página conectado y publica primero un Worker que emita la capacidad bouquets-explicit-v118. Revisa la vista previa contra el Worker antes de publicar Pages. Un catálogo legado con cero ramos visibles conserva los 22 ramos del paquete. Una decisión explícita guardada en v1.18 puede dejarlo vacío. Después de ocultar ramos, conserva el lector conectado en cualquier reversión de Pages y un Worker compatible, como indica el [runbook de despliegue](../docs/engineering/ACTIVAR_DESPLIEGUE_Y_RELEASES.md).

Ejecuta `node landing/qa-paquete.mjs <paquete>` desde la raíz del repositorio: falla si falta una referencia local (también los archivos de `vendor/` que cargan los JS), si viaja un archivo interno o si un `<script>` en línea de `index.html` o `404.html` no tiene su hash `sha256` en la `script-src` de `_headers`. La CSP ya no lleva `'unsafe-inline'` ni jsDelivr: si cambias un script en línea, copia en `_headers` el hash que imprime el fallo y quita el viejo; no agregues atributos `on…=` en el HTML. Desde la raíz **del paquete** ejecuta `npx wrangler pages deploy . --project-name maca-floreria --branch main`: Wrangler descubre `./functions` desde el directorio actual. Comprueba que la salida indique `Compiled Worker successfully` y `Uploading Functions bundle`; anota el identificador con `npx wrangler pages deployment list --project-name maca-floreria`. Verifica audio móvil y de escritorio con Range en el sitio público después de cada publicación. No publiques carpetas de fuentes originales ni capturas de QA.

### Mi página: variables (#565)

La función `functions/datos/[[ruta]].js` reenvía `/datos/pagina.json`, `/datos/img/<llave>` y `/datos/glb/<llave>` (el 3D que sube el taller) al Worker. Se configuran por **nombre**; ningún valor va en el repositorio:

- `PAGINA_API` (Pages, variable): dirección https del Worker, sin barra final. Sin ella la función de Mi página responde 404 y la landing sigue con sus JSON fijos; para la entrada `/seguimiento`, sin `PAGINA_API` se sirve el respaldo estático `seguimiento.html`.
- **Entrada de seguimiento (#655).** `index.html` (Cómo pedir y pie) y `landings-vistas.js` enlazan a `/seguimiento`, sin `.html` ni query. `functions/seguimiento.js` responde `302` en la misma pestaña a `<PAGINA_API>/seguimiento`, reutilizando la variable anterior; el navegador conserva el fragmento `#acceso=…&folio=…` y el enlace compartido directo al Worker no cambia. El respaldo `seguimiento.html` (sin scripts en línea ni `meta` refresh) avisa que hacen falta folio y enlace del taller y conserva «Volver a Cómo pedir» y WhatsApp. #653 no toca `seguimiento.html`.
- `PAGINA_API_SECRETO` (Pages, variable cifrada) y `PUBLIC_PAGE_PROXY_SECRET` (Worker, `npx wrangler secret put PUBLIC_PAGE_PROXY_SECRET`): el **mismo** valor aleatorio de 32 caracteres o más. De Pages a `workers.dev` toda petición llega con la dirección de Cloudflare, así que sin el secreto todas las visitas comparten la cubeta de 60 peticiones por minuto del Worker. Con él, la función manda la dirección de la visitante en `x-maca-ip-cliente`, firmada en `x-maca-pagina-secreto`, y el Worker solo la acepta en las dos rutas públicas. Sin el secreto (o con uno corto) todo sigue como antes. «Publicar taller (producción)» avisa en su registro, sin fallar, si el Worker no tiene `PUBLIC_PAGE_PROXY_SECRET`; solo lee los nombres de los secretos.
- `EXPO_PUBLIC_LANDING_URL` (build de la app): dirección https de esta landing para «Vista previa», «Girar el ramo» y «Probar 3D» de Mi página. Es pública; si falta o no es https, la app usa `https://maca-floreria.pages.dev/`. `deploy-qa.yml` la fija con ese mismo valor al exportar la web. La landing no abre un ramo por dirección (ni hash ni query), así que «Girar el ramo» y «Probar 3D» abren la raíz.

La función responde 404 a una ruta que no es de Mi página, 405 (con `Allow: GET, HEAD`) a otro método, responde HEAD con el estado y las cabeceras de GET sin cuerpo (cancela el del Worker sin leerlo) y corta la lectura al Worker a los 2.5 s (502). Una foto de `/datos/img` que no carga vuelve a la del paquete; un ramo publicado sin foto muestra el sello de MACA. Mientras espera a Mi página (tope de 3 s) el catálogo muestra su esqueleto y se pinta una sola vez: con Mi página o, si no llega o falla, con el paquete. Las entradas de redes solo enlazan publicaciones: de Instagram `/p/<código>/` o `/reel/<código>/` y de Facebook `posts`, `videos`, `reel`, `share`, `watch`, `photo`, `permalink.php` o `story.php` (la lista completa está en `design.md`); perfiles, `l.php` y `profile.php` se rechazan. Lo que publica el taller usa los marcos del paquete (#690, [E-690](../docs/residencia/evidence/E-690-mi-pagina-en-sus-marcos.md)): la portada toma sus tres ramos (`hero`), el mazo de Polaroids y los contadores usan el número real de reseñas, las publicaciones de Instagram y Facebook usan la vista previa oficial, las de TikTok su foto (la CSP no permite su marco) y el blog va en «Blog de MACA». Un grupo sin publicar se ve como en el paquete.

### Vista previa al compartir y datos para Google (#259)

- **Imagen:** `python landing/3d-fuente/imagen_compartir.py <paquete>` crea `assets/compartir/maca-ramos.jpg` (1200 × 630, opaca, unos 94 kB) con el logotipo y los ramos Evy, Frida y Favorito. Lleva fotos de MACA, así que no se versiona; sin ella `qa-paquete.mjs` falla. La elegida es la C (dorado sobre tinta); agrega `A` o `B` al final del comando para otra. Como `/assets/*` se guarda un año en caché, si la imagen cambia, agrega `?v=` en `og:image`, `twitter:image` y el JSON-LD.
- **WhatsApp y Facebook guardan la vista previa:** después de publicar, pide una lectura nueva en el [depurador de Facebook](https://developers.facebook.com/tools/debug/).
- **Sin JavaScript:** Cómo pedir, Reseñas y Nosotras llevan en `index.html` lo esencial (zonas, horarios, pagos y preguntas). Está oculto hasta que se abre el apartado, y entonces `landings.js` lo reemplaza. Cada `[data-copia]` repite un texto de `landings-vistas.js`: si cambias uno, cambia el otro; `qa-paquete.mjs` lo comprueba, igual que los conteos de ramos.
- **JSON-LD:** la dirección, el código postal y las coordenadas salen de la ficha de Google Maps que enlaza el propio sitio (leída el 11 de diciembre de 2026). **El horario se omite a propósito:** el sitio dice tienda de 10:30 am a 7:00 pm y cierre en domingo; la ficha de Google dice lunes y miércoles a viernes de 10:30 am a 5:30 pm, sábado de 10:30 am a 2:00 pm, y martes y domingo cerrado. MACA debe decir cuál vale antes de agregar `openingHoursSpecification`.
- **404:** se sirve en cualquier ruta, así que sus enlaces empiezan con `/`.

### Search Console: verificación por archivo

El archivo de verificación de la propiedad `https://maca-floreria.pages.dev/` es [`googlef6e9a120f747c528.html`](googlef6e9a120f747c528.html): 53 bytes, sin salto de línea final. Se publicó el 10 de diciembre de 2026 (despliegue `fe175453`) y debe viajar sin cambios en cada publicación; `qa-paquete.mjs` falla si falta o cambia. Cloudflare Pages responde 308 en la ruta con `.html` y lleva a la misma ruta sin extensión, del mismo sitio, que devuelve 200 con el texto exacto. La ayuda de Google se contradice sobre si sigue redirecciones del mismo dominio: si **Verificar** falla por eso, sirve la ruta con `.html` sin redirigir desde `functions/` o usa la etiqueta meta. Pendiente para Ignacio: pulsar **Verificar** en [Search Console](https://search.google.com/search-console/) y enviar `https://maca-floreria.pages.dev/sitemap.xml` en Sitemaps. Un dominio propio necesitará su propia propiedad; la propiedad de tipo dominio requiere DNS, no archivo. [Instrucciones de Google](https://support.google.com/webmasters/answer/9008080?hl=es).

## Ronda final del escaparate

La ronda del [issue #430](https://github.com/IgnacioBarEsp/maca-cotizador/issues/430) se publicó como [09b14128](https://09b14128.maca-floreria.pages.dev/). Reúne cabecera fija A, sonido y luz, guía, Redes y Berenice. El catálogo carga 22 pares de fotos y modelos. Las rutas con folio abren una consulta por WhatsApp mientras la página pública de seguimiento siga en prototipo. El punto de retorno es [56da06ca](https://56da06ca.maca-floreria.pages.dev/).

La revisión [2b44729b](https://2b44729b.maca-floreria.pages.dev/) bajó la pausa de la cinta de Reseñas, dejó el mazo táctil en desplazamiento nativo y recuperó el aviso de música junto al engrane. Día y Noche muestran sus costados una sola vez al bajar del arco. Para revertir solo esta revisión, usa [09b14128](https://09b14128.maca-floreria.pages.dev/).

La revisión [63465a3e](https://63465a3e.maca-floreria.pages.dev/) publica el reverso de Lyla, con GLB de escritorio y móvil, junto al cierre automático del aviso de música y al volumen inicial de 35 %. Los GLB siguen en la carpeta local de recursos de publicación. El respaldo inmediato es [288eae9e](https://288eae9e.maca-floreria.pages.dev/).

En [acc3186c](https://acc3186c.maca-floreria.pages.dev/) el encabezado de Nosotras conserva el espacio bajo la cabecera fija en móvil. Cómo pedir y el pie enlazan a `/seguimiento`, una página temporal sin consulta por folio. La consulta directa por WhatsApp se ofrece desde esta página hasta que se publique el servicio de seguimiento.
