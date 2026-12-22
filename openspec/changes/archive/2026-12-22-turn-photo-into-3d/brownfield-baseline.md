# Base del cambio

Base: `d381448f` (origin/main, 22 de diciembre de 2026).

| Punto | Antes |
|---|---|
| Entrada al 3D | Línea dorada que baja 550 ms, sube 650 ms y descubre el modelo con `clip-path` (`runGoldenScanReveal`) |
| Pintura | Una textura por modelo, con luz y relieve; de frente no coincide con la foto |
| Sello azul de los ramos | Letras ilegibles en la foto y en el modelo |
| Peso de los 22 modelos en el celular | 12.9 MB |
| Movimiento reducido | Cambio directo, sin línea ni giro |

Restricciones encontradas:

1. `/assets/*` se sirve con caché inmutable de un año: una foto corregida necesita otro nombre y un modelo, otro `?v=`.
2. `model-viewer` 4.0.0 no expone su escena; se llega a ella por el símbolo `scene`. Si una versión futura lo cambia, el respaldo es el barrido anterior.
3. `qa-como-pedir.mjs` espera la fase `scan-down` de la vitrina.
