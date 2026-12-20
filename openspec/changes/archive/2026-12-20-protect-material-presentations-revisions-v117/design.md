## Context

El motor usa cadenas de revisión para entidades protegidas y campos de precio, entregas y existencias. Las actualizaciones de material con `presentations` no pasan hoy por esos controles.

## Goals / Non-Goals

Exigir revisión al cambiar `presentations` de un insumo existente. Reusar el rechazo de conflicto y la cadena del outbox. No incorporar una reconciliación visual ni alterar esquemas de costo, datos personales, altas o otros campos.

## Decisions

La misma condición se comparte entre cliente y servidor, tanto en edición normal como en el lote de Excel. Un cambio sobre una revisión vigente se aplica. Un cambio de otra instalación sobre la versión anterior se rechaza, preservando el estado actual. Las operaciones pendientes del mismo dispositivo se encadenan por antecedente aplicable, con revisión y actor vigentes. Validar permisos antes de escribir, conservar idempotencia.

## Risks / Trade-offs

El cliente antiguo puede enviar estos cambios sin revisión. La aplicación de la guarda y la activación de escritores deben coordinarse con frontera de compatibilidad de #606. Pruebas negativas no usan datos reales.

## Migration Plan

Sin migración de contenido. Desactivar escritores nuevos antes de retroceder. Mantener la lista vigente y trabajo pendiente disponible. No publicar hasta la puerta de compatibilidad y pruebas en plataformas de #606.
