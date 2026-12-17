## Why

Una entrega que solo cambia cabeceras puede dejar inconsistente el permiso de conexión en navegadores que mantienen la copia anterior. [#455](https://github.com/IgnacioBarEsp/maca-cotizador/issues/455) requiere reversión y uso sin red.

## What Changes

- Incluir las cabeceras en la revisión del documento raíz.
- Probar con el generador real y un navegador que reutiliza el mismo almacenamiento.

## Capabilities

### Modified Capabilities

- `release-pipeline` contempla la instalación web que recibe y revierte la política del documento.

## Impact

Generación y pruebas de la copia web. Sin modificar la directiva, nuevas dependencias, cuentas, interfaz o publicación. Riesgo de invalidar recursos ajenos a la cabecera. [Diseño](design.md).
