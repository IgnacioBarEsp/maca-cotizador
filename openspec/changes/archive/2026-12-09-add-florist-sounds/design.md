## Context

Paso 0 del protocolo 08: no se arregla con un dato ni con un nombre. Es un ajuste nuevo que pidió Ignacio en #116, y los sonidos son nuevos.

El modelo mental de la florista viene del pedido de Ignacio del 27 de noviembre de 2026 y del inventario de #127:
- un logro de la tienda (apartar, enviar, cobrar, entregar) se celebra una vez;
- lo que se repite, como escribir o cambiar de pestaña, no suena;
- el teléfono en silencio manda.

Una excepción, elegida por Ignacio: el pétalo suena en cada toque de un ramo. Es la toma más baja, no vibra y «Sonidos» la apaga.

Ignacio eligió las tomas de oído el 9 de diciembre de 2026, en dos rondas del taller de sonido de la app. Pidió hacerlo ya, en paralelo con la ola 1 de #127.

## Goals / Non-Goals

Cinco momentos suenan en el teléfono, cada uno con su toma, y «Sonidos» los apaga todos.

Quedan fuera:
- los sonidos en − y +, al quitar filas y al abrir «Lista para enviar», que no entraron al taller;
- la celebración de la clienta de casa, que hace la ola 3 de #127; aquí solo queda lista su toma;
- sonidos en la web;
- variantes de tono de cada toma;
- la prueba en el Galaxy S21, que va en el siguiente lote de APK.

## Decisions

- **D1. Módulo (`platform/sounds.native.ts`).**
  - `playSound(cue)` no hace nada si `sounds` está apagado en `phonePreferences`.
  - Al primer sonido revisa `requireOptionalNativeModule('ExpoAudio')` de `expo` y solo entonces importa `expo-audio`. Si el módulo nativo falta, como en un APK anterior, la app sigue en silencio. Revisar antes es necesario: en nativo, Metro no rechaza un `import()` cuyo módulo falla al cargar, sino que lo reporta como error fatal (revisión C1).
  - Fija una sola vez el modo de audio: `playsInSilentMode: false`, `interruptionMode: 'mixWithOthers'` y `shouldPlayInBackground: false`. Así no suena en silencio ni en vibración, y no pausa la música de otra app.
  - Hay un reproductor por toma, creado al primer uso y reutilizado. Si la misma toma vuelve a sonar, empieza desde cero en lugar de encimarse.
  - Cualquier error del audio se ignora: un sonido nunca bloquea ni muestra un aviso.
  - En la web, `sounds.ts` no hace nada y `soundsSupported` es `false`, igual que `haptics.ts`.
- **D2. Tomas (`product/app/assets/sounds/`).** Las siete tomas del taller, renombradas por momento:

  | Archivo | Momento | Toma del taller | Duración | Peso |
  |---|---|---|---:|---:|
  | `liston-canasta.m4a` | `liston` | D · Canasta | 0.44 s | 6.5 KB |
  | `firma-punteo.m4a` | `firma` | D · Punteo | 0.56 s | 7.9 KB |
  | `pago-moneda.m4a` | `pago` | C · Moneda que se posa | 0.18 s | 3.4 KB |
  | `pago-monedas.m4a` | `pagoCompleto` | B · Monedas | 0.56 s | 7.8 KB |
  | `agua-ola.m4a` | `agua` | D · Ola pequeña | 0.56 s | 7.9 KB |
  | `petalo-hoja.m4a` | `petalo` | B · Hoja satinada | 0.38 s | 5.7 KB |
  | `clienta-cajita.m4a` | `clienta` | C · Cajita que se abre | 0.56 s | 7.6 KB |

  `LICENCIAS.md` da la grabación original de Sonniss de cada una.
- **D3. Variante del pago.** Ignacio eligió «C con B como variante». En Pagos del pedido, la moneda sola suena en el anticipo y en cada abono; las monedas suenan cuando el pago cubre el saldo restante y el pedido queda liquidado. Anular un pago no suena. El anticipo que se guarda al convertir la cotización en pedido no suena aparte: lo cubre la canasta, porque un logro se celebra una vez.
- **D4. Momentos.** Cada llamada va junto a la vibración que ya existe:
  - `OrderWizard.tsx`, al guardar el pedido: `liston`;
  - `QuoteShareScreen.tsx`, al marcarla como enviada: `firma`. Al compartir, el punteo espera a que se cierre la hoja de compartir: abrirla pausa la app y lo cortaría (revisión C2). Pasar a `aceptada` conserva solo la vibración, porque el siguiente paso, apartar, ya suena;
  - `OrderPayments.tsx`, al guardar un pago: `pago` o `pagoCompleto`;
  - `OrderDetail.tsx`, al entregar: `agua`;
  - `CatalogRamoCard` y `RamoCard`, al tocar: `petalo`.
- **D5. Preferencia.** `DevicePreferences` gana `sounds: boolean`, `true` de fábrica. Al leer, un valor que no sea booleano vuelve a `true`. Se guarda con las demás, solo en el teléfono.
- **D6. Fila «Sonidos».** Es la fila de Preferencias de la ronda 2 del alma, que Ignacio aprobó en la ronda 3 y que viene de la ronda 1 de #127/#116. Va entre «Vibración» y «Avisos de pedidos», con el mismo `Toggle`.
  - La ayuda dice cuándo suena: «Ramos, envíos, pagos y entregas». Ignacio la eligió el 9 de diciembre de 2026 frente a la aprobada, «Pétalos, papel y listón, bajito», que nombra sonidos que ya no están. Cabe en una línea a 320 px.
  - En la web, la fila queda apagada e inhabilitada con «Solo en la app del teléfono», como «Avisos de pedidos».
  - El resumen de Preferencias en la portada de Ajustes no cambia («Vibra · sin avisos · según el teléfono»). Un cuarto dato lo pasaría a dos líneas a 360 px, y la ola 2 de #127 reescribe ese resumen con «Animaciones».
- **D7. Independiente de «Animaciones».** El sonido no se mueve. «Reducir movimiento», o «Animaciones: Reducidas» en la ola 2, no lo apaga; para eso está «Sonidos».
- **D8. Plugin.** `app.json` declara `expo-audio` con `microphonePermission: false`, `recordAudioAndroid: false` y `enableBackgroundPlayback: false`. Así no agrega el permiso de micrófono ni el servicio de reproducción en segundo plano.

## Risks / Trade-offs

- **Molestia en uso continuo.** El pétalo es el más frecuente. Mitigación: es la toma más baja (−34.7 LUFS), no vibra y se apaga con «Sonidos».
- **Canal multimedia.** Los sonidos usan el volumen multimedia, pero los calla el modo del timbre. Con el multimedia en 0 no suenan; después de un video pueden sonar más fuerte. Se revisa en el S21, junto con el retraso del primer sonido y el primer sonido durante una llamada (revisión C6 y C7).
- **Módulo nativo.** Hace falta un APK nuevo. Mitigación: la carga perezosa deja la app en silencio con un APK anterior.
- **Choques con #208.** Una línea por pantalla; la resuelve quien fusione segundo.
- **Licencia.** Las tomas vienen del bundle Sonniss ya aceptado para la landing: uso comercial sin atribución. No se redistribuyen como librería ni se usan para entrenar IA.
