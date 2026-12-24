# E-690 · Landing: lo que publica el taller entra en los marcos de hoy

[Encargo #690](https://github.com/IgnacioBarEsp/maca-cotizador/issues/690) · 24 de diciembre de 2026 · [change](../../../openspec/changes/archive/2026-12-24-show-shop-page-in-landing-frames/TLDR.md)

Se probó con una copia local del taller y datos inventados, en pantallas simuladas. Las capturas no se versionan porque llevan fotos de MACA. **Se publicó en Pages el 24 de diciembre de 2026**, con la aprobación de Ignacio (`98c7f326`; la versión anterior es `5bebab4f`).

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por Ignacio | Pidió conservar los marcos de la página y cambiar solo lo que va adentro. |
| Huecos y distancia | Sin datos del taller, ninguna pieza cambia de lugar ni de tamaño. |
| Alcance de los patrones | Portada, ramos, reseñas, redes, blog y fotos de Nosotras. |
| Símbolos | La flecha de «Siguiente foto», solo cuando una publicación tiene varias. |
| Familia | Las Polaroid, las tarjetas de redes y las del blog son las mismas piezas del paquete. |

## La página sin cambios del taller

Se comparó la dirección pública (`5bebab4f`) con la vista previa de este cambio. Cada pieza visible (fotos, títulos, textos, botones y tarjetas) se comparó por su texto, ancho y alto.

| Apartado | Piezas a 390 px | Piezas a 1366 px | Diferencias |
|---|---:|---:|---:|
| Inicio | 139 | 144 | 0 |
| Cómo pedir | 59 | 64 | 0 |
| Reseñas | 45 | 50 | 0 |
| Redes | 56 | 61 | 0 |
| Nosotras | 49 | 54 | 0 |

La altura de cada apartado también es la misma. No hay desplazamiento horizontal. El único aviso de la consola, sobre `unload`, ya estaba y viene de las vistas previas de Instagram y Facebook.

## Lo que cambia el taller

| Caso | Resultado |
|---|---|
| Agregar, editar u ocultar reseñas | Cada una tiene su Polaroid y los contadores dicen el número real |
| Portada con otros tres ramos | Los tres lugares cambian y abren su ficha |
| Ramo con precio, uno nuevo y uno oculto | El precio sale en la tarjeta y en la ficha con la letra de la página |
| Publicación de Instagram, Reel o Facebook | Vista previa oficial; si no carga, quedan el título y el enlace |
| Publicación de TikTok | La foto que subió el taller y su enlace |
| Fotos más altas o más anchas | Se recortan dentro del marco de hoy, que no cambia aunque la tarjeta vecina traiga más texto |
| Portada con una foto que trae fondo | La foto va en un arco dentro de la portada, a 390, 768 y 1366 px |
| Una foto que no carga | Se quita con su punto; las demás siguen pasando |
| Restablecer cada apartado y todo | La landing vuelve al paquete: 22 ramos, 15 reseñas, 9 publicaciones y 7 fotos |

## Datos dañados

Se abrió la página 88 veces, con su CSP real, y respuestas alteradas al azar: campos que faltan, de otro tipo, muy largos, con HTML o con texto que parece código. Ninguna marcó errores, ejecutó HTML ni se salió de la pantalla. Un catálogo o un mazo solo quedó vacío cuando la respuesta decía que ese grupo estaba publicado y vacío.

## Pruebas automáticas

`landing-pagina-datos.test.ts` y `landing-datos-function.test.ts`: 54 pasan. Las 1115 pruebas de `product/shared` pasan. La landing acepta enlaces de hasta 450 caracteres, como el taller en línea; `social-url117.test.ts` lo comprueba y conserva el tope de 300 del código anterior. La regla de enlaces de la landing y la de la app coinciden en 29 enlaces de prueba. `empaquetar.mjs` y `qa-paquete.mjs` pasan completos.

## Revisión adversarial

La hizo otro agente con contexto limpio, que solo leyó el código y lo probó en Chromium con la CSP real. Primera mirada: 0 Blockers, 3 Majors y 10 Minors. Segunda mirada, sobre las correcciones: 0 Blockers, 0 Majors y 4 Minors.

| Hallazgo | Corrección |
|---|---|
| Major: una etiqueta como «Compra online = fácil» impedía abrir Reseñas, porque la regla de Trusted Types la tomaba por código | `=` y `:` van como entidad en los textos de las reseñas. La regla no cambió y una prueba la usa tal como está en `index.html` |
| Major: en computadora, la foto de una publicación crecía con el texto de la tarjeta vecina | El marco es siempre 4:5 y crece el resumen |
| Major: se perdía la descripción que el taller escribe para la foto de una reseña | Llega a la galería, al mazo, a la destacada y al visor |
| Minors de la primera mirada | Corregidos: nota de cookies, fotos que no cargan, flechas de sobra, nota de privacidad con una reseña, datos que llegan tarde, foto con fondo en la portada, texto alternativo de las fotos de redes y del blog, botón de 48 px, renglón repetido y fechas que no existen |
| Minors de la segunda mirada | Corregidos después de la revisión y probados por quien los corrigió: brinco de la página y galería que se cerraba al llegar datos tarde, logotipo cortado en la portada y número de foto en el texto alternativo |

Quedan como estaban dos casos que solo decide el taller: con cero reseñas publicadas el apartado muestra su título, y un lugar de la portada sin ramo queda vacío. También siguen igual que en la página de hoy un aviso para lectores de pantalla que dice «Cargando publicaciones…» y 12 px de sobra en Cómo pedir a 768 px.

## En la dirección pública

Medido en `maca-floreria.pages.dev` el 24 de diciembre de 2026, después de publicar.

| Revisión | Resultado |
|---|---|
| Archivos | 374 iguales a los del paquete; `/seguimiento` sigue llevando a la app, como antes |
| Los cinco apartados contra `5bebab4f`, a 390 y 1366 px | 0 diferencias en piezas, medidas y altura |
| Consola | Solo el aviso `unload` de antes |
| `/datos/pagina.json` | Responde 200; el taller no tiene ningún grupo publicado, así que la página enseña el paquete |
| `/datos/img/` y `/datos/glb/` con una clave que no existe | 404 |

La vista previa del mismo paquete (`6442efc3`) se comparó antes de publicar. El mismo día se publicó la app del taller, que sirve los 3D de `/datos/glb/`. Falta ver en la dirección pública un cambio hecho por el taller: llegará cuando guarden el primero.

## Límites

- No se probó en un celular real ni en Safari o Firefox.
- Las vistas previas dependen de Instagram y Facebook.
- Una publicación de TikTok no se ve como video dentro de la página: habría que abrir la CSP a ese sitio.

## Regreso

Revertir el PR y volver en Pages a la versión `5bebab4f`. El contenido del taller no cambia; esa versión lee la misma respuesta.
