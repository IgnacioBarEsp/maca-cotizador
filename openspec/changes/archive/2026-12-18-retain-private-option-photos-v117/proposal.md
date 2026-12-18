## Why

La receta de una opción admite una clave de foto privada y el formato interno la codifica. La proyección del borrador v1.17 rechaza cualquier clave. La cola de imágenes, la retención y el respaldo identifican las referencias por imageKeys. Para conservar fotos privadas por opción hace falta concordancia entre estas dos representaciones, sin autorizar una imagen pública.

## What Changes

- Conservar como máximo una referencia privada por opción en borradores v1.17 y proyectar las claves vivas en el índice privado ya admitido. Mantener legibles los borradores sin fotos. Comprobar coherencia al guardar, sincronizar, recuperar y retirar sin habilitar la selección pública.
- Ejercitar reemplazo, retirada, borrado de la opción y retención con dos dispositivos sintéticos. Separar el adjunto de la foto pública o del catálogo. No exponer enlaces de recuperación.

## Capabilities

### Modified Capabilities

- `product-quoting` · Fotos de referencia privadas por opción.

## Impact

[#518](https://github.com/IgnacioBarEsp/maca-cotizador/issues/518). Contrato de persistencia del adjunto por opción. El mismo índice privado de referencias rige retención, respaldo y recuperación. Sin cambios visuales ni selección pública. Queda fuera del alcance Seleccionar archivos desde la interfaz, activar la carga del catálogo del taller, publicar fotos o cambiar la política de consentimiento. No se introducen servicios nuevos ni se tocan datos reales.
