## Why
Al girar un ramo se nota que la foto del frente se cambia por otra pintura. Ignacio pidió que el ramo se vea igual de frente y al darle la vuelta, con los lados tan cuidados como el frente, y que la entrada al 3D conserve solo el círculo de luz ([#679](https://github.com/IgnacioBarEsp/maca-cotizador/issues/679)).

## What Changes
- Los 22 modelos llevan una sola pintura fija. La foto se queda en todo lo que alcanza a ver; los lados y el revés se pintan a partir de ella.
- La página deja de mezclar pinturas y de cambiar la forma de la malla según el ángulo.
- La entrada pierde la línea dorada del principio: la foto se releva, la luz se abre desde el centro y las flores se levantan.
- El barrido anterior queda como respaldo si el modelo no trae la pintura fija o el visor no lo permite.

## Capabilities
### New Capabilities
Ninguna.
### Modified Capabilities
- `landing-3d-interaction`: cómo entra el ramo al 3D (requisito nuevo en lugar de «La foto se vuelve 3D») y qué se ve al girarlo.

## Impact
Superficies: ui y documentation. Archivos: `landing/foto-a-3d.js`, `landing/app.js`, `landing/modelos3d.json` y las dos sondas que conocen las fases. Dependencias: ninguna. Los modelos no se versionan (D-007, D-019, D-048). Riesgos: una flor o una mancha inventada en un lado que la foto no enseña, y una copia vieja del modelo en caché. Rollback: revertir el PR y restaurar el respaldo local de los modelos; la página publicada no cambia hasta que Ignacio decida publicar. No incluye rediseñar los ramos, mover las flores al girar ni publicar.
