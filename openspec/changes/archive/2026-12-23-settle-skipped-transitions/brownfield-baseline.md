# Base del cambio

Base: `6669f529` (origin/main, 23 de diciembre de 2026).

| Punto | Antes |
|---|---|
| Qué compara la sección 4 de `empaquetar.mjs` | Los estilos calculados de cada pieza, en dos lecturas antes de la hoja completa y una después |
| Falsa alarma | «4 estilos cambian al llegar la hoja completa»: la opacidad de tres `.step-card` y de `.zones-panel`. En #685 salió en dos de cuatro paquetes |
| Segunda falsa alarma, encontrada aquí | `a.btn-primary::after → transform`: el brillo del botón de `.zones-panel` |
| Diferencias reales que no veía | La opacidad de `.js-reveal` y el fondo del pie de página, quitados de los estilos en reposo |

Restricciones encontradas:

1. Las tarjetas y el botón están en secciones con `content-visibility: auto`. Mientras nadie se acerca, el navegador no calcula sus estilos.
2. `setupRevealObserver` les pone `js-reveal` después de medirlas. La primera lectura posterior arranca su transición de 240 ms.
3. En ese contenido el valor leído no avanza. Se suelta en un momento que la prueba no controla: antes de la hoja, al llegar o después de la última lectura.
4. La espera de adornos pasajeros ocurre antes de la primera lectura, así que no ve esas transiciones.
5. Muchas piezas a la vista cambian de color, filtro u opacidad en 0.5 a 0.95 s. La prueba lee 0.4 s después de la hoja y descarta lo que sigue en marcha.
