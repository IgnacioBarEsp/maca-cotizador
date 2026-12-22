## Why
Ignacio pidió que los ramos en 3D se vean igual que su foto y que el paso de la foto al 3D sea espectacular, «como si se volviera 3D desde la foto» ([#675](https://github.com/IgnacioBarEsp/maca-cotizador/issues/675)). Hoy una línea dorada recorta la foto y descubre un modelo que se ve distinto.

## What Changes
- Los 22 modelos llevan dos pinturas sobre la misma malla: la foto tal cual para el frente y la pintura completa para el giro. La página las mezcla según el ángulo de la cámara.
- Al entrar al 3D, el ramo empieza aplastado sobre el plano de la foto, donde se ve idéntico a ella. Una línea dorada lo escanea, la luz se abre desde el centro y cada flor se levanta; al terminar, el ramo ya va girando.
- El barrido anterior queda como respaldo si el modelo no trae la segunda pintura o el visor no lo permite.
- 19 fotos de tarjeta se corrigen: el sello azul dice MACA en dorado y los textos de los listones se leen. Llevan nombre nuevo porque los recursos se guardan un año en caché.

## Capabilities
### New Capabilities
Ninguna.
### Modified Capabilities
- `landing-3d-interaction`: cómo se releva la foto por el modelo al entrar al 3D y qué se ve al girarlo.

## Impact
Superficies: ui y documentation. Archivos: `landing/foto-a-3d.js` (nuevo), `landing/app.js`, los datos de `ramos.json` y `modelos3d.json`, y los guiones que preparan fotos. Dependencias: ninguna nueva. Las fotos y los modelos no se versionan (D-007, D-019, D-048). Riesgos: un relevo que se note, un celular lento y más peso por modelo en el celular. Rollback: revertir el PR y restaurar el respaldo local de modelos y fotos; la página publicada no cambia hasta que Ignacio decida publicar. No incluye cambiar la forma de los ramos ni publicar.
