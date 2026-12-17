## Why

En [#177](https://github.com/IgnacioBarEsp/maca-cotizador/issues/177) el plan de datos del [proyecto](../../../../docs/residencia/README.md) requiere una carga inicial recuperable por taller. El paquete v1 puede duplicar un insumo renombrado y vincular una receta a la copia.

## What Changes

- Preparar un lote privado normalizado con identificadores de origen, procedencia, fotos aprobadas y referencias explícitas. Reportar filas repetidas, ambiguas, pendientes y en conflicto.
- Aplicar solo altas por identidad estable. Mantener la huella original junto al registro para poder conciliar ediciones posteriores, reintentos y restauraciones.

## Capabilities

### Modified Capabilities

- `product-catalog` incorpora una carga inicial recuperable por origen.

## Impact

Depende de #176 cerrado. Usa el diccionario, el Worker y el almacenamiento aislado existentes. Sin paquetes nuevos. Riesgos de duplicar filas, mezclar talleres o perder una edición. Si se detectan, detener el lote y seguir la conciliación del [diseño](design.md). Sin pantalla nueva, cambios en el HTML v1.17, publicación, credenciales, carga real o alteración de cotizaciones. Se mantiene el lector v1 para sus archivos anteriores.
