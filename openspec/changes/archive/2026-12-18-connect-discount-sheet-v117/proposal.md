## Why

Ajustes y descuentos muestra el motivo y entrega el gesto de descuento al anfitrión sin abrir la hoja. El HTML v1.17 también ofrece promociones vigentes dentro del mismo apartado. El cálculo y las condiciones de revisión se tratan en #514. Falta conectarlos sin simular una promoción del taller.

## What Changes

- Conectar en el editor del taller la ventana Descuento y la selección de promociones de una fuente explícita. Vincular la confirmación a la propuesta y a la opción visibles. Registrar P-98, recorrido y evidencia de la referencia.
- Conservar la revisión del motivo solo para rebajas explícitas. Volver a precio libre o automático limpia esa condición. Guardar y retomar con el contrato existente. Probar con datos sintéticos.

## Capabilities

### Modified Capabilities

- `product-experience` · Aplicar descuento en el editor.

## Impact

[#516](https://github.com/IgnacioBarEsp/maca-cotizador/issues/516). La hoja y los enlaces de promoción conectan el contrato de precio a la opción activa. No hay cambios del servidor ni de la estructura de los datos. Crear campañas, publicar enlaces, enviar cotizaciones, cambiar el esquema, activar en producción o incluir datos privados en laboratorios.
