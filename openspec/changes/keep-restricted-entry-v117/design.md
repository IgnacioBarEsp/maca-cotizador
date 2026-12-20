## Context

#595 añade un manejo inicial. La revisión independiente detectó que el aviso de actualización no ofrece una acción de actualizar, y con otra cuenta se indica un retorno al taller que esa misma ruta impide. Se conserva el patrón de entrada v1.17 y Sin acceso de P-117 y formularios P-86/P-87, con una acción válida por estado.

## Goals / Non-Goals

Resolver estados con la entrada existente. Conservar datos pendientes y validar límites de cuenta y dispositivo. Sin rediseño, cambios de proveedor ni sustitución de Cuenta/Ayuda #562.

## Decisions

Contraseña o credencial: reingreso seguro con la misma cuenta y mensaje visible sobre pendientes. Actualización: acción web en el espacio del CTA de entrada, con nuevos intentos y mensaje si sigue bloqueada. Dispositivo revocado: reingreso con cuenta vigente. Cuenta removida: Sin acceso como ya regula el taller. Con pendientes de otra cuenta, indicar la cuenta original de forma privada y sin destruirlos. Mantener la relación con la sesión que produjo el reporte.

## Risks / Trade-offs

La versión antigua en caché puede requerir recarga para llegar al lector actual. La cola local no puede ser descartada al actualizar. Probar desconexión, credencial ausente, sesión posterior y cambio de rol con fixtures.

## Migration Plan

Este cambio no aumenta la versión del wire ni migra datos. Si falla, revertir desde main y comprobar conservación de operaciones pendientes.
