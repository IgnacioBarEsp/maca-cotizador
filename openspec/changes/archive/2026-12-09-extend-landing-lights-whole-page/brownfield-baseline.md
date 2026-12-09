# Base del cambio

Estado de `main` en `22a09d3`, después de #142.

| Superficie | Antes | Objetivo |
|---|---|---|
| `landing/luz-de-tarde.js` | Tres luces. El atributo cambia de golpe y las capas se funden en 1,8 s, con un gris intermedio. La primera música usa un horario fijo: Noche de 19:30 a 05:59 y si no, Atardecer. La barra del navegador va en azul de Día o de Noche. | Un viaje con el astro y el cielo; la tinta cambia a medio cielo. Madrugada vive dentro de Noche, con el Zzz. La hora sigue el sol de Zamora. La barra sigue a la página. |
| `landing/luz-de-tarde.css` | Sol, rayos y ramas solo en la portada y el catálogo. Pétalos en cualquier luz. Sombras de Atardecer y Noche fijas, que entran de golpe. | Capas por luz en todas las sublandings, sombras que siguen al cielo, astro en arco con Resplandor y cielo B en reposo. |
| `landing/landings.js` y `landings.css` | Cómo pedir solo cambia de papel con la luz. | Lianas con una flor por paso en Atardecer y pétalos que se juntan en Día. |
| `landing/styles.css` y `audio-controls.css` | Banda azul en el encabezado y Atardecer en el azul de Día. | Sin banda, logo con color por luz, Día azul y Atardecer rosa. Lugar para el Zzz junto al sonido. |
| `landing/index.html` | La página abierta de noche pinta Día un momento. | Un script corto al inicio fija la luz antes de la primera pintura. |
| `landing/qa-luz-de-tarde.mjs` | Cubre transiciones, sonido, silencio, cambios rápidos, movimiento reducido y hora fija. | Cubre además motivos por página, Madrugada y el Zzz, la hora solar, el contraste en el viaje, las interrupciones y la primera pintura. |

Se conservan el puente de audio de `app.js`, los sonidos de transición, la píldora de tres estados, la fila Luz del engrane y la persistencia de la elección manual.
