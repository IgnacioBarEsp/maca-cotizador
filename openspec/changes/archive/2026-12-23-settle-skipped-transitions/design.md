## Context
La sección 4 de `empaquetar.mjs` lee los estilos calculados dos veces, aplica la hoja completa y lee otra vez. Lo que cambia entre las dos primeras lecturas, o lo que mueve una animación en marcha, no cuenta.

En una sección con `content-visibility: auto` fuera de la pantalla, leer un estilo arranca lo que estaba pendiente: la transición de aparición de las tarjetas y la pausa del brillo del botón. Ahí el valor no avanza y se suelta en un momento que la prueba no controla. Falla solo si se suelta entre la segunda y la tercera lectura.

A la vista pasa lo contrario: la hoja arranca una transición de 0.5 a 0.95 s, la prueba lee a los 0.4 s y la toma por algo que se mueve solo.

## Goals / Non-Goals
Que el resultado no dependa de ese momento y que una diferencia real siempre se vea. No se cambia la página ni los casos.

## Decisions
1. **Leer, terminar y luego anotar.** `asentar` lee un estilo de cada pieza, termina con `finish()` las transiciones y repite hasta que no arranca ninguna. Si en cinco vueltas no lo logra, termina con un error que lo dice; hoy bastan dos.
2. **También la última lectura.** Una diferencia real arranca otra transición cuando llega la hoja. Sin terminarla, la lectura ve el valor de antes o la descarta.
3. **Las pausas se fijan con su propio tiempo.** Asignar a `currentTime` su mismo valor completa la pausa en ese instante. Sin esto, la posición del brillo cambiaba entre la primera y la segunda lectura.
4. **Todas las transiciones, no solo las del contenido saltado.** La primera versión se limitaba a ese contenido. La revisión adversarial mostró que el límite sobraba: terminar una transición muestra su valor final, no lo esconde.
5. **La lista de lo que se mueve solo se arma después de la última lectura.** Así una transición que arrancó la hoja no entra en ella.

Se descartó dibujar esas secciones durante la revisión (`content-visibility: visible`), porque cambia la página que se revisa y esconde diferencias en esa propiedad. También se descartó ignorar la opacidad de `.js-reveal`, porque afloja la prueba.

## Risks / Trade-offs
- Cada lectura recorre la página una vez más. No se notó en el tiempo de cada lectura.
- Una animación de CSS con fin, que no sea transición, no se termina. Dentro del contenido saltado podría esconder una diferencia en la propiedad que mueve, igual que antes. Hoy ninguna pieza de ese contenido tiene una así.
