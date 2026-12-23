## Context
#682 dejó el ramo armado debajo de la foto solo en el celular. En computadora, `showDialog3DView` seguía creando el visor al dar clic, y la entrada esperaba 0.24 s antes de la luz. Esa pausa acompaña el viaje de la foto en el celular; en computadora la foto no se mueve.

## Goals / Non-Goals
Que la luz se vea al dar clic. No se cambia el celular, el recorrido de la luz, los modelos ni la vitrina.

## Decisions
1. **El mismo ramo previo para todos.** `programarPrevio` deja de preguntar por el ancho; se conservan sus condiciones (ficha abierta, pestaña a la vista, sin ahorro de datos).
2. **El botón avisa.** En computadora, `pointerenter` y `focus` arman el ramo sin esperar los 0.45 s. Con el dedo no, porque trabaría el gesto.
3. **La luz entra ya empezada.** `REVELA_AL_CLIC` acorta el relevo a 60 ms y adelanta la luz 90 ms, lo que tarda en asomar entre las flores. La cámara dura 1.85 s en vez de 2.18 y se ladea con la foto ya retirada, para no quedar atrás de la luz. Se descartó quitar el relevo: dura menos de lo que se nota y evita un parpadeo.
4. **Un doble clic cuenta como uno.** Con la respuesta al instante, el segundo clic regresaba a la foto y la luz de ese ramo ya no volvía a salir. Se ignora solo el que llega antes de 0.35 s; ignorar todos los seguidos se comía clics queridos.
5. **Celular acostado.** Ahí la foto baja 24 px al entrar; el 3D baja con ella, con la misma transición, porque ahora los dos se ven durante el camino.
6. **La vitrina conserva sus tiempos.** Su entrada es automática y nadie la espera.

## Risks / Trade-offs
- Abrir una ficha en computadora trabaja aunque la persona no pida el 3D. El modelo ya se descargaba; ahora también se lee. En una computadora cuatro veces más lenta es una pausa de 0.2 a 0.3 s con la ficha quieta; antes caía después del clic.
- Si la vitrina ya cargó, hay dos visores vivos mientras la ficha muestra la foto. El de la vitrina se retira al entrar al 3D, como antes.
