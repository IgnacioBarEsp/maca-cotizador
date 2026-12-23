## Why
La revisión que cierra `landing/empaquetar.mjs` a veces falla sin que nada cambie para la visitante. Cada falla cuesta armar el paquete otra vez y puede tapar un problema real ([#688](https://github.com/IgnacioBarEsp/maca-cotizador/issues/688)).

## What Changes
- Antes de anotar valores, cada lectura termina las transiciones y fija las pausas que estén a medias.
- La revisión detecta diferencias que antes dejaba pasar: la opacidad de las tarjetas que esperan su entrada y los colores que cambian con una transición larga.

## Capabilities
### New Capabilities
Ninguna.
### Modified Capabilities
- `landing-loading-states`: la revisión del paquete no depende del momento en que lee y alcanza también lo que todavía no se dibuja.

## Impact
Superficies: harness-tooling y documentation. Archivo: `landing/empaquetar.mjs`. Dependencias: ninguna. Riesgos: que la revisión, ahora más estricta, falle por una diferencia que ya existía; el paquete actual pasa completo. Rollback: revertir el PR. No incluye cambiar la página, los casos revisados ni publicar en Pages.
