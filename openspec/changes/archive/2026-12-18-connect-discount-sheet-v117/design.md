## Context

Ajustes y descuentos muestra el motivo y entrega el gesto de descuento al anfitrión sin abrir la hoja. El HTML v1.17 también ofrece promociones vigentes dentro del mismo apartado. El cálculo y las condiciones de revisión se tratan en #514. Falta conectarlos sin simular una promoción del taller.

## Goals / Non-Goals

Descuento abre la ventana con el precio actual, los dos campos, el motivo precargado, cierre y confirmación de v1.17. La validación en español conserva la edición y no cambia el precio. La aplicación refleja el importe en una sola opción, muestra únicamente promociones vigentes y mantiene los importes de las dos opciones al guardar y retomar. No se aplica nada al cerrar o cambiar de contexto. El bloqueo oculta la ventana. Contrastar estados en ambos temas, teclado, foco de regreso, escala ampliada y pantalla estrecha. Las promociones de prueba quedan fuera de las exportaciones. Queda fuera lo siguiente. Crear campañas, publicar enlaces, enviar cotizaciones, cambiar el esquema, activar en producción o incluir datos privados en laboratorios.

## Decisions

Usar la única referencia aprobada por Ignacio. P-98 sigue Ajustes y descuentos dentro de la opción y el modal sobre la edición, con cierre y restauración de foco. La rebaja en pesos parte del importe actual. La promoción utiliza la referencia normal, nunca acumula descuentos. Recalcular la vigencia al confirmar. La sesión, el catálogo, la opción y su revisión deben corresponder al gesto mostrado. Descartar el gesto si la opción cambia. Sin escritura antes del guardado. Mantener el motivo privado.

## Risks / Trade-offs

Aplicar un precio de otra opción, mostrar una promoción caducada, perder el foco, presentar la ventana sobre un bloqueo o filtrar un motivo del taller. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Retirar mediante PR la conexión de la ventana y conservar el cálculo y la lectura del borrador. Repetir la prueba del editor y Mis cotizaciones con el contrato previo y sin migración.
