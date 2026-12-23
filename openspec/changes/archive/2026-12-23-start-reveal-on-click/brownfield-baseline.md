# Base del cambio

Base: `0dbd10a3` (origin/main, 23 de diciembre de 2026).

| Punto | Antes |
|---|---|
| Al dar clic en «Ver en 3D», en computadora | Se crea el visor, se lee el modelo, se sube su pintura y entonces empieza la entrada |
| Pausa antes de la luz | 0.24 s: 0.14 s del relevo y 0.10 s más |
| Del clic a la luz, en la página pública | 0.44 a 0.77 s; con el procesador cuatro veces más lento, 0.75 a 1.1 s |
| En el celular | El ramo se arma debajo de la foto al abrir la ficha (#682) |

Restricciones encontradas:

1. Al abrir la ficha ya se descargan el visor y el modelo; la espera es de armado, no de red.
2. La luz nace detrás del ramo y tarda unos 0.2 s en asomar aunque ya haya empezado.
3. La vitrina puede tener su propio visor vivo detrás de la ficha.
4. En pantallas de hasta 639 px manda el dedo: armar el visor al tocar el botón trabaría el gesto.
