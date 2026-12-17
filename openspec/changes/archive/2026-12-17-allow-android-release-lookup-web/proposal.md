## Why

El navegador bloquea el [contrato de consulta](https://github.com/IgnacioBarEsp/maca-cotizador/issues/451) con la cabecera vigente. [#452](https://github.com/IgnacioBarEsp/maca-cotizador/issues/452) aborda el permiso mínimo.

## What Changes

- Permitir solo la ruta HTTPS de entregas dentro del nuevo origen de conexión.
- Verificar destinos autorizados y prohibidos en un navegador aislado, sin contactar servidores externos.

## Capabilities

### Modified Capabilities

- `release-pipeline` declara el límite de red de esta consulta.

## Impact

Cliente web y pruebas. Sin cambio de firma, permisos de taller, sesión, UI ni dependencias nuevas. Ver [amenazas y recuperación](design.md).
