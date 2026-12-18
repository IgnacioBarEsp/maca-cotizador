## Context

La aplicación puede mantener dos opciones en memoria y calcular un tamaño. La receta de P-93 muestra la acción de comparación, pero no presenta la lista de modelos de la referencia ni permite recorrer elección, retirada y Deshacer con el motor real.

## Goals / Non-Goals

La ventana respeta ambos temas, teclado, ampliación, escritorio y 320 y 360 px. Se excluyen modelos cuyos tamaños tengan insumos sin costo confirmado. Elegir el ramo abre el primer tamaño con el precio calculado para el presupuesto original. Otra desde cero produce una receta vacía. Nunca se añade una tercera opción. Al quitar y deshacer se recuperan opción, datos, orden y selección de la propuesta. Una acción atrasada o de otra sesión no modifica la receta. Queda fuera lo siguiente. Eliminar opciones persistidas por la vía genérica, transmitir imágenes, compartir o reservar una propuesta, crear cobros o habilitar la ruta de producción.

## Decisions

Ignacio eligió el HTML v1.17. Mostrar los modelos disponibles en orden y la referencia habitual del primer tamaño. Respetar el presupuesto al elegir, conservar la primera opción y separar las cantidades, textos y adjuntos. No copiar imágenes del HTML. Exponer únicamente la miniatura que autorice el anfitrión y limitar el ensayo a recursos sintéticos. La retirada local conserva la ventana de recuperación de P-93.

## Risks / Trade-offs

Aplicar un importe sin revisar, confundir los dos presupuestos, perder la opción retirada o mostrar una imagen privada de otro taller. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Retirar ventana, selección y recorrido en memoria por PR. Volver al editor P-93 y repetir las pruebas de la pareja. Sin escritura de datos.
