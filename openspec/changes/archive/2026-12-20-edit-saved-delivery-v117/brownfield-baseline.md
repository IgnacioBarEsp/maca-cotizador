# Base existente

- El HTML v1.17 integra «Editar entrega» como rama de su formulario de entrega. La web v1.17 muestra el panel de entrega y sus estados.
- `OrderDetail117.web.tsx`, `useOrders117.ts` y el repositorio de pedidos leen el mismo folio. El formulario `Booking117.web.tsx` ya valida reglas de fecha y modalidad para el apartado.
- El pedido almacena el importe de envío acordado, pagos y receta. Cambiar datos de entrega requiere una revisión del pedido y un evento en su historia. La cotización no se recalcula.
