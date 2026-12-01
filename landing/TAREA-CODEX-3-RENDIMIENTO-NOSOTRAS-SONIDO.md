# Tarea 3: rendimiento de «Cómo pedir», «Nosotras» sin vacíos y sonidos al deslizar

Comentarios de Ignacio, el dueño del proyecto, después de ver tus tareas 1 y 2. Valen las mismas reglas de las tareas anteriores (paleta, movimiento, límites y verificación). Haz las partes en este orden.

## 0. Regresar la cortina entre sublandings (corrección rápida)

A Ignacio le gustaba la cortina botánica al cambiar de sublanding (`#view-curtain`), y ya no la ve. El código sigue ahí. La causa: en `landings.js`, en la delegación de clics de `[data-switch-view]`, `isFrequentChrome` manda `fast: true` para `.view-nav`, `.mobile-view-dock` y `.brand-link`, y con eso `switchView` salta la cortina. Lo agregó otro agente antes de ti.

- Haz que la navegación principal (encabezado, barra móvil y logo) vuelva a usar la cortina completa, con su título por destino y sus pétalos.
- Conserva lo que ya funcionaba:
  - un toque salta la cortina;
  - sin cortina al volver con el historial del navegador (`popstate` y bfcache);
  - con «reducir movimiento», cambio directo;
  - sin cortina si se toca la vista en la que ya se está.
- Verifica con capturas a mitad de la cortina al ir de Ramos a «Cómo pedir», de «Cómo pedir» a «Nosotras» y de «Nosotras» al logo, en 1440 y 390.

## 1. Rendimiento de «Cómo pedir» (prioridad máxima; **el diseño no se toca**)

Ignacio: «Me encantó totalmente; no le cambiaría nada.» El problema es el rendimiento: con la rueda del ratón normal va a muy pocos fps o se traba. Solo se ve bien cuando baja de golpe (autoscroll con el botón central o arrastrando la barra). En «Nosotras» la rueda normal sí va fluida. Su PC tiene una RX 9070 XT, así que no es falta de potencia: es un problema de la lógica o del pintado.

Hipótesis, en orden de probabilidad. Compruébalas con medición, no las supongas:

1. **El snap asistido y el lerp pelean con la rueda.** Mientras llegan eventos de rueda, el snap y el suavizado propio empujan en sentido contrario o encima del suavizado de Lenis (doble suavizado). Por eso va bien con la barra o el autoscroll, que no generan eventos de rueda.
   - Mide la trayectoria de `scrollY` con eventos reales de rueda y busca retrocesos o saltos.
   - Corrección esperada:
     - una sola capa de suavizado, Lenis o la tuya, no las dos;
     - el snap se activa solo cuando pasan unos 150 a 200 ms sin entrada de rueda o táctil, nunca durante;
     - el snap se cancela en cuanto vuelve a haber entrada.
2. **Pintado del fondo:** si el color se interpola cambiando `background-color` del `body` o de una capa grande en cada cuadro, se repinta toda la pantalla. Cámbialo por dos capas fijas de color sólido con su opacidad cruzada (solo `opacity`, en el compositor), o por un degradado fijo que se mueve con `transform`.
3. **Lecturas de layout por cuadro:** `getBoundingClientRect` u `offsetTop` en cada cuadro. Mide los límites de las pistas solo al cargar y en `resize` (o con `ResizeObserver`); en el bucle solo se lee `scrollY`.
4. **Costo de pintado:**
   - partículas de pétalos en DOM con `filter` o `blur`: pásalas a `transform` u `opacity` con `will-change` o a un canvas;
   - `backdrop-filter`, sombras grandes animadas o `filter` sobre SVG: elimínalos o rasterízalos.
5. **Trabajo fuera de pantalla:** las capas inactivas siguen animando o actualizando estilos. Sáltalas cuando su opacidad es 0, y usa `content-visibility: auto` en las secciones largas fuera de vista.

### Medición obligatoria, antes y después

Usa Playwright o el protocolo de Chrome en Edge o Chrome a 1440 × 900. Simula la rueda real con `mouse.wheel` de 100 px cada 16 a 30 ms, recorriendo toda la escena y también hacia arriba. Registra:

- los tiempos de cuadro y el p95;
- los cuadros de más de 32 ms;
- la trayectoria de `scrollY`, para detectar retrocesos.

Repite con la CPU 4 veces más lenta.

**Meta:**

- p95 de 20 ms o menos sin ralentizar, y de 34 ms o menos con 4×;
- ningún retroceso de `scrollY` mientras haya rueda;
- el mismo resultado visual que ahora.

Anota las cifras de antes y después en tu respuesta.

## 2. Quitar lo redundante en el inicio

Ignacio ve redundantes el 3D, «Así se hace un MACA» y «Detrás de cada d'tallito», porque eso ya está en «Nosotras».

- **El inicio:** catálogo → **Gíralo en 3D** → **una sola** sección breve que invite a conocerlas, con 1 foto (las dos juntas) o un pequeño collage, una frase y el enlace a «Nosotras». Quita la otra sección.
- **Nombre:** es **«Así se hace un d'tallito»**, no «Así se hace un MACA».
- **Fotos del taller:** la historia completa con esas fotos pasa a «Nosotras», como un capítulo entre los retratos y el cierre del Día de las Madres, o donde mejor narre.

## 3. «Nosotras» sin espacio vacío y con fotos nítidas

- **Espacio vacío:** a Ignacio no lo convenció; dice que tiene mucho espacio en blanco, el mismo problema que tenía la escena azul. Aplica la misma solución:
  - en ningún momento del scroll debe quedar más de alrededor de un tercio de la pantalla vacío;
  - recompón con las fotos del taller como capas con parallax, los retratos más grandes, las anotaciones más cerca de la foto, cambios suaves de tono del fondo y pétalos u hojas sutiles;
  - poco texto, revelado con el scroll.

  Verifícalo con capturas cada media pantalla en 1440 y 390.
- **Nitidez de Daniela y Stephanie:**
  - recorta desde los **originales** de `assets/fotos/maca-ig/*.jpg` (1440 × 1800), no desde los `.webp` ya reducidos;
  - exporta los recortes a resolución nativa, sin agrandar, en WebP con calidad 88 a 90 y una nitidez suave al reducir;
  - usa `srcset` 1x y 2x;
  - comprueba que ningún retrato se muestre en CSS más grande que su resolución real entre el `devicePixelRatio` (calcúlalo en la página).

  Si aun así no alcanza la nitidez, dilo: Claude puede generar versiones 2× con un escalador local.

## 4. Sonidos ligados al scroll

Ya existe el sistema de sonido (`#sound-toggle`, `assets/sonidos/` y `sonidos-fuente/sintetizar_florales.py`).

- **Regla:** solo suena si la persona activó el sonido con el control; nunca hay audio automático.
- **Web Audio:** con envolventes de ganancia suaves, volumen bajo (no más de 0.15 a 0.2) y sin cortes bruscos.
- **Momentos:**
  - **Escena azul (caja y pétalos):** una **brisa** continua cuyo volumen sigue la velocidad del scroll, suavizada, y que se apaga sola al detenerse. Si `hojas.wav` no sirve como brisa, sintetiza una nueva con el script existente: ruido filtrado con un barrido lento.
  - **Pasos:**
    - un roce de papel suave al cambiar de paso;
    - `liston.wav` cuando el listón se anuda en el moño del paso 4;
    - un tintineo muy leve cuando cada número se rellena de dorado.
  - **«Dónde y cuándo»:** `gota.wav` cuando cae el pin, y un roce al cambiar de turno.
  - **Políticas:** un roce de papel cuando las cifras se encogen y entran las preguntas.
  - **«Nosotras»:** un sonido de pluma o lápiz suave mientras se dibujan las anotaciones.
- **Límites:** máximo un efecto por momento, sin repetirse en bucle si la persona va y viene sobre el mismo punto (usa un enfriamiento). Con «reducir movimiento», solo los efectos puntuales, sin la brisa continua.

## Verificación final

Captura «Cómo pedir», el inicio y «Nosotras» en 1440, 1280 y 390, y repite la regresión del 3D: la vitrina y «Ver en 3D» del detalle. Responde en español en pocas líneas, con las cifras de rendimiento antes y después.
