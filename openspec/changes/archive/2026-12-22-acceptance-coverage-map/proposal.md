## Why

El [#62](https://github.com/IgnacioBarEsp/maca-cotizador/issues/62) pide saber qué prueba respalda cada criterio. Las specs activas crecieron desde el WIP del 9 de diciembre y requieren un inventario que haga visibles las lagunas de evidencia del [plan de cierre](../../../../docs/residencia/05-backlog-and-hours.md#plan-de-cierre-d-043).

## What Changes

- Inventariar los escenarios de las specs activas con su requisito y su prueba de Vitest, Edge o manual, o «sin cobertura».
- Conservar las 62 filas de la guía por módulo y verificar ambos inventarios en el CI con Node.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-acceptance-criteria` incorpora la trazabilidad de cada escenario activo.

## Impact

Superficie `documentation`. Afecta el mapa, su navegación, el validador y el CI que lo ejecuta. La fuente canónica del inventario es `openspec/specs/`. El riesgo principal es contar como validado un escenario cuya prueba solo cubre una parte. Se registra una referencia concreta cuando se puede vincular al escenario y quedan explícitas las lagunas. El alcance excluye añadir comportamiento de producto, modificar criterios vigentes y ejecutar una campaña de QA sobre todas las superficies. El rollback restaura los documentos, el comprobador y su integración en CI. Node local y OpenSpec 1.6.0 son las herramientas requeridas. El cambio no introduce dependencias, licencias ni costos.
