# Crítica externa de diseño · P-40 (#374 / #375)

**Revisor:** Gemini (crítica externa independiente, solo lectura)
**Fecha:** 14 de diciembre de 2026
**Fuentes revisadas:** `08-protocolo-de-diseno.md`, fila `P-40` de `11-galeria.md`, `prototipo-entrar-sin-perder.html` (`?v=a`, `?v=b`, `?v=c`) y las cinco capturas de `propuestas/P-40/` (`ronda1-a-360.png`, `ronda1-b-360.png`, `ronda1-c-360.png`, `p40-real-ventana-360.png`, `p40-real-dentro-360.png`).

---

## Resumen de hallazgos

- **Blocker:** 0
- **Major:** 3 (`M-1`, `M-2`, `M-3`)
- **Minor:** 3 (`m-1`, `m-2`, `m-3`)
- **Question:** 2 (`Q-1`, `Q-2`)

---

## Respuestas a las cuatro preguntas de la tarea

### 1. ¿A, B o C? ¿Por qué? Si propones otra, descríbela en 3 líneas

- **Para frenar hoy la pérdida silenciosa (#374): gana A sobre C (y sobre una B aún no respaldada por el motor de sincronización).**
  - **Por qué B es el norte pero no podía salir a ciegas hoy:** En el modelo mental de cualquier florista —y en los referentes de la industria como Apple Notes/iCloud (*«¿Qué quieres hacer con las notas en tu teléfono? Combinar / Eliminar»*)—, probar la app y luego iniciar sesión nunca debería destruir trabajo; por eso **B («Llevarlo a mi cuenta»)** debe ser la siguiente ronda. Pero prometerla hoy sin remapeo de catálogo, folios y permisos corrompería los datos del taller.
  - **Por qué C falla tal como está dibujada en Ronda 1 (`ronda1-c-360.png`):** Aunque invoca la regla 9 (*«Deshacer antes que confirmar»*), decir *«2 cotizaciones y 1 clienta de antes de entrar quedaron aparte. Deshacer»* deja esos datos en un limbo invisible (no ofrece cómo leerlos para recapturarlos) y convierte «Deshacer» en cerrar la sesión de `Taller Ana` recién abierta, además de requerir un almacén apartado que hoy no existe para datos sin cuenta.
  - **Por qué A de la app real necesita ajuste (`A′`):** El prototipo A (`ronda1-a-360.png`) sí explicaba *qué* se borraba y *de dónde* (*«lo de este teléfono»*), pero al pasarlo a la ventana real (`p40-real-ventana-360.png`) se perdió ese origen y quedó solo *«Entrar y borrar 1 clienta»*.

**Propuesta alternativa (`A′`, en 3 líneas):**
1. En la pantalla `Cuenta`, sustituir el párrafo técnico *«Un cambio está solo en este teléfono…»* por el dato limpio en palabras de florista: **«En este teléfono: 2 cotizaciones y 1 clienta sin cuenta.»**
2. Al tocar «Entrar con mi cuenta», abrir la ventana a todo el ancho útil (con el botón disparador también bajo el velo) encabezada por una sola línea de dato —**«2 cotizaciones y 1 clienta de este teléfono no pasarán a tu cuenta.»**— seguida en sans de **«Seguir sin cuenta»** y **«Borrar de este teléfono y entrar»**.
3. Mientras llega B, guardar al confirmar un respaldo local de solo lectura en `Cuenta` (nombre, teléfono y montos ficticios o reales que ella anotó, con acción «Borrar copia») para que pueda consultarlos y recapturarlos sin tocar folios ni catálogo.

---

### 2. Las cuatro preguntas de 08 sobre la captura real (`p40-real-ventana-360.png` y `p40-real-dentro-360.png`)

1. **¿Hay huecos muertos o acciones lejos de lo que mueven?**
   - La ventana nace pegada al botón «Entrar con mi cuenta», sin huecos muertos verticales y en zona de alcance del pulgar.
   - **Falla en dos puntos espaciales:** (a) la tarjeta mide ~265 px alineada a la izquierda sobre una columna útil de 320 px, dejando una franja asimétrica a la derecha donde **asoma cortado el borde del campo «Contraseña»**; y (b) el botón **«Entrar con mi cuenta» queda iluminado por encima del velo oscuro**, viéndose como una tercera acción activa justo debajo de la ventana.
2. **¿Algún patrón está fuera de su alcance?**
   - Usar la **Ventana de la casa** para confirmar un borrado sin copia está **dentro de su alcance** en la tabla 3 de `08` (*«Confirmar salir sin guardar o borrar, nacida del control que la abrió»*) y justifica la excepción `[Local]` a la regla 9.
   - **Fuera de regla dentro de la captura:** los verbos de acción de la ventana van en **serif** en vez de **sans** (regla 3); hay una **línea de ayuda con jerga técnica** (*«Un cambio…»*) en el fondo (regla 8); y el componente usa superficie `paper` con sombra y divisor entre solo 2 filas en lugar de `cream` plana sin divisor para menos de 4 filas (regla 2 y tabla de tokens).
3. **¿Algún símbolo significa dos cosas?**
   - No se introducen íconos nuevos (`‹ Ajustes`, `+`, lupa y barra de pestañas conservan su significado único en ambas capturas).
   - En el plano tipográfico (reglas 3 y 6), usar **serif** para dos verbos que ejecutan acciones inmediatas aquí mismo (*«Seguir…»*, *«Entrar y borrar…»*) mezcla el papel de la serif (nombrar títulos, clientas, cifras o destinos) con el de la sans (verbos que actúan en el lugar).
4. **¿Se siente de la misma familia que Clientes y Precios y descuentos?**
   - `p40-real-dentro-360.png` (`Clientes`, con «Alma Ficticia») sí pertenece por completo a la familia: crema plana, aire y jerarquía limpia entre serif y sans.
   - `p40-real-ventana-360.png` se siente más encajonada y pesada que `Clientes`: combina el segmentado oscuro relleno, cajas de texto con borde completo, botón inferior con fondo `paper`, velo oscuro y tarjeta flotante blanca con sombra y divisor.

---

### 3. ¿Se entiende «Entrar y borrar 1 clienta» sin leer nada más? ¿Debe ir primero «Seguir sin cuenta»?

- **¿Se entiende «Entrar y borrar 1 clienta» sin leer nada más? No.**
  1. **Ambigüedad de origen (¿de dónde se borra?):** Sin las palabras *«de este teléfono»* o *«hecha sin cuenta»* (que sí estaban en el prototipo A y desaparecieron en la implementación real), una florista cuya cuenta del taller ya tiene decenas de clientas no sabe al primer vistazo si va a borrar **la clienta local de prueba** o **una clienta de su cuenta**. Tampoco sabe cuál es.
  2. **Falta de escala con varios tipos de datos y al 200 %:** Cuando en vez de `1 clienta` haya `3 cotizaciones, 1 pedido, 2 ramos y 1 clienta`, incrustar el inventario entero dentro del verbo del botón desborda en 3–5 renglones dentro de una ventana de ~265 px (y más aún con texto al 200 %). Separar el conteo en una línea breve de dato y dejar fijo el verbo (*«Borrar de este teléfono y entrar»*) resuelve tanto la comprensión como la escala.
  3. **Choque con el texto de fondo:** La pantalla de atrás llama a ese mismo registro *«Un cambio»* y la ventana lo llama *«1 clienta»*.

- **¿Debe ir primero «Seguir sin cuenta»? Sí, debe ir primero.**
  - En orden de lectura y de foco (lector de pantalla / teclado), la primera opción en una interrupción frente a un borrado **sin «Deshacer»** debe ser la que **conserva los datos** (*«Seguir sin cuenta»*), dejando abajo en `danger` (`#9B2C2C`) la acción destructiva para exigir una elección deliberada.
  - **Cuidado ergonómico importante:** Como la ventana se despliega **hacia arriba** desde «Entrar con mi cuenta», la segunda fila (*«Entrar y borrar 1 clienta»*) queda físicamente **más cerca del pulgar** que acaba de tocar el botón inferior. Mantener «Seguir sin cuenta» arriba es correcto para la lectura, pero obliga a atenuar «Entrar con mi cuenta» bajo el velo y proteger contra un segundo toque accidental inmediato sobre la zona inferior de la ventana (`M-3`).

---

### 4. ¿Qué haría falta para que B («Llevarlo a mi cuenta») sea la siguiente ronda?

Para que «Llevarlo a mi cuenta» sea segura y fiel al dominio de MACA hacen falta seis piezas concretas:

1. **Importar entidades resultantes, no el log crudo de operaciones:** Convertir lo creado sin cuenta en altas nuevas firmadas por el usuario y el `deviceId` recién vinculados, en lugar de reinyectar eventos huérfanos de una sesión anónima.
2. **Reasignación de folios de la cuenta:** Emitir folios nuevos válidos dentro de la secuencia del dispositivo/cuenta al subir cotizaciones o pedidos locales (guardando, si la cotización ya se había compartido, una referencia discreta al folio local anterior).
3. **Instantánea desacoplada del catálogo del taller:** Las cotizaciones o pedidos hechos sin cuenta deben conservar sus líneas, nombres y precios calculados como instantánea/ramo libre, sin exigir que el ID de ramo local exista en el catálogo de la cuenta ni pisar las reglas de precios del taller.
4. **Deduplicación prudente de clientas (criterio P-05):** Comparar por teléfono normalizado al importar; si coincide con una clienta existente del taller (p. ej. `Alma Ficticia`), enlazar la cotización a esa ficha sin sobrescribir notas previas ni duplicar personas en silencio.
5. **Respeto a permisos por rol (P-22):** Si quien entra tiene rol base (solo cotiza y registra clientas, sin permiso de *Catálogo, precios y reglas* o *Pedidos y pagos*), subir únicamente lo que su rol autoriza y dejar cualquier ramo o pago local no permitido en un apartado de solo lectura con aviso explícito.
6. **Preguntar después de autenticar e importación idempotente:** Mostrar las tres opciones de B (*«Llevarlo a mi cuenta»*, *«Borrar de este teléfono y entrar»*, *«Seguir sin cuenta»*) **después** de validar correo y contraseña, y no limpiar el almacenamiento local hasta confirmar que la subida o encolado vinculado terminó sin error.

---

## Hallazgos detallados (clasificados con su regla de 08)

### `Major` · M-1 — «Entrar y borrar 1 clienta» omite *de dónde* se borra y no escala a múltiples datos ni al 200 %
- **Reglas de 08 que toca:** **Regla 8** (*«Palabras de florista, pocas… Se explica con un dato»*), **Regla 1** (claridad de la tarea) y **Sección 1 · Mínimos** (*«legible con el texto al 200 %»*).
- **Evidencia:** En `ronda1-a-360.png` la ventana preguntaba *«¿Entrar y borrar lo de este teléfono?»* y aclaraba *«2 cotizaciones y 1 clienta hechas sin cuenta no pasan a tu cuenta.»* En `p40-real-ventana-360.png` desaparecieron ambas líneas y solo quedó el botón rojo *«Entrar y borrar 1 clienta»*.
- **Impacto:** Sin *«de este teléfono»* (o *«sin cuenta»*), el rótulo parece amenazar datos de la cuenta a la que está entrando. Además, concatenar varios tipos (*cotizaciones, pedidos, ramos, clientas*) dentro del verbo del botón romperá la lectura en 3–5 líneas en un ancho de ~265 px, sobre todo al 200 %.
- **Recomendación:** Añadir arriba en la ventana una sola línea de dato con el origen (*«1 clienta guardada sin cuenta en este teléfono no pasará a tu cuenta.»*) y usar una acción destructiva corta y fija: *«Borrar de este teléfono y entrar»*.

### `Major` · M-2 — Jerga técnica «Un cambio» y línea de ayuda duplicada en la pantalla `Cuenta`
- **Regla de 08 que toca:** **Regla 8** (*«Palabras de florista, pocas. Una idea por línea, ninguna línea de ayuda y nada repetido. Se explica con un dato.»*).
- **Evidencia:** En `p40-real-ventana-360.png`, bajo el segmentado `Iniciar sesión | Crear cuenta` dice: *«Un cambio está solo en este teléfono; al entrar, se reemplaza con lo de la cuenta.»*
- **Impacto:** Llama *«Un cambio»* (término interno de sincronización) a lo mismo que la ventana llama *«1 clienta»*, une dos ideas con punto y coma en una línea de ayuda que la propia galería (`P-40`) reconoce que nadie lee antes del borrado, y duplica la advertencia de la ventana.
- **Recomendación:** Dejar únicamente el dato con el mismo conteo de florista (*«En este teléfono: 1 clienta sin cuenta.»*, una sola idea) y reservar la consecuencia del borrado para la ventana de confirmación.

### `Major` · M-3 — «Entrar con mi cuenta» queda sin atenuar bajo la ventana y la opción destructiva cae junto al pulgar disparador
- **Reglas de 08 que toca:** **Regla 10** (*«Lo que se abre va encima y se cierra de forma obvia… nacida de su control, para confirmar»*), **Regla 4** (peso visual de las acciones) y **Regla 9** (prevención de errores irreversibles).
- **Evidencia:** En `p40-real-ventana-360.png`, «Entrar con mi cuenta» permanece con fondo claro (`paper`) y contorno nítido por encima del velo gris, pegado inmediatamente debajo de *«Entrar y borrar 1 clienta»*.
- **Impacto:** Se perciben tres controles activos apilados (`Seguir sin cuenta`, `Entrar y borrar 1 clienta` y `Entrar con mi cuenta`), y la fila destructiva queda en la frontera inferior de la tarjeta, a milímetros del punto donde el pulgar acaba de tocar «Entrar con mi cuenta».
- **Recomendación:** Cubrir también el botón «Entrar con mi cuenta» con el velo oscuro mientras la ventana esté abierta (como en `ronda1-a-360.png`) e ignorar toques sobre la fila destructiva durante los primeros ~250 ms de apertura para evitar confirmaciones por doble toque accidental.

### `Minor` · m-1 — Verbos de acción en serif dentro de la ventana real
- **Reglas de 08 que toca:** **Regla 3** (*«Dos letras, dos papeles… La sans dice todo lo demás: un verbo que actúa aquí»*) y **Sección 1 · Tokens** (`Sans strong` 15/600 o `Sans button` 15.5/700 para filas de acción y botones).
- **Evidencia:** En `p40-real-ventana-360.png`, *«Seguir sin cuenta»* y *«Entrar y borrar 1 clienta»* están compuestos en serif, mientras que en `prototipo-entrar-sin-perder.html` iban en sans negrita.
- **Recomendación:** Pasar las acciones de la ventana a sans (`strong` o `button`), o bien documentar explícitamente en `08` si toda `Ventana de la casa` usa serif por excepción `[Global]` (lo primero es más fiel a la regla 3).

### `Minor` · m-2 — Ancho asimétrico que corta «Contraseña», fondo `paper` con sombra y divisor entre 2 filas
- **Reglas de 08 que toca:** **Regla 2** (*«Crema plana… Sin cajas, sombras ni fondos. Divisores solo entre 4 filas iguales o más»*), **Sección 1 · Tokens** (`cream` para toda superficie de hoja o globo; `paper` reservado a tarjeta de clienta y pestañas) y **Sección 4 · Preguntas 1 y 4**.
- **Evidencia:** En `p40-real-ventana-360.png`, la ventana no ocupa los 320 px del botón del que nace: queda anclada a la izquierda (~265 px) dejando asomar el extremo derecho del input de contraseña, usa blanco `paper` con sombra y traza una línea divisoria entre solo 2 opciones.
- **Recomendación:** Igualar el ancho de la ventana al del botón «Entrar con mi cuenta» (márgenes simétricos de 20 px) para no dejar medio campo asomando detrás, y evaluar en el componente base de `Ventana de la casa` quitar el divisor cuando haya menos de 4 opciones.

### `Minor` · m-3 — Ausencia de captura al 200 % de texto en el paquete de P-40
- **Reglas de 08 que toca:** **Sección 1 · Mínimos** (*«legible con el texto al 200 %»*) y **Sección 4 · Paso 6**.
- **Evidencia:** Las cinco imágenes de `propuestas/P-40/` están a 360 px al 100 %; no hay captura al 200 % ni con un conteo compuesto (p. ej. `2 cotizaciones y 1 clienta`).
- **Recomendación:** Verificar y capturar la ventana al 200 % con al menos dos tipos de registros locales antes de cerrar la ronda 2.

### `Question` · Q-1 — ¿Qué ocurre al cambiar a la pestaña hermana «Crear cuenta» con datos hechos sin cuenta?
- **Regla de 08 que toca:** **Regla 9** (reversibilidad y protección del trabajo hecho) y coherencia del flujo `Cuenta`.
- **Duda:** En `p40-real-ventana-360.png`, `Crear cuenta` vive en el mismo segmentado junto a `Iniciar sesión`. Si una florista probó MACA creando 2 cotizaciones y 1 clienta sin cuenta y decide **crear una cuenta nueva** (que empieza vacía), ¿también se le pide borrar su trabajo local o al crear cuenta nueva sí se conserva/vincula? Borrar lo recién trabajado al abrir una cuenta vacía desde cero sería una pérdida innecesaria.

### `Question` · Q-2 — ¿La ventana confirma antes o después de validar las credenciales?
- **Reglas de 08 que toca:** **Regla 9** y **Regla 8**.
- **Duda:** No es observable en una captura estática si al tocar «Entrar y borrar 1 clienta» con una contraseña equivocada o sin red: (a) los datos locales permanecen intactos hasta que el servidor autentica con éxito, y (b) si la confirmación ocurre antes de verificar credenciales, la florista tendría que aceptar dos veces un aviso destructivo tras corregir un error de escritura. Conviene asegurar que ningún dato local se borre antes de confirmar la sesión válida.
