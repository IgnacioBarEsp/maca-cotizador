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

## Android arm64 local

- PASS · Expo prebuild y el ensamblado Gradle de `5e09f3b` produjeron `MACA-Pedidos-123-arm64.apk` (42,505,542 bytes). Se utilizó el SDK de QA ya instalado y la firma de desarrollo local. Se conservó fuera del repositorio.
- PASS · `check-16kb-alignment.mjs` verificó las 21 bibliotecas nativas. `zipalign -c -P 16 4` confirmó su empaquetado y `apksigner verify` comprobó la firma.
- SHA-256 · `DA9506FACC54651DA864EA7A997B43E8000909D479F466CA3303B809731CDADC`.
- WARN · Gradle informó APIs obsoletas de Expo y Gradle. El ensamblado y las comprobaciones del APK terminaron correctamente.

## Comparación con la tarjeta del cliente y la landing

La tarjeta «Lista para enviar» es de la misma sesión ficticia de Edge. La columna de la landing usa las capturas móviles de 390 × 844 de «Cómo pedir», en `capturas/como-pedir-codex/390x844/` de `maca-landing-prototipo`. La comparación revisa el papel, la serif, el panel crema-dorado y cómo el trazo comunica calendario, avance, pago y entrega. [Contrato visual](../ux/07-contrato-visual.md#filosofía-nada-genérico-todo-único).

| Vista de Pedidos | Edge a 360 × 800 | Tarjeta del cliente | Paso de la landing |
|---|---|---|---|
| Estado vacío de Pedidos | ![Estado vacío de Pedidos](E-017/01-pedidos.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 02532-s2](E-017/landing-02532-s2.png) |
| Asistente · fecha y turno | ![Asistente · fecha y turno](E-017/02-entrega.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 02532-s2](E-017/landing-02532-s2.png) |
| Asistente · destinatario | ![Asistente · destinatario](E-017/03-destinatario.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 02110-s2](E-017/landing-02110-s2.png) |
| Asistente · anticipo | ![Asistente · anticipo](E-017/04-anticipo.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03376-s2](E-017/landing-03376-s2.png) |
| Confirmar sin anticipo | ![Confirmar sin anticipo](E-017/05b-confirmar-sin-anticipo.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, anticipo](E-017/landing-03376-s2.png) |
| Mostrador · folio y seguimiento | ![Mostrador · folio y seguimiento](E-017/05-mostrador.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Puente desde una cotización aceptada | ![Puente desde una cotización aceptada](E-017/07-puente.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Pagos · anillo antes de abonar | ![Pagos · anillo antes de abonar](E-017/08-pago.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03376-s2](E-017/landing-03376-s2.png) |
| Pagos · anillo después de abonar | ![Pagos · anillo después de abonar](E-017/08b-anillo-actualizado.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03376-s2](E-017/landing-03376-s2.png) |
| Historial de pagos | ![Historial de pagos](E-017/08c-historial-pagos.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, anticipo](E-017/landing-03376-s2.png) |
| Comprobante · vista previa | ![Comprobante · vista previa](E-017/09-comprobante.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Agenda · Mañana y turno | ![Agenda · Mañana y turno](E-017/10-agenda.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 05486-s3](E-017/landing-05486-s3.png) |
| Hoja de entrega | ![Hoja de entrega](E-017/10b-hoja-entrega.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Entregado · moño | ![Entregado · moño](E-017/10c-liston-entregado.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Volver a un estado anterior | ![Volver a un estado anterior](E-017/10f-corregir-estado.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, entrega](E-017/landing-03798-s2.png) |
| Hoja de cancelación | ![Hoja de cancelación](E-017/10d-hoja-cancelar.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Cancelado · corte del listón | ![Cancelado · corte del listón](E-017/10e-liston-cancelado.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03798-s2](E-017/landing-03798-s2.png) |
| Tus cotizaciones · filtro por estado | ![Tus cotizaciones · filtro por estado](E-017/11-historial.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, referencia 03376-s2](E-017/landing-03376-s2.png) |
| Ficha de la clienta | ![Ficha de la clienta](E-017/12-ficha.png) | ![Tarjeta ficticia Lista para enviar](E-017/06b-tarjeta-cliente.png) | ![Cómo pedir, idea](E-017/landing-02110-s2.png) |

## Galaxy S21 · Release v0.3.0

Prueba del 29 de noviembre de 2026 en QA. El Worker existente se mantuvo en servicio. Los únicos datos creados para preparar el recorrido fueron «Ramo de prueba ficticio», dos insumos ficticios y «Cliente ficticio S21».

| Comprobación | Resultado |
|---|---|
| APK preview arm64 | PASS · GitHub Actions publicó la [pre-release v0.3.0](https://github.com/IgnacioBarEsp/maca-cotizador/releases/tag/v0.3.0). El SHA-256 coincide con el del adjunto publicado: `321EFCDD87D4007AEBF55BA5675DB6B4A8A51ED93F19FF68E62A8943307D44A3`. `apksigner` verificó el mismo certificado que el APK v0.2.0 instalado. `check-16kb-alignment.mjs` verificó las 21 bibliotecas y `zipalign -c -P 16 4` pasó. [Ejecución 46285159116](https://github.com/IgnacioBarEsp/maca-cotizador/actions/runs/46285159116). |
| Instalación física | FAIL · El S21 estaba conectado durante la preparación. `adb install -r` devolvió `device not found`. El teléfono tampoco apareció en el inventario USB de Windows ni al reiniciar ADB. |
| Recorrido, avisos, movimiento y rendimiento | SKIP · Sin conexión USB no se pudo abrir la versión del APK, tomar capturas ni medir cuadros lentos. No se crearon pedidos ni cotizaciones para el recorrido. |
| QA en Edge | SKIP · El control del navegador se detuvo porque no pudo verificar la URL de la ventana de Edge en Windows. Las capturas de Edge anteriores corresponden a la exportación local con datos ficticios. |
| Contrato visual y vocabulario | PASS · `designContract.test.ts` y `vocabulary.test.ts`, 86 pruebas. La suite completa de la app pasó 237 pruebas de Vitest y 3 del script de exportación. |

El modo avión y la escala del animador quedaron con sus valores iniciales. Al recuperar la conexión USB hay que volver a `stay_on_while_plugged_in=0`, el valor anterior al ajuste temporal para mantener la pantalla encendida mientras se esperaba la descarga.

## Comprobaciones abiertas

| Tarea | Pendiente |
|---|---|
| 0.1 | El issue y su pertenencia al proyecto están verificados. La lectura de los 12 issues relacionados mostró que los comentarios de alcance siguen pendientes. |
| 0.2 | Confirmación de MACA mediante formulario y videollamada según D-049. |
| 1.5, 2.4 y 2.6 | Las capturas web y el PNG ya están disponibles. Queda la comparación en el Galaxy S21. |
| 0.3, 4.3, 4.4 y 5.2 | Validar permisos, avisos, TalkBack, movimiento y capturas comparables en el Galaxy S21 y un segundo teléfono. Verificar la instalación del APK preview. |
| 5.1 | Desplegar primero el Worker en QA. Medir CPU y contención en lotes mixtos con cuentas ficticias y ensayar rollback con Pedidos ya guardados. |
| 6.1 y 6.2 | Revisión adversarial independiente, comprobación de los hallazgos y gate final de archivo. |
| 3.2, 3.3, 4.1 y 4.2 | Post-piloto. Resumen ampliado, pedidos de plataforma y reglas de operación, con aprobación fechada. |

El gate de archivo devolvió 12 PASS y 5 FAIL. Pasaron OpenSpec y el assessment de deuda. Las comprobaciones abiertas corresponden a tareas pendientes, validaciones y evidencia física, rollback y revisión adversarial.
