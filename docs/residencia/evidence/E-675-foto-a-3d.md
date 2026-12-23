# E-675 · Landing: la foto se vuelve 3D

[Encargo #675](https://github.com/IgnacioBarEsp/maca-cotizador/issues/675) · 22 de diciembre de 2026 · [change](../../../openspec/changes/archive/2026-12-22-turn-photo-into-3d/TLDR.md)

Se probó en la landing local, con los modelos y las fotos nuevos. **Se publicó en Pages el mismo día**, con la aprobación de Ignacio (`fde827c7`). Las capturas y el video no se versionan porque llevan fotos de MACA.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | L-15, variante C′: un escaneo corto y después la luz que se abre desde el centro. Se comparó con el barrido anterior y con una luz que sube. |
| Huecos y distancia | El ramo ocupa el mismo lugar que la foto durante toda la entrada; el botón «Ver foto» y «Pedir» no se mueven. |
| Alcance de los patrones | Solo el ramo abierto y la vitrina «Gíralo en 3D», que ya tenían el barrido dorado. Dura 2.5 s, una vez por ramo; se puede cerrar o girar desde el principio. |
| Símbolos | El oro sigue siendo la luz de MACA. La línea significa «se está escaneando», igual que antes; no hay iconos nuevos. |
| Familia | Usa el dorado, el sonido de escaneo y las cuatro luces que ya tenía la página. |

## La foto y el primer cuadro del 3D

En la página real a 1280 × 800 px se detuvo la entrada en su primer cuadro y se comparó con la foto, ramo por ramo. «Error» es la diferencia media de color dentro del ramo (0 a 255); «iguales», los puntos con una diferencia menor de 12. La sombra que la foto lleva alrededor cuenta como diferencia en las dos columnas. La misma medición sobre los modelos publicados da la columna «antes».

| Ramo | Error antes | Error ahora | Iguales antes | Iguales ahora |
|---|---:|---:|---:|---:|
| alessandro | 44.0 | 10.4 | 16.7 % | 71.5 % |
| alexia | 38.5 | 12.4 | 26.7 % | 68.2 % |
| aurora | 34.3 | 8.4 | 28.7 % | 79.2 % |
| berenice | 79.5 | 10.2 | 2.1 % | 72.8 % |
| carla | 46.7 | 9.8 | 20.2 % | 76.2 % |
| dany | 34.9 | 6.9 | 17.1 % | 86.4 % |
| docena-de-rosas | 48.9 | 7.1 | 17.1 % | 85.9 % |
| evy | 31.8 | 8.3 | 25.1 % | 78.3 % |
| favorito | 42.5 | 10.4 | 19.2 % | 66.2 % |
| frida | 21.0 | 6.8 | 53.5 % | 87.2 % |
| gerbera-corazn | 63.2 | 7.9 | 9.2 % | 80.7 % |
| gerberas-pastel | 26.3 | 6.6 | 37.7 % | 87.1 % |
| gerberas-redondo | 52.1 | 7.1 | 10.4 % | 85.1 % |
| joyce | 29.5 | 8.8 | 20.3 % | 82.7 % |
| lyla | 39.1 | 9.7 | 26.9 % | 76.7 % |
| maite | 39.7 | 7.8 | 11.0 % | 80.6 % |
| mary | 33.6 | 9.1 | 17.9 % | 81.3 % |
| noche-estrellada | 52.2 | 10.1 | 16.9 % | 71.2 % |
| roses-y-lilys | 35.1 | 11.5 | 22.3 % | 69.7 % |
| scarlett | 70.0 | 8.5 | 8.2 % | 76.9 % |
| yudith | 36.2 | 9.8 | 28.4 % | 76.7 % |
| zugey | 24.2 | 6.4 | 37.1 % | 85.7 % |

Los 22 ramos quedan más cerca de su foto que antes. Al alinear las dos imágenes, el corrimiento es de 0 a 0.5 px.

## Comportamiento

| Caso | Resultado |
|---|---|
| 360 × 740, 390 × 844, 1280 × 800 y 1440 × 900 px | El ramo cabe completo durante toda la entrada |
| Día y Noche | Revisadas cuadro por cuadro |
| Cerrar a los 60, 400, 1000 y 1700 ms, y volver a abrir | El ramo aparece completo y girando |
| «Ver foto» a media entrada, y otra vez 3D | Vuelve la foto; después, el ramo completo |
| Pausar mientras la cámara llega, y pausar y girar seguido | Termina de llegar, frena suave y conserva sombra y límites |
| Ocultar la pestaña, salir con scroll o abrir otro ramo a media entrada | El ramo termina en su lugar y gira al volver |
| Arrastrar a media entrada, con ratón y a 390 px | El ramo obedece y la luz termina su recorrido |
| Cambio rápido de ramo en la vitrina | Un solo visor montado, con el último ramo |
| Menos movimiento | Cambio directo, de frente y sin girar |
| `foto-a-3d.js` tarda 1.8 s | Se le espera y entra con la animación nueva |
| `foto-a-3d.js` no llega o no responde, o el modelo no trae la segunda pintura | Corre el barrido dorado anterior |
| Paquete de publicación con sus encabezados reales | `foto-a-3d` se carga con `strict-dynamic` y Trusted Types |
| `qa-rendimiento-maca.mjs --3d`, la sonda del repositorio | Las cuatro fases pasan en la vitrina y en el ramo abierto |
| Errores de consola | 0 en todos los casos, sin contar el 404 de `datos/pagina.json`, que ya existía |

La sombra tenue bajo la foto al volver del 3D ya existía: se comparó con la versión de `main`.

## Fluidez

| Prueba | Cuadros por segundo | Percentil 95 |
|---|---:|---:|
| PC de Ignacio, cinco ramos | 215 a 240 | 4.3 ms |
| 390 × 844 px con el procesador frenado 6 veces, tres ramos | 104 a 109 | 16.6 ms |

Durante la entrada, el cuadro más lento tarda 37 ms. El primer ramo tiene uno de unos 85 a 115 ms al preparar el visor, cuando la foto sigue quieta.

La segunda prueba frena el procesador, no la tarjeta de video: no sustituye a un celular real.

## Peso

| Los 22 modelos | Antes | Ahora | El mayor |
|---|---:|---:|---:|
| Escritorio | 30.7 MB | 34.7 MB | 2.3 MB |
| Celular | 12.9 MB | 23.1 MB | 1.8 MB |

Cada modelo se descarga solo al abrirlo; en el celular pasa de 0.6 a 1.1 MB en promedio.

## Revisión adversarial

Dos agentes en contexto limpio, cada uno con dos vueltas.

**Diseño: 1 Blocker y 5 Majors, corregidos y confirmados.**
- Blocker: el ramo florecía con la pintura de giro, no con la de la foto. El ladeo bajó de 27° a 13° y la foto aguanta más ángulo mientras florece.
- Majors: flores estiradas en embudo, huecos entre pétalos, tallo doblado, una mancha dorada antes de la luz y un bache entre el escaneo y la luz.
- El revisor vio cuatro ramos. Los otros 18 los miró después la sesión que programó, en cuatro momentos de la entrada (0.95, 1.25, 1.65 y 2.15 s).

**Código: 0 Blockers y 3 Majors, corregidos.**
- Pausar, ocultar la pestaña o abrir otro ramo a media entrada dejaba el ramo lejos y sin sombra. Ahora pausar solo detiene el giro.
- Las dos sondas del repositorio esperaban el rayo anterior. Ahora comprueban las fases nuevas.
- Desde el segundo ramo, el modelo asomaba unos dos cuadros antes de su entrada (segunda vuelta). Medido después: 0 cuadros.
- Minors corregidos: el primer cuadro con menos movimiento, la espera de `foto-a-3d.js`, un dibujo doble por cuadro y la profundidad idéntica entre las dos pinturas.

**Minors que quedan**
- El corazón del papel de Lyla se ve doble al ladearse.
- Maite y Alessandro muestran vetas finas en los pliegues del papel al ladearse; vienen de la forma del modelo.
- El reflejo del fondo sigue pasando durante la entrada.
- Tocar el ramo mientras la cámara llega lo deja cerca de 8 % más grande; antes de este cambio era peor.
- `qa-como-pedir.mjs` se detiene en Redes porque espera nueve publicaciones; falla igual con la versión de `main`.

## Límites

- No se probó en un celular real, ni en Safari o Firefox.
- La forma de los ramos no cambió: de lado y por atrás se ven sus límites de siempre. Ignacio dejó en pausa los rediseños hasta tener más créditos de Tripo.
- El lector de pantalla real no se probó; los textos, el foco y los botones no cambian.

## Regreso

Revertir el PR y copiar `docs/residencia/private/diseno/ramos-3d-ronda-2/respaldo-antes-675/` sobre `landing/assets/`. En Pages, volver a la versión `1cfec100`, que trae juntos su código y sus modelos.
