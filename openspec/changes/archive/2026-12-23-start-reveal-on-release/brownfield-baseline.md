# Base del cambio

Base: `c83e69ec` (origin/main, 23 de diciembre de 2026).

| Punto | Antes |
|---|---|
| Al soltar el botón | La foto termina su viaje (0.5 a 0.8 s), después se crea el visor, se lee el modelo y sale la luz |
| De soltar a la luz | 0.9 a 1.1 s en computadora; 1.4 a 2.3 s con el procesador seis veces más lento |
| Botón de deslizar | Relleno de papel y borde de `--color-line-strong` |
| Cursor de `.btn-secondary` en un `button` | Flecha |

Restricciones encontradas:

1. `openRamoDetail` ya descarga el visor y el modelo al abrir la ficha; la espera es de armado, no de red.
2. `dialog3dWrap.hidden` dice si el 3D está activo y lo leen el botón, el teclado y «atrás». El visor previo no puede cambiarlo.
3. La vitrina puede tener su propio visor vivo detrás de la ficha.
