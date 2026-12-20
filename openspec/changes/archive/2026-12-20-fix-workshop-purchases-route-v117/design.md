## Context

Base 4feda34d. `ConnectedQuote117` conecta el botón de Ajustes con la ruta de catálogo `stock`. Compras ya se abre por separado desde Más. El HTML v1.17 apunta a `supply` desde el mismo botón.

## Goals / Non-Goals

Corregir destino y vuelta según F-25 y F-20. Excluye permisos, escrituras, apariencia, ajustes de inventario, Papelera, Seguimiento y los bocetos de #596.

## Decisions

Más → Ajustes → pulsar «Ver existencias y faltantes» en Compras → pantalla Compras → pulsar Volver → Ajustes. Dos acciones desde Más hasta ver Compras. Desde Más → Compras → Volver, el destino sigue siendo Más. Reusar el origen de navegación que ya tiene la shell. Diseño ya elegido en P-117.

## Risks / Trade-offs

La vuelta desde Compras podría perder su origen. Validar ambos orígenes con la administradora y lectura de colaboradora según permisos existentes. Verificar en Edge y WebKit móvil.

## Migration Plan

Sin migración. Revertir el cambio y recuperar el despliegue previo si el destino o la vuelta fallan. Verificar todo acceso del flujo acotado en la revisión que lo sustituya.
