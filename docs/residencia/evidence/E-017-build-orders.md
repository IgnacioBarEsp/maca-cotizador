# E-017 — Pedidos (#123)

## Alcance comprobado

- PASS · `origin/main` integrado en `734c946` con #125 y #128. `npm run project-os:sync:check` informó `IN_SYNC`.
- PASS · `npm run sdd:ready:propose -- --issue 123` obtuvo 13 PASS y 0 FAIL. El issue pertenece al proyecto Residencia MACA 2026.
- PASS · Código compartido, 93 pruebas. Worker, 108 pruebas, incluidas 12 semillas de convergencia. App, 237 pruebas en Vitest y 3 del script de exportación. `tsc` pasó en los tres paquetes. `npm run openspec:validate` obtuvo 17 válidos y 0 inválidos. `npm run project-os:check` y la comprobación de deuda pasaron. El registro del producto permanece en 1/5.
- PASS · El Worker usa las tablas existentes. La conversión de mostrador con anticipo, cotización y folio conserva una sola intención local y un lote de hasta 12 sentencias en D1. El ensayo con fallo inyectado deja cero filas nuevas de cotización, pedido, pago, folio, índice, log e idempotencia. Reenviar el mismo ID devuelve el resultado canónico. La reserva de la cotización permanece tras la baja.
- PASS · Las pruebas locales cubren reapertura y reintento, pago y baja en ambos órdenes, reversa única, saldo y sobrepago, folio canónico, revisión manual de pagos rechazados, autoría, fechas locales y proyección pública. Los avisos de prueba usan conteos y el ordinal del turno y se retiran al revocar permisos o salir.
- WARN · Las cuatro instalaciones con `npm ci` terminaron. npm reportó alertas de dependencias del lockfile en raíz, Worker y app, y scripts de instalación sin aprobar en el Worker. Se mantuvieron las versiones fijadas.
- PASS · `npm ls --prefix product/app expo-notifications` mostró la versión exacta `57.0.21` (MIT), compatible con Expo 57.
- PASS · Wrangler 4.145.0 empaquetó el Worker y los activos de la app en modo `--dry-run`. El paquete del Worker pesó 109.85 KiB, con 28.60 KiB en gzip. Se registró el assessment local de #123 sin cambios de deuda.

### Límites de confianza

El teléfono escribe con la identidad autenticada. El Worker coteja la receta y el precio congelados, aplica los cambios con revisión e impide convertir dos veces la cotización. En una baja que gana al pago, D1 deshace el lote y la app conserva la captura para revisión humana. La tarjeta y el texto reciben una proyección pública explícita. El aviso del teléfono recibe únicamente el conteo y el ordinal del turno. Se mantienen pendientes el recorrido entre cuentas de QA y la confirmación de retención con MACA.

## Edge a 360 × 800

Edge 158.0.4370.45 ejecutó la exportación local. Se importó un catálogo ficticio, se confirmó una venta en tienda sin anticipo con motivo y se descartó un primer diálogo de aceptación. Al confirmar el segundo intento se convirtió una cotización con envío y anticipo. Se agregó un abono, se abrió el historial de pagos, se descargó el PNG, se avanzó a «Entregado», se abrió la corrección de estado, se canceló otra venta y se buscó la cotización aceptada por nombre sin tilde. La ficha de la clienta muestra el pedido y su saldo.

La [auditoría DOM](E-017/auditoria-dom.json) guardó 172 observaciones de controles en 21 vistas. La altura y el ancho mínimos fueron 48 px. Hubo cero errores de consola. Se excluyeron los dibujos y los elementos ocultos del árbol de accesibilidad.

El mismo recorrido de 21 vistas pasó con la preferencia de [movimiento reducido](E-017/auditoria-movimiento-reducido.json). El gate documental comprobó las seis guías y las tres carpetas privadas. El barrido de enlaces contó 299 referencias locales válidas. El diff tuvo cero coincidencias de llaves privadas, tokens y claves literales en los patrones escaneados.

El comprobante visible y el [PNG que generó Edge](E-017/09b-comprobante-generado.png) muestran el mismo folio, estado, entrega, total, pagado y saldo. La prueba del navegador ingresó centinelas ficticios en domicilio, referencias, destinataria, teléfono y tarjeta. Ninguno aparece en la vista previa ni en la imagen inspeccionada. La prueba automatizada de la proyección cubre además receta, motivos, notas, costos e imagen sin consentimiento.

### Repetición con v0.3.1 · 29 de noviembre de 2026

Edge 158.0.4370.45 recorrió la exportación web local a 360 × 800 en una sesión de práctica con catálogo y clienta ficticios. Se capturaron las **21 vistas** de E-017 de nuevo. La [auditoría DOM ampliada](E-017/edge-v031/auditoria-dom.json) registró 166 observaciones de controles, un mínimo de 48 × 48 px y cero errores de consola. Las filas y su sufijo quedaron dentro de su contenedor. La auditoría excluyó las pestañas ocultas bajo una hoja.

| Comprobación | Resultado |
|---|---|
| Anillo de pagos | PASS · «Saldo por cobrar» al 50 % y «Liquidado» al 100 %. Ninguna palabra se partió ni salió del panel. [Saldo pendiente](E-017/edge-v031/08-pago.png) · [Liquidado](E-017/edge-v031/08b-anillo-actualizado.png). |
| Anticipo y agenda | PASS · «Anotar anticipo» fue la acción principal. Se vio la pista `0.00` en el asistente y en pagos, «Usar anticipo de $225.00» llenó el importe y el importe largo conservó `MXN` a la vista. La agenda mostró turno, modalidad, colonia ficticia y saldo sin la calle. [Anticipo](E-017/edge-v031/04-anticipo.png) · [Importe largo](E-017/edge-v031/foco-importe-recibido.png) · [Envío en agenda](E-017/edge-v031/10g-agenda-envio.png). |
| Comprobante | PASS en Edge · Un solo «Compartir» entregó al receptor de prueba de Web Share un PNG real y el texto público en la misma llamada. Los centinelas de privacidad quedaron fuera del texto, la vista previa y el PNG inspeccionado. [Vista previa](E-017/edge-v031/09-comprobante.png) · [PNG generado](E-017/edge-v031/09b-comprobante-generado.png). |
| Foco y textos largos | FAIL inicial · Se detectó el contorno negro de Edge en 8 observaciones de foco. Al terminar de escribir, el inicio de 4 textos largos quedó parcialmente oculto dentro de su campo desplazable. El valor completo se conservó. [Auditoría inicial](E-017/edge-v031/auditoria-dom.json). |

### Verificación de cierre en Edge

PASS · Edge 158.0.4370.45 repitió las 21 vistas a 360 × 800, con 166 observaciones de controles, mínimo de 48 × 48 px, sin incidencias de auditoría ni errores de consola. El foco de los campos del kit conserva el borde dorado con contraste superior a 3:1. Las seis pruebas de textos largos confirmaron que Tab conserva el valor y devuelve la vista al inicio. Los campos de texto libre crecen hasta cuatro líneas y se pueden desplazar si el contenido supera ese límite. [Auditoría de cierre](E-017/edge-v031/auditoria-dom-cierre.json) · [Foco](E-017/edge-v031/foco-por-que-confirmas-sin-anticipo.png) · [Nombre al salir](E-017/edge-v031/lectura-nombre-de-quien-recibe.png) · [Nota al salir](E-017/edge-v031/lectura-nota-del-pago.png).

PASS · En siete vistas, el árbol de accesibilidad de Chromium expuso los nombres y roles esperados en 14 controles. El foco dorado midió de 5.73:1 a 6.35:1 según el fondo. La comprobación completa de TalkBack en Galaxy S21 sigue pendiente de piloto. [Árbol y teclado de Edge](E-017/edge-v031/auditoria-accesibilidad-cierre.json).

El recorrido incluye la [cotización](E-017/edge-v031/06-cotizacion.png) y su [tarjeta para la clienta](E-017/edge-v031/06b-tarjeta-cliente.png).

## Android arm64 local

- PASS · Expo prebuild y el ensamblado Gradle de `5e09f3b` produjeron `MACA-Pedidos-123-arm64.apk` (42,505,542 bytes). Se utilizó el SDK de QA ya instalado y la firma de desarrollo local. Se conservó fuera del repositorio.
- PASS · `check-16kb-alignment.mjs` verificó las 21 bibliotecas nativas. `zipalign -c -P 16 4` confirmó su empaquetado y `apksigner verify` comprobó la firma.
- SHA-256 · `DA9506FACC54651DA864EA7A997B43E8000909D479F466CA3303B809731CDADC`.
- WARN · Gradle informó APIs obsoletas de Expo y Gradle. El ensamblado y las comprobaciones del APK terminaron correctamente.

## Comparación con la tarjeta del cliente y la landing

La tarjeta «Lista para enviar» es de la misma sesión ficticia de Edge. La columna de la landing usa las capturas móviles de 390 × 844 de «Cómo pedir», en `capturas/como-pedir-codex/390x844/` de `maca-landing-prototipo`. La comparación revisa el papel, la serif, el panel crema-dorado y cómo el trazo comunica calendario, avance, pago y entrega. [Contrato visual](../ux/07-contrato-visual.md#filosofía-nada-genérico-todo-único).

| Vista de Pedidos | Edge a 360 × 800 | Tarjeta del cliente | Paso de la landing |
|---|---|---|---|
| Estado vacío de Pedidos | ![Estado vacío de Pedidos](E-017/edge-v031/01-pedidos.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 02532-s2](E-017/landing-02532-s2.png) |
| Asistente · fecha y turno | ![Asistente · fecha y turno](E-017/edge-v031/02-entrega.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 02532-s2](E-017/landing-02532-s2.png) |
| Asistente · destinatario | ![Asistente · destinatario](E-017/edge-v031/03-destinatario.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 02110-s2](E-017/landing-02110-s2.png) |
| Asistente · anticipo | ![Asistente · anticipo](E-017/edge-v031/04-anticipo.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03376-s2](E-017/landing-03376-s2.png) |
| Confirmar sin anticipo | ![Confirmar sin anticipo](E-017/edge-v031/05b-confirmar-sin-anticipo.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, anticipo](E-017/landing-03376-s2.png) |
| Mostrador · folio y seguimiento | ![Mostrador · folio y seguimiento](E-017/edge-v031/05-mostrador.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Puente desde una cotización aceptada | ![Puente desde una cotización aceptada](E-017/edge-v031/07-puente.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Pagos · anillo antes de abonar | ![Pagos · anillo antes de abonar](E-017/edge-v031/08-pago.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03376-s2](E-017/landing-03376-s2.png) |
| Pagos · anillo después de abonar | ![Pagos · anillo después de abonar](E-017/edge-v031/08b-anillo-actualizado.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03376-s2](E-017/landing-03376-s2.png) |
| Historial de pagos | ![Historial de pagos](E-017/edge-v031/08c-historial-pagos.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, anticipo](E-017/landing-03376-s2.png) |
| Comprobante · vista previa | ![Comprobante · vista previa](E-017/edge-v031/09-comprobante.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Agenda · Mañana y turno | ![Agenda · Mañana y turno](E-017/edge-v031/10-agenda.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 05486-s3](E-017/landing-05486-s3.png) |
| Hoja de entrega | ![Hoja de entrega](E-017/edge-v031/10b-hoja-entrega.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Entregado · moño | ![Entregado · moño](E-017/edge-v031/10c-liston-entregado.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Volver a un estado anterior | ![Volver a un estado anterior](E-017/edge-v031/10f-corregir-estado.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, entrega](E-017/landing-03798-s2.png) |
| Hoja de cancelación | ![Hoja de cancelación](E-017/edge-v031/10d-hoja-cancelar.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Cancelado · corte del listón | ![Cancelado · corte del listón](E-017/edge-v031/10e-liston-cancelado.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Tus cotizaciones · filtro por estado | ![Tus cotizaciones · filtro por estado](E-017/edge-v031/11-historial.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03376-s2](E-017/landing-03376-s2.png) |
| Ficha de la clienta | ![Ficha de la clienta](E-017/edge-v031/12-ficha.png) | ![Tarjeta ficticia Lista para enviar](E-017/edge-v031/06b-tarjeta-cliente.png) | ![Cómo pedir, idea](E-017/landing-02110-s2.png) |

## Galaxy S21 · Release v0.3.0

Prueba del 29 de noviembre de 2026 en QA. El Worker existente se mantuvo en servicio. El recorrido usó «Ramo de prueba ficticio», dos insumos ficticios y «Cliente ficticio S21». Las capturas del S21 se obtuvieron por ADB a 1080 × 2400 px y se redujeron a 720 × 1600 px. Se inspeccionaron antes de agregarlas al repositorio.

| Comprobación | Resultado |
|---|---|
| APK preview arm64 | PASS · GitHub Actions publicó la [pre-release v0.3.0](https://github.com/IgnacioBarEsp/maca-cotizador/releases/tag/v0.3.0). El SHA-256 coincide con el del adjunto publicado: `321EFCDD87D4007AEBF55BA5675DB6B4A8A51ED93F19FF68E62A8943307D44A3`. `apksigner` verificó el mismo certificado que el APK v0.2.0 instalado. `check-16kb-alignment.mjs` verificó las 21 bibliotecas y `zipalign -c -P 16 4` pasó. [Ejecución 46285159116](https://github.com/IgnacioBarEsp/maca-cotizador/actions/runs/46285159116). |
| Instalación física | PASS · `adb install -r` instaló v0.3.0 sobre v0.2.0 al reconectar el S21. «Este teléfono y tu cuenta» conservó la sesión vinculada y mostró `Versión 0.3.0 · android`. La barra mostró Cotizar, Pedidos, Catálogo y Más. |
| Conversión de cotización | PASS · Se marcó como enviada y aceptada, y se guardó `D39-0001` desde Entrega, Destinatario y Anticipo. El detalle mostró el folio y «El camino del ramo». |
| Venta y entrega | PASS · El mostrador guardó `D39-0002` con $20.00 en efectivo de un total de $104.00. Se avanzó a En preparación, Listo para recoger y Entregado. El listón terminó en un moño. El segundo pago de $84.00 dejó el anillo en 100 % y el saldo en $0.00. |
| Comprobante | PASS · La vista previa mostró folio, estado, recolección, total y liquidación. Omitió nombre del receptor, texto de tarjeta y receta ficticia. Se abrió el selector nativo al tocar «Compartir imagen» y se cerró sin elegir destino ni enviar. |
| Historial y cancelación | PASS · «Tus cotizaciones» abrió desde Cotizar. El filtro Aceptadas y el nombre ficticio mostraron la cotización con «Ver pedido D39-0001». Ese pedido se canceló y su historial mostró «Cancelacion de prueba S21». |
| Agenda y movimiento reducido | PASS · Se filtraron Hoy por `D39-0001` y Mañana por `D39-0002`. Con `animator_duration_scale=0` se repitió la navegación y se abrió el detalle desde ambos días. Se restauró el valor `1`. |
| Medición de cuadros | PASS · `dumpsys gfxinfo com.residencia.maca` después de reiniciar el contador y recorrer agenda y detalle con movimiento reducido: 227 cuadros, 26 lentos (11.45 %), 7 con demora en el hilo de interfaz y 17 con demora emitiendo comandos de dibujo. P50 7 ms, P90 18 ms, P95 22 ms y P99 42 ms. |
| QA en Edge | SKIP · La web de QA abrió en Edge. El perfil abrió «Bienvenida a MACA» y requiere configurar su clave local y vincular la cuenta de QA. La comparación visual usa la exportación local de Edge con catálogo ficticio. |
| Contrato visual y vocabulario | PASS · `designContract.test.ts` y `vocabulary.test.ts`, 86 pruebas. La suite completa de la app pasó 237 pruebas de Vitest y 3 del script de exportación. |

En el S21 se recortó el inicio de «Destinatario ficticio S21» en el campo enfocado. Con el anillo en 100 %, «Liquidado» saltó de línea antes de la última letra.

| Vista | Galaxy S21 | Edge a 360 × 800 |
|---|---|---|
| Entrega | ![Asistente de entrega en S21](E-017/s21-02-entrega.png) | ![Asistente de entrega en Edge](E-017/02-entrega.png) |
| Destinatario | ![Destinatario ficticio en S21](E-017/s21-03-destinatario.png) | ![Destinataria ficticia en Edge](E-017/03-destinatario.png) |
| Anticipo | ![Anticipo en S21](E-017/s21-04-anticipo.png) | ![Anticipo en Edge](E-017/04-anticipo.png) |
| Folio y listón | ![Detalle de un pedido confirmado en S21](E-017/s21-05-folio-y-liston.png) | ![Detalle de mostrador en Edge](E-017/05-mostrador.png) |
| Anillo con anticipo | ![Anillo del pedido propio con anticipo en S21](E-017/s21-08-pagos.png) | ![Anillo con anticipo en Edge](E-017/08-pago.png) |
| Anillo liquidado | ![Anillo de mostrador tras el segundo abono en S21](E-017/s21-08b-saldo.png) | ![Anillo tras un abono en Edge](E-017/08b-anillo-actualizado.png) |
| Comprobante | ![Vista previa del comprobante en S21](E-017/s21-09-comprobante.png) | ![Vista previa del comprobante en Edge](E-017/09-comprobante.png) |
| Agenda Hoy | ![Agenda Hoy filtrada por el propio folio ficticio en S21](E-017/s21-10a-hoy.png) | ![Agenda Hoy vacía en Edge](E-017/01-pedidos.png) |
| Agenda Mañana | ![Agenda Mañana filtrada por el folio de mostrador en S21](E-017/s21-10-manana.png) | ![Agenda Mañana con turno en Edge](E-017/10-agenda.png) |
| Entregado | ![Listón anudado del pedido de mostrador en S21](E-017/s21-10c-entregado.png) | ![Listón anudado de un pedido en Edge](E-017/10c-liston-entregado.png) |
| Hoja de cancelación | ![Nota del acuerdo de cancelación en S21](E-017/s21-10d-cancelacion.png) | ![Hoja de cancelación en Edge](E-017/10d-hoja-cancelar.png) |
| Cancelado | ![Listón cortado del pedido ficticio en S21](E-017/s21-10e-cancelado.png) | ![Listón cortado en Edge](E-017/10e-liston-cancelado.png) |
| Historial de Cotizar | ![Cotizaciones aceptadas con el cliente ficticio en S21](E-017/s21-11-historial.png) | ![Historial filtrado en Edge](E-017/11-historial.png) |
| Movimiento reducido | ![Detalle del pedido de mostrador con escala 0 en el S21](E-017/s21-16-movimiento-reducido.png) | [Auditoría de movimiento reducido en Edge](E-017/auditoria-movimiento-reducido.json) |

## Galaxy S21 · Release v0.3.1

Prueba del 29 de noviembre de 2026 en el Galaxy S21. El ensayo retomó la [Release v0.3.1](https://github.com/IgnacioBarEsp/maca-cotizador/releases/tag/v0.3.1) después de que Claude verificara el SHA-256 e instalara el APK. ADB detectó el teléfono y «Este teléfono y tu cuenta» mostró «Versión 0.3.1 · android» con la sesión vinculada. La prueba usó un ramo, un cliente y destinatarios ficticios.

El adjunto de la Release coincidió con el SHA-256 publicado `045FD30875AE1399F04A0F99506DFBEBAE3465823FA2D11550A4F8E93A2FB765`. Pasaron `apksigner verify`, las 21 bibliotecas ELF y `zipalign -c -P 16 4`. `npm ls` confirmó `expo-notifications@57.0.21` (MIT), fijado para programar y retirar avisos locales nativos.

| Comprobación | Resultado |
|---|---|
| Anillo y anticipo | PASS · «Saldo por cobrar» al 50 % y «Liquidado» al 100 % se ven completos. El asistente muestra `0.00` y «Usar anticipo de $52.00». Un pedido sin anticipo muestra «Anotar anticipo» como acción principal. [Saldo](E-017/s21-v031/s21-08-anillo-saldo.png) · [Liquidado](E-017/s21-v031/s21-08b-anillo-liquidado.png) · [Asistente](E-017/s21-v031/s21-04-anticipo-y-pista.png) · [Acción principal](E-017/s21-v031/s21-08c-accion-principal-anticipo.png). |
| Agenda y segunda entrega | PASS · La tarjeta mostró modalidad «Envío», colonia ficticia y saldo de $72.00. Tras corregir «Entregado» a «En camino» y volver a entregar, el historial del mismo folio ficticio `D39-0005` conservó ambos registros con destinatarias y relaciones distintas. [Agenda](E-017/s21-v031/s21-10-agenda-envio.png) · [Dos entregas](E-017/s21-v031/s21-10b-dos-entregas.png). |
| Compartir | PASS · El botón único abrió la hoja de Android. En el compositor de WhatsApp se vieron la imagen del comprobante y su pie de foto para `D39-0005`. Se canceló con Atrás antes de elegir un chat o enviar. La captura del compositor excluye los controles ajenos al contenido de prueba. [Comprobante](E-017/s21-v031/s21-09-comprobante.png) · [Imagen y pie en WhatsApp](E-017/s21-v031/s21-whatsapp-compositor.png). |
| Sin conexión y QA web | PASS · El S21 creó `D39-0006` desde una cotización aceptada y `D39-0007` desde mostrador en modo avión. Ambos mostraron «Por guardar en tu cuenta». Al volver la red, a los 10.5 s se comprobó que el mostrador ya había salido de la cola. Los dos folios canónicos coincidieron en el S21 y la web de QA autenticada. [Cotización sin red](E-017/s21-v031/s21-14-cotizacion-sin-red.png) · [Mostrador sin red](E-017/s21-v031/s21-14b-mostrador-sin-red.png) · [Cotización sincronizada](E-017/s21-v031/s21-15-cotizacion-sincronizada.png) · [Mostrador sincronizado](E-017/s21-v031/s21-15b-mostrador-sincronizado.png). |
| Avisos | PASS de programación · Se activaron los avisos con permiso concedido y Android registró una alarma de Expo para el 30 de noviembre a las 12:00, hora del centro de México. SKIP de entrega en pantalla bloqueada · La alarma vencía después de la prueba. Se desactivaron los avisos al terminar. |
| Rendimiento | PASS de medición · Se reinició `gfxinfo` y se hicieron cuatro desplazamientos por vista. Agenda, 111 fotogramas, 1 con tirón (0.90 %) y p95 de 10 ms. Detalle, 110 fotogramas, 1 con tirón (0.91 %) y p95 de 9 ms. [Salida de gfxinfo](E-017/s21-v031/gfxinfo.txt). |
| Restauración | PASS · ADB confirmó `stay_on_while_plugged_in=0`, `animator_duration_scale=1` y modo avión apagado. |

## Compatibilidad y restauración en QA

- PASS · Consulta D1 de solo lectura del 29 de noviembre. QA tenía 4 pedidos y 6 pagos activos. De ellos, 0 pedidos con estado antiguo, 0 con `folioReview` numérico y 0 pagos con formato anterior. La consulta devolvió conteos agregados.
- PASS · Las pruebas de compatibilidad cubren cotizaciones de la app v0.2.1 con el Worker nuevo, pausa de escrituras de Pedidos con el Worker anterior y anticipo conservado para revisión ante `applied` o `duplicate` sin su registro canónico.
- El ensayo manual del 29 de noviembre publicó Pedidos a las 10:37:11, restauró la versión anterior a las 10:37:36 y volvió a publicar a las 10:38:17, hora del centro de México según el historial de Wrangler. Las sondas públicas comprobaron disponibilidad. La comparación de invariantes de Pedidos antes y después de la restauración sigue pendiente. Las sondas autenticadas se registraron como `debt-a8e9fbcb0db3`.

### Pruebas adversariales de integridad

- PASS · Dos solicitudes ya planificadas compitieron en D1 por la misma cotización y por la misma reversa. En cada carrera se conservó una sola operación. El caso de envío con dos autoras conserva ambas entregas, rechaza una corrección sin motivo y rechaza editar a la receptora anterior.
- PASS · Una segunda cuenta borró la cotización antes de la sincronización. Con y sin anticipo, el reinicio conserva la captura para revisión y el pedido rechazado queda fuera de la agenda.
- PASS · En una copia temporal cada prueba pasó antes de su mutación y falló después. Quitar la guarda local permitió un segundo pedido. Omitir la validación del registro en el Worker permitió corregir «Entregado» sin motivo. Quitar la escritura del índice de reversas permitió aplicar dos anulaciones.
- PASS · El saldo se conserva en centavos exactos incluso al sumar dos pagos máximos. El saldo negativo muestra sobrepago y se conserva en el comprobante.

### Captura y agenda tras la revisión

- PASS · Las pruebas de componentes renderizan importes vacíos, los tres estados del anillo, el botón de liquidación, la modalidad de recolección y la búsqueda por folio base o sufijo. En envío comprueban colonia y saldo y excluyen la calle completa.
- PASS · La prueba de la auditoría DOM detecta un sufijo desbordado, una etiqueta recortada y una palabra que ocupa dos rectángulos. Antes de la repetición de v0.3.1, los tres checks de accesibilidad, visual y responsivo habían quedado pendientes. [Auditoría de límites de Pedidos](../../../product/app/scripts/audit-orders-dom.mjs).
- PASS · La pista `0.00` a opacidad 0.78 alcanza una relación calculada de 4.65:1 en crema, 4.68:1 en crema-dorado y 4.96:1 en papel. La repetición en Edge confirmó que la pista está presente en el asistente y en pagos.

### Licencias de compartir

| Dependencia fijada | Licencia y costo | Compatibilidad revisada antes de instalar |
|---|---|---|
| `react-native-share` `12.3.1` | MIT, USD 0 | La distribución incluye `RNShareSpec` como TurboModule, un plugin de Expo y una intención Android `ACTION_SEND` que adjunta `EXTRA_STREAM` y `EXTRA_TEXT`. React Native 0.86 conserva `TurboReactPackage`. [Código de la versión](https://github.com/react-native-share/react-native-share/tree/v12.3.1). |
| `expo-clipboard` `57.0.2` | MIT, USD 0 | La tabla `bundledNativeModules.json` de Expo SDK 57 indica `~57.0.2`. Se usa para el texto de respaldo en Android. [Documentación de Expo](https://docs.expo.dev/versions/v57.0.0/sdk/clipboard/). |

- PASS · La tarjeta y el comprobante renderizados tienen un botón «Compartir». Los centinelas de domicilio, teléfono, nombre de la receptora y notas quedan fuera de ambas vistas. Las pruebas entregan texto y PNG con una llamada de Android o web, prueban el respaldo de texto y la liberación de los temporales.
- PASS · La prueba del adaptador nativo verifica el canal privado y el contenido completo que se envía a Expo Notifications. El aviso contiene título genérico, conteo y ordinal del turno. Sólo se retiran avisos de Pedidos al limpiar los presentados.
- PASS · El APK arm64 local compiló con ambas dependencias y la arquitectura nueva. `check-16kb-alignment.mjs` verificó las 21 bibliotecas y `zipalign -c -P 16 4` pasó. SHA-256 `FF8CCCACD2BFC8C33781062CF4627780725D15F2249E1DA3D9D3ED697637B1E0`. La compilación local usó una ruta de trabajo corta después de un fallo de regeneración de Ninja en Windows y dejó advertencias de APIs obsoletas.
- PASS · En el APK v0.3.1 WhatsApp mostró el adjunto y el pie antes del envío. La entrega de un aviso en pantalla bloqueada queda pendiente. [Prueba física](#galaxy-s21--release-v031).

- PASS · El enlace de «Entregado · moño» ya apuntaba a `E-017/landing-03798-s2.png` en `21bf085`. El nuevo barrido comprobó 84 referencias de imágenes y 6 enlaces locales de E-017, con 0 rutas faltantes.
- PASS · Las suites finales ejecutaron 93 pruebas en Shared, 114 en Worker y 267 de Vitest más 6 de scripts en App. `tsc --noEmit` pasó en los tres paquetes. OpenSpec estricto, el control de deuda, la paridad de Project OS y la exportación web con configuración ficticia pasaron.

## Validaciones del cierre

- PASS · Shared (93), Worker (115) y app (267 en Vitest y 9 en Node). TypeScript pasó en los tres paquetes.
- PASS · Exportación web, OpenSpec estricto (17 válidos), Project OS, control de deuda, revisión de estado de residencia y Edge a 360 × 800 (21 vistas).
- PASS · El ensayo local siguió el procedimiento de [E-015](E-015-build-quoter.md). Wrangler exportó e importó D1 en dos estados locales separados. Coincidieron por hash siete tablas, incluidos `order_quote`, `folios` y `payment_reversal`, y se preservó el saldo ficticio. [Hashes del ensayo](E-017/restauracion-d1-local.txt).
- PASS · El lote mixto de prueba procesó una cotización, un pedido de mostrador con anticipo y un pago adicional, y rechazó un cambio inválido sin perder lo demás. Las suites cubren el límite de 12 sentencias por intento y las carreras de conversión, reversa y baja. [Presupuesto de D1](../../../product/server/test/budget.test.ts) · [Carreras](../../../product/server/test/orders.test.ts).
- PASS · Workerd ejecutó el Worker actual, el anterior `734c946` y el actual otra vez sobre el mismo D1 local. Salud y lectura autenticada respondieron 200 en los tres pasos. El anterior rechazó el sobre 2 y las seis tablas de registros, bitácora, operaciones e índices se conservaron idénticas. El rollback manual de QA del 29 de noviembre confirmó la restauración de servicio. La [rutina automática de rollback](../../../.github/workflows/deploy-qa.yml) recupera la versión previa si fallan las sondas.
- PASS · Tres pushes mixtos locales consumieron 29 sentencias D1 cada uno, con 0 reintentos y los mismos resultados. Workerd registró 0 ms de CPU a su resolución y 60–69 ms de duración de pared. [Trazas locales de rollback y CPU](E-017/rollback-worker-local.txt).
- PASS · El barrido de 105 archivos de texto cambiados quedó sin coincidencias de los patrones de credenciales y la revisión sanitizada se conserva sin rutas locales ni datos personales.
- La [revisión adversarial sanitizada](E-017-revision-adversarial.md) conserva los hallazgos iniciales y el registro de correcciones.

El gate de archivo informó **15 PASS, 1 FAIL y 2 EXCEPTION**. La única evidencia requerida pendiente es `data-owner-approval`, que corresponde a MACA. La política v1 conserva esa exigencia por la superficie activa de datos. Las excepciones manuales de confirmación 0.2 y comprobación de bloqueo 4.3b quedan visibles en [readiness.json](../../../openspec/changes/archive/2026-11-30-build-orders/readiness.json).

## Comprobaciones abiertas

| Tarea | Pendiente |
|---|---|
| 0.2 | Confirmación de MACA mediante formulario y videollamada según D-049. [Excepción manual](https://github.com/IgnacioBarEsp/maca-cotizador/issues/35#issuecomment-7265187281). |
| 4.3b y seguimiento de QA físico | Entrega en pantalla bloqueada, prueba bidireccional y revisión completa de TalkBack y movimiento del piloto. |
| Cotejo histórico de QA | La restauración manual de QA tiene sondas de servicio. El cotejo de filas antes y después se hizo con ambos artefactos en D1 local ficticio. |
| Post-piloto | Resumen ampliado, pedidos de plataforma, configuración y reglas de operación en [#132](https://github.com/IgnacioBarEsp/maca-cotizador/issues/132). |

## Aviso en pantalla bloqueada (4.3b)

Comprobado el 29 de noviembre de 2026 a las 23:07 en el Galaxy S21 con la release v0.3.1 (`com.residencia.maca`), la misma instalación que programó la alarma.

- PASS · Para no esperar al día siguiente, se apagó la hora automática del teléfono y se adelantó el reloj al 30 de noviembre a las 13:01, pasada la ventana de una hora que Android le da a la alarma de las 12:00. La alarma de Expo se disparó al instante y el aviso apareció en la pantalla bloqueada: «Pedidos de MACA · 3 pedidos en el próximo turno.» El texto es genérico, sin cliente, dirección ni importe, como pide D-016. Después se restauró la hora automática. [Captura recortada](E-017/s21-13-aviso-pantalla-bloqueada.png), sin las notificaciones de otras apps.
- La excepción 4.3b del gate de archivo queda resuelta. Siguen pendientes la prueba bidireccional y la revisión completa de TalkBack y del movimiento del piloto.
