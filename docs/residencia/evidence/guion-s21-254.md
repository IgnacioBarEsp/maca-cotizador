# Guion de unos 40 minutos en el Galaxy S21 (#254)

Para Ignacio, para ensayar en el S21 con el APK v0.6.0 antes de la prueba piloto con las floristas. Sale del issue #254, del comentario sobre P-06 (#253) y de las revisiones de #255 y #253. Revisado el 14 de diciembre contra `main` en d560836, que tiene el mismo código de la app que la etiqueta v0.6.0 (c890a12). La guía 10 (`docs/residencia/guia/10 GUION S21.md`) es el recorrido completo; este es el corto, con lo que van a tocar las floristas.

Cada paso dice qué hacer, qué debes ver y qué anotar. Anota **PASS**, **FAIL** o **SKIP** (SKIP no cuenta como PASS). Si algo falla, toma una captura y escribe en una línea qué viste. Las capturas se quedan en tu teléfono o en tu PC, nunca en el repositorio.

Lo marcado como **Extra** viene de las revisiones y no es parte del #254. Hazlo solo si te sobra tiempo.

## Antes de empezar (no cuenta en el tiempo)

1. Instala el APK v0.6.0 de QA. Aparece como «MACA pruebas» (paquete `com.residencia.maca.qa`), con un ícono oscuro y la banda PRUEBAS. Anota de qué etiqueta o commit salió. Recorre el guion en «MACA pruebas».
   - Si tienes la app de QA vieja (`com.residencia.maca`), no se actualiza sola: «MACA pruebas» aparece aparte y empieza vacía.
   - **Antes de quitar la app vieja, sincronízala.** Ábrela con internet, toca «Guardar todo ahora» y espera a que no queden cambios pendientes. En la app vieja ese botón puede estar en Ajustes › Cuenta; en v0.6.0 está en Ajustes › «Guardado y avisos». Si no puedes confirmar que subió todo, no la desinstales y anótalo. Antes de instalar producción sí hay que desinstalarla, porque tiene el mismo paquete con otra firma (guía 07, sección 2.4).
2. Anota la versión de Android del S21 (Ajustes › Acerca del teléfono › Información de software).
3. Solo datos inventados: clienta «Ana Prueba», teléfono 55 0000 0000, montos de $100 a $500. Nada de clientas ni precios reales de MACA.
4. En WhatsApp, ten a la mano el chat contigo mismo («Tú» o «Enviarme mensaje»). Ahí van los envíos de prueba.
5. Guarda en Descargas un `.xlsx` y un `.csv` inventados, con dos o tres flores y precios ficticios. Nunca el catálogo real.
6. Ten a la mano el correo y la contraseña de una cuenta de prueba de Firebase QA, como las que vas a crear para las floristas. Para el ensayo usa una tuya de prueba, no la que le darás a una florista.
7. Si el APK trae el bloqueo acortado (por ejemplo 30 segundos en vez de 5 minutos), las esperas se acortan. Si no, el paso 3 tiene 5 minutos de espera.

## Recorrido

### 0. Iniciar sesión (lo primero que harán las floristas) · 2 min
- **Haz:** en «MACA pruebas», Ajustes › «Cuenta» › «Iniciar sesión» → llena «Correo de tu cuenta» y «Contraseña» con la cuenta de prueba → «Entrar con mi cuenta». Luego toca «Cambiar contraseña» y sal con «Cancelar» sin cambiar nada.
- **Debes ver:** entra sin error y «Cuenta» muestra la cuenta. «Cambiar contraseña» se abre en pantalla completa y «Cancelar» (o Atrás) la cierra sin cambiar nada. Si sale un error de llave o de aplicación bloqueada, copia el mensaje y sigue la guía 07, sección 2.4.
- **Anota:** PASS/FAIL de entrar y de «Cambiar contraseña».

### 1. Clienta nueva con el teclado ya arriba (P-05) · 3 min
- **Haz:** pestaña Clientes → escribe «Ana Prueba» en la búsqueda → sin bajar el teclado, toca «+ «Ana Prueba»» → escribe el teléfono 55 0000 0000.
- **Debes ver:** la hoja «Clienta nueva» encima de todo, no detrás del teclado. El campo que escribes y «Guardar clienta» quedan sobre el teclado, sin un hueco doble entre la hoja y el teclado.
- **Anota:** PASS/FAIL. Si la hoja queda tapada, captura.
- Toca «Guardar clienta».

### 2. Escribir y Llamar (P-05) · 1.5 min
- **Haz:** en la ficha de Ana Prueba, toca «Escribir». Regresa a MACA. Toca «Llamar». Regresa.
- **Debes ver:** «Escribir» abre WhatsApp con ese número y no manda nada. «Llamar» abre el marcador con el número y no marca. Si WhatsApp dice que el número no tiene cuenta, cuenta como PASS.
- **Anota:** PASS/FAIL de cada uno. No toques enviar ni llamar.

### 3. Bloqueo con una hoja abierta (P-05) · 6 min, casi todo espera
- **Haz:** Clientes → «Clienta nueva» → escribe «Bea Prueba» en Nombre y deja el teclado arriba. Botón de inicio. Espera más de 5 minutos sin abrir MACA (aprovecha para anotar los pasos 1 y 2). Vuelve a MACA.
- **Debes ver:** «MACA se bloqueó» y nada encima: ni la hoja, ni el nombre, ni el teclado. Al desbloquear con la huella, la hoja sigue con «Bea Prueba».
- **Anota:** PASS/FAIL. Captura de la pantalla de bloqueo si se ve algo encima.
- **Extra (de la revisión #255):**
  - Antes de poner la huella, cancélala y toca la pantalla o escribe algo. Anota si sale el teclado sobre el bloqueo y si, al desbloquear, apareció texto que no escribiste.
  - Mientras esperas, abre el selector de apps recientes. Anota si la miniatura de MACA muestra datos (nombres, montos).

### 4. Quitar y Deshacer en la cotización (P-03) · 3 min
- **Haz:** Cotizar → arma una cotización con dos o más flores → en una línea toca «Quitar» → toca «Deshacer».
- **Debes ver:** «Deshacer» aparece en el lugar de la línea, y al tocarlo la línea vuelve al mismo lugar con su precio.
- **Anota:** PASS/FAIL.

### 5. Apartar y Venta en tienda con una mano (P-02) · 3 min
- **Haz:** con el teléfono en una sola mano: convierte la cotización en pedido, «Apartar el pedido» con fecha de entrega y anticipo de $100. En «Entrega» elige envío, elige un «Turno» (y una zona, si aparecen) y llena «Teléfono de quien recibe» con 55 0000 0000 y «Costo del envío» con 50 (el paso 11 usa este pedido). Luego Pedidos → «Venta en tienda» con $200.
- **Debes ver:** con el teclado abierto alcanzas con el pulgar el campo de fecha o importe y el botón para guardar, sin cerrar el teclado.
- **Anota:** PASS/FAIL de cada uno y qué botón no alcanzaste.

### 6. Anotar pago y el botón Atrás (P-05 y todos) · 3 min
- **Haz:** Pedidos → abre el pedido del paso 5 → «Anotar pago» → escribe 100 en el importe. Luego usa el Atrás del sistema dos veces.
- **Debes ver:** el campo y el botón quedan sobre el teclado, sin doble espacio. El primer Atrás cierra la hoja (o el teclado y luego la hoja) y el siguiente cierra la pantalla del pedido. Nunca te saca de la app de golpe.
- **Anota:** PASS/FAIL del teclado y del Atrás por separado.

### 7. Cargar desde Excel (P-04, #138, #261) · 2.5 min
- **Haz:** Catálogo → baja hasta «Cargar desde Excel», que ahora está al final del catálogo y ya no en un menú, → «Elegir archivo» → cancela el selector. Repite y elige el `.xlsx` de Descargas. Si te sobra un momento, repite con el `.csv`.
- **Debes ver:** se abre el selector de archivos del teléfono. Al cancelar vuelves a «Cargar desde Excel» sin error ni pantalla roja. Con el `.xlsx` sale una sola pantalla con lo que entra y lo que hay que corregir, y al cargar aparecen las flores inventadas.
- **Anota:** PASS/FAIL de cancelar y de cargar el `.xlsx` (y del `.csv` si lo hiciste).

### 8. Envío de la cotización (P-06, comentario del #254) · 4 min
- **Haz A:** cotización de Ana Prueba → «Enviar» → WhatsApp → chat contigo mismo → manda → regresa a MACA.
- **Debes ver A:** «Por responder», «desde hoy», nunca «No se envió». La imagen y su texto llegan completos al chat. El sonido y la vibración llegan cuando ya regresaste, no con la hoja abierta.
- **Haz B:** en otra cotización, «Enviar» y cierra la hoja sin elegir app. Luego toca «No la mandé».
- **Debes ver B:** primero «Por responder»; después de «No la mandé», «Lista para enviar».
- **Haz C:** en el pedido del paso 5, «Compartir» el comprobante por WhatsApp a ti mismo.
- **Debes ver C:** sale la misma hoja del sistema y la imagen llega, con «Ramo» y «Envío» que suman el total.
- **Anota:** PASS/FAIL de A, B y C, y si el sonido llegó antes de regresar.

### 9. Texto al 200 % (todos) · 3 min
- **Haz:** Ajustes del teléfono › Pantalla › Tamaño y estilo de fuente → tamaño al máximo. En MACA mira: una cotización con los tres precios, la hoja «Clienta nueva», el detalle del pedido y «Cuenta».
- **Debes ver:** nada cortado ni fuera de la pantalla, y el botón principal a la vista sin desplazar de más.
- **Anota:** PASS/FAIL por pantalla y captura de la que falle. Regresa el tamaño a lo normal al terminar.

### 10. Cotizar por presupuesto y ramo especial (#48, #49) · 3 min
- **Haz:** Cotizar › «Por presupuesto» → escribe 400 → elige uno de los ramos que salen. Regresa y prueba con 50. Luego Cotizar › «Ramo especial» → busca una flor, ponle cantidad y sigue al editor.
- **Debes ver:** en «Por presupuesto» el teclado ya está abierto y debajo salen los ramos que entran; con 50, salen los más cercanos. En «Ramo especial» lo que eliges sube sin moverse bajo el dedo y llegas al editor de la cotización con esa lista.
- **Anota:** PASS/FAIL de cada uno.

### 11. Teléfono de quien recibe y costo de envío (#260) · 1.5 min
- **Haz:** Pedidos → abre el pedido del paso 5 → abre «Datos del envío». Toca «Llamar» y regresa; toca «Escribir» y regresa.
- **Debes ver:** el teléfono 55 0000 0000 con «Llamar» y «Escribir» debajo, y la línea «Costo de envío · $50.00». «Llamar» abre el marcador sin marcar y «Escribir» abre WhatsApp sin mandar nada. No hay etiquetas vacías ni huecos.
- **Anota:** PASS/FAIL del teléfono, de cada botón y del costo.

### 12. Fechas especiales con Deshacer (P-07) · 2 min
- **Haz:** Ajustes › «Preferencias» → al final, «Fechas especiales» (enciéndela si está apagada) → «Agregar fecha» → Nombre «Prueba MACA», Día «15 de mayo» → «Guardar fecha». Apaga su interruptor y vuelve a encenderlo. Abre la fecha → «Quitar fecha» → toca «Deshacer».
- **Debes ver:** al apagarla, la fecha sigue en la lista. Al quitarla, «Deshacer» aparece en su lugar y al tocarlo la fecha regresa con su día. En esta pantalla y en la de bloqueo del paso 3, la hora y los íconos de la barra de estado se leen oscuros sobre el fondo crema.
- **Anota:** PASS/FAIL de apagar, de Deshacer y de la barra de estado. Si sale una línea diciendo que el teléfono bloquea los avisos de MACA, anótala.

### 13. Resultados de la temporada (Pedidos, #66) · 1.5 min
- **Haz:** Pedidos → «Resultados de …» (el nombre de la temporada). Toca un pedido de la lista y regresa con ‹ Resultados.
- **Debes ver:** «¿Cuánto vendí?» con los pedidos ficticios agrupados; el pedido abre su detalle y ‹ Resultados te regresa. Si dice que la temporada no tiene pedidos, anota SKIP con el texto que salió.
- **Anota:** PASS/FAIL/SKIP.

## Extras si sobra tiempo

- **E1. Hoja de compartir sobre el bloqueo (#255) · 6 min:** abre «Enviar» o «Compartir», deja la hoja del sistema abierta, inicio, espera más de 5 minutos, vuelve y cancela la huella. Anota si la hoja de compartir sigue encima del bloqueo mostrando la vista previa y si deja mandar.
- **E2. Campo de precio y bloqueo (#255) · 6 min:** en Cotizar toca el precio final para que salga el teclado, inicio, espera, vuelve, cancela la huella y escribe. Anota si el teclado sale sobre el bloqueo y si el precio cambió al desbloquear.
- **E3. MACA cerrada con la hoja abierta (P-06) · 2 min:** «Enviar», con la hoja a la vista ve a Ajustes › Aplicaciones › MACA pruebas › Forzar detención. Abre la app. Debes ver «Por responder» con la fecha del toque y «No la mandé» abajo.
- **E4. Instagram o Messenger (revisión #253) · 1 min:** comparte una cotización a una de esas apps sin mandar. Anota si llega el texto o solo la imagen.
- **E5. TalkBack rápido (#254) · 3 min:** las floristas no lo usan en el piloto, pero el #254 lo pide.
  - **Haz:** Ajustes › Accesibilidad › TalkBack → activar. Desliza a la derecha para ir al siguiente control y toca dos veces para activar. Recorre: el detalle del pedido (abrir la entrega y pasar a cobro), una línea con «Quitar» y una cotización enviada.
  - **Debes ver:** cada control dice nombre, papel (botón, campo) y estado. El orden de lectura sigue la pantalla de arriba abajo. Al abrir la entrega o fallar algo, lo anuncia. Tras enviar dice «Quedó por responder.» y lee «No la mandé» después de «Ya aceptó».
  - **Anota:** PASS/FAIL y el control que lea mal o se salte. Apaga TalkBack.

## Lo que no cabe en estos 40 minutos

- Teclado en Android 15 en emulador (no es el S21).
- Lo demás de la guía 10: crear y aprobar cuentas, sin red, modo oscuro y la carga de Excel completa.
- Club Florece en la ficha de la clienta (#330) y fotos de referencia (#329): siguen sin fusionar, así que v0.6.0 no los trae.
- P-06: «Con imagen, otra app» (Gmail o Drive y el portapapeles), «Sin imagen» (solo sale si falla la imagen), «Reinicio» y «Corregir y reenviar» en dos teléfonos.
- Revisión #253: «No la mandé» con un teléfono sin conexión que ya apartó (necesita un segundo teléfono, unos 10 minutos).

## Hoja para anotar

| Paso | Resultado | Qué viste si falló | Captura |
|---|---|---|---|
| 0a Iniciar sesión | | | |
| 0b Cambiar contraseña y Cancelar | | | |
| 1 Clienta nueva con teclado | | | |
| 2a Escribir | | | |
| 2b Llamar | | | |
| 3 Bloqueo con hoja | | | |
| 3 Extra teclado sobre bloqueo | | | |
| 3 Extra miniatura de recientes | | | |
| 4 Quitar y Deshacer | | | |
| 5a Apartar con una mano | | | |
| 5b Venta en tienda con una mano | | | |
| 6a Anotar pago con teclado | | | |
| 6b Atrás: hoja y luego pantalla | | | |
| 7a Excel: cancelar | | | |
| 7b Excel: .xlsx | | | |
| 7c Excel: .csv | | | |
| 8A Enviar por WhatsApp | | | |
| 8B Cerrar hoja y «No la mandé» | | | |
| 8C Comprobante | | | |
| 9 Texto al 200 % | | | |
| 10a Por presupuesto | | | |
| 10b Ramo especial | | | |
| 11 Datos del envío: teléfono, Llamar, Escribir y costo | | | |
| 12 Fechas especiales: apagar, Deshacer y barra de estado | | | |
| 13 Resultados de la temporada | | | |
| E1 a E5 | | | |

Versión de Android: ______ · APK de: ______ · Fecha: ______
