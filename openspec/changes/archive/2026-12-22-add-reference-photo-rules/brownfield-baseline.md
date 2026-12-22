# Línea base

Al empezar esta implementación, `main` ya tenía las reglas compartidas de foto y nota, el componente P-26 A2 y la retirada de metadatos EXIF/GPS. El componente todavía no estaba montado. Cotización y pedido sincronizaban las claves mediante `imageKeys`. Los plazos configurables de `product/server/src/retention.ts` siguen la [spec activa de modelo de datos](../../../specs/product-data-model/spec.md).

El comprobante ya usa una clave separada `sharePhotoKey` con consentimiento. El montaje del componente y la decisión sobre el calendario de borrado están en [Tareas](tasks.md).
