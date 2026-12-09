# E-040 — Sonidos de florería en la app (#116)

- Fecha: 9 de diciembre de 2026.
- Issue: [#116](https://github.com/IgnacioBarEsp/maca-cotizador/issues/116).
- Change OpenSpec: [add-florist-sounds](../../../openspec/changes/archive/2026-12-09-add-florist-sounds/proposal.md).
- Tomas aprobadas: Ignacio las eligió de oído el 9 de diciembre de 2026, en las rondas 1 y 2 del taller de sonido de la app:
  - Listón: D · Canasta;
  - Firma: D · Punteo;
  - Pago: C, con B como variante;
  - Agua: D · Ola pequeña;
  - Pétalo: B · Hoja satinada;
  - Clienta de casa: C · Cajita que se abre.
- Fila «Sonidos»: la de Preferencias de la ronda 2 del alma, que Ignacio aprobó en la ronda 3 el 9 de diciembre de 2026. Su ayuda, «Ramos, envíos, pagos y entregas», la eligió Ignacio el mismo día, después de la revisión adversarial.
- Datos: los fixtures ficticios de los recorridos. Las tomas vienen del bundle Sonniss GDC 2026 ([licencias](../../../product/app/assets/sounds/LICENCIAS.md)).

## Modelo mental y alcance

Paso 0: no se arregla con un dato ni con un nombre. Es un ajuste nuevo que pide #116.

Modelo mental de la florista (fuente: pedido de Ignacio del 27 de noviembre de 2026 en #116 y el inventario de #127):
- un logro de la tienda se celebra una vez;
- lo que se repite no suena;
- el teléfono en silencio manda.

Una excepción, elegida por Ignacio: el pétalo suena en cada toque de un ramo. Es la toma más baja, no vibra y «Sonidos» la apaga.

| Momento | Antes | Ahora |
|---|---|---|
| Pedido nuevo guardado | Vibración de éxito | Vibración y canasta |
| Cotización enviada | Vibración de éxito | Vibración y punteo; al compartir, el punteo suena cuando se cierra la hoja de compartir |
| Pago registrado en Pagos del pedido | Vibración de éxito | Vibración y moneda; monedas si el pago liquida el pedido |
| Anticipo al convertir la cotización en pedido | Vibración de éxito | Lo cubre la canasta del pedido nuevo: un logro se celebra una vez |
| Pago anulado | Vibración de éxito | Igual, sin sonido |
| Pedido entregado | Vibración de éxito | Vibración y ola pequeña |
| Tocar un ramo (Catálogo, «Desde un ramo», «Venta en tienda») | Nada | Hoja satinada |
| Preferencias | Vibración, Avisos de pedidos y Reducir movimiento | «Sonidos» después de «Vibración», con la ayuda «Ramos, envíos, pagos y entregas», encendido de fábrica; en la web, apagado con «Solo en la app del teléfono» |

La toma de la clienta de casa queda en la app sin momento. La conecta la celebración de la ola 3 de #127.

## Validaciones

| Comprobación | Resultado | Evidencia |
|---|---|---|
| OpenSpec en modo estricto | PASS | `openspec validate add-florist-sounds --strict` con la instalación local fijada en 1.6.0 |
| Pre-propose de #116 | PASS | 13 de 13, tras corregir el bloque de readiness: foley real y no sintetizado, y Preferencias en lugar de Más |
| App `tsc --noEmit` | PASS | Sin errores |
| App Vitest (`--pool=threads`) y Node | PASS | 53 archivos y 550 pruebas de Vitest; 9 pruebas de Node |
| Módulo de sonido (`sounds.native.test.ts`) | PASS | 6 pruebas: el modo de audio se fija una vez (`playsInSilentMode: false`, `mixWithOthers`, sin segundo plano); cada momento usa su toma; una toma repetida vuelve a empezar sin encimarse; con «Sonidos» apagado no se carga nada; sin módulo nativo ni siquiera se importa `expo-audio` (la prueba falla si se quita la revisión), y sin modo de audio, silencio sin fallar; moneda o monedas según el saldo; la web no suena |
| Momentos (`soundMoments.test.ts`) | PASS | Solo los cinco logros llaman a `playSound`, cada uno junto a su vibración de éxito; el punteo, al cerrarse la hoja de compartir o al marcarla como enviada. La anulación no lleva sonido y la cajita no tiene momento todavía |
| Preferencias (`settingsBack.test.ts`, `preferences.test.ts`) | PASS | Orden de las filas, guardado de `sounds` en el teléfono sin sincronizar, encendido al leer preferencias anteriores y reparación de valores inválidos |
| Recorrido de Ajustes en Edge (`test-settings-routes.mjs`) | PASS | 17 de 17. Web, en 360 × 800 y 320 × 560: «Sonidos» va después de «Vibración», está apagado e inhabilitado con «Solo en la app del teléfono». Teléfono simulado (`soundsSupported` y avisos disponibles): «Sonidos» encendido y habilitado, su ayuda cabe en una línea a 320 px y «Avisos de pedidos» dice «Antes del próximo turno». En los dos, 48 px o más y sin desborde horizontal |
| Paquete de Android (`expo export --platform android`) | PASS | Un solo bundle de Hermes con `ExpoAudio` y las 7 tomas entre 28 recursos |
| Paquete web (`expo export --platform web`) | PASS | Sin tomas ni `expo-audio` |
| Permisos nativos (`expo config --type introspect`) | PASS | `expo-audio` agrega solo `MODIFY_AUDIO_SETTINGS`, un permiso normal que no se pide en pantalla. No agrega servicio en segundo plano ni `UIBackgroundModes`. `RECORD_AUDIO` y la descripción del micrófono ya estaban en `main` por `expo-image-picker`; quedan como pendiente aparte |
| Tomas | PASS | 7 archivos AAC mono de 48 kHz, de 0.18 a 0.56 s, 48 005 bytes en total. Volumen: máximo momentáneo de −28.1 a −34.7 LUFS y picos reales de −8.1 dBFS o menos |
| Prueba en el Galaxy S21 | SKIP | Necesita un APK nuevo por el módulo nativo; va en el siguiente lote de APK: ajuste encendido y apagado, modo silencio y vibración, volumen multimedia en 0 y después de un video, retraso del primer sonido frente a la vibración, primer sonido durante una llamada y con audífonos Bluetooth, y el punteo al volver de la hoja de compartir |

## Dependencias

- `expo-audio` 57.0.5 (MIT), del SDK 57.
- `expo-asset` 57.0.18 (MIT), fijado de forma explícita.
- El bloqueo se regeneró desde `main` después de la revisión: solo agrega estos dos paquetes y quita la copia anidada de `expo-asset`. Ninguna otra versión cambia.
  - `expo-audio` lo pide como dependencia par (`*`), y npm había instalado la 58.0.21. Con ella, el paquete de Android fallaba: `Unable to resolve module expo/internal/bundle-origin`.
  - La 57.0.18 es la misma que ya traía `expo`, así que queda una sola copia.

## Diseño (protocolo 08)

Capturas de Edge del estado del teléfono, con datos ficticios: [360 × 800](E-040/edge-116-preferencias-telefono-360.png) y [320 × 560](E-040/edge-116-preferencias-telefono-320.png). El fixture simula la app del teléfono: hay sonidos y avisos, así que cada fila muestra su ayuda real. El estado web se comprueba en el mismo recorrido sin captura.

| Paso 5 | Resultado |
|---|---|
| ¿Se arregla con el dato? | No: es un ajuste nuevo que pide #116 |
| Elementos visibles | 7 en Preferencias (atrás, título, moño y 4 filas), 12 o menos |
| Líneas de ayuda | 0: cada fila dice su efecto, como las que ya existen |
| Momentos dorados | 1, el moño bajo el título, que ya existía |
| Píldoras, chips, badges o eyebrows | 0 |
| Tamaños | Los de la fila «Vibración», con el mismo `Toggle` |
| Objetivos de 48 px | PASS en Edge |
| Prueba en frío | Señal, Gemma 4 12B local, sobre la captura del teléfono: **PASA**. Entendió «configurar cómo se comporta la aplicación en mi teléfono, como los sonidos y las alertas», y al tocar «Sonidos», que se activa o desactiva el sonido «de ramos, envíos, pagos y entregas». [Registro](E-040/edge-116-preferencias-telefono-360.png.frio.json) |
| Primer vistazo | Señal: **PASA**. Título → interruptores → barra de pestañas |
| Cambio sobre lo aprobado | La ayuda pasa de «Pétalos, papel y listón, bajito» a «Ramos, envíos, pagos y entregas». La eligió Ignacio el 9 de diciembre de 2026 entre tres opciones: la aprobada, la que se había programado sin preguntarle («Suaves, al terminar cada paso») y esta, que dice con datos cuándo suena |

## Revisión adversarial

Revisor: Claude en un contexto limpio, el 9 de diciembre de 2026, a pedido de Ignacio. Codex, kimi y big-pickle no tenían cuota, y Qwen3 Coder 30B local se quedó en bucle sin informe. Revisó el diff de solo lectura, las dos mitades, sin abrir audio ni la carpeta privada.

Resultado: 0 Blockers, 2 Majors corregidos, 5 Minors y 5 preguntas.

| Hallazgo | Clase | Resolución |
|---|---|---|
| C1. En nativo, Metro no rechaza un `import()` cuyo módulo falla al cargar: lo reporta como error fatal. Un APK sin `ExpoAudio` se cerraba en lugar de quedar en silencio | Major | Corregido: `requireOptionalNativeModule('ExpoAudio')` antes de importar. La prueba comprueba que no se importa `expo-audio` y falla si se quita la revisión |
| C2. El punteo sonaba antes de abrir la hoja de compartir; al pausarse la app se cortaba y su cola sonaba al volver | Minor | Corregido: suena al cerrarse la hoja, o enseguida al marcarla como enviada |
| C3. El anticipo guardado al convertir en pedido no suena moneda, aunque la spec lo decía | Minor | Resuelto en la spec y en D3: la canasta lo cubre, porque un logro se celebra una vez |
| C4. El bloqueo subía `expo-constants`, `@expo/env` y `@expo/image-utils` sin declararlo | Minor | Corregido: bloqueo regenerado desde `main`, solo con los dos paquetes |
| C5. Readiness con un pendiente marcado como verificado, «sin permisos nuevos» en la propuesta y rondas citadas distinto | Minor | Corregido en readiness, propuesta, línea base y diseño |
| C6. `setAudioModeAsync` fija el modo normal del audio en Android; podría afectar una llamada activa | Pregunta | Al lote del S21 |
| C7. Volumen multimedia y retraso del primer sonido | Pregunta | Al lote del S21 y a los riesgos del diseño |
| D1. La ayuda de «Sonidos» cambió sin preguntarle a Ignacio, era inexacta y no tenía captura del teléfono | Major | Corregido: Ignacio eligió «Ramos, envíos, pagos y entregas»; capturas del teléfono y prueba en frío nuevas |
| D2. La captura evaluada mostraba los avisos encendidos con la ayuda de la web | Minor | Corregido: el fixture simula el teléfono completo |
| D3. El pétalo suena en cada toque, contra «lo que se repite no suena» | Pregunta | Registrado como excepción elegida por Ignacio; es la toma más baja y se apaga con «Sonidos» |
| D4. El resumen de Ajustes no menciona los sonidos | Pregunta | Se queda igual (D6); la ola 2 de #127 reescribe ese resumen |
| D5. En la web, la fila inhabilitada se ve igual que una apagada | Pregunta | Patrón previo de «Avisos de pedidos», con su ayuda; sin cambio |

Además, `designContract.test.ts` pasó del límite de 5 s una vez bajo carga en la corrida del revisor. No es de #116: pasó al repetir, aislado y en la corrida completa posterior. Se clasifica como inestable por tiempos.

