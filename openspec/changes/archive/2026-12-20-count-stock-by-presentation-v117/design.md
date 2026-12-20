## Context

`purchases117` lee snapshots y construye ingredientes sin presentationId. La clave `materialId|unidad` no puede distinguir Chica de Grande si ambas se usan por tallo. El contrato #607 añade unidad propia y conserva formato anterior.

## Goals / Non-Goals

Contar por presentación cuando se conoce, sin cambiar importes, cantidades congeladas o el momento de descontar. Mantener las claves de entradas anteriores. Sin asignar saldos ambiguos, unir, eliminar ni activar escrituras reales.

## Decisions

Crear y validar claves antiguas y claves calificadas por presentación en dominio compartido. La separación depende del ID, no de la etiqueta, de modo que renombrar no mueve saldo. La demanda usa cantidades y paquetes del snapshot para renglones identificados. Orden original y extras mantienen esos IDs si los tienen; si faltan, quedan como legado. Agrupar por clave completa antes de comparar con existencia y sugerir paquetes. Mostrar etiqueta de presentación con los textos existentes cuando se conoce.

## Risks / Trade-offs

Mezclar claves o proyectar legado a la primera variante puede duplicar saldos. Mantener los dos formatos legibles. Coordinar activación con el resto de #606 para que clientes previos no lean ni escriban una mezcla incompatible. Verificar ambas rutas y modos de descuento.

## Migration Plan

No reconciliar stock real en este corte. #609 controla adoptar, unir, respaldar, recuperar y activar. Fallos de proyección se revierten sin reescribir líneas congeladas.
