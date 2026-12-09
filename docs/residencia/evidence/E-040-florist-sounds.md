# E-040 — Sonidos de florería en la app (#116)

- Fecha: 9 de diciembre de 2026.
- Issue: [#116](https://github.com/IgnacioBarEsp/maca-cotizador/issues/116).
- Change OpenSpec: [add-florist-sounds](../../../openspec/changes/add-florist-sounds/proposal.md).
- Tomas aprobadas: Ignacio las eligió de oído el 9 de diciembre de 2026, en las rondas 1 y 2 del taller de sonido de la app:
  - Listón: D · Canasta;
  - Firma: D · Punteo;
  - Pago: C, con B como variante;
  - Agua: D · Ola pequeña;
  - Pétalo: B · Hoja satinada;
  - Clienta de casa: C · Cajita que se abre.
- Fila «Sonidos»: la de Preferencias de la ronda 2 del alma, que Ignacio aprobó en la ronda 3 el 9 de diciembre de 2026.
- Datos: los fixtures ficticios de los recorridos. Las tomas vienen del bundle Sonniss GDC 2026 ([licencias](../../../product/app/assets/sounds/LICENCIAS.md)).

## Modelo mental y alcance

Paso 0: no se arregla con un dato ni con un nombre. Es un ajuste nuevo que pide #116.

Modelo mental de la florista (fuente: pedido de Ignacio del 27 de noviembre de 2026 en #116 y el inventario de #127):
- un logro de la tienda se celebra una vez;
- lo que se repite no suena;
- el teléfono en silencio manda.

| Momento | Antes | Ahora |
|---|---|---|
| Pedido nuevo guardado | Vibración de éxito | Vibración y canasta |
| Cotización enviada | Vibración de éxito | Vibración y punteo |
| Pago registrado | Vibración de éxito | Vibración y moneda; monedas si el pago liquida el pedido |
| Pago anulado | Vibración de éxito | Igual, sin sonido |
| Pedido entregado | Vibración de éxito | Vibración y ola pequeña |
| Tocar un ramo (Catálogo, «Desde un ramo», «Venta en tienda») | Nada | Hoja satinada |
| Preferencias | Vibración, Avisos de pedidos y Reducir movimiento | «Sonidos» después de «Vibración», encendido de fábrica; en la web, apagado con «Solo en la app del teléfono» |

La toma de la clienta de casa queda en la app sin momento. La conecta la celebración de la ola 3 de #127.

## Validaciones

| Comprobación | Resultado | Evidencia |
|---|---|---|
| OpenSpec en modo estricto | PASS | `openspec validate add-florist-sounds --strict` con la instalación local fijada en 1.6.0 |
| Pre-propose de #116 | PASS | 13 de 13, tras corregir el bloque de readiness: foley real y no sintetizado, y Preferencias en lugar de Más |
| App `tsc --noEmit` | PASS | Sin errores |
| App Vitest (`--pool=threads`) y Node | PASS | 53 archivos y 550 pruebas de Vitest; 9 pruebas de Node |
| Módulo de sonido (`sounds.native.test.ts`) | PASS | 6 pruebas: el modo de audio se fija una vez (`playsInSilentMode: false`, `mixWithOthers`, sin segundo plano); cada momento usa su toma; una toma repetida vuelve a empezar sin encimarse; con «Sonidos» apagado no se carga nada; sin módulo nativo o sin modo, silencio sin fallar; moneda o monedas según el saldo; la web no suena |
| Momentos (`soundMoments.test.ts`) | PASS | Solo los cinco logros llaman a `playSound`, cada uno junto a su vibración de éxito. La anulación no lleva sonido y la cajita no tiene momento todavía |
| Preferencias (`settingsBack.test.ts`, `preferences.test.ts`) | PASS | Orden de las filas, guardado de `sounds` en el teléfono sin sincronizar, encendido al leer preferencias anteriores y reparación de valores inválidos |
| Recorrido de Ajustes en Edge (`test-settings-routes.mjs`) | PASS | 16 de 16. En 360 × 800 y 320 × 560, «Sonidos» va después de «Vibración», está apagado e inhabilitado con «Solo en la app del teléfono», mide 48 px o más y no hay desborde horizontal |
| Paquete de Android (`expo export --platform android`) | PASS | Un solo bundle de Hermes con `ExpoAudio` y las 7 tomas entre 28 recursos |
| Paquete web (`expo export --platform web`) | PASS | Sin tomas ni `expo-audio` |
| Permisos nativos (`expo config --type introspect`) | PASS | `expo-audio` agrega solo `MODIFY_AUDIO_SETTINGS`, un permiso normal que no se pide en pantalla. No agrega servicio en segundo plano ni `UIBackgroundModes`. `RECORD_AUDIO` y la descripción del micrófono ya estaban en `main` por `expo-image-picker`; quedan como pendiente aparte |
| Tomas | PASS | 7 archivos AAC mono de 48 kHz, de 0.18 a 0.56 s, 48 005 bytes en total. Volumen: máximo momentáneo de −28.1 a −34.7 LUFS y picos reales de −8.1 dBFS o menos |
| Prueba en el Galaxy S21 | SKIP | Necesita un APK nuevo por el módulo nativo; va en el siguiente lote de APK, con el ajuste encendido, apagado y en modo silencio |

## Dependencias

- `expo-audio` 57.0.5 (MIT), del SDK 57.
- `expo-asset` 57.0.18 (MIT), fijado de forma explícita.
  - `expo-audio` lo pide como dependencia par (`*`), y npm había instalado la 58.0.21. Con ella, el paquete de Android fallaba: `Unable to resolve module expo/internal/bundle-origin`.
  - La 57.0.18 es la misma que ya traía `expo`, así que queda una sola copia.

## Diseño (protocolo 08)

Capturas de Edge con datos ficticios: [360 × 800](E-040/edge-116-preferencias-360.png) y [320 × 560](E-040/edge-116-preferencias-320.png).

| Paso 5 | Resultado |
|---|---|
| ¿Se arregla con el dato? | No: es un ajuste nuevo que pide #116 |
| Elementos visibles | 7 en Preferencias (atrás, título, moño y 4 filas), 12 o menos |
| Líneas de ayuda | 0: cada fila dice su efecto, como las que ya existen |
| Momentos dorados | 1, el moño bajo el título, que ya existía |
| Píldoras, chips, badges o eyebrows | 0 |
| Tamaños | Los de la fila «Vibración», con el mismo `Toggle` |
| Objetivos de 48 px | PASS en Edge |
| Prueba en frío | Señal, Gemma 4 12B local: **PASA**. Entendió «configurar cómo se comporta la aplicación en mi celular, como los sonidos y las vibraciones», y al tocar «Sonidos», que se activa o desactiva el sonido. Dudas: si los avisos llegan con la app cerrada y qué significa «Solo en la app del teléfono» (es la captura de la web). [Registro](E-040/edge-116-preferencias-360.png.frio.json) |
| Primer vistazo | Señal: **PASA**. Título → interruptores → barra de pestañas |
| Cambio sobre lo aprobado | La ayuda pasa de «Pétalos, papel y listón, bajito» a «Suaves, al terminar cada paso», porque las tomas elegidas ya no son pétalos ni listón. Se le pregunta a Ignacio en el PR |
