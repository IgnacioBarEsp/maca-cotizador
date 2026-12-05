# Diseño técnico: Fechas especiales (#135)

## Decisiones de arquitectura y UX

1. **Modelo local por teléfono (`specialDates/dates.ts`):**
   - Catálogo base fijo de 7 fechas de México y graduaciones (`san-valentin`, `dia-mujer`, `flores-amarillas`, `dia-madres`, `graduaciones`, `dia-muertos`, `navidad`), ordenadas por próxima ocurrencia respecto a la fecha actual en `America/Mexico_City`.
   - Permite activar/desactivar avisos globalmente, editar nombre/día/mes de fechas (validando día natural y manejando `29 feb` en año no bisiesto al `28 feb`), agregar fechas propias y ocultar/restaurar fechas base, persistiendo en `maca-special-dates-v1`.
2. **Aislamiento de avisos (`specialDates/notifications.ts`, `platform/notifications*.ts`):**
   - Prefijo exclusivo `maca-fechas-` (frente a `maca-pedidos-`) y canal Android `'fechas-especiales'`.
   - `planSpecialDateReminders` calcula el próximo evento >= hoy + 7 días (o dentro de la ventana de recordatorio cuando corresponda al próximo año), programando un aviso a `09:00-06:00` exactamente 7 días antes de la fecha objetivo.
   - Tanto `scheduled()`, `clear()`, `clearDelivered()` como `listenForSpecialDateReminder()` filtran estrictamente por `SPECIAL_DATE_REMINDER_PREFIX`, evitando cancelar o consumir respuestas de pedidos.
3. **Compatibilidad promocional de extremo a extremo (`pricing.ts`, `quote.ts`, `dictionary.ts`, `repository.ts`):**
   - `Factor` y `QuoteReference` añaden `isPromo?: boolean`; `QuoteReference` añade `selected?: boolean`.
   - `activeQuotePromo` exige precio habitual en `references[0]` sin `isPromo` y `finalPriceCents < regularPriceCents`. Una selección explícita única identifica la promoción activa. Si falta la propiedad `selected` en todas las referencias, se exige coincidencia única de importe con una referencia promocional. Ante un importe ingresado a mano se registra `selected: false` en la base si hay promociones, para conservar la decisión.
   - `editDraft` preserva `selected` cuando el precio final coincide con la referencia seleccionada tras editar título o notas, y limpia `selected` ante un precio manual distinto o cambios de receta que alteren el importe de esa referencia.
4. **Protocolo visual 08 (`AjustesScreen.tsx`, `SettingsScreen.tsx`, `QuoteShareScreen.tsx`):**
   - **Ajustes A:** fila «Fechas especiales» con interruptor en `Ajustes` sin subtítulo instructivo y lista compacta de fechas próximas debajo; editar/agregar se realiza en el lugar bajo `AjustesScreen` manteniendo `<= 12` elementos en reposo, `0` líneas de ayuda y `<BowRule />` como único momento dorado.
   - **Aviso A:** `SettingsScreen` recibe `preparedPromo` y prepara sin guardar `Promoción de <fecha>` (evitando duplicar el prefijo «Promoción de » si ya existe), seleccionada en crema dorado y editable con «Guardar precios» o «Descartar cambios».
   - **Tarjeta B:** `QuoteShareScreen` renderiza en dorado (`color.goldText`) el nombre de la promoción debajo del bloque total y muestra dentro del total el precio anterior habitual tachado en `color.muted` junto al nuevo importe.
