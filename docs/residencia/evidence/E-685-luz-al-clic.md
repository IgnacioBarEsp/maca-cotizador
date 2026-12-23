# E-685 · Landing: en computadora, la luz sale al dar clic

[Encargo #685](https://github.com/IgnacioBarEsp/maca-cotizador/issues/685) · 23 de diciembre de 2026 · [change](../../../openspec/changes/archive/2026-12-23-start-reveal-on-click/TLDR.md)

Se probó en la landing local, en una ventana de 1366 × 768 px con ratón y teclado simulados. **Se publicó en Pages el 23 de diciembre de 2026**, con la aprobación de Ignacio (`5bebab4f`; la versión anterior es `0e4bf0a5`). Las capturas no se versionan porque llevan fotos de MACA.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | L-18 D. Ignacio pidió el efecto «más instantáneo»; los tiempos exactos son decisión de Claude. No cambia ningún elemento de la pantalla. |
| Huecos y distancia | Nada cambia de lugar ni de tamaño. |
| Alcance de los patrones | La entrada al 3D del ramo abierto, en pantallas de 640 px o más. |
| Símbolos | Ninguno nuevo. |
| Familia | La misma luz y el mismo relevo de #675 y #679, más juntos. |

## Del clic a la luz

Una corrida por ramo y versión, con las dos versiones en las mismas condiciones; tiempos en milisegundos desde el clic.

| La luz se ve en el centro del ramo | Antes | Ahora |
|---|---:|---:|
| Mary | 669 | 68 |
| Frida | 926 | 76 |
| Maite | 626 | 51 |

Se tomaron de la pantalla grabada, con la ficha abierta 1.8 s. En ramos con el centro más hondo, como Gerbera corazón, la luz asomó a los 184 ms.

| La luz empieza | Antes | Ahora |
|---|---:|---:|
| Ficha abierta 0.8 s o más (Frida, Maite, Joyce) | 432 a 462 | 4 a 5 |
| Clic a los 0.3 s de abrir la ficha (Mary) | 562 | 487 |
| Procesador 4 veces más lento, ficha abierta 2 s (Alexia) | 724 | 32 |
| Procesador 4 veces más lento, ficha abierta 0.8 s (Scarlett) | 1299 | 723 |

Antes la luz tardaba otros 0.2 s en asomar; ahora, unos 0.06 s. La entrada completa termina 1.6 s después del clic; antes, 2.1 s.

## Comportamiento

| Caso | Resultado |
|---|---|
| Relevo de la foto al 3D | Sin doble imagen ni salto en los ramos revisados cuadro por cuadro; el ladeo empieza cuando la foto ya se retiró |
| Clic antes de que el modelo llegue, con red lenta | Avisa «Cargando vista 3D…» y la luz sale al llegar el modelo |
| El ratón o el teclado llegan antes al botón | El ramo se arma en ese momento |
| Ahorro de datos, con el ratón sobre el botón | No arma ningún visor hasta que se pide el 3D |
| Doble o triple clic | Cuenta como uno, para entrar y para salir. Seis clics cada 0.4 s se obedecen todos |
| Cerrar la ficha, abrir otro ramo o cambiar el tamaño de la ventana | Nunca quedó más de un visor en la ficha |
| Salir a media luz y volver a entrar | El ramo se ve completo |
| La red falla con la ficha abierta | Avisa al dar clic; al volver la red, el ramo entra al 3D |
| Teclado | El visor previo no recibe el foco; Enter entra, Escape vuelve a la foto y otro Escape cierra |
| Menos movimiento | Cambio directo, sin luz |
| Vitrina ya cargada detrás de la ficha | La luz empieza a los 4 ms y el peor cuadro es de 71 ms. Al cerrar, la vitrina sigue |
| Celular acostado, 844 × 390 px | La foto y el 3D bajan juntos: 0 px de separación mientras se ven los dos |
| Celular parado y entrada automática de la vitrina | La luz conserva su pausa de 0.24 s |
| `qa-como-pedir.mjs` y `qa-rendimiento-maca.mjs --3d` | La primera pasa. La segunda recorre las tres fases y sale con error solo por el 404 local de `datos/pagina.json`, que ya existía |
| Paquete de publicación | `empaquetar.mjs` y `qa-paquete.mjs` pasan completos. A veces `empaquetar.mjs` falla con «4 estilos cambian» en las tarjetas de «Cómo pedir»: es una falsa alarma, explicada abajo |
| Archivos de una versión con los de la otra (caché a medias) | El ramo termina completo en los cinco cruces |

## La falsa alarma de `empaquetar.mjs`

De cuatro paquetes armados para este cambio, dos fallaron a 320 px con «4 estilos cambian al llegar la hoja completa»: la opacidad de tres `.step-card` y de `.zones-panel`. El mismo aviso ya había salido el 22 de diciembre, a 1100 px, antes de este cambio.

Las tarjetas esperan con opacidad 0 a unos 4 800 px de la parte de arriba, en una sección con `content-visibility: auto` que el navegador todavía no dibuja. La primera lectura de la prueba arranca la transición de esas tarjetas y su valor queda detenido hasta que llega la hoja completa; por eso a veces cuenta como cambio. Se siguió la opacidad en nueve cargas: en todas ocurre así. La regla `.js-reveal` es la misma en las dos hojas y nada de esto está a la vista.

Se publicó el paquete que pasó completo, sin cambiar la prueba. Se corrigió después, en [E-688](E-688-revision-del-paquete.md): el valor detenido también puede soltarse solo, y por eso la falla iba y venía.

## En la dirección pública

Medido en `maca-floreria.pages.dev` antes y después de publicar, a 1366 × 768 px, con la ficha abierta 1.5 s y una corrida por ramo.

| Revisión | Antes (`0e4bf0a5`) | Ahora (`5bebab4f`) |
|---|---:|---:|
| La luz empieza en Mary, Frida y Maite | 590, 453 y 566 ms | 6, 5 y 4 ms |
| La luz se ve en el centro de Mary | 1061 ms | 67 ms |
| La luz se ve en el centro de Frida | No se midió | 72 ms |

| Revisión | Resultado |
|---|---|
| Doble clic, triple clic y clics cada 0.4 s | Igual que en la prueba local |
| Celular acostado, Mary | 0 px de separación entre la foto y el 3D |
| Celular parado, procesador 6 veces más lento | De soltar a la luz: Mary 246 ms y Frida 289 ms, como antes |
| Archivos | La página y los 44 modelos son iguales a los del paquete |
| Portada a 1366 y 390 px | 22 ramos y sin errores en la consola |

La vista previa del mismo paquete (`c6e1a74e`) se revisó antes de publicar. En la prueba local también se miró la luz en Noche (68 ms, Frida) y a 1920 × 1080 px (64 ms, Mary).

## Revisión adversarial

Un revisor independiente, en contexto limpio, revisó código y diseño y después las correcciones.

- **Primera mirada:** 0 Blockers, 1 Major y 4 Minors. El Major: con el celular acostado, la foto seguía bajando cuando el 3D ya estaba en su lugar y se veían dos ramos. Corregido. También se corrigieron dos Minors: un doble clic gastaba la luz de ese ramo, y el ladeo y la sombra quedaban atrás de la luz.
- **Segunda mirada:** 0 Blockers, 0 Majors y 1 Minor. La primera regla del doble clic también se comía clics seguidos. Se cambió por la que propuso y probó el revisor: solo se ignora el clic que llega antes de 0.35 s.
- **Diseño:** la respuesta se lee inmediata y la luz, el ladeo y la sombra van juntos.

## Límites

- No se probó en una computadora lenta real, en un celular real ni en Safari o Firefox.
- En una computadora cuatro veces más lenta, armar el ramo hace una pausa de 0.2 a 0.4 s alrededor de un segundo después de abrir la ficha. Antes caía después del clic (Minor aceptado).
- Si se da clic apenas abre la ficha, la luz espera a que el ramo termine de armarse.
- Volver a la foto y entrar otra vez en menos de 0.35 s cuenta como doble clic y se queda en la foto.
- Si el navegador pierde el contexto gráfico y no lo recupera, el 3D queda en blanco sin aviso. Ya pasaba con la vitrina cargada; ahora puede pasar también sin ella (Minor aceptado).

## Regreso

Revertir el PR. Los modelos no cambian. En Pages, volver a la versión `0e4bf0a5`.
