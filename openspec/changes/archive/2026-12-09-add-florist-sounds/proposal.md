## Why

Ignacio pidió el 27 de noviembre de 2026 sonidos de florería en la app, «obviamente con opción en configuraciones en la app de quitar el sonido» (#116). La app ya vibra en sus logros, pero no suena. Los efectos generados por IA ya se rechazaron. El 9 de diciembre de 2026 Ignacio eligió de oído, en dos rondas del taller de sonido de la app, siete tomas de foley real del bundle Sonniss GDC 2026, el mismo del kit de la landing (#131).

Issue de origen [#116](https://github.com/IgnacioBarEsp/maca-cotizador/issues/116). Va en paralelo con la ola 1 del alma (#208), como pidió Ignacio.

## What Changes

- **Módulo de sonido** en `platform/`, con `expo-audio`, que carga el audio solo al primer sonido y solo si el módulo nativo existe. En la web no suena.
- **Cinco momentos**, cada uno junto a la vibración que ya tiene:
  - pedido nuevo guardado: canasta;
  - cotización enviada: punteo, cuando se cierra la hoja de compartir;
  - pago registrado en Pagos del pedido: moneda, o monedas si el pago deja el pedido liquidado;
  - pedido entregado: ola pequeña;
  - tocar un ramo en Catálogo, «Desde un ramo» y «Venta en tienda»: hoja satinada, sin vibración.
- **«Sonidos» en Preferencias**, entre «Vibración» y «Avisos de pedidos», con la ayuda «Ramos, envíos, pagos y entregas», encendido de fábrica y guardado solo en el teléfono. En la web queda apagado con «Solo en la app del teléfono».
- **Modo silencio:** con el teléfono en silencio o en vibración no suena.
- **Tomas** en `product/app/assets/sounds/` con su `LICENCIAS.md`: siete archivos AAC mono de 0.6 s o menos, unos 47 KB en total. La cajita de la clienta de casa queda lista, pero sin momento, hasta la ola 3 de #127.
- **Sin permisos que se pidan en pantalla:** el plugin de `expo-audio` se configura sin micrófono y sin reproducción en segundo plano. Solo agrega `MODIFY_AUDIO_SETTINGS`, un permiso normal de Android.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience` agrega los sonidos de los logros y el ajuste «Sonidos».

## Impact

Superficies de interfaz y dependencias:
- `product/app/package.json` y su archivo de bloqueo: `expo-audio` de Expo SDK 57 (MIT, sin costo);
- `product/app/app.json`: el plugin de `expo-audio`;
- `product/app/src/platform/`: `sounds.ts`, `sounds.native.ts` y `preferences-store.ts`;
- `product/app/src/ui/`: `PreferencesScreen.tsx`, `OrderWizard.tsx`, `QuoteShareScreen.tsx`, `OrderPayments.tsx`, `OrderDetail.tsx`, `CatalogScreen.tsx` y `RamoCard.tsx`;
- `product/app/assets/sounds/`.

No cambian el Worker, D1, el protocolo de sincronización ni los valores guardados de otras preferencias. `expo-audio` es un módulo nativo: hace falta un APK nuevo para oír los sonidos. Con un APK anterior la app sigue en silencio.

La ola 1 (#208) edita algunas de estas pantallas. Aquí cada cambio es una línea junto a la vibración que ya existe; el choque lo resuelve quien fusione segundo.

La evidencia va en E-040. Para retroceder, se revierte el PR.
