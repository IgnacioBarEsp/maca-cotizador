# E-682 · Landing: la luz sale al soltar

[Encargo #682](https://github.com/IgnacioBarEsp/maca-cotizador/issues/682) · 23 de diciembre de 2026 · [change](../../../openspec/changes/archive/2026-12-23-start-reveal-on-release/TLDR.md)

Se probó en la landing local, con un celular simulado de 390 × 844 px y dedo simulado. **Se publicó en Pages el 23 de diciembre de 2026**, con la aprobación de Ignacio (`0e4bf0a5`; la versión anterior es `791dc1af`). Las capturas no se versionan porque llevan fotos de MACA.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | L-17 D. Ignacio pidió el botón transparente, como «Ver ramos». El fondo que toma con el ramo acercado es una decisión de Claude, para que el texto se lea sobre las flores. |
| Huecos y distancia | El botón, el texto y «Pedir» no cambian de lugar ni de tamaño. |
| Alcance de los patrones | El botón del 3D en el ramo abierto, y el cursor de los botones primarios y secundarios de la página. |
| Símbolos | Ninguno nuevo. |
| Familia | Mismo borde, tinta y sombra que «Ver ramos» en Día, Atardecer, Noche y Madrugada. |

## De soltar el dedo a la luz

La ficha llevaba 1.5 s abierta. Una corrida por ramo y versión; tiempos en milisegundos.

| Ramo | Computadora, antes | Computadora, ahora | Procesador 6 veces más lento, antes | Procesador 6 veces más lento, ahora |
|---|---:|---:|---:|---:|
| Maite | 1069 | 245 | 2118 | 270 |
| Frida | 845 | 246 | 1323 | 275 |
| Joyce | 862 | 246 | 1218 | 249 |
| Scarlett | 862 | 246 | 1294 | 266 |

La entrada completa termina 1.9 s después de soltar; antes, entre 2.5 y 3.8 s. En los cuadros grabados, el 3D acompaña a la foto hasta el centro sin doble imagen ni salto.

## Comportamiento

| Caso | Resultado |
|---|---|
| Jalar antes de que el modelo llegue, con red lenta | Avisa «Cargando vista 3D…» y la luz sale al llegar el modelo |
| Ahorro de datos | No arma ningún visor hasta que se pide el 3D |
| Cerrar la ficha, abrir otro ramo o girar el celular | Nunca quedó más de un visor |
| Arrepentirse, volver a la foto a media luz y entrar otra vez | La foto regresa y el ramo queda listo para la siguiente vez |
| La red falla un momento con la ficha abierta | Al volver la red, el ramo entra al 3D. Sin la corrección, la misma prueba falla |
| El visor se pierde después de cargar (evento simulado) | Si no se había pedido, se arma otro; si estaba a la vista, sale el aviso |
| Teclado y lector de pantalla | El visor previo no recibe el foco ni aparece en el árbol accesible; al entrar con Enter, sí |
| Menos movimiento | Cambio directo, como antes |
| Escritorio | El 3D se arma al pedirlo, como antes |
| Archivos de una versión con los de la otra (caché a medias) | El ramo termina completo en los cinco cruces |
| `qa-como-pedir.mjs` y `qa-rendimiento-maca.mjs --3d` | Pasan. La segunda marca el 404 local de `datos/pagina.json`, que ya existía |
| Paquete de publicación | `qa-paquete.mjs` pasa completo |

## En la dirección pública

La luz, el botón y la consola se midieron en el mismo celular simulado; la manita, en computadora, a 1280 px de ancho.

| Revisión | Resultado |
|---|---|
| De soltar el dedo a la luz | Mary 267 ms, Frida 245 ms, con el procesador 6 veces más lento y una corrida por ramo; la entrada termina 1.9 s después de soltar |
| Botón de deslizar | Fondo, borde, tinta y sombra iguales a los de «Ver ramos», medidos en Noche. En la vista previa del mismo paquete se midió en Día |
| Manita | En los cinco apartados, los botones y enlaces visibles la muestran, salvo las pestañas de arriba, que conservan la mano que agarra |
| Archivos | La página y los 44 modelos son iguales a los del paquete |
| Consola | Sin errores al abrir Mary y Frida y entrar al 3D. Al recorrer los apartados salen avisos de permisos del navegador, que ya salían en la versión anterior |

## Botones

- **En reposo:** el botón deja ver el fondo de la tarjeta. Fondo, borde, tinta y sombra calculados son iguales a los de «Ver ramos» en las cuatro luces. Se miró en 320, 360, 390, 844 y 1280 px de ancho.
- **Con el ramo acercado:** toma un fondo de papel al pasar de 1.2 veces su tamaño y lo pierde al alejarlo. En reposo, ninguno de los 22 ramos queda detrás del texto.
- **Manita:** la muestran «Conócenos», «Dónde y cuándo», «Ver las 15 capturas reales» y «Ver más publicaciones». Las pestañas de arriba conservan la mano que agarra, porque se arrastran.

## Revisión adversarial

Un revisor independiente, en contexto limpio, revisó código y diseño y después las correcciones.

- **Primera mirada:** 0 Blockers, 1 Major y 2 Minors. El Major: si la red fallaba un momento con la ficha abierta, ese ramo se quedaba sin 3D, porque `model-viewer` recuerda la descarga fallida. Corregido. Un Minor, el aviso perdido cuando el visor falla después de cargar, también.
- **Segunda mirada:** 0 Blockers, 0 Majors y 2 Minors. Uno era una prueba mal armada; se rehízo con otro ramo y un control sin la corrección. El otro queda en los límites.
- **Diseño:** sin hallazgos en ninguna de las dos.

## Límites

- No se probó en un celular real, ni en Safari o Firefox.
- Al abrir la ficha en un celular muy lento hay uno o dos cuadros de 95 a 127 ms mientras se arma el 3D (Minor aceptado).
- Si la persona jala antes de un segundo, el primer ramo de la visita puede detener el gesto una vez, hasta 0.3 s, en ese mismo celular. La luz sale igual a los 0.26 s de soltar.
- Si se cierra la ficha antes de que el modelo termine de cargar, `model-viewer` lo conserva en memoria hasta recargar la página. Ya pasaba al salir a media carga; ahora puede pasar más seguido. No se midió (Minor aceptado).
- El barrido de respaldo, para modelos sin la pintura fija, solo se probó sin `foto-a-3d.js`.

## Regreso

Revertir el PR. Los modelos no cambian. En Pages, volver a la versión `791dc1af`.
