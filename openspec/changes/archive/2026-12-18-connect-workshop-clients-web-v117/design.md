## Context

El modo anterior ya guarda personas e historial. La entrada web de taller de v1.17 abre Agenda y cotizaciones. Necesita conectar Clientes y «Elegir cliente» a las fichas de la sesión. #134 conserva extensiones de la variante anterior y no se cierra con este encargo.

## Goals / Non-Goals

Buscar por nombre y teléfono. Evitar duplicados y cancelar sin escribir. Confirmar una edición y recuperar el registro tras volver a entrar. Seleccionar una ficha desde la cotización, conservar la receta y reconocer el vínculo al reabrir. Restringir datos e historial al taller activo. Verificar las acciones de lista, ficha y vínculo en Edge y WebKit móvil. Queda fuera lo siguiente. No enviar comunicaciones. Club, retrato y papelera se integran en sus recorridos propios. Sin cambios a servicios de identidad.

## Decisions

Aplicar la elección de Ignacio en v1.17 para Clientes, ficha y formulario. Mantener la persona seleccionada como referencia en el campo de relación actual. No introducir el nombre, notas ni teléfono en el cálculo o el comprobante. Recuperar el historial por referencia y aplicar las reglas reales de alta, unicidad y edición. Los cambios de taller y los conflictos de registro deben invalidar operaciones pendientes sin perder la receta en una selección cancelada.

## Risks / Trade-offs

Relacionar una cotización con otra persona, perder el borrador al elegir o mostrar información de otro taller. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar la variante web del taller. Conservar los registros. Verificar el vínculo desde el modo anterior y corregirlo antes de volver a activar.
