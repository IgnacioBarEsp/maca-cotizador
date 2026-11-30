# Tarea: terminar «Cómo pedir» de la landing MACA

Eres el agente que continúa este trabajo. Lo empezó otro agente, que se quedó sin créditos a la mitad de una refactorización. Trabaja en español.

## Contexto

- **Carpeta:** `C:\Users\RitualDesktop\Documents\Projects\maca-landing-prototipo`. Es un sitio estático sin build ni git.
- **Archivos:** `index.html`, `styles.css`, `landings.css`, `app.js` y `landings.js`. «Cómo pedir» (`#como-pedir`) se arma en `landings.js` y se estiliza en `landings.css`.
- **Para verlo:** `python -m http.server 8090 --bind 127.0.0.1 --directory <la carpeta>` y abrir `http://127.0.0.1:8090/#como-pedir`. Si el puerto ya está ocupado, el servidor ya está corriendo.
- **Paleta B, la única permitida:**
  - tinta `#2E4A63`;
  - marino de escena `#243A4E`;
  - crema `#F5F1EA`;
  - papel `#FFFDF9`;
  - dorado `#C9A227`, y `#F3D27A` sobre fondo oscuro;
  - dorado texto `#755B00`;
  - salvia `#7A8B6F` o `#EDF2E9`, solo como relleno pálido;
  - azul del logo `#7998B5`.

  Tipografía serif para cifras y títulos.
- **Movimiento:**
  - solo `transform`, `opacity` y `clip-path`;
  - progreso con lerp (`progress += (objetivo − progress) × 0.12`) y snap asistido (más de 70 % avanza, menos de 30 % regresa);
  - 60 fps;
  - todo reversible al subir;
  - con `prefers-reduced-motion`, versión estática.

## Dónde se quedó el otro agente

Su plan tenía 5 pasos:

1. Reiniciar el servidor y actualizar las preguntas de Políticas. **Hecho.**
2. Reconstruir el HTML y SVG de un escenario único en `landings.js`. **Hecho.**
3. Interpolación RGB del fondo, motor de 4 capas y snap global. **Hecho.**
4. Reescribir el CSS unificado y actualizar `index.html` y `README.md`. **Sin hacer.** Por eso `landings.css` todavía tiene la estructura vieja: `.cp-scene-track` y `.cp-sticky-stage` con fondos opacos por tema.
5. Auditar en 1440, 1280 y 390 de ancho, con capturas y regresión completa. **Sin hacer.**

Empieza leyendo el código de «Cómo pedir» en `landings.js` y `landings.css` y tomando capturas del estado actual. Luego termina los pasos 4 y 5, y comprueba que se cumplen **todos** los criterios de abajo. Si alguno no está implementado, implementalo.

## Lo que pidió Ignacio, el dueño del proyecto

### A. Arquitectura: el scroll revela y no baja por la página

Este es el diferenciador frente a Awwwards. Antes, al pasar de una escena a otra, el color nuevo subía como un bloque con borde horizontal y la escena anterior seguía visible arriba. Además quedaban espacios vacíos al final de cada escena fijada.

- **Un solo escenario:** las escenas 1 a 3 y las seis cifras de Políticas viven en una pista alta con un único escenario sticky de `100dvh`. Cada escena es una capa absoluta con ventanas de entrar, sostener y salir sobre el progreso global. Nada se desplaza hacia arriba: la escena que sale se desvanece o sale por máscara mientras la siguiente entra en el mismo lugar.
- **Fondo continuo:** las pistas y capas son transparentes. Una sola capa fija, o el `body`, pinta el color, interpolado con el progreso en una ventana de cruce de alrededor del 15 % a cada lado del límite, con el mismo lerp. La tinta y el acento también se interpolan o se cruzan a la mitad. El color cambia en toda la pantalla a la vez, como en el catálogo.
- **Sin espacio muerto:** cada ventana de sostener dura lo que su animación interna. La salida de una escena se solapa con la entrada de la siguiente.
- **Salida a contenido largo:** después de las seis cifras, el escenario se suelta y las preguntas de Políticas siguen en flujo normal sobre el mismo marfil, sin borde de color. Las columnas suben con desfase de 60 a 80 ms y sus líneas superiores se dibujan de izquierda a derecha.
- **Accesibilidad:**
  - las capas inactivas llevan `inert` y `aria-hidden`;
  - si el foco del teclado entra a una escena, el scroll la lleva a su ventana;
  - con movimiento reducido, las escenas se apilan como secciones normales;
  - en móvil se usa el mismo modelo con alturas menores.

### B. Escena azul: le gusta; solo se ve vacía durante la animación

Cuando salen los textos, solo quedan el ramo y la caja a la derecha.

- **Recomponer:** mientras salen los textos, el ramo y la caja se desplazan al centro y crecen, de un 30 % a un 45 % del alto de la pantalla, para que la caja sea la protagonista.
- **Llenar con vida:** ráfagas de viento, hechas de líneas finas, y hojas o pétalos con la paleta, que cruzan ligados al scroll mientras la caja se cierra. Deben ser sutiles y no tapar el ramo.
- **Texto:** se conserva el poco texto que tiene. Lo que le gustó es que casi no hay texto y que todo se revela al deslizar.

### C. Los 4 pasos: «El viaje del ramo», sin tarjetas, píldoras ni íconos en círculos

- **Hilo dorado:** un listón SVG fino recorre la escena y se dibuja con el scroll (`stroke-dashoffset`). Es el indicador de progreso y, al terminar el paso 4, se anuda en un moño.
- **Tipografía protagonista en cada paso:**
  - el número enorme en serif a la izquierda, de 28 a 32 vh, primero solo en contorno, que se rellena de dorado cuando el paso está activo;
  - el título en una línea, con revelado por máscara;
  - **una sola frase corta**. Si hace falta algo más, como «asesoría sin costo», va en una línea pequeña debajo.
- **Ilustración de trazo dorado a la derecha, dibujada con el scroll:**
  1. un globo de mensaje con los tres puntitos de escribiendo;
  2. una hoja de calendario con un círculo hecho a mano en «48 h»;
  3. un anillo que se llena hasta la mitad, con «50 %»;
  4. la caja de regalo que viaja por una ruta punteada hasta una casa y una tienda.
- **Fondo:** cambia de tono suave en cada paso (crema, dorado pálido, salvia pálida y de nuevo crema). Las transiciones se deslizan según la dirección del scroll.

### D. «Dónde y cuándo»: reemplaza «Turnos, cobertura y pagos»

Problemas actuales:

- el verde oscuro (`#243628`) desentona con la paleta;
- los íconos de pago quedan desfasados del texto;
- el mapa se ve genérico, hecho con IA;
- hay demasiado texto y todo aparece de golpe.

**Regla de texto:** en cada momento se ve como máximo una frase de 8 palabras o menos y una línea pequeña.

**Paleta:** se elimina el tema «sage» oscuro. Empieza en el marino `#243A4E` con dorado `#F3D27A` y termina en crema con tinta `#2E4A63` y dorado `#C9A227`.

Son cuatro momentos, uno por pantalla:

1. **«Llegamos a tu puerta».** El mismo listón dorado traza una ruta desde un punto con la «M» de la tienda. «Zamora» y «Jacona centro» aparecen en serif cuando el listón llega a ellos, y la cobertura es un resplandor suave que crece alrededor del trazo. Ese es todo el mapa: sin cuadrícula, brújula, río, calles, etiquetas ni globo con la dirección. Debe verse como una firma hecha a mano.
2. **«Dos turnos».** Cifras enormes en serif que ruedan como odómetro: primero «11 – 2» y luego «2 – 5». Debajo, «mañana» y «tarde», y una línea mínima: «lunes desde 12:30».
3. **«Paga como prefieras».** Tres palabras grandes en serif, una por paso de scroll, con revelado por máscara: «Efectivo.», «Transferencia.» y «Tarjeta.». No llevan íconos. Al final aparece una línea dorada: «Apartas con el 50 %, liquidas antes del envío».
4. **Cierre en crema.** La dirección grande en serif (Amado Nervo Poniente 79, Col. Centro, Zamora), el horario de la tienda (10:30 am a 7:00 pm) en una línea, el botón dorado «Cómo llegar», que abre el enlace de Google Maps que ya existe en el código, y el enlace de texto «Cotizar mi envío».

Los detalles que sobran pasan a las preguntas de Políticas, que sí le gustaron:

- la atención en línea es de 10:30 am a 6:00 pm;
- el turno no se cambia el mismo día ni la noche anterior;
- no hay pago contra entrega;
- el costo del envío depende de la zona.

Si queda algún ícono en la página, va alineado a la altura de la primera línea de texto.

### E. Políticas: le gusta el diseño; solo hay que corregir el hueco

Al terminar «Seis tiempos clave» quedaban unos 450 px vacíos antes de las preguntas. Con la arquitectura A se resuelve: las seis cifras se encogen y suben hacia el título mientras las preguntas entran.

## Límites

- Edita solo `index.html`, `styles.css`, `landings.css`, `app.js`, `landings.js` y `README.md`. Puedes crear scripts de QA nuevos en la carpeta.
- No toques `assets/`, los `.json` ni las demás carpetas. No borres archivos.
- No publiques nada ni uses servicios externos nuevos. No agregues dependencias nuevas; si ya hay una cargada, como Lenis, puedes usarla.
- No rompas el resto de la landing: catálogo, vitrina 3D con la línea dorada 2D→3D, entrada de apertura, Reseñas, Redes y Nosotras.

## Verificación obligatoria antes de responder

1. Haz capturas en 1440×900, 1280×800 y 390×844, al menos cada media pantalla de scroll, desde la escena azul hasta las preguntas de Políticas. Guárdalas en `capturas/como-pedir-codex/`.
2. En ningún fotograma debe verse:
   - un borde horizontal entre dos colores de fondo;
   - contenido de una escena anterior desplazándose hacia arriba;
   - más de media pantalla vacía;
   - texto encimado.
3. La consola no debe mostrar errores. Haz una pasada con movimiento reducido y otra recorriendo con el teclado.
4. Al final, responde en español en pocas líneas: qué quedó, qué capturas revisar y qué no se pudo hacer.
