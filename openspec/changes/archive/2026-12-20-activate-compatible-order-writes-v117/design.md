## Context

El protocolo 5 mantiene Presentaciones activa. Ajustes, Cuenta, Ayuda y Papelera están operativos. Seguimiento y Editar entrega están integrados con las escrituras en pausa. Captura de plataforma y Mostrador se incluyen al cerrar sus revisiones bajo el mismo contrato de pedidos.

## Goals / Non-Goals

**Metas.** Negociar la actualización, conservar la cola y publicar los pedidos nuevos por el flujo D-063. Mantener el respaldo, la recuperación, la visibilidad de las presentaciones y las reglas vigentes de cada taller.

**Fuera de alcance.** Diseño de pantallas, datos ficticios en producción, cambios de cargos históricos y nuevas integraciones de proveedor.

## Decisions

- El protocolo de transporte sube a 6. El API exige p6 para push y pull. La versión registrada en la operación se conserva y sigue regida por su contrato. El servidor acepta los formatos p5 admitidos para operaciones legadas, incluidos precios. Un envío antiguo válido conserva opId, acuse y revisión.
- El mismo indicador de pedidos controla las escrituras de API y sus accesos en la exportación web. La fase de preparación tiene el indicador apagado con Presentaciones activa. La fase de activación comprueba los marcadores de compatibilidad, el commit de origen, el estado y el ID exacto del Worker previo. Si una fase se interrumpe, el siguiente intento parte del último estado comprobado.
- La publicación habitual posterior a la activación exige un lector p6 activo. La sonda compara el Worker, el JavaScript de la exportación y el estado de los dos contratos. Si falla la primera activación se vuelve al lector p6 en pausa ya comprobado. Si falla un despliegue habitual sin cambios de contrato, se vuelve al escritor p6 activo previo comprobado. Las entradas históricas del corte de Presentaciones quedan deshabilitadas en el flujo que exporta p6.
- El seguimiento público usa la ruta y límite de consultas existentes. Solo se publica cuando el lector compatible y su guardia de consultas se han verificado. La pausa de escritura no borra datos ni invalida por sí sola enlaces legítimos existentes.

## Risks / Trade-offs

- Una pestaña anterior puede quedar abierta. La API devuelve Actualizar antes de transferir un registro y la pestaña conserva su trabajo.
- La caché puede servir un paquete inicial distinto al Worker. El despliegue compara ambos artefactos y mantiene la opción de volver a un lector p6.
- Un formato nuevo podría dejar de leer importes previos. Las pruebas cubren operaciones legadas, duplicados, actualización de revisiones y restauración.
- Si el corte ocurre mientras una petición está abierta, las guardas de época y revisión permanecen dentro de su lote.

## Migration Plan

1. Preparar el lector p6 con pedidos en pausa y Presentaciones activa. Verificar paquete, versión del Worker y pruebas.
2. Activar desde ese lector exacto. Verificar permisos, cola y vistas en un taller ficticio.
3. Si falla la sonda de activación, restaurar el lector p6 exacto con las escrituras de pedidos en pausa. Conservar revisiones, datos, fotos, pagos y presentaciones ya guardados.

## Open Questions

El conjunto activo requiere que los recorridos de Plataforma y Mostrador estén listos y sus PR fusionados. El procedimiento de activación no concede permisos de taller.
