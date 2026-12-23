## Why
En el celular, la luz que vuelve 3D la foto tarda en salir después de soltar el botón. Además, ese botón lleva relleno blanco, distinto a los de la casa, y «Conócenos» y «Dónde y cuándo» no muestran la manita ([#682](https://github.com/IgnacioBarEsp/maca-cotizador/issues/682)).

## What Changes
- Con la ficha abierta en el celular, el ramo en 3D se arma debajo de la foto, sin verse. Al soltar, viaja con la foto y la luz sale de inmediato.
- El botón de deslizar va sin relleno, con el borde y la tinta de «Ver ramos». Solo toma un fondo suave cuando el ramo se acerca y queda detrás del texto.
- Los botones primarios y secundarios muestran el cursor de mano.

## Capabilities
### New Capabilities
Ninguna.
### Modified Capabilities
- `landing-3d-interaction`: cuándo empieza la entrada al 3D y cómo se ve su botón.

## Impact
Superficies: ui y documentation. Archivos: `landing/app.js`, `landing/tanda-2.css`, `landing/styles.css` e `landing/index.html` (versiones de caché). Dependencias: ninguna. Riesgos: un visor de más al cerrar o cambiar de ramo, y una pausa corta si la persona jala apenas se abre la ficha en un celular lento. Rollback: revertir el PR y, si ya está publicado, volver en Pages a `791dc1af`. No incluye cambiar la animación de la luz ni los modelos.
