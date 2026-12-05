# Línea base brownfield — Fechas especiales (#135)

Corte de partida: `3a30373` (`origin/main`, tras fusión de `#164`). DoR pre-propose `13/13 PASS` (`#121`, `#123` y `#126` cerrados).

## Estado previo en el código

1. **Precios de taller (`product/shared/src/domain/workshop-pricing.ts`, `SettingsScreen.tsx`):**
   - `WorkshopPrice` ya posee `isPromo: boolean` desde `#121` y `SettingsScreen.tsx` permite marcar/editar precios como «Promoción de fecha especial» dentro del límite `MAX_PRICES = 10`, requiriendo que la florista pulse «Guardar precios».
   - Ni `Factor` (`pricing.ts`) ni `QuoteReference` (`quote.ts`) propagan `isPromo` ni la selección explícita (`selected`) cuando dos referencias coinciden en importe.
2. **Tarjeta compartida (`product/app/src/quote/share.ts`, `QuoteShareScreen.tsx`):**
   - `buildSharedQuote` y `QuoteShareScreen` renderizan únicamente el precio final (`shared.finalPrice`), sin precio habitual tachado ni leyenda de promoción.
   - `QuoteShareScreen.checkPreview` valida la coherencia de la tarjeta al pasar a `enviada` antes de enviar la transición al almacenamiento/Worker.
3. **Ajustes y avisos locales (`AjustesScreen.tsx`, `platform/notifications*.ts`, `order/notifications.ts`, `shell/useSession.ts`, `shell/Root.tsx`):**
   - `AjustesScreen.tsx` solo muestra 5 filas (`Precios`, `Reglas`, `Preferencias`, `Cuenta`, `Ayuda`), sin sección «Fechas especiales».
   - `order/notifications.ts` y `notifications.native.ts` gestionan únicamente avisos locales con prefijo `maca-pedidos-` y canal `'pedidos'`; `clearLastNotificationResponse()` en `listenForOrderReminder` solo se invoca cuando el identificador empieza con `maca-pedidos-`.
4. **Compatibilidad entre dispositivos (`dictionary.ts`, `quote/repository.ts`, `product/server/`):**
   - `isReference` en `dictionary.ts` valida `{ factorId, label, multiplier, priceCents, pricingMode? }` y tolera claves adicionales no reservadas (`Object.hasOwn` específico por campo conocido).
   - Editar únicamente el título de un borrador reconstruye `references` mediante `storedNumbers(...)` sin conservar `isPromo` ni `selected`; `repriceDraft` recalcula con factores actuales del taller.
