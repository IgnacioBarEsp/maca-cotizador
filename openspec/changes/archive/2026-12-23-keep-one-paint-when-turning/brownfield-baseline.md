# Base del cambio

Base: `a7896a05` (origin/main, 22 de diciembre de 2026).

| Punto | Antes |
|---|---|
| Pintura | Dos por modelo: `frente`, la foto, y `giro`, la pintura completa. La página pasa de una a otra entre 3° y 14° |
| Forma | Dos por modelo: la de siempre y la que calca la foto (`_DESPL`), con paso entre 3° y 22° |
| Entrada al 3D | Relevo, línea dorada que baja 560 ms, luz que se abre desde el centro y giro: 2.5 s |
| Peso de los 22 modelos | 34.7 MB en escritorio y 23.1 MB en celular |

Restricciones encontradas:

1. `/assets/*` se sirve con caché inmutable de un año: un modelo nuevo necesita otro `?v=` en `modelos3d.json`.
2. `foto-a-3d.js` y los modelos cambian juntos. Un modelo con dos pinturas y el script nuevo entran con el barrido anterior y enseñan solo la pintura de giro.
3. `qa-como-pedir.mjs` espera la fase `scan-down` y `qa-rendimiento-maca.mjs --3d` espera las cuatro fases.
