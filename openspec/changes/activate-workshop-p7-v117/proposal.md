## Why

El taller ya publica p6. Los contratos de canjes, publicación de la página, descarte reversible y retratos privados necesitan un lector compatible antes de incorporar escrituras. [Issue #640](https://github.com/IgnacioBarEsp/maca-cotizador/issues/640).

## What Changes

- Negociar p7 y proteger registros antes de transferir hacia un lector anterior.
- Mantener cola, revisión, época y acuses p6 y las funciones activas.
- Preparar un lector común y activar por contrato verificado. Las implementaciones son #565, #566, #635, #636. El diseño del vínculo reversible de #629 conserva su expediente aparte y su lector debe preceder a su escritura.

## Impact

Transporte, contratos de datos, D-063, pruebas de migración, respaldo y recuperación. La preparación no activa la publicación ni hace ensayos de escritura en el taller real.
