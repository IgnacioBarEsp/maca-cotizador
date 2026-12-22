# E-663 · Landing: jalar para ver en 3D y avisos de PageSpeed

[Encargo #663](https://github.com/IgnacioBarEsp/maca-cotizador/issues/663) · 21 de diciembre de 2026 · [change](../../../openspec/changes/archive/2026-12-22-polish-landing-quality/TLDR.md)

Antes: producción `da68d896`. Después: `7b17634c` (paquete de `e3eb9d1d`) y, con los ajustes de la tercera revisión, `02cac4e7` (paquete de `7f30d250` sin la función de #655; vista previa `dfd362f6`). Las capturas no se versionan porque llevan fotos de MACA.

## El ramo abierto y su 3D

Ignacio pidió un 3D lo bastante grande para pinchar y girar en el celular y, después, que el texto fuera sobre el escenario y que el 3D se abriera jalando el botón. Las dos decisiones están en la [galería](../ux/11-galeria.md) (L-13 y L-14).

| Medición | Antes | Después |
|---|---:|---:|
| Espacio del 3D a 360 px de ancho | 254 × 254 px | **344 × 724 px** |
| Espacio del 3D a 1366 px de ancho | 371 × 371 px | **804 × 720 px** |
| Foto del ramo a 360 × 740 px | 254 px | **342 px** |

En un Galaxy S21 por USB, con toques reales:

| Gesto | Resultado |
|---|---|
| Jalar el botón hacia abajo | Entra al 3D; 77 cuadros por segundo (53 antes de separar la foto y el texto en capas) |
| Tirón corto, o jalar desde el texto o la foto | Entra al 3D; la página de atrás no se mueve ni se recarga |
| Soltar antes de un tercio | Todo regresa a su lugar |
| Deslizar el botón hacia arriba | Vuelve a la foto y al texto |
| Girar de lado y de arriba abajo | Gira sin mover la página, 17 ms por cuadro (percentil 95) |
| Pellizcar y doble toque | Acerca y regresa; al soltar el pellizco no sale girando |
| «Atrás» | Primero la foto, luego cierra; dos seguidos cierran limpio |
| Primer toque sobre un ramo, página recién abierta | 24 a 176 ms (bueno es menos de 200) |

Los 22 ramos caben sin desplazar la tarjeta a 320 × 568 px. Revisado también a 360 × 640, 412 × 915, 740 × 360, 768 × 1024 y 1366 × 768, en las cuatro luces. Con la letra al 200 % la tarjeta se desplaza, el pedido ocupa dos renglones y el botón vuelve a decir «Ver en 3D» y «Ver foto».

## «Manos que crean» en Nosotras

| Pantalla | Espacio bajo la línea, antes | Después |
|---|---:|---:|
| 360 × 780 px, producción | −1 px (encimado) | **21 px** |
| 412 × 915 px | 42 px | **48 px** |
| 600 × 900 px | 46 px | **52 px** |
| Galaxy S21, Noche | encimado (captura de Ignacio) | **21 px** |

## Avisos de PageSpeed y de Google

| Aviso | Qué se hizo |
|---|---|
| CSS y JavaScript sin usar | La página lleva solo los estilos que pinta en reposo; la hoja completa llega con el primer gesto y los apartados viven en su propio archivo. PageSpeed la pedía siempre por un `pointermove` sin movimiento, que ya no cuenta |
| Imágenes más grandes de lo necesario | Logotipo de 372 px y fotos de 240 px |
| Animación sin componer y acomodo forzado | Se quitó una animación que nadie veía y el logotipo se mide sin forzar el acomodo |
| CSP, HSTS, COOP y Trusted Types | Encabezados completos; el 3D, Instagram y Facebook cargan sin violaciones |
| Enlaces iguales con destinos distintos | El de zonas dice a dónde lleva |
| `priceRange` en los datos del negocio | «Precio según el ramo»: MACA no ha confirmado un rango. El horario sigue omitido porque el sitio y la ficha de Google no coinciden |

PageSpeed Insights sobre producción, 21 de diciembre, 23:53 ([informe](https://pagespeed.web.dev/analysis/https-maca-floreria-pages-dev/mz9hvpograqtfxkmm08ehw?form_factor=mobile&hl=es)):

| | Rendimiento | Accesibilidad | Prácticas | SEO | Pintura principal | Bloqueo | Cambios de diseño | Avisos por corregir |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Celular | 100 | 100 | 100 | 100 | 1.1 s | 0 ms | 0 | 0 |
| Computadora | 100 | 100 | 100 | 100 | 0.3 s | 0 ms | 0 | 0 |

Al arrancar viajan 108 KB de estilos en vez de 121: de un panel cerrado o del ramo sin abrir solo va lo que los mantiene ocultos.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por Ignacio | L-14, jalar para ver en 3D: su idea, afinada por encargo suyo («prototipa mi idea y deja lo veas mejor»). |
| Elegido por delegación | L-13, el 3D a toda la tarjeta en celular y en columna de 804 px en computadora. |
| Huecos y distancia | El botón queda a 36 px del borde inferior y al menos 8 px de «Pedir»; el título de Nosotras, a 21 px o más de la línea. |
| Alcance de los patrones | Solo el ramo abierto usa el gesto. Con ratón, teclado, lector o letra al 200 % es un botón normal. |
| Símbolos | Dos flechas hacia abajo para jalar; se voltean hacia arriba para volver. |
| Familia | El escenario usa las cuatro luces que ya tenía el 3D; tipografía, botones y anillo de foco son los de la landing. |

## Comprobaciones

- `empaquetar.mjs`: 0 estilos cambian al llegar la hoja completa en 10 combinaciones de tamaño y luz, una «de regreso». La primera versión de esta prueba leía `cssText`, que en Chrome llega vacío, y casi no comparaba; ahora lee cada propiedad y se repitió completa.
- Apartados: los cinco abren entre 401 y 457 ms y sus enlaces directos funcionan.
- Contra producción `da68d896`, portada en las cuatro luces: 0.00 a 0.03 % de puntos distintos en celular y 0.06 a 0.09 % en computadora.
- Hoja completa retrasada 2.5 s: Ajustes y el ramo esperan y abren ya vestidos.
- Producción: 22 ramos, 3D cargado y 0 errores de consola a 360 y 1366 px.
- Teclado: sin trampas y con foco visible; Escape vuelve a la foto y otro cierra, y el foco regresa al ramo.

## Revisión independiente

- **Código y diseño, contexto limpio:** 0 Blockers y 4 Majors, todos corregidos: volver a pulsar durante la salida del 3D dejaba la tarjeta recortada; dos Escape seguidos escondían la barra; el último toque no ganaba si un apartado venía en camino; un apartado sin conexión no se avisaba a la vista. Minors corregidos: un solo toque guardado, música con el primer toque guardado, regla de Trusted Types más estricta, celular acostado en la comparación de estilos y reencuadre al girar el celular durante el barrido.
- **Crítica de «Jala para ver en 3D», otra silla:** 0 Blockers y 3 Majors, corregidos y repetidos: «atrás» con el dedo a medio regreso dejaba un 3D vacío; jalar la foto no hacía nada y movía la página de atrás; el botón para volver caía en la franja del gesto de inicio de Android (ahora termina a 36 px del borde). Minors corregidos: relevo de textos sin quedar en blanco, foto en su lugar al ensanchar la ventana, un jalón que termina fuera no cierra la tarjeta, sin `aria-pressed` y con letra grande se puede desplazar desde el botón.
- **Tercera revisión, solo de los ajustes finales:** 0 Blockers y 1 Major, corregido: la prueba de estilos de arriba. Comparó por su cuenta cada propiedad en 11 tamaños y no halló cambios a la vista. Minors corregidos y repetidos con y sin transiciones de vista: Ctrl + rueda acerca la página sobre el ramo; un arrastre del fondo a la tarjeta ya no la cierra; sin transiciones, Escape también vuelve primero a la foto; si la hoja completa falla, se pide otra vez antes de responder.
- **Hallazgo propio en el S21:** Chrome no cuenta un jalón como toque y «atrás» cerraba el ramo desde el 3D; ahora vuelve a la foto siempre.
- **Minors aceptados:** un apartado que falla deja una entrada repetida en el historial; la comparación de estilos no cubre barras de desplazamiento ni la entrada animada; a 200 % la página completa se ensancha a 386 px, como antes.
