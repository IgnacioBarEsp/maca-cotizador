## Context
Sitio estático publicado a mano en Cloudflare Pages. El ramo abierto es un `<dialog>` con foto, texto y `model-viewer` 4.0.0. Decisiones de Ignacio que se respetan: sin «Arrastra para girar», sin «Pausar» a la vista, sin «Cargando vista 3D…» a la vista y con el barrido dorado de la foto al modelo.

## Goals / Non-Goals
Espacio y gestos cómodos para el 3D, y cero avisos que dependan de la página. No rediseñar otras pantallas ni quitar animaciones que se ven.

## Decisions
1. **3D amplio, variante A en celular y D en escritorio (galería L-13).** Se compararon tres en celular (A toda la tarjeta con «Ver foto» y «Pedir»; B 520 px de 3D con nombre y botón completo; C de borde a borde solo con la X) y tres en escritorio (como estaba, D columna de unos 800 px con el texto en la suya, E todo el modal con el texto encima). A da más lugar al dedo sin perder el regreso ni el pedido; C cambiaba el sentido de la X y E ponía flores detrás del texto.
2. **El ramo llena el ancho sin cortarse.** `model-viewer` abre el campo de visión cuando el visor es más alto que ancho. El código mide cuánto y ajusta el origen del barrido, para que el modelo calque la foto, y la vista de reposo. Con los 22 modelos en 8 ángulos, el más ancho usa 98 % del escenario.
3. **La tarjeta se anima con recorte y transform.** El acomodo cambia una sola vez. Con menos movimiento, el cambio es directo.
4. **La hoja completa espera el primer gesto.** Frente a partir la hoja en muchas, conserva una sola fuente y quita el aviso. `empaquetar.mjs` compara el estilo calculado de cada elemento antes y después en diez combinaciones de tamaño y luz, una con las marcas que deja la primera visita, y falla si algo cambia.
5. **Apartados en `landings-vistas.js`.** El toque que llega antes se guarda y se repite. Sin conexión, la página se queda donde está y lo dice.
6. **Trusted Types con una política «default».** Reescribir cada `innerHTML` tocaba demasiado; la política rechaza HTML con scripts y scripts de otros orígenes.
7. **`priceRange` en texto.** Google acepta texto; «Precio según el ramo» es cierto hoy. Los horarios siguen omitidos hasta que MACA los confirme.

## Risks / Trade-offs
- El HTML pesa unos 11 KB más comprimido, a cambio de no bloquear la primera pintura.
- Con la primera hoja en camino y sin conexión, el aviso de la cortina solo lo oye el lector de pantalla.
- Un gesto desde la orilla de Android sigue siendo «atrás»: del 3D regresa a la foto.
- `strict-dynamic` y Trusted Types no se probaron en Safari ni Firefox.

## Migration Plan
Publicar una vista previa, medir PageSpeed ahí porque COOP impide medir en local, y promoverla.

## L-14 · Jalar para ver en 3D (idea de Ignacio, 21 de diciembre)

Ignacio pidió quitar el fondo blanco de la tarjeta, poner el texto sobre el escenario y entrar al 3D jalando el botón hacia abajo; el texto baja con el dedo y al final queda una indicación para deslizar hacia arriba y volver a la foto.

- **Una sola tarjeta para foto y 3D.** Mide lo mismo en los dos modos (8 px por lado en el celular; hasta 1180 × 800 px en escritorio). El escenario cubre toda la tarjeta y el texto va encima, sin panel.
- **Un solo valor manda, `--p` (0 foto, 1 en 3D).** La foto crece del hueco de arriba al centro, el botón viaja hasta el pie, el texto baja lo mismo que el dedo y se desvanece, y «Pedir este ramo por WhatsApp» se recoge en «Pedir». El acomodo no cambia: solo `translate`, `scale`, `opacity` y un recorte.
- **El mismo botón va y viene.** Foto: «Jala para ver en 3D». 3D: «Desliza hacia arriba para ver la foto». Un toque hace lo mismo que jalar; con teclado o lector es un botón normal.
- **Al soltar** decide la posición más la velocidad del dedo y un resorte termina el viaje. El modelo se monta al llegar, para no trabar el gesto.
- **Dónde se jala:** el botón y el texto. El ramo en 3D conserva el giro vertical. Si el texto no cabe (letra grande), la tarjeta se desplaza y el botón solo se pulsa: dice «Ver en 3D» y «Ver foto».
- **Escritorio:** el texto se queda en su columna, sobre el mismo escenario, y el botón se pulsa.
