# Línea base

El análisis empezó en 3380e3d1. La base de implementación 0a9d9915 incorpora la prueba y especificación de #434, sin cambios en quote.ts, order.ts ni en el registro de flujos. El módulo quote.ts congela una receta tras enviar y compara la versión aceptada. order.ts proyecta la receta recibida. #93 cubrió el folio de pedido. El código existente no identifica varias opciones en una misma versión enviada.

- `product/shared/src/domain/quote.ts`
- `product/shared/src/domain/order.ts`
- `openspec/specs/product-quoting/spec.md`
- `product/app/src/flows/registry.ts`

Se reutilizan cálculos exactos y la proyección de pedido existente cuando se conecten los escritores. Este contrato solo devuelve la identidad y el importe de la opción a proyectar. El registro de flujos permanece como inventario de pantallas ejecutables. Este corte no activa una pantalla ni adjudica toques.

La integración se repitió sobre d636b8e0 con #440 y #439. Ambos respetan quote.ts, order.ts y el registro ejecutable. Se conserva el árbol de landing de #440.
