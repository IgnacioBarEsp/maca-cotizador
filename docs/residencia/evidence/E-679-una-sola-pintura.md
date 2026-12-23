# E-679 · Landing: los ramos no cambian al girar

[Encargo #679](https://github.com/IgnacioBarEsp/maca-cotizador/issues/679) · 23 de diciembre de 2026 · [change](../../../openspec/changes/archive/2026-12-23-keep-one-paint-when-turning/TLDR.md)

Se probó en la landing local, con los 22 modelos nuevos. **Se publicó en Pages el 23 de diciembre de 2026**, con la aprobación de Ignacio (`791dc1af`; la versión anterior es `fde827c7`). En la dirección pública, los 44 modelos son iguales a los del paquete. Los 22 ramos se abrieron en línea sin errores de consola: 16 en la dirección pública (Maite y Mary, girados con el mouse en computadora; los otros 14, en tamaño de celular) y los seis restantes en la vista previa del mismo paquete. Las capturas, los videos y los modelos no se versionan porque llevan fotos de MACA.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | L-16 C, elegida por Ignacio: una sola pintura fija y una entrada con un solo gesto, la luz que se abre desde el centro. Aprobó la muestra de Mary y Frida para los otros 20 ramos. |
| Huecos y distancia | El ramo ocupa el mismo lugar que la foto durante toda la entrada; «Ver foto» y «Pedir» no se mueven. |
| Alcance de los patrones | Solo el ramo abierto y la vitrina «Gíralo en 3D». Dura 2.2 s, una vez por ramo; se puede cerrar o girar desde el principio. |
| Símbolos | El oro sigue siendo la luz de MACA. El aro se apaga al salir de las flores, así que en la base no queda una raya. |
| Familia | Mismo dorado, mismo sonido y las cuatro luces que ya tenía la página. |

## Una sola pintura

Cada modelo lleva una sola pintura, sin mezcla por ángulo. Donde la foto alcanza a ver, va la foto; los lados y el reverso se pintaron a partir de ella y el papel que la foto no ve toma el color del papel que sí ve. Se revisó en los 44 archivos: una malla, un material `ramo` y nada que dependa de la cámara.

Donde la foto no llega y la pintura publicada seguía siendo mejor (papeles, faldas y cintas por detrás), esa pintura regresó con la luz de la foto. En Maite, la orilla de papel que tapa las flores de adelante es ahora una hoja de verdad; antes estaba pintada sobre las flores y, de lado, se veía como manchas grises. Seis de sus margaritas también son piezas propias, con el dibujo de la foto y giradas hacia donde mira el ramo: de lado se ven enteras.

En Berenice, el modelo no coincide flor por flor con la foto. Donde el dibujo de la foto caía sobre otra pieza (una hoja sobre una rosa, la cinta sobre la falda) manda la pintura de la forma, con la luz de la foto. Por eso, de frente, algunas hojas y orillas difieren de la foto; es el único ramo donde el error de la tabla sube de forma clara.

En Maite, Aurora, Favorito, Berenice, Docena de rosas y Gerberas pastel cada flor se mueve ahora como una sola pieza para calzar con la foto. Antes sus pétalos se estiraban y, de lado, la flor perdía su forma.

Los 22 ramos se miraron en la página real detenidos en siete ángulos a la altura de la foto (0°, 20°, 45°, 90°, 180°, 270° y 315°) y seis de lado y desde abajo (cada 60°). Entre el frente y los lados ninguna flor cambia de dibujo ni de color.

El sello se lee «MACA» en dorado en la foto y en el modelo.

## La foto y el primer cuadro del 3D

En la página real a 1280 × 800 px, con la luz de atardecer, se detuvo la entrada en su primer cuadro y se comparó con la foto, ramo por ramo. «Error» es la diferencia media de color dentro del ramo (0 a 255); «iguales», los puntos con una diferencia menor de 12. «Antes» son los modelos de la versión anterior ([E-675](E-675-foto-a-3d.md)), medidos con la misma luz: la página cambia de ambiente con la hora y, con otra luz, los números no se pueden comparar.

| Ramo | Error antes | Error ahora | Iguales antes | Iguales ahora |
|---|---:|---:|---:|---:|
| alessandro | 10.4 | 10.2 | 71.5 % | 71.8 % |
| alexia | 12.4 | 10.8 | 68.2 % | 69.3 % |
| aurora | 8.4 | 8.9 | 79.2 % | 73.8 % |
| berenice | 10.2 | 22.5 | 72.8 % | 59.1 % |
| carla | 9.8 | 8.4 | 76.2 % | 78.1 % |
| dany | 6.9 | 7.5 | 86.4 % | 82.2 % |
| docena-de-rosas | 7.1 | 7.9 | 85.9 % | 81.3 % |
| evy | 8.3 | 8.0 | 78.3 % | 78.0 % |
| favorito | 10.4 | 11.0 | 66.2 % | 64.7 % |
| frida | 6.8 | 7.0 | 87.2 % | 82.8 % |
| gerbera-corazn | 7.9 | 7.6 | 80.7 % | 79.7 % |
| gerberas-pastel | 6.6 | 6.9 | 87.1 % | 84.8 % |
| gerberas-redondo | 7.1 | 6.8 | 85.1 % | 84.4 % |
| joyce | 8.8 | 7.1 | 82.7 % | 83.4 % |
| lyla | 9.7 | 8.8 | 76.7 % | 75.9 % |
| maite | 7.8 | 9.1 | 80.6 % | 76.0 % |
| mary | 9.1 | 7.2 | 81.3 % | 83.2 % |
| noche-estrellada | 10.1 | 10.6 | 71.2 % | 70.2 % |
| roses-y-lilys | 11.5 | 10.3 | 69.7 % | 71.6 % |
| scarlett | 8.5 | 8.7 | 76.9 % | 75.0 % |
| yudith | 9.8 | 8.4 | 76.7 % | 78.4 % |
| zugey | 6.4 | 8.3 | 85.7 % | 80.5 % |
| **Promedio** | **8.8** | **9.2** | **78.5 %** | **76.6 %** |

De frente, once ramos quedan más cerca de la foto y once un poco más lejos. En diez de esos once la diferencia es de 0.2 a 1.9 puntos de 255, y la revisión de diseño no marcó ninguna como Major. **Berenice sube de 10.2 a 22.5** por la regla de arriba; la revisión comparó dos veces la foto con el modelo y en las dos concluyó que no se nota que cambien flores ni hojas. A cambio, ningún ramo necesita una segunda pintura al girar. Al alinear las dos imágenes, el corrimiento es menor de 1 px.

## Comportamiento

| Caso | Resultado |
|---|---|
| Sonda del repositorio `qa-rendimiento-maca.mjs --3d` | Las tres fases pasan en la vitrina y en el ramo abierto |
| 360 × 740, 390 × 844, 1280 × 800 y 1440 × 900 px | El ramo cabe completo durante toda la entrada y solo se ve el círculo |
| Cerrar a media entrada, y volver a abrir | El ramo aparece completo y girando |
| «Ver foto» a media entrada, y otra vez 3D | Vuelve la foto; después, el ramo completo |
| Tocar o arrastrar mientras la cámara llega, a 0, 200 y 450 ms de quedar listo | El ramo obedece y conserva su tamaño: 0.0 % de cambio en un cuadro |
| Primera tecla o primer paso de rueda mientras la cámara llega | Gira o acerca desde el primer intento |
| Ocultar la pestaña o abrir otro ramo a media entrada | El ramo termina en su lugar y gira al volver |
| Menos movimiento | Cambio directo, de frente y sin girar |
| El modelo no trae el material `ramo`, o `foto-a-3d.js` no llega | Corre el barrido dorado anterior |
| Página nueva con modelo viejo, y página vieja con modelo nuevo (caché a medias) | El ramo termina completo en los dos casos |
| 18 ramos abiertos y cerrados seguidos | Sin fugas: 4 texturas y 4 geometrías al final, igual que al principio |
| Paquete de publicación, armado en una copia | `qa-paquete.mjs` pasa completo |
| Errores de consola | 0 en todos los casos, sin contar el 404 de `datos/pagina.json`, que ya existía |

## Fluidez

| Prueba | Cuadros por segundo | Percentil 95 |
|---|---:|---:|
| PC de Ignacio, cinco ramos | 233 a 240 | 4.3 ms |
| 390 × 844 px con el procesador frenado 6 veces, versión nueva | 51 a 121 | 13 a 33 ms |
| Lo mismo con la versión anterior, alternando corridas | 51 a 102 | 13 a 46 ms |

La segunda prueba varía mucho entre corridas con las dos versiones, así que solo sirve para decir que no hay regresión. No sustituye a un celular real.

## Peso

| Los 22 modelos | Antes | Ahora | El mayor |
|---|---:|---:|---:|
| Computadora | 34.7 MB | 29.3 MB | 1.8 MB |
| Celular | 23.1 MB | 18.0 MB | 1.2 MB |

Cada modelo se descarga solo al abrirlo.

## Revisión adversarial

Miradas independientes, cada una en contexto limpio: código dos veces y diseño nueve veces.

**Código: 0 Blockers y 1 Major, corregido.**
- Major (primera vuelta): al tocar el ramo mientras la cámara llegaba, brincaba de tamaño. Ahora conserva su tamaño.
- Minor (segunda vuelta): se perdía la primera tecla o el primer paso de rueda en ese mismo momento. Corregido y comprobado contra la versión anterior.
- Los otros Minors de la primera vuelta, corregidos.

**Diseño: 0 Blockers en las nueve miradas. En la última, 0 Majors en los 22 ramos.**
- Quinta: 14 Majors en 9 ramos (parches en papeles y faldas, flores estiradas de lado, restos de la foto en el reverso). Los otros 13 quedaron sin Majors.
- Sexta: 2 Majors, en Aurora y Maite.
- Séptima: 4 Majors, en Aurora, Maite y Berenice; tres venían de arreglos anteriores.
- Octava: 1 Major, una isla pálida en el papel de atrás de Aurora. También se quitaron unas rayas rosadas del papel de Maite, que eran Minor.
- Novena: Aurora y Maite confirmadas.

Quedan Minors registrados, casi todos solo visibles al ampliar:
- **Aurora:** franja clara delgada junto al amarre y marcas cortas en el papel de atrás.
- **Berenice:** parches lila en el cono blanco de adelante y el hueco del lazo relleno de rosa.
- **Maite:** dos margaritas se ven delgadas de canto y una rosa durazno de la foto es una flor rosa pálido.
- **Varios ramos:** líneas finas entre las flores del frente, que la versión anterior también tenía.

## Límites

- No se probó en un celular real, ni en Safari o Firefox.
- La forma de los ramos no se rediseñó: de lado y por atrás se ven sus límites de siempre. Ignacio dejó en pausa los rediseños hasta tener más créditos de Tripo.
- Un dedo puesto antes de que el ramo aparezca no detiene el giro automático. Ya pasaba en la versión anterior.
- «Mi página» pide los modelos sin versión en la dirección (`pagina-datos.js`). Ya pasaba y hoy no afecta: no hay ramos publicados desde ahí.
- El lector de pantalla real no se probó; los textos, el foco y los botones no cambian.

## Regreso

Revertir el PR y copiar `docs/residencia/private/diseno/ramos-3d-ronda-2/respaldo-antes-679/` sobre `landing/assets/`. En Pages, volver a la versión `fde827c7`, que trae juntos su código y sus modelos.
