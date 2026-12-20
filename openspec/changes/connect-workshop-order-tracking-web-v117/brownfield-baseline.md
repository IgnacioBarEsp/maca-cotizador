# Base de trabajo

Más enumera «Ajustes del taller · Existencias y seguimiento de pedidos» (`moreMenu117.ts`) y #557 conecta esa pantalla sin la sección de seguimiento. Todas las rutas del servidor viven bajo `/api/v1/` y piden un dispositivo vinculado; no hay ninguna ruta pública. D-016 decide que el sistema no manda mensajes automáticos y deja el «enlace público de seguimiento» condicionado a token no adivinable, límite de peticiones y datos personales mínimos.

El folio es `L0-0001` o `D3-0142` con sufijo opcional, consecutivo por dispositivo e inmutable. El comprobante (#416) proyecta un pedido para la clienta con `projectReceipt`: folio, descripción, etapa (`stageDetail`), entrega, dinero y una foto elegida (`sharePhotoKey` de la cotización) que nunca es una foto de referencia. Las etapas visibles son Apartado, Armando, Listo, Ya salió, Entregado y Cancelado.

La retención diaria retira los datos de entrega (`PERSONAL_FIELDS.order`, `anonymizedAt`) cuando pasa `retentionRecipientDays` desde la entrega o la cancelación, y las fotos de referencia 30 días después.

[03-decisions.md](../../../docs/residencia/03-decisions.md), [moreMenu117.ts](../../../product/app/src/ui/moreMenu117.ts), [receipt.ts](../../../product/app/src/order/receipt.ts), [stage.ts](../../../product/app/src/order/stage.ts), [dictionary.ts](../../../product/shared/src/domain/dictionary.ts), [index.ts](../../../product/server/src/index.ts), [retention.ts](../../../product/server/src/retention.ts).
