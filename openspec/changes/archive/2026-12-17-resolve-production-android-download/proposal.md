## Why

La [referencia aprobada](../../../../docs/residencia/README.md) ofrece descarga directa. El [encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/451) requiere separar la vista previa de la entrega publicada y evitar regresar a una versión inferior.

## What Changes

- Adaptador de consulta de la API pública de entregas desde la app y pruebas de sus estados.
- Registrar las condiciones para asociarlo después a Bienvenida y Más.

## Capabilities

### Modified Capabilities

- `release-pipeline` añade la consulta de una entrega de producción ya publicada.

## Impact

Solo cliente y pruebas, sin dependencias adicionales. Riesgo de aceptar una descarga errónea. [Controles y reversión](design.md). Sin cambiar distribución, firma, pantallas, instalación ni datos.
