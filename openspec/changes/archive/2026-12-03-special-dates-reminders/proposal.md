## Why

Las floristas de MACA planifican promociones en fechas clave de venta en México y necesitan recordatorios oportunos sin que la app modifique precios automáticamente ni agregue tutoriales de varios pasos. Además, cuando una cotización aplica un precio de promoción del taller (`isPromo`), la tarjeta compartida con el cliente debe reflejar el ahorro mostrando el precio habitual anterior tachado junto al precio de promoción.

Issue de origen: [#135](https://github.com/IgnacioBarEsp/maca-cotizador/issues/135). Diseño aprobado por Ignacio el 1 de diciembre de 2026 (`Ajustes A`, `Aviso A` y `Tarjeta B`). Los cumpleaños de clientas quedan fuera de alcance para `134-B`.

## What Changes

- **Dominio compartido y compatibilidad de cotizaciones (`product/shared`, `product/app/src/quote/`, `product/server`):**
  - Propagar `isPromo?: boolean` en `Factor` (`pricing.ts`), `resolveFactors` (`workshop-pricing.ts`) y `QuoteReference` (`quote.ts`), más `selected?: boolean` en `QuoteReference` para distinguir de forma inequívoca dos referencias con igual importe.
  - Validar opcionalmente `isPromo` y `selected` en `isReference` (`dictionary.ts`) y exponer `activeQuotePromo(quote)` (`quote.ts`).
  - Preservar `selected`/`isPromo` en `editDraft` ante ediciones ajenas al precio (como cambiar título), permitir selección explícita mediante `selectQuoteReference`, detectar cambios de estado `isPromo` en `draftPricesChanged` y nunca reactivar promociones retiradas al ejecutar `repriceDraft`.
  - Verificar en servidor D1 (`product/server`) la compatibilidad de ida y vuelta entre cliente anterior y cliente nuevo, y el rechazo de mutaciones sobre cotizaciones enviadas (`frozen_quote:references`).
- **Fechas especiales y avisos locales por teléfono (`product/app/src/specialDates/`, `platform/notifications*.ts`, `shell/useSession.ts`, `Root.tsx`):**
  - Almacenar localmente por teléfono (`maca-special-dates-v1`) la preferencia de avisos y la lista de fechas de México (`14 feb`, `8 mar`, `21 mar`, `10 may`, `2 nov`, `25 dic`), graduaciones (`15 jun`) y fechas propias/editables.
  - Planear recordatorios locales 7 días antes de cada fecha activa en horario fijo de México (`America/Mexico_City` / `UTC-6`) usando prefijo propio `maca-fechas-` y canal `'fechas-especiales'`, completamente aislado de `maca-pedidos-`.
  - Al tocar un aviso (incluso al abrir la app cerrada, o si la fecha fue editada o quitada), abrir `Ajustes → Precios y descuentos` con la promoción preparada sin guardar.
- **Interfaz según Protocolo 08 (`AjustesScreen.tsx`, `SettingsScreen.tsx`, `QuoteFlow.tsx`, `QuoteShareScreen.tsx`):**
  - **Ajustes A:** fila «Fechas especiales» con interruptor y lista editable de fechas próximas debajo en «Ajustes», sin línea de ayuda instructiva (`<= 12` elementos visibles en reposo).
  - **Aviso A:** `SettingsScreen` prepara en borrador «Promoción de <fecha>» con marca de promoción y multiplicador copiado de la última fila, sin guardar ni alterar precios sin confirmación.
  - **Tarjeta B:** `QuoteShareScreen` y `buildSharedQuote` muestran el precio habitual tachado junto al nuevo y la línea dorada con el nombre de la promoción únicamente cuando la cotización activa una promoción con descuento real respecto al precio principal no promocional.

## Capabilities

### New Capabilities

- `special-dates-reminders` (cubierta dentro de `product-experience`, `product-quoting` y `product-foundation`).

### Modified Capabilities

- `product-experience`: integra «Fechas especiales» (Ajustes A), los recordatorios locales una semana antes y la apertura directa en «Precios y descuentos» (Aviso A).
- `product-quoting`: propaga `isPromo`/`selected` en referencias de cotización, selecciona referencias explícitas y muestra el precio anterior tachado con leyenda en dorado en la tarjeta del cliente (Tarjeta B).
- `product-foundation`: amplía la validación compatible del diccionario compartido para referencias promocionales y garantiza convivencia segura entre dispositivos actuales y anteriores en el Worker.

## Impact

- **Superficies:** `documentation`, `ui`, `backend-api`, `data-migration-sync`.
- **Riesgos y mitigaciones:** colisión temporal/DST mitigada usando fecha local de México (`UTC-6`) y pruebas con reloj fijo; compatibilidad con versión previa verificada con diccionario opcional y pruebas de ida y vuelta en App y Worker; ahorro/descuento nunca automático garantizado preparando solo un borrador en `SettingsScreen`.
- **Dependencias:** `#121`, `#123` y `#126` cerrados (`DoR 13/13`). Cumpleaños de clientas diferidos a `134-B`.
- **Evidencia y retroceso:** evidencia en [E-033](../../../../docs/residencia/evidence/E-033-special-dates-reminders.md). Revertible apagando el interruptor / revirtiendo el PR sin migraciones D1.
