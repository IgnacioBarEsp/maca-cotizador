# Base de trabajo

Más enumera Reglas y precios (Anticipo, turnos, zonas y referencias) sin destino conectado en la web v1.17. Los valores ya viven en el registro `setting` del taller: `depositPercent`, `leadTimeHours`, `shifts`, `zones`, `shiftChangeCutoff`, `settleBeforeShipping`, `factors` con `pricingMode` y `retentionRecipientDays`. Apartar y la revisión de la cotización los leen; la retención diaria del servidor usa el plazo de entrega. La app nativa solo edita vigencia y anticipo en Reglas de cotización.

El servidor acepta cambios de precios, turnos y zonas solo sobre la revisión vigente (`baseRevision`) y responde `stale_revision` si otro teléfono guardó antes. Las cotizaciones guardan `effectiveFactor` y su precio final, así que un cambio de precios no las recalcula.

[moreMenu117.ts](../../../product/app/src/ui/moreMenu117.ts), [QuoteRulesScreen.tsx](../../../product/app/src/ui/QuoteRulesScreen.tsx), [review117.ts](../../../product/app/src/quote/review117.ts), [bookingRules117.ts](../../../product/app/src/order/bookingRules117.ts), [delivery.ts](../../../product/shared/src/domain/delivery.ts), [workshop-pricing.ts](../../../product/shared/src/domain/workshop-pricing.ts), [dictionary.ts](../../../product/shared/src/domain/dictionary.ts), [sync.ts](../../../product/server/src/sync.ts), [retention.ts](../../../product/server/src/retention.ts).
