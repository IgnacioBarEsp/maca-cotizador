## Context

El editor vigente de #403 y #164 tiene otra estructura. El laboratorio de #476 y #479 ya emite la petición de editar el ramo o partir de cero. Falta presentar el borrador de v1.17. La vista será controlada, de forma que la elección de precios y el guardado sigan perteneciendo al anfitrión.

## Goals / Non-Goals

Aparece el borrador elegido con nombre, tamaño, costo y referencias. Las acciones de cantidad, selección, edición de precio y vuelta al automático corresponden a la opción activa. La estructura y los controles responden a ambos temas y anchos. Se accede a todos los campos al ampliar. La segunda opción, el adjunto y la descripción no se mezclan entre opciones o sesiones. El anfitrión recibe la operación elegida una sola vez. Los controles de reserva y revisión del mensaje se distinguen y no escriben. El laboratorio queda fuera del paquete distribuido. Queda fuera lo siguiente. Conectar la persistencia o el cálculo definitivo, crear pedidos, lanzar el selector de fotos real, enviar mensajes, cambiar permisos o activar la interfaz en producción.

## Decisions

Usar únicamente el editor v1.17 elegido por Ignacio. Los ajustes se hacen en la receta, con las referencias junto al costo. El anfitrión proporciona la opción activa y recibe intenciones de la pantalla. Una segunda opción mantiene sus datos aparte. Los puntos de confirmación, deshacer y las acciones externas pertenecen al anfitrión. El ensayo no debe confirmar un guardado inexistente. Contrastar 320, 360, 390, tableta, cambios de navegación y escritorio de día y noche, escala y teclado.

## Risks / Trade-offs

Aplicar el precio a otra opción, confundir foto privada con publicación, convertir un gesto en reserva, ocultar la receta al desplazar o perder foco al editar. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Retirar únicamente el editor controlado y su ensayo mediante PR. Repetir los recorridos de inicio y presupuesto sin esta pantalla.
