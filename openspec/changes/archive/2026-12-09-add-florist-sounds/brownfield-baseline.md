# Línea base: sonidos de florería en la app (#116)

Corte de partida: `dfc5751` (`main`, tras fusionar #64 en el PR #207). Pre-propose con 13/13 PASS en #116.

## Estado previo en el código

1. **Vibración (`product/app/src/platform/haptics.native.ts`):** `selectionTick` y `successHaptic` leen `vibration` de `phonePreferences` y no hacen nada si está apagada. En la web, `haptics.ts` no hace nada.
2. **Logros con vibración de éxito:**
   - `OrderWizard.tsx`, al guardar el pedido nuevo;
   - `QuoteShareScreen.tsx`, al marcar la cotización como enviada o aceptada;
   - `OrderPayments.tsx`, al guardar un pago o una anulación;
   - `OrderDetail.tsx`, al entregar.
3. **Tocar un ramo:** `CatalogRamoCard` en `CatalogScreen.tsx` y `RamoCard.tsx`, que usan «Desde un ramo» y «Venta en tienda», abren el ramo sin vibración.
4. **Preferencias (`preferences-store.ts`):** guarda `vibration`, `reminders` y `motion` en el teléfono (SecureStore en nativo, `localStorage` en la web) y repara valores inválidos al leer. `PreferencesScreen.tsx` muestra «Vibración», «Avisos de pedidos» y «Reducir movimiento».
5. **Dependencias:** la app no tiene ningún paquete de audio. `app.json` declara solo los permisos de biometría en Android.
6. **Sonidos existentes:** solo la landing usa el kit de foley real de #131 (`landing/assets/sonidos/kit/`, con `LICENCIAS.md`).

## Diseño previo

- **Taller de sonido de la app (9 de diciembre de 2026):** dos rondas en `docs/residencia/private/diseno/alma-app/taller-sonido/`, una carpeta privada sin versionar. Cada toma está igualada en volumen al kit para su momento.
  - Ronda 1: listón, firma, pago, agua y pétalo.
  - Ronda 2: la clienta de casa.
- **Fila «Sonidos» en Preferencias:** nació en la ronda 1 de #127/#116, con su autoauditoría de 7 elementos y su prueba en frío. Sigue en la Preferencias de la ronda 2 del alma, que Ignacio aprobó en la ronda 3, con la ayuda «Pétalos, papel y listón, bajito».
