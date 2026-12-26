# E-693 · Landing: al llegar manda la luz de la hora

[Encargo #693](https://github.com/IgnacioBarEsp/maca-cotizador/issues/693) · 25 de diciembre de 2026 · [change](../../../openspec/changes/archive/2026-12-25-open-in-current-light/TLDR.md)

Una luz elegida a mano se guardaba sin fecha y mandaba en todas las visitas siguientes. Ahora dura lo que dura esa parte del día; después vuelve a mandar la hora de Zamora.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por Ignacio | Al llegar gana la hora; después se conserva el último cambio. Que dure esa parte del día es decisión de Claude. |
| Huecos y distancia | Nada cambia de lugar ni de tamaño. |
| Alcance de los patrones | La luz con que abre la página, en todos los apartados. |
| Símbolos | Ninguno nuevo. |
| Familia | Las mismas cuatro luces y el mismo viaje de siempre. |

## Lo que se comprobó

Con el paquete de publicación y su política de seguridad real, en Chromium. Cada caso fija la hora del navegador; el aparato está en la zona de México o en la de Tokio.

| Caso | Resultado |
|---|---|
| Primera visita a las 12:00, 17:20 y 21:00: Día, Atardecer y Noche | Pasa |
| Primera visita a las 03:00: Madrugada | Pasa |
| Noche guardada por la versión anterior y visita a las 12:00: Día | Pasa |
| Elegir Noche a las 12:00 y recargar a las 12:40: sigue Noche | Pasa |
| Volver a las 17:30 con Noche elegida a las 12:00: Atardecer | Pasa |
| Elegir Madrugada a las 21:00 y recargar: sigue Madrugada | Pasa |
| Al otro día a la misma hora: Noche | Pasa |
| Dejar la pestaña a las 12:00 y volver a verla a las 21:00: viaja a Noche | Pasa |
| Elegir Día a las 21:00, salir y volver a los 10 minutos: sigue Día | Pasa |
| Con `?ambiente=dia` a las 21:00: Día, y la luz guardada sigue ahí | Pasa |
| Con Madrugada guardada, `?ambiente=dia`, `atardecer` y `noche`: abre en Día, Atardecer y Noche, sin borrar lo guardado | Pasa |
| Elegir Noche: suena su transición, y sigue Noche en Cómo pedir y al recargar ahí | Pasa |
| Elegir Noche en otra pestaña a las 17:30 y volver a la que quedó abierta desde las 12:00: Noche en las dos, también al recargar | Pasa |
| Navegador sin almacenamiento a las 17:20: Atardecer, sin errores | Pasa |

- **Primer cuadro.** Se anotó cada cambio de la luz desde que empieza a leerse la página: en las cuatro primeras visitas, en la vuelta con una luz guardada y en la visita del día siguiente hay una sola luz, la final. No hay salto.
- **WebKit.** Las primeras visitas, el enlace, la vuelta y el día siguiente dan lo mismo. Se quitó de la copia de prueba `upgrade-insecure-requests`, porque WebKit también lo aplica a la dirección local sin https.
- **Paquete.** `empaquetar.mjs` pasa sus diez casos con 0 estilos distintos y `qa-paquete.mjs` pasa completo. Contra el paquete publicado (`98c7f326`) solo cambian `index.html`, `luz-de-tarde.js` (con su copia en `e/`) y la huella en `_headers`.

`qa-luz-de-tarde.mjs` falla en «El arco de luz debe verse en 1920», igual que con el código de origin/main: no viene de este cambio. Se detiene ahí, así que sus pasos siguientes, como la primera música y las 14 interrupciones, no se ejecutaron.

## Revisión adversarial

Un revisor independiente, en contexto limpio, revisó el código y el paquete en Chromium y WebKit: 180 y 60 cargas con lo guardado válido, viejo o dañado, la medianoche, el regreso desde el historial, la huella de la política de seguridad y 76,115 instantes del año para comparar la cuenta solar de los dos guiones.

- **Primera mirada:** 0 Blockers, 1 Major y 2 Minors. El Major: al volver a una pestaña vieja se borraba la luz recién elegida en otra. Corregido: si lo guardado ya es de esta parte del día, la pestaña lo toma.
- **Minors aceptados:** si el navegador se queda sin espacio justo al guardar la parte del día, la elección se olvida al recargar; y `?ambiente=` con un valor que no existe junto a `?modo=` cambia de luz después del primer cuadro, igual que antes de este cambio.
- **Segunda mirada:** 0 Blockers, 0 Majors y 4 Minors, todos de documentos; corregidos. La corrección pasa en Chromium y WebKit, también con Madrugada elegida en la otra pestaña y con diez valores guardados dañados o viejos.

## Publicación

Se publicó en Pages el 25 de diciembre de 2026 con aprobación expresa: versión `c6a39944`; la anterior es `98c7f326`. La vista previa del mismo paquete (`a25eacbf`) se revisó antes.

| Revisión en la dirección pública | Resultado |
|---|---|
| Los 374 archivos del paquete y la huella nueva en la política de seguridad | Iguales a los del paquete |
| Primera visita a las 21:00, 12:00, 17:20 y 03:00 | Noche, Día, Atardecer y Madrugada |
| Elegir otra luz, volver y volver al otro día | Se queda en esa parte del día; después manda la hora |
| Las mismas visitas en WebKit | Lo mismo, con la política de seguridad completa |
| `/seguimiento` | Sigue llevando a la app |

## Límites

No se probó en un celular real ni en Firefox, ni el cambio de luz con Efectos apagado. Las horas se fijaron en el navegador; no se esperó el cambio de hora con la página a la vista. Si la pestaña sigue a la vista cuando cambia la hora, la luz no se mueve sola: igual que antes.

## Regreso

Revertir el PR y volver en Pages a `98c7f326`. La versión anterior ignora la clave nueva.
