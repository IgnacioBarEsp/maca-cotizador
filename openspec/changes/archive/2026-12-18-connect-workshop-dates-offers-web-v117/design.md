## Context

Más enumera Fechas y promociones sin destino conectado. Apartar ya consulta los días sin envío y el editor admite promociones, sin edición web de la lista del taller.

## Goals / Non-Goals

Fechas especiales permite activar, programar y recuperar fechas propias. Avisos anuales calculados con el calendario local. Los días sin envío aparecen al apartar a domicilio y dejan disponible la recolección. Periodos inválidos y porcentajes fuera del intervalo se rechazan. Solo las promociones vigentes se ofrecen al cotizar. Aplicarlas requiere decisión de la florista y conserva la búsqueda por presupuesto. Al recargar se recuperan los ajustes del taller sin alterar pedidos, turnos ni zonas. Proteger ante cambios simultáneos y sesiones revocadas. Queda fuera lo siguiente. Enviar notificaciones fuera de la aplicación, modificar precios anteriores o configurar el sistema del dispositivo.

## Decisions

Guardar calendario, temporadas y ofertas como ajuste opcional del taller con control de revisión. Para los días sin envío conservar el campo de reparto y sus otras reglas. Calcular la próxima ocurrencia anual en fecha local y ajustar el 29 de febrero al último día de ese mes. Derivar avisos y promociones por fecha. Conectar el editor al proveedor de ofertas de la sesión. Recuperar la versión anterior al deshacer solo si sigue vigente.

## Risks / Trade-offs

Descuento involuntario, desfase de día, mezcla de talleres y pérdida de cambios concurrentes. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar la edición web y la oferta de nuevas promociones. Preservar los ajustes ya guardados. Recargar la última versión del taller y restaurar las fechas confirmadas con la revisión vigente.
