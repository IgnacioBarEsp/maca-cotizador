# Tarea 4: el nuevo sonido de MACA en la landing («el taller suena», #131)

Ignacio eligió de oído, en dos rondas, cada sonido. Los archivos finales están en `C:\Users\RITUAL~1\AppData\Local\Temp\claude\f4a08d2206bdafdf\3fd69bca-4867-40b7-a965-fff0adb075ef\scratchpad\sonido\kit\`. `kit.json` dice qué archivo va con cada momento. Son AAC mono de 48 kHz, 226 KB en total, todos grabaciones reales de Sonniss GDC 2026 (uso comercial sin atribución, sin entrenar IA). Valen las mismas reglas de las tareas anteriores.

## Dirección

Cálido, suave, delicado y corto. Nada de tonaditas nuevas: los sonidos del kit sustituyen a los sintetizados donde corresponde. No borres los archivos viejos de `assets/sonidos/`; solo deja de usar los reemplazados.

## Qué hacer

1. **Archivos:** copia el kit a `assets/sonidos/kit/` y agrega `assets/sonidos/kit/LICENCIAS.md`, con la fuente de cada archivo (nombre original de Sonniss), la licencia y la fecha.
2. **Motor de sonido** (donde hoy vive `playSound` en `app.js` o `landings.js`):
   - **Variantes:** cada momento tiene varias tomas; elige al azar sin repetir la anterior, con ±3 % de tono (`playbackRate`) y un enfriamiento para que no suene en ráfaga.
   - **Carga:** Web Audio, con los archivos decodificados la primera vez que la persona activa el sonido. Nunca antes ni en el primer render.
   - **Reglas:**
     - solo suena con `#sound-toggle` activo;
     - nunca hay audio automático;
     - el volumen general es bajo y cada momento tiene su ganancia.
3. **Correspondencias:**

   | Momento | Archivos | Dónde |
   |---|---|---|
   | `roce` | `roce-sx1..3` | filtros, miniaturas de la vitrina 3D y chips |
   | `roce-amplio` | `roce-sx4..5` | abrir el detalle de un ramo y el inicio de la cortina al cambiar de sublanding |
   | `caja` | `petalos-sx5` | escena azul, cuando la caja se cierra sobre el ramo |
   | `liston` | `liston-sx2` | moño del paso 4, sincronizado con el nudo; también el listón de «Entregado» si existe en la landing |
   | `lapiz` | `lapiz-sx2` | «Nosotras»: mientras se dibuja **cada** anotación de Daniela y Stephanie, tomas cortas cada 120 a 180 ms con tono y ganancia variables, solo mientras el trazo avanza; se detiene al terminar o si el scroll se detiene |
   | `brisa` | `brisa-sx1` | escena azul: ambiente en bucle con fundidos cruzados, volumen bajo (de 0.15 a 0.25) que sigue la velocidad del scroll suavizada; se apaga solo fuera de la escena y queda debajo de la caja y el listón |
   | `pin` | `pin-sx1` | «Dónde y cuándo», cuando cae el pin |
   | `firma` | `firma-kalimba` (2 de cada 3) y `firma-cajita` | un solo momento especial: el cierre «Valió cada desvelo» de «Nosotras» |
   | `petalo` (seleccionar un ramo) | **pendiente de la ronda 3** | por ahora conserva el actual; Claude te pasa el elegido |
   | `tijeras` y `agua` | — | se reservan para la app (#116); no se usan en la landing |

4. **Movimiento reducido:** solo efectos puntuales, sin brisa continua ni lápiz granular. Vale una sola toma de lápiz por anotación.
5. **Mezcla:** cuando coinciden la brisa, la caja y el listón, la brisa baja unos 6 dB por 600 ms (ducking), para que se entienda cada cosa.

## Verificación

- Graba una tabla de eventos de sonido por momento: un registro de `playSound` con la hora, recorriendo la landing con el sonido activado, y confirma que no hay disparos repetidos.
- Confirma que nada suena con el sonido apagado, que no hay errores en consola y que el rendimiento de «Cómo pedir» sigue en p95 de 20 ms o menos con la rueda real.

Responde en pocas líneas.
