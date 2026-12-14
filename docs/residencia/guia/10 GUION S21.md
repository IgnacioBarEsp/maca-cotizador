# 10 · Guion de pruebas en el Galaxy S21

Issue [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254), 14 de diciembre de 2026. Este guion junta en un solo recorrido lo que en la PC quedó en SKIP: los flujos rediseñados ([10-flujos](../ux/10-flujos.md), pantallas P-01 a P-23 de la [galería](../ux/11-galeria.md)). Los nombres de pantallas y botones salen del código (`product/app/src/ui`). Si un botón no se llama así, anótalo como FAIL de texto.

**Cómo marcar.** Cada fila termina con una casilla: `PASS`, `FAIL` o `SKIP`. Borra las dos que no apliquen.
- **PASS:** pasó lo que dice «Debe verse», sin errores ni textos cortados.
- **FAIL:** algo distinto. Anota qué viste. Cada FAIL abre su propio issue.
- **SKIP:** no se pudo probar (di por qué). SKIP no cuenta como PASS.

## 0. Antes de empezar

- [ ] **APK de QA instalado** en el S21 (la app de QA, no la de MACA real). Si el teléfono tiene un APK con otra firma, antes de desinstalarlo toca «Guardar todo ahora» en Ajustes › Cuenta y espera a que no queden cambios sin enviar ([ACTIVAR_DESPLIEGUE_Y_RELEASES](../../engineering/ACTIVAR_DESPLIEGUE_Y_RELEASES.md), paso de la pre-release). Compara el SHA256 del APK con su archivo `.sha256`.
- [ ] **Datos ficticios.** Catálogo y clientas de QA. Nada de personas reales, ni en nombres, teléfonos ni fotos.
- [ ] **TalkBack apagado** (Ajustes › Accesibilidad). No lo enciendas con `adb`: no es seguro. La parte de TalkBack se prueba a mano en la sección 12, encendido desde Ajustes.
- [ ] **Batería** al 50 % o más, sin ahorro de energía, y WhatsApp instalado con un chat propio de prueba.
- [ ] **Segundo aparato** para las cuentas (otro teléfono o la web) y un correo de prueba que no sea el real.
- [ ] **Red:** Wi-Fi encendido. Tamaño de fuente del sistema en normal (se cambia en la sección 9).
- [ ] **Anota** modelo (Galaxy S21), versión de Android y versión de la app (Ajustes › Ayuda) en la carpeta privada (sección 14).

## 1. Cotizar desde un ramo y enviar (F-01, F-05; P-06)

Cotizar › «Desde un ramo». Clienta ficticia.

| # | Paso | Qué tocar | Debe verse | Resultado |
|---|---|---|---|---|
| 1.1 | Elegir el ramo | Cotizar › «Desde un ramo» › un ramo | «Ajustar la cotización» con la receta, los precios y el precio final | PASS / FAIL / SKIP |
| 1.2 | Elegir clienta | «Para», una clienta; luego «Ver tarjeta» | La tarjeta con el ramo y la clienta | PASS / FAIL / SKIP |
| 1.3 | Enviar con imagen | «Enviar» › WhatsApp › mandar al chat propio › volver | «Por responder» y «desde hoy». Nunca «No se envió». Imagen y texto llegan completos | PASS / FAIL / SKIP |
| 1.4 | Elegir el chat despacio | Igual, pero tarda un minuto en elegir el chat | Lo mismo que 1.3 | PASS / FAIL / SKIP |
| 1.5 | Otra app | «Enviar» › Gmail o Drive | La imagen llega; el portapapeles conserva lo que tenía | PASS / FAIL / SKIP |
| 1.6 | Cerrar la hoja sin elegir app | «Enviar» › cerrar la hoja | «Por responder». «No la mandé» la deja en «Lista para enviar» | PASS / FAIL / SKIP |
| 1.7 | Sin imagen | «Enviar texto» (sale si falla la imagen) › mandar y cerrar la hoja | Mismo resultado que 1.3. El sonido y la vibración llegan al volver, no bajo la hoja | PASS / FAIL / SKIP |
| 1.8 | App cerrada con la hoja abierta | Con la hoja a la vista, y otra vez con WhatsApp al frente: Ajustes del teléfono › Aplicaciones › QA › Forzar detención. Abrir la app | «Por responder» con la fecha del toque y «No la mandé» abajo | PASS / FAIL / SKIP |
| 1.9 | Reinicio | Enviar, cerrar la app y volver | «No la mandé» sigue como fila de texto; desaparece al tocar «Ya aceptó» y salir | PASS / FAIL / SKIP |
| 1.10 | Corregir y reenviar | «No la mandé», cambiar el precio, «Enviar» | Una sola cotización, con fecha y vigencia nuevas en los dos teléfonos | PASS / FAIL / SKIP |
| 1.11 | Aceptar y deshacer | «Ya aceptó»; luego «Deshacer» en su lugar | Vuelve a «Por responder». Al aceptar de nuevo aparece «Apartar el pedido» | PASS / FAIL / SKIP |
| 1.12 | Atrás del sistema | En cada pantalla del recorrido, gesto o botón Atrás | Cierra primero la hoja y luego la pantalla; el borrador se conserva | PASS / FAIL / SKIP |

## 2. Ajustar la receta y el precio (F-02; P-03)

| # | Paso | Qué tocar | Debe verse | Resultado |
|---|---|---|---|---|
| 2.1 | Precios a la vista | Abrir «Ajustar la cotización» | Los tres precios de la regla y el costo, bajo el precio final, sin esconderse | PASS / FAIL / SKIP |
| 2.2 | Quitar y deshacer | «Quitar» en una línea; luego «Deshacer» | La línea sale; «Deshacer» aparece en su mismo lugar y la devuelve | PASS / FAIL / SKIP |
| 2.3 | − y + | Bajar y subir una flor | Se revierten entre sí; el total cambia | PASS / FAIL / SKIP |
| 2.4 | Precio final | Escribir un precio y su motivo, con el teclado abierto | Campo y motivo sobre el teclado, sin doble espacio; «Motivo» bajo los precios | PASS / FAIL / SKIP |
| 2.5 | Precios de temporada | Interruptor «Precios de temporada» | Cambia los precios y se lee bien | PASS / FAIL / SKIP |

## 3. Ramo especial y Por presupuesto (F-03, F-04; P-09)

| # | Paso | Qué tocar | Debe verse | Resultado |
|---|---|---|---|---|
| 3.1 | Ramo especial | Cotizar › «Ramo especial»; buscar una flor y poner cantidad | Lo elegido sube sin moverse bajo el dedo; el pie suma al 100 % | PASS / FAIL / SKIP |
| 3.2 | Seguir | «Seguir» | El editor al 100 %; la tarjeta lleva la lista de flores | PASS / FAIL / SKIP |
| 3.3 | Cambiar la lista | «Cambiar la lista de flores» | La lista se corrige antes de enviar | PASS / FAIL / SKIP |
| 3.4 | Por presupuesto | Cotizar › «Por presupuesto»; escribir un monto | El teclado ya está abierto; debajo salen los ramos que entran | PASS / FAIL / SKIP |
| 3.5 | Ninguno entra | Escribir un monto bajo; elegir uno de los 3 más cercanos | El editor con «te pasas»; baja al quitar flores | PASS / FAIL / SKIP |
| 3.6 | Atrás | ‹ Atrás desde el editor | Conserva el monto y la lista | PASS / FAIL / SKIP |

## 4. Apartar y Venta en tienda (F-06, F-06b; P-02)

Prueba **con una sola mano y con el teclado abierto**.

| # | Paso | Qué tocar | Debe verse | Resultado |
|---|---|---|---|---|
| 4.1 | Apartar | En una cotización aceptada, «Apartar el pedido» | Formulario con la «Fecha de entrega» vacía | PASS / FAIL / SKIP |
| 4.2 | Fecha y anticipo | Escribir la fecha como «8 de diciembre»; poner «Anticipo» y forma de pago | «Confirmar pedido» se activa solo con fecha y datos requeridos; el anticipo se lee junto al total | PASS / FAIL / SKIP |
| 4.3 | Teclado | Con el teclado arriba, llenar el último campo | El campo y el botón quedan sobre el teclado | PASS / FAIL / SKIP |
| 4.4 | Confirmar | «Confirmar pedido» | Se abre el detalle del pedido con un aviso | PASS / FAIL / SKIP |
| 4.5 | Venta en tienda | Pedidos › «Venta en tienda» › un ramo | Total, pago completo, «Forma de pago» y «Ya entregado» | PASS / FAIL / SKIP |
| 4.6 | Registrar | «Registrar venta pagada y entregada» | Venta cerrada, pagada y entregada | PASS / FAIL / SKIP |
| 4.7 | Venta interrumpida | Empezar otra venta, salir de la app y volver | «Continuar la venta anterior» y «Venta nueva», con folio y estado | PASS / FAIL / SKIP |

## 5. Detalle del pedido: cobrar, entregar y cancelar (F-07, F-08, F-09, F-09b; P-01, P-12, P-15)

Pedidos › elegir el día (Hoy, Mañana, Próximos días, Cancelados) › abrir un pedido.

| # | Paso | Qué tocar | Debe verse | Resultado |
|---|---|---|---|---|
| 5.1 | Cabecera | Abrir el detalle | Hora, quién recoge o recibe y estado en tres pasos arriba; la acción siguiente en el pie fijo | PASS / FAIL / SKIP |
| 5.2 | Armar | «Empezar a armar», luego «Marcar listo para recoger» | El estado avanza y el pie cambia | PASS / FAIL / SKIP |
| 5.3 | Anotar pago | «Anotar pago» | Hoja corta con el campo del importe sobre el teclado | PASS / FAIL / SKIP |
| 5.4 | Liquidar | «Liquidar restante» y «Guardar pago» | La hoja se cierra y el saldo nuevo queda en el detalle | PASS / FAIL / SKIP |
| 5.5 | Hoja con teclado ya arriba | Con el teclado abierto, abrir «Anotar pago» | La hoja no queda detrás del teclado | PASS / FAIL / SKIP |
| 5.6 | Anular un pago | «Historial de pagos» › anular › «Confirmar anulación» | El pago sale y el saldo vuelve | PASS / FAIL / SKIP |
| 5.7 | Entregar con saldo | «Marcar entregado» con saldo | La hoja ofrece «Cobrar ahora», «Entregar con saldo pendiente» y «Volver» | PASS / FAIL / SKIP |
| 5.8 | Cobrar y volver | «Cobrar ahora», guardar | Se vuelve a la hoja de entrega con el saldo al día | PASS / FAIL / SKIP |
| 5.9 | Envío | En un pedido con envío: teléfono de quien recibe, «Llamar», «Escribir», costo del envío | «Llamar» abre el marcador y «Escribir» abre WhatsApp, **sin llamar ni enviar** | PASS / FAIL / SKIP |
| 5.10 | Comprobante | Abrir y «Compartir» el comprobante | La hoja de compartir sale; «Ramo» y «Envío» con su monto alineado | PASS / FAIL / SKIP |
| 5.11 | Cancelar | «Cancelar pedido» (última fila), elegir qué pasa con el anticipo, «Confirmar cancelación» | El pedido sale de la agenda y aparece en «Cancelados» | PASS / FAIL / SKIP |
| 5.12 | Bloqueo con hoja abierta | Con una hoja abierta, bloquear el teléfono 5 minutos y desbloquear | No se ve nada sobre la pantalla de bloqueo; al volver, lo escrito sigue | PASS / FAIL / SKIP |

## 6. Clientas (F-10; P-05)

Pestaña Clientes.

| # | Paso | Qué tocar | Debe verse | Resultado |
|---|---|---|---|---|
| 6.1 | Buscar | Escribir un nombre que ya existe | Sale la clienta; no se crea otra | PASS / FAIL / SKIP |
| 6.2 | Clienta nueva | Buscar un nombre nuevo y tocar la fila «+» con lo buscado | Hoja «Clienta nueva» con nombre y teléfono | PASS / FAIL / SKIP |
| 6.3 | Teclado ya arriba | Sin bajar el teclado, escribir el teléfono | La hoja no queda detrás; campo y botón sobre el teclado, sin doble espacio | PASS / FAIL / SKIP |
| 6.4 | Cancelar | «Cancelar» a medias | No queda una ficha a medias | PASS / FAIL / SKIP |
| 6.5 | Guardar | «Guardar clienta» | La ficha existe con lo escrito | PASS / FAIL / SKIP |
| 6.6 | Escribir y llamar | En la ficha: «Escribir» y «Llamar» | WhatsApp y marcador abren **sin enviar ni llamar** | PASS / FAIL / SKIP |

## 7. Catálogo, Excel y selector de archivos (F-11; P-04, P-23; #138)

Antes: copia al teléfono un `.xlsx` **real** (el catálogo de la florista con datos ficticios o una copia sin precios reales) y un `.csv` ficticio.

| # | Paso | Qué tocar | Debe verse | Resultado |
|---|---|---|---|---|
| 7.1 | Abrir el selector | Catálogo › menú › «Cargar desde Excel» | Se abre el selector de archivos del teléfono | PASS / FAIL / SKIP |
| 7.2 | **Cancelar el selector** (#138) | Tocar atrás o «Cancelar» en el selector | Vuelve a «Cargar desde Excel» **sin error**, sin pantalla roja, con «Elegir archivo CSV» y «Pegar celdas». Tocar «Cargar desde Excel» otra vez vuelve a abrir el selector | PASS / FAIL / SKIP |
| 7.3 | Elegir el `.xlsx` real | Elegir el archivo desde Descargas o Documentos | Una sola pantalla con el plan: cuántas flores, insumos y ramos entran y las filas por corregir | PASS / FAIL / SKIP |
| 7.4 | Columnas leídas (P-23) | Leer el resumen de columnas | Dice qué columnas usó y cuáles no, en dos grupos cortos | PASS / FAIL / SKIP |
| 7.5 | Cargar | Botón del pie «Cargar …» | Lo cargado sale marcado «Nuevo» en el catálogo | PASS / FAIL / SKIP |
| 7.6 | Deshacer la carga | «Deshacer la carga» | Lo cargado sale del catálogo | PASS / FAIL / SKIP |
| 7.7 | CSV ficticio | Repetir con el `.csv` | Mismo resultado | PASS / FAIL / SKIP |
| 7.8 | Archivo malo | Elegir una foto o un PDF | «Corrige el archivo en Excel», sin cierre de la app | PASS / FAIL / SKIP |
| 7.9 | Salir sin cargar | ‹ Catálogo con el plan abierto | Pregunta «¿Salir sin cargar la lista?» | PASS / FAIL / SKIP |
| 7.10 | Cotizar desde el ramo | Ficha del ramo › «Cotizar este ramo ›» | Abre el editor (con cambios dice «Guardar y cotizar ›») | PASS / FAIL / SKIP |

## 8. Precios, fechas especiales y turnos (F-12, F-14, F-18; P-07, P-11)

| # | Paso | Qué tocar | Debe verse | Resultado |
|---|---|---|---|---|
| 8.1 | Precios | Ajustes › «Precios y descuentos»; quitar un precio | «Deshacer» en el lugar del precio | PASS / FAIL / SKIP |
| 8.2 | Calcular porcentaje | «Calcular porcentaje», aplicar, «Guardar precios» | Precios guardados | PASS / FAIL / SKIP |
| 8.3 | Descartar | «Descartar cambios» | «Deshacer» en su lugar hasta salir | PASS / FAIL / SKIP |
| 8.4 | Fechas especiales | Ajustes › Preferencias › al final «Fechas especiales»; quitar una fecha | «Deshacer» en su lugar | PASS / FAIL / SKIP |
| 8.5 | Turnos | Ajustes › Reglas › «Días y horas de envío» | La semana primero; cada día nombra sus turnos o dice «Sin envío» | PASS / FAIL / SKIP |
| 8.6 | Zonas | Ajustes › Reglas › «Zonas de envío» | Se lee y se edita sin cortar | PASS / FAIL / SKIP |
| 8.7 | Avisos de pedidos | Ajustes › Preferencias › «Avisos de pedidos» | Pide el permiso de notificaciones; con permiso negado dice por qué no | PASS / FAIL / SKIP |

## 9. Texto grande, modo oscuro, sin red y red de vuelta

### Texto grande

Ajustes del teléfono › Pantalla › Tamaño de fuente y de pantalla: fuente al **máximo** (200 % en las pruebas). Reinicia la app.

| # | Pantalla | Debe verse | Resultado |
|---|---|---|---|
| 9.1 | Cotizar y «Ajustar la cotización» | Los tres precios, «Quitar» y el botón principal se leen y no se salen | PASS / FAIL / SKIP |
| 9.2 | «Lista para enviar» | «Enviar» a la vista | PASS / FAIL / SKIP |
| 9.3 | Detalle del pedido y hoja «Anotar pago» | Nada se corta; el botón principal queda a la vista | PASS / FAIL / SKIP |
| 9.4 | «Clienta nueva» | Campo y «Guardar clienta» sobre el teclado | PASS / FAIL / SKIP |
| 9.5 | Cargar desde Excel | El plan y el botón del pie se leen | PASS / FAIL / SKIP |
| 9.6 | Cuenta y Personas | Los botones largos («Crear cuenta y pedir acceso») pasan a dos líneas, sin cortarse | PASS / FAIL / SKIP |
| 9.7 | Barra de pestañas | Las cinco pestañas se leen | PASS / FAIL / SKIP |

Al terminar, regresa la fuente a normal.

### Modo oscuro

En el código de la app **no hay modo oscuro** (Preferencias tiene «Vibración», «Sonidos», «Avisos de pedidos» y «Reducir movimiento»). Prueba solo que activar el modo oscuro del teléfono no deja texto ilegible.

| # | Paso | Debe verse | Resultado |
|---|---|---|---|
| 9.8 | Activar el modo oscuro del sistema y abrir Cotizar, Pedidos y Ajustes | La app sigue clara y legible; la barra de estado se lee | PASS / FAIL / SKIP |
| 9.9 | «Reducir movimiento» activado | Menos animaciones en toda la app | PASS / FAIL / SKIP |

### Sin red y al volver la red

| # | Paso | Qué hacer | Debe verse | Resultado |
|---|---|---|---|---|
| 9.10 | Modo avión | Activar modo avión; abrir la app | Cotizar, Pedidos y Catálogo siguen funcionando | PASS / FAIL / SKIP |
| 9.11 | Trabajo sin red | Crear una cotización, anotar un pago y una clienta | Se guardan en el teléfono; Cuenta cuenta lo pendiente | PASS / FAIL / SKIP |
| 9.12 | Enviar sin red | «Enviar» una cotización | La hoja de compartir sale; WhatsApp se abre | PASS / FAIL / SKIP |
| 9.13 | Cargar desde Excel sin red | Cargar un archivo | Funciona sin red | PASS / FAIL / SKIP |
| 9.14 | Volver la red | Apagar modo avión y esperar un minuto; en Cuenta tocar «Guardar todo ahora» | Lo pendiente llega a la cuenta; en el otro aparato se ve lo mismo | PASS / FAIL / SKIP |
| 9.15 | Sin errores | Revisar Pedidos y Cuenta | Sin avisos nuevos en «Pagos por revisar» ni en lo perdido al restaurar | PASS / FAIL / SKIP |

## 10. Cuentas y accesos (F-13b, F-16; P-13, P-21, P-22)

Ajustes › Cuenta. Necesitas una cuenta de administradora ya aprobada en el otro aparato (teléfono o web).

| # | Paso | Qué hacer | Debe verse | Resultado |
|---|---|---|---|---|
| 10.1 | Crear cuenta | Sin cuenta, elegir «Crear cuenta»; llenar «Tu nombre», «Correo», «Contraseña» y «Repite la contraseña» (al menos 6 letras o números); «Crear cuenta y pedir acceso» | Dice que una administradora aprueba la cuenta y elige qué puede cambiar. La app no entra sola | PASS / FAIL / SKIP |
| 10.2 | Pedir acceso, espera | Seguir en la app | No ve datos de la cuenta; el aviso sigue en espera | PASS / FAIL / SKIP |
| 10.3 | Admin aprueba | En el otro aparato, con la administradora: Cuenta › «Personas» | Dice «1 persona espera tu aprobación» y la fila nueva | PASS / FAIL / SKIP |
| 10.4 | Aprobar | «Aprobar a …» y, si se quiere, «Cambiar permisos» › «Guardar permisos» | Queda aprobada como colaboradora con los permisos elegidos | PASS / FAIL / SKIP |
| 10.5 | Entra la nueva | En el S21, tocar «Iniciar sesión» o «Entrar con mi cuenta» | Entra y lee su rol: «Colaboradora: cotiza y registra clientas…» | PASS / FAIL / SKIP |
| 10.6 | Rechazar | Con otra solicitud, «Rechazar» | Pregunta «¿Rechazar a …?» y borra la solicitud | PASS / FAIL / SKIP |
| 10.7 | Cambiar de cuenta | «Cambiar de cuenta» con trabajo sin enviar | Aviso con las opciones; «Conservar» el trabajo primero | PASS / FAIL / SKIP |
| 10.8 | **Quitar acceso, «Conservar»** | La admin toca «Quitar acceso» a la colaboradora; en la pregunta toca «Conservar» | No se quita nada. La persona sigue en la lista | PASS / FAIL / SKIP |
| 10.9 | Quitar acceso de verdad | Otra vez «Quitar acceso» y confirmar | La persona sale de «Personas»; su teléfono borra lo suyo al conectarse. Lo que ya guardó en la cuenta se queda | PASS / FAIL / SKIP |
| 10.10 | Cerrar sesión | «Cerrar sesión» | Pregunta antes de salir; si hay pendientes, avisa | PASS / FAIL / SKIP |
| 10.11 | Borrar la cuenta | Solo con la cuenta de prueba: «Borrar mi cuenta…», contraseña, «Borrar mi cuenta» | Pregunta con «Conservar» primero. No lo confirmes con una cuenta que quieras conservar | PASS / FAIL / SKIP |

## 11. Hoja, teclado y bloqueo en todo el recorrido

| # | Paso | Debe verse | Resultado |
|---|---|---|---|
| 11.1 | Teclado en «Clienta nueva» y «Anotar pago» | Campo y botón sobre el teclado, sin doble espacio (Android 15 o posterior) | PASS / FAIL / SKIP |
| 11.2 | Atrás del sistema en cualquier hoja | Cierra primero la hoja y luego la pantalla | PASS / FAIL / SKIP |
| 11.3 | Rotar el teléfono | La app sigue vertical o se lee sin cortes | PASS / FAIL / SKIP |

Si el teclado tapa una hoja, la alternativa es `react-native-keyboard-controller` (pide compilación nativa nueva y su propio cambio, según #254).

## 12. TalkBack

Enciende TalkBack desde Ajustes › Accesibilidad. No uses `adb` para eso.

| # | Dónde | Debe decir | Resultado |
|---|---|---|---|
| 12.1 | Cada botón de Cotizar, Pedidos, Clientes, Catálogo y Ajustes | Nombre, papel y estado; orden de lectura de arriba abajo | PASS / FAIL / SKIP |
| 12.2 | Tras enviar y volver | Anuncia «Quedó por responder.» y lee «No la mandé» después de «Ya aceptó» | PASS / FAIL / SKIP |
| 12.3 | Detalle del pedido | Abre la entrega, el cambio a cobro y el regreso con el borrador, y anuncia requisitos y fallos | PASS / FAIL / SKIP |
| 12.4 | Precios | «Quitar» y «Deshacer» se anuncian; los tres precios se leen con su valor | PASS / FAIL / SKIP |
| 12.5 | Hoja «Clienta nueva» | El foco entra en la hoja y no sale a lo de abajo | PASS / FAIL / SKIP |
| 12.6 | Cuenta y Personas | Los avisos («1 persona espera tu aprobación») se leen | PASS / FAIL / SKIP |

Apaga TalkBack al terminar.

## 13. Al terminar

1. En Cuenta, «Guardar todo ahora». Espera a que no quede nada sin enviar.
2. Revisa que ninguna cuenta de prueba tenga datos reales.
3. Desinstala el APK de QA ([rollback del issue](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254)). No toca el producto.
4. Regresa la fuente y el brillo del teléfono a como estaban.

## 14. Capturas y dónde anotarlas

**Qué capturar (con datos ficticios, nunca reales):**
- el FAIL, siempre, con la pantalla completa;
- 7.2 después de cancelar el selector;
- 7.3 y 7.4, el plan de carga y las columnas leídas;
- 5.1, el detalle del pedido;
- 9.1 a 9.5 con la fuente al máximo;
- 10.3 y 10.8, «Personas» y la pregunta con «Conservar»;
- una por pantalla de las secciones 1 a 6, solo si pasó algo raro.

**Dónde anotarlas.** Las capturas y estas casillas van **solo en la carpeta privada ignorada** `docs/residencia/private/` (no la abras ni la subas; el guion solo la nombra). Crea ahí una subcarpeta con la fecha de la prueba, guarda las capturas y una copia de este guion con las casillas marcadas. Nada de esto se versiona: `npm run residency:state:check` falla si un archivo privado queda rastreado.

**Qué pasa después.** El agente lee tus casillas y escribe un resumen **sin datos de clientas** (cuántos PASS, FAIL y SKIP, y qué falló) en `docs/residencia/evidence/`. Cada FAIL abre su propio issue; los SKIP quedan listados con su motivo. SKIP no cuenta como PASS.
