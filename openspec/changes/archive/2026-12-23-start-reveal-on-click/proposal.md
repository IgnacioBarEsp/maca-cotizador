## Why
En computadora, la luz que vuelve 3D la foto tarda en salir después del clic en «Ver en 3D» ([#685](https://github.com/IgnacioBarEsp/maca-cotizador/issues/685)).

## What Changes
- Con la ficha abierta, el ramo en 3D se arma debajo de la foto también en computadora. Si el mouse o el teclado llegan antes al botón, se arma en ese momento.
- En computadora, la luz sale junto con el relevo de la foto, sin la pausa de antes, y la cámara termina antes.
- Un doble clic en «Ver en 3D» o «Ver foto» cuenta como uno.
- Con el celular acostado, la foto y el 3D bajan juntos.

## Capabilities
### New Capabilities
Ninguna.
### Modified Capabilities
- `landing-3d-interaction`: cuándo se arma el 3D y cuándo empieza la luz en computadora.

## Impact
Superficies: ui y documentation. Archivos: `landing/app.js`, `landing/tanda-2.css` e `landing/index.html` (versiones de caché). Dependencias: ninguna. Riesgos: una pausa al abrir la ficha en una computadora lenta, un relevo que se note y dos visores vivos cuando la vitrina ya cargó. Rollback: revertir el PR y, si ya está publicado, volver en Pages a `0e4bf0a5`. No incluye cambiar el celular, el recorrido de la luz ni los modelos.
