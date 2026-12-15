# Lote 1 · Lista V1 a V19 comprobada en el código

Respuesta a la sección 6 de la especificación del equipo («Estándar del equipo · Ronda 1», de Fable). Rutas desde
`product/`. Revisado el 14 de diciembre de 2026 en tres frentes de subagentes Opus (dinero y pedidos; guardado y
sesión; precios y acceso). Las líneas se refieren al código anterior al lote. Veredictos posibles:

- **bug real** (el código está mal);
- **artefacto** (la fixture o el script de captura están mal, no la app);
- **correcto** (la app hace lo que debe).

| V | Captura | Veredicto | Evidencia | Acción en el lote 1 |
|---|---|---|---|---|
| V1 | `234` | **Artefacto.** La app recalcula el saldo. Un segundo toque no cobra dos veces. | La fixture no recargaba `orderData` al escribir: `app/scripts/fixtures/settings-routes.tsx:543`, y `capturar-aspecto.mjs:24-36` no copiaba el parche de `test-order-detail.mjs:87-97`. La app sí relee: `app/src/shell/useSession.ts:669`, con prueba en `test-order-detail.mjs:255-259`. El bloqueo del primer toque está en `app/src/ui/OrderPayments.tsx:49` y el botón se deshabilita en `:105`. | El parche que `capturar-aspecto.mjs` aplica a la fixture recarga pedidos y pagos, igual que el de `test-order-detail.mjs` (#399). La fixture base no se toca: otros recorridos la parchean por texto. Punto 1: mensaje con importe y saldo, «Falta» arriba y botón lleno. |
| V2 | `321` | **Bug real de dinero**, además del mismo artefacto de V1. | La cancelación funciona (`app/src/order/state.ts:68-71`). Pero el pedido cancelado seguía con «Falta cobrar $480.00» y «Anotar pago» (`app/src/ui/OrderDetail.tsx:216-224`), y `append` aceptaba un pago nuevo (`app/src/order/payments.ts:56-58`). El acuerdo (`cancelOutcome`) no se mostraba en ninguna parte. | Prueba que falla y arreglo: un pago nuevo en un pedido cancelado se rechaza; anular uno anterior sigue permitido. El detalle muestra «Pagado» y «Cancelado · Acuerdo: …», sin cobrar ni entregar. La hoja muestra folio y «Pagado $40.00». El servidor sigue aceptando un pago que llega tarde desde otro teléfono, porque es dinero que de verdad se recibió (`server/src/sync.ts:378-386`). |
| V3 | `36`, `412` | **Bug real de datos (#399)**, y un artefacto. | Sin red y sin pendientes, `app/src/ui/saveStatus.ts:33-35` llegaba a «Todo guardado». El conteo ignoraba las copias por recapturar (`app/src/ui/useSavingSummary.ts:13`, `useSession.ts:169`). El $350 y D1-0007 son copias de `RECOVERED` en la fixture (`settings-routes.tsx:103-106`). No entran en agenda ni en saldos porque no son registros (`useSession.ts:179`). La fixture fija `report: null` (`:450`). | Prueba que falla y arreglo: tres textos, «Guardado», «Sin conexión · N solo en este teléfono» y «N por resolver». El conteo suma rechazos, conflictos y copias visibles, igual que las filas. En web se escucha `offline`. Sin cuenta dice «Solo en este teléfono». |
| V4 | `32`, `33` | **Bug real de veracidad.** | «No hay nada pendiente» miraba solo la cola (`app/src/ui/DeviceScreen.tsx:400`). Un rechazo solo ofrece «Borrar» o «Quitar aviso» (`deviceNotices.ts:59-76`). Corregir el ramo deja la escritura nueva retenida detrás de la rechazada (`shared/src/protocol/engine.ts:433-440`). | Arreglado: ese texto ya no aparece si hay algo por resolver, y el conteo coincide con las filas. **Pendiente para el lote 6:** «Abrir y corregir» necesita antes una prueba del motor que demuestre que la corrección llega a la cuenta. Ofrecerlo sin esa prueba sería otra mentira. |
| V5 | `436`, `437` | **Bug real de dinero** (nombre falso). | `compilePriceDraft` guarda la etiqueta tal cual (`app/src/ui/pricingPreview.ts:66-73`). La diferencia de la cotización sale del texto (`QuoteFlow.tsx:775`, `labels.ts:80`). Lo ya enviado o aceptado conserva sus precios (`app/src/quote/repository.ts:114, 197`). | Punto 7: el nombre con forma de porcentaje se recalcula al porcentaje real, y la diferencia sale de los multiplicadores. |
| V6 | `203`, `204` | **La pantalla engaña; los datos están bien.** | Sin insumos con precio de temporada, `toggleSeasonPrices` no cambia ninguna línea (`app/src/quote/repository.ts:615-627`). | El interruptor solo aparece si algún insumo activo tiene precio de temporada, o si ya estaba encendido. |
| V7 | `220`, `224` | **Correcto, pero difícil de leer.** | «Confirmar pedido» sin anticipo guarda `pendiente_anticipo`. «Continuar sin anticipo» con motivo guarda `confirmado` con `ruleOverrides` (`app/src/order/repository.ts:187-188`). No precargar el anticipo es correcto: anotaría dinero que no se recibió. | Punto 6: la fila dice «Sugerido $375.00», y «Confirmar pedido» es la única salida llena. |
| V8 | `03`, `203` | **Correcto.** | `parseMoney` da centavos enteros (`shared/src/domain/money.ts:11-21`). Un precio escrito a mano se fija (`repository.ts:498`) y la marca cambia a «Tu costo ×N». | Punto 4: el campo muestra `1,040.00` y se reformatea al salir. Detalle menor anotado: si se escribe a mano la cifra exacta del 100 %, vuelve a marcarse «al 100 %». |
| V9 | `328`–`330` | **Artefacto del script.** | `discard()` repone la fila (`app/src/ui/SettingsScreen.tsx:340-347`). El reloj congelado del script (`capturar-aspecto.mjs:64`) dejaba `settling()` en verdadero y el toque se ignoraba. | Reloj del script corregido. Prueba de «Descartar» en `SettingsScreen.test.ts`. |
| V10 | `103`–`105`, `108`, `118` | **Bug real.** | `floristError` dejaba pasar solo ciertos textos (`app/src/shell/floristError.ts:1`). Clave mala y sin red caían en «No pude guardar este cambio». «Crear cuenta» mostraba el texto técnico (`useSession.ts:1049`). El error no se borraba al cambiar de paso (`FirstRunWelcome.tsx:86-96`). En `118` la fixture además contesta `EMAIL_EXISTS` al entrar. | Punto 5: un mensaje por causa (sin red, clave, cuenta desactivada, correo inválido, correo con cuenta) y el error se borra al escribir o al cambiar de paso. |
| V11 | `113`, `114`, `120` | **Correcto, con una incoherencia menor.** | Lo no enviado se aparta y no se pierde (`useSession.ts:1077-1083`, `accountLink.ts:517`). «Borrar de este teléfono y entrar» es la respuesta de una ventana de confirmación (`DeviceScreen.tsx:307-319`). El aviso cuenta `api.pending`, pero se aparta `countUnsent`, que también incluye rechazos (`accountLink.ts:43-45`). | Al lote 6: el conteo del aviso, y el tono de peligro de ese botón en la bienvenida (`FirstRunWelcome.tsx:94`). |
| V12 | `227` | **Correcto, pero anular cuesta tres pasos.** | La venta crea pedido, pago y entrega (`app/src/order/storeSale.ts:63-120`). Se anula con «Anular pago», luego «Volver a un estado anterior» y luego «Cancelar». Todo queda auditado. | Al lote 3: deshacer la venta en tienda en un paso. |
| V13 | `211` | **Bug real** (sin daño en datos), y el script escribía en el campo equivocado. | `Stepper` aceptaba letras (`app/src/ui/kit.tsx:687`), aunque `parseQuoteQuantity` las rechaza y no se guardaba nada. El script llenaba el primer cuadro, que es la cantidad (`capturar-aspecto-flujos.mjs:26`). | Punto 8: la cantidad solo acepta números (`stepperTyped`). El script ahora usa el buscador. |
| V14 | `06`, `230`, `322` | **Artefacto.** | La fixture usa `crypto.randomUUID()` (`settings-routes.tsx:129`) y el dibujo sustituto se calcula a partir del `modelId` (`OrderDetail.tsx:191`, `art.tsx:170-175`). En la app los ids persisten. | El script de captura usa ids que se repiten en cada página nueva. |
| V15 | `35` | **Correcto.** | Lo apartado de otra cuenta vive fuera de los registros (`accountLink.ts:555`) y solo llega como resumen (`useSession.ts:173`). | Nada. |
| V16 | `70`, `407` | **Artefacto.** | La fixture fija `motion: 'reducido'` (`settings-routes.tsx:470`) y Playwright usa `reducedMotion: 'reduce'`. En la app el valor inicial es `'sistema'` (`app/src/platform/preferences-store.ts:12`). | Falta probarlo en el S21 (lote 7). |
| V17 | `418` | **Correcto y avisado; el texto omitía dos cosas.** | En web se borra toda la base, incluido lo no enviado (`app/src/platform/store.ts:77-84`), y el texto lo dice (`Root.tsx:165`). | El texto ahora nombra también lo apartado de otras cuentas y las copias por recapturar. |
| V18 | `235` | **Artefacto del script.** | `capturar-aspecto-borrar.mjs:69` pasaba `() => async () => …`, así que nunca abría el historial (tomas 324 y 325). La anulación agrega un asiento negativo con `reverses`, recalcula el saldo y conserva el original (`payments.ts:76-81`). La doble anulación ya tiene prueba (`payments.test.ts:39-51`). | Script corregido. |
| V19 | `415`, `437` | **Correcto: el tutorial no cambia precios solo.** | El script movió la regla con el teclado (`capturar-aspecto-ajustes.mjs:100`). Solo «Guardar precios» escribe (`SettingsScreen.tsx:377-396`). | Al lote 6: esconder «Guardar precios» mientras corre el tutorial. |

## Fuera del lote 1, con su lote

- «Abrir y corregir» un rechazo (V4): lote 6, con prueba del motor primero.
- Conteo del aviso al cerrar sesión y tono del botón de borrar en la bienvenida (V11): lote 6.
- Anular una venta en tienda en un paso (V12): lote 3.
- «Reducir movimiento» en Android (V16): lote 7.
- «Guardar precios» dentro del tutorial (V19): lote 6.
- Recalcular el saldo en el servidor al «Liquidar restante» desde «Anotar pago» (V1, endurecimiento): hoy solo
  se comprueba en la hoja de entrega. Dos teléfonos podrían anotar un sobrepago, que queda visible como «Pagado de
  más». Lote 3.

## Veredicto de Fable sobre el lote 1 (14 dic): respuesta

| Punto | Comprobación en código | Veredicto | Acción |
|---|---|---|---|
| E3: el pedido decía «Por guardar en tu cuenta» y Ajustes «Guardado» | La prueba de humo cobraba en una página **sin cuenta**. Ahí la app mostraba «Por guardar en tu cuenta · Volver a intentar» (`OrderDetail.tsx`, `PendingOrder`) aunque no hay cuenta a la cual guardar. Las tomas 615 y 616 eran de otra página, con cuenta. Aparte, el contador de pendientes de la fixture estaba fijo en 1 y nunca enviaba nada. | **Bug de la app** (sin cuenta) y **artefacto de la fixture** | Sin cuenta, el detalle ya no ofrece guardar ni reintentar; la prueba falló antes del arreglo (`OrdersComponents.test.ts`). El parche de captura simula el envío cuando hay red y cuenta lo que queda en la cola. Toda la prueba de humo corre con la cuenta de Ana Ficticia: sin red, Ajustes dice «Sin conexión · 3 solo en este teléfono»; con red y «Guardar todo ahora», «Guardado». |
| «Lo anotó tu socia» en lo que hizo ella | La app compara `createdBy` con `session.author` (`OrderDetail.tsx`, `OrderPayments.tsx`), que `useSession` llena con la cuenta. La sesión falsa no traía `author`. | **Artefacto de la fixture** | La prueba nueva demuestra que la app dice «Lo anotaste tú» y «Lo anotó tu socia» según la cuenta. El parche de captura pasa `author`. |
| `118`: el «después» igual al «antes» | Con `EMAIL_EXISTS`, la app intenta entrar con la misma contraseña (`useSession.ts`). El simulador del script contestaba `EMAIL_EXISTS` también a esa entrada, algo que Firebase nunca hace. | **Artefacto del script** | El simulador responde a la entrada como a otra contraseña («Correo o contraseña incorrectos.»). |
| `239`: el «después» igual al «antes» | El comprobante se tomaba en una página nueva, sin el cobro. | **Artefacto del script** | Se toma en la misma sesión, después de «Liquidar restante». |
| `211`: no prueba la cantidad | La toma 211 es el buscador (V13). | Faltaba la toma | Toma nueva `212b`: escribir «2abc» deja «2». |
| `32`: «Revisa el nombre.» invita a un arreglo que no llega | Rama genérica `bad_fields` de `failedRecovery` (`deviceNotices.ts`). | Texto engañoso | Si lo rechazado nunca llegó a la cuenta: «No se guardó en tu cuenta. Bórralo aquí y vuelve a crearlo con otro nombre.» Lo que ya está en la cuenta conserva su causa. Con prueba roja antes del arreglo. |
| `231`, `humo-608`: el atajo ignora lo pagado | `suggestedAdvance` sobre el total, sin restar lo pagado (`OrderPayments.tsx`). | **Bug de dinero** | Sin pagos: «Anticipo sugerido · $X». Con algo pagado: «Completar anticipo · $falta». Cubierto el anticipo, el atajo no aparece. Con prueba roja antes del arreglo. |
| «Por guardar» en un pedido ya enviado y editado sin red | `pending` es `seq === 0` (`order/repository.ts`): marca solo el pedido que nunca llegó a la cuenta. | Correcto, documentado | Lo que falta enviar lo cuenta Ajustes («Sin conexión · N solo en este teléfono»). |

## Revisión de Astra sobre #402 (14 dic): respuesta

Cada arreglo de dinero o de datos lleva una prueba que falló antes del arreglo. Las rutas parten de `product/app/src/`.

| Nº | Hallazgo | ¿Real? | Arreglo y prueba |
|---|---|---|---|
| B1 | Liquidación doble con el saldo nuevo ya en el teléfono | **Real.** El aviso «El saldo cambió» y el cotejo bajo bloqueo (`reviewedBalance`) solo existían desde Entrega. | `paymentGuard` (`ui/OrderPayments.tsx`): cualquier importe escrito o llenado por un atajo recuerda el saldo que vio. La hoja pide revisarlo y la escritura lo coteja bajo el bloqueo. Después de «Ya revisé el importe», pagar de más es deliberado. Prueba: `OrdersComponents.test.ts` «…en cualquier vía (Blocker 1)». |
| B2 | Una relectura fallida invita a repetir el cobro | **Real.** `showPanel` borraba `REFRESH_FAILED` al cerrar la hoja. | El aviso se queda hasta que una lectura funcione. «Anotar pago» se desactiva con la vista vieja y el aviso del pago ya no afirma un saldo que no se volvió a leer. Prueba: «relectura fallida después de cobrar (Blocker 2)». |
| B3 | Conciliar se salta la prohibición de cobrar a un cancelado | **Real.** `reconcilePayment` no revisaba el estado dentro de la escritura, y la pantalla conservaba la selección. | Revalida dentro de la escritura (`order/payments.ts`) y el pago se queda en revisión. La selección se olvida si el pedido se cancela. Las anulaciones y los pagos que llegan tarde al servidor siguen igual. Prueba: `payments.test.ts` «conciliar no lleva un pago a un pedido que se canceló…». |
| B4 | Se comparte una deuda después de cancelar | **Real.** | El comprobante de un cancelado termina con «Cancelado · Acuerdo: X» en la tarjeta, el PNG y el texto, sin saldo exigible y sin decir que ya se devolvió. `cancelAgreement` vive en `order/receipt.ts`. Prueba: `receipt.test.ts`. |
| B5 | #399 aún asegura que las copias locales están en la cuenta | **Real.** El ciclo termina en `synced` aunque haya rechazos, y la segunda línea salía del nombre del estado. | `savingDetail` en `ui/saveStatus.ts` saca el titular y la segunda línea de los mismos datos. Pruebas en `saveStatus.test.ts` y `useSavingSummary.test.ts`. |
| M6 | Conectividad mal diagnosticada | **Real.** | `backoff` dice «Reintentando · N por enviar», sin red con avisos dice «Sin conexión · N por resolver», y una cuenta sin informe dice «Comprobando…». «Guardar todo ahora» sigue activo sin red: intenta y lo dice. |
| M7 | El anticipo propuesto se suma completo | **Real.** | «Completar anticipo · $falta», oculto cuando el anticipo está cubierto. Prueba en `OrdersComponents.test.ts`. |
| M8 | Pegar «1/2» da 12 | **Real.** | Una entrada ambigua se rechaza entera. `½`, `1,5` y `2 ½` siguen valiendo, y al escribir «2abc» tecla por tecla queda «2». Prueba: `stepperState.test.ts`. |
| M9 | Dos tarifas iguales con porcentajes contradictorios | **Real.** | No se guarda mientras dos «Al N %» compartan multiplicador. El aviso dice cuáles chocan. No se renombra nada, para no cambiar cotizaciones enviadas. Pruebas en shared y app. |
| M10 | El acceso pierde la causa al caer la red | **Real.** `linkDevice` y `requestAccess` llamaban a `fetch` directo. | Ahora pasan por `reach()` y dicen «No hay conexión…». Prueba: `accountIdentity.test.ts`. |
| 11 | Temporada puede seguir sin efecto | Real, Minor | Queda para el lote 6: evaluar solo las líneas de la receta. |
| M12 | «Ver pagos» ofrece cobrar a un cancelado | **Real.** | Un cancelado solo deja ver el historial y anular. Prueba en `OrdersComponents.test.ts`. |
| M13 | El formato depende del campo | **Real**, en parte | `amountOnBlur` (`catalog/format.ts`) da el formato único al salir del importe del pago y del anticipo. Retirar «MXN» queda para el lote 3, como pidió Fable: discrepancia anotada. |
| M14 | La prueba de humo puede aprobar un saldo incorrecto | **Real.** | La prueba corre en una sola sesión con cifras exactas sacadas del total: mitad sugerida, falta, cobro, saldo cero, historial, comprobante (folio, total, «Pagado · $X» y «Pagado ✓»), agenda y ficha. La desconexión se comprueba con la vista abierta y se rechaza el falso «Guardado». 22 de 22 PASS. La 239 se toma en la misma sesión del cobro. |
| M15 | Falta una prueba del conteo real | **Real.** | `useSavingSummary.test.ts`: un rechazo y dos copias visibles (la oculta no cuenta) dan exactamente «3 por resolver». Si el conteo se cambia por 0, falla. |
| 16 | La 118 conserva el error | Real (script) | El simulador responde por separado al alta y al reingreso. |
| 17 | La sugerencia tiene el peso del cobro | Real, Minor | Va al lote 3 con el campo de importe del sistema. Fable lo anotó igual. |
| 18 | La 06 cambió de escala | **Real** (copia mía) | Mi copia tomaba la primera toma con ese número, que era la de 200 %. Ahora se empareja por nombre exacto. |
| 19 | ¿Qué excepción conserva un pedido liquidado? | Respuesta | «Anotar pago adicional» sigue en pedidos vigentes, como acción deliberada que exige `product-orders/spec.md:347–349`. En cancelados se oculta. |
| 20 | ¿Dónde se acredita el resto de E3? | Respuesta | E3 queda **parcial**: no hay indicador global (solo la fila de Ajustes y su pantalla) y «Abrir y corregir» va al lote 6. Así queda en P-44. |

## R2 de Fable: «VERIFICAR EN CÓDIGO» de dinero y guardado (14 dic)

Rutas desde `product/`. Cada arreglo lleva una prueba que falló antes del arreglo. Lo que no es un bug se demuestra con código y prueba.

| Nº | Punto | ¿Bug? | Respuesta y evidencia |
|---|---|---|---|
| 1 | La hora de «Guardado · hh:mm» no se mueve | **No en la app; sí en la fixture.** | La hora es `META.lastPullAt`. El motor la escribe al terminar una lectura completa, que solo ocurre después de enviar toda la cola (`shared/src/protocol/engine.ts:479`), y la prueba `app/src/shell/syncRefresh.test.ts:119` demuestra que avanza. La fixture la dejaba fija en 10:42. Ahora el envío simulado avanza un minuto por pasada (`app/scripts/capturar-aspecto.mjs`), y la prueba de humo comprueba que se movió: «10:48 a. m. → 10:49 a. m.», PASS. |
| 2 | `humo-614`: «1 cotización aceptada sin pedido» | **No.** Es otra cotización de la fixture. | Con `?presupuesto`, la fixture trae una Ramo Luna aceptada a $750.00 (`app/scripts/fixtures/settings-routes.tsx:245`). La de la prueba ya tiene pedido y no cuenta (`app/src/ui/OrdersScreen.tsx:85`, prueba `OrdersComponents.test.ts` «no cuenta como sin pedido la aceptada que ya tiene su pedido»). La prueba de humo ahora comprueba que queda exactamente 1. |
| 3 | Pago anotado sin red | **No.** Ya funcionaba; se agregó una prueba. | El pago se escribe en la base del teléfono, sin red de por medio (`app/src/order/payments.ts:56-58`). Con un transporte sin red: el pago queda, el saldo baja, va 1 a la cola, no hay fallidos, y el indicador dice «Sin conexión · 1 solo aquí» (`app/src/order/payments.test.ts:31`). |
| 4 | Importe mayor que el saldo | **Sí: no pedía confirmación.** Arreglado. | Decisión: **saldo a favor con confirmación**, sin bloquear. La spec conserva dos anticipos que suman más que el total (`openspec/specs/product-orders/spec.md:120`). Por encima de lo que falta, la hoja dice «Es más de lo que falta: quedan $X a favor de la clienta.» y «Guardar pago» espera a «Sí, anotar de más». Si cambia el importe, vuelve a preguntar. La escritura coteja el saldo bajo el bloqueo (`app/src/ui/OrderPayments.tsx:35`, `:131`). Prueba: `OrdersComponents.test.ts:466`. |
| 5 | Doble toque o Enter repetido en «Registrando…» | **No.** | Un `ref` síncrono corta la segunda escritura antes del primer `await` (`app/src/ui/OrderPayments.tsx:79`), y el botón queda ocupado (`:59`). En Edge, la prueba de humo hace doble clic y dos Enter sobre «Guardar pago»: quedan 2 pagos, anticipo y resto. PASS. |
| 6 | «Deshacer» del pago | **No existe hoy.** | Deshacer un pago es «Anular pago», con confirmación (`app/src/ui/OrderPayments.tsx:165`). Es una anulación que se agrega, no un borrado, y vale igual si el pago ya subió o no: suben los dos y el saldo los descuenta. No tiene ventana de tiempo. Si el lote 3 trae el «Deshacer» de la vitrina, debe ser esa misma anulación, con una constante de 5000 ms como `QUOTE_LINE_UNDO_MS` (`app/src/quote/actions.ts:25`). |
| 7 | Arranque: «por cobrar» | **No hay esa cifra hoy.** | La agenda calcula cada «Falta $X» desde la base local (`app/src/shell/useSession.ts:164`), y la sincronización empieza después de cargar (`:695`). Si una pasada trae un pago de la socia, el saldo cambia sin aviso. Queda para el lote 3, cuando llegue la cifra global: aviso «Llegó un pago de tu socia». |
| 8 | Cancelar con «Ninguno» y $40 ya pagados | **No.** Comportamiento según la spec. | Los $40 se quedan como pagados en el historial y en el comprobante: «Pagado · $40.00», luego «Cancelado · Acuerdo: Ninguno», sin saldo, sin «a favor» y sin devolución (`app/src/order/receipt.ts:51`; prueba `receipt.test.ts:139`). La ficha no muestra dinero de pedidos: no hay crédito a favor en ningún lado. Un crédito usable va al lote 6. |
| 9 | Lista cerrada de textos de guardado | **Sí.** Aplicada. | `saveStatus` (`app/src/ui/saveStatus.ts:33`) solo emite «Guardado», «Por guardar · N solo aquí» (también al reintentar), «Sin conexión · N solo aquí», «N por resolver» o «Sin conexión · N por resolver», «Comprobando…» y «Solo en este teléfono». Una prueba recorre todas las combinaciones de estado, red, pendientes y avisos (`saveStatus.test.ts:147`). Ajustes agrega la hora a «Guardado», como en el punto 1. Tres decisiones para cumplir la lista, cada una con su línea en «Guardado y avisos» (`savingDetail`, `:90`). |

Las tres decisiones del punto 9:
- La contraseña vencida, la app por actualizar y el teléfono sin acceso cuentan como «1 por resolver». La línea de abajo dice la acción, por ejemplo «Escribe otra vez tu contraseña en «Cuenta».», y nunca «No hay nada pendiente».
- Sin red y sin nada por enviar dice «Guardado»: lo que hizo ya está en su cuenta. La línea de abajo dice «Estado: sin internet» (captura `humo-613`).
- Después de un reintento sin nada en la cola dice «Comprobando…».

Prueba de humo: 25 de 25 en PASS, en una sola sesión.

## Segunda revisión de Astra sobre #402 (R2, 14 dic): respuesta

Rutas desde `product/app/src/`, salvo que se indique otra. Cada arreglo lleva una prueba que falló antes del arreglo. Las pruebas C, que Astra pidió, pulsan el botón dibujado y leen lo que escribe.

| Nº | Hallazgo | ¿Real? | Arreglo y prueba |
|---|---|---|---|
| 2 | Tras una relectura fallida siguen «Falta…» y el saldo viejo | **Real.** | Con la vista sin releer, la cifra cambia por «El saldo se ve al volver a entrar.». Mientras tanto quedan suspendidos Anotar pago, la acción principal (que incluye Entrega → Cobrar ahora), Ver pagos y el comprobante (`ui/OrderDetail.tsx`). Prueba: `OrdersComponents.test.ts` «Blocker 2…». |
| A | Comprobante compartible con saldo viejo | **Real.** | El comprobante no proyecta ni comparte nada hasta una lectura buena (`ui/OrderReceiptScreen.tsx`). Desde el detalle tampoco se abre. Prueba «A: el comprobante no se proyecta…». |
| 6 | La red no repinta con los dos hooks montados | **Real.** | `networkStatus` se suscribe a `online`/`offline` (`ui/useSavingSummary.ts`). `useSession` también se suscribe, así que la barra se redibuja. Pruebas en `useSavingSummary.test.ts`. |
| 8 | «1 2» o «1/2» tecla por tecla dan 12 | **Real.** | La barra o el espacio quedan escritos y la entrada se marca como ilegible, nunca se juntan los dígitos (`ui/stepperState.ts:34–56`). Prueba «“1/2” y “1 2” tecla por tecla nunca se vuelven 12…». |
| 12 | Cancelado con la hoja abierta sigue ofreciendo cobrar | **Real.** | La hoja quita el importe y los botones de cobro, y dice «El pedido está cancelado. No se anota otro pago.» (`ui/OrderPayments.tsx`). Prueba «Major 12…». |
| 13 | El envío no toma formato | **Real.** | «Costo del envío» usa `amountOnBlur` al salir (`ui/OrderWizard.tsx:347`). Prueba en `OrderWizard.test.ts`. |
| 14 | La prueba de humo acepta cifras falsas | **Real.** | Cada aserción lee solo su texto: el aviso del cobro (texto exacto), las filas del historial (exactamente anticipo y resto), la fila D1-0001 de la agenda, la fila de «Guardado y avisos» (exactamente «Sin conexión · 3 solo aquí») y la fila de la cotización en la ficha («Pedido» y su d'tallito). La 239 se toma en la misma sesión del cobro de F-07. |
| B | «Todo sigue solo en el teléfono» con avisos que sí guardaron | **Real.** | La línea cuenta solo lo que nunca llegó a la cuenta: copias por recapturar, filas con «Borrar…» y pedidos sin red rechazados (`ui/deviceNotices.ts` `onlyHereGroups`, `ui/saveStatus.ts`). Pruebas en `saveStatus.test.ts`. |
| C | Las pruebas no fallaban con el aviso borrado ni con $260 | **Real.** | Dos pruebas pulsan de verdad. «Completar anticipo · $3.00» debe escribir `{ amount: '3.00', balance: 800n }`, y cerrar una hoja debe conservar `REFRESH_FAILED` y borrar cualquier otro aviso. Las dos fallan con cada mutación de Astra. |
| D | Porcentajes mostrados que chocan y «Al 68 % −31 %» | **Real.** | Hay tres reglas: mismo multiplicador, mismo porcentaje mostrado, y nombre que ya no dice su porcentaje. Las tres impiden guardar con su aviso (`shared/src/domain/workshop-pricing.ts:143–175`, `ui/pricingPreview.ts` `pricingSaveState`). Las cotizaciones viejas leen «−31 %, es el 69 %» (`ui/labels.ts`). Las pruebas son de comportamiento. |
| E | «Acuerdo: Reembolso» junto a «Saldo $260» | **Real.** | El aviso del pago se va cuando el pedido se cancela (`paymentSavedNotice`, `ui/OrderDetail.tsx`). Prueba «E…». |
| K | «$4 $8» se volvía 48.00 | **Real.** | `parseMoney` rechaza varios importes (`shared/src/domain/money.ts`). El campo conserva lo escrito y no se guarda. Pruebas en `shared/test/money.test.ts` y `catalog/format.test.ts`. |
| L | El rechazo por saldo se volvía «No pude guardar…» | **Real.** | `floristError` deja pasar «El saldo cambió…» (`shell/floristError.ts`). Prueba «L…». |
| Hora | Separar la hora del envío confirmado | Impresión, en parte | La lectura completa solo ocurre con la cola vacía, y «Guardado» exige la cola vacía, así que esa hora es la del último envío confirmado. Queda explicado en `ui/useSavingSummary.ts`, con una prueba de que la hora nunca se ve con algo en cola. |
| Exceso | $0.01 de más sin advertencia | **Real** (ronda de Fable) | Ahora pide confirmar el saldo a favor (`overpayment`). |
| Fable, lote 7 | Guardar el pago antes de animar | **No es un bug.** | «Guardar pago» empieza la escritura local en el mismo toque. La hoja se cierra, suena y vibra solo cuando la base respondió (`ui/OrderPayments.tsx`, `run`). Prueba «Fable, lote 7…»: al volver del toque ya hubo escritura y nada se cerró. |
| Arranque, «Deshacer», cobro sin red en el detalle | Minor | Para el lote 3: la cifra «por cobrar», «Deshacer» como anulación de 5 s y la marca «solo aquí» en el detalle. |

## Revisión definitiva de Astra sobre `ff5ba7de` (R2, 15 dic): respuesta

| Nº | Hallazgo | ¿Real? | Arreglo y prueba (rutas desde `product/app/`) |
|---|---|---|---|
| A | El bloqueo dependía del texto del aviso | **Real.** | La sesión tiene un estado `viewStale` («lectura pendiente»). Lo enciende una escritura cuya vista no se releyó y solo lo apaga una lectura que funciona (`src/shell/useSession.ts`). Detalle, Entrega, Cancelar y comprobante leen ese estado; borrar el aviso o cambiar de pestaña no lo quita. «Volver a leer el pedido» relee a mano, que es la salida en un teléfono sin cuenta. Pruebas: `useSession.test.ts` («una lectura que falla…»: sigue en `true` al borrar el aviso y vuelve a `false` con la lectura buena) y `OrdersComponents.test.ts` «A (R2 definitiva)». |
| 2 | Entrega volvía con «Falta cobrar» y «Cobrar ahora»; Cancelar decía $40 | **Real.** | Con la lectura pendiente, Entrega dice «El saldo se ve al volver a leer el pedido.», sin cifra ni cobro, y no confirma. Cancelar no muestra lo pagado y no confirma (`src/ui/OrderOutcome.tsx`). Prueba «Blocker 2 (R2 definitiva)». |
| 8 | «1 2 » y «1 2 3» daban 12 y 123 | **Real.** | La entrada se valida entera antes de leerse. Lo legible se normaliza; dos números tecleados quedan escritos y marcados; pegados sobre otra cantidad, se rechazan (`src/ui/stepperState.ts`). La prueba falla con la versión anterior. |
| 14, Q | La prueba de humo salía bien con discrepancias | **Real.** | La corrida termina con código 1 si hay tomas fallidas o una línea «FAIL» en el índice (`scripts/capturar-aspecto.mjs`). Con `MACA_HUMO_FALSO=1` se espera un centavo de más y la corrida falla, como demostración. |
| N | «Ya revisé el importe» saltaba el excedente nuevo | **Real.** | La confirmación vale para ese importe sobre ese saldo; si llega otro pago, se vuelve a preguntar (`overpayment`). Prueba en `OrdersComponents.test.ts`. |
| O | Con $20 a favor, sumar $1 decía «quedan $1.00» | **Real.** | Dice el total a favor tras el pago: $21.00. |
| P | «Falta $480.00» sobre «El pedido está cancelado» | **Real.** | En un cancelado la hoja no muestra lo que falta. |
| 6 | «Guardado · hora» sin red, con la descarga retenida | **Real.** | Fable decidió: sin red y sin nada pendiente se muestra «Sin conexión» a secas, con el ícono de la nube y sin palomita (tono `calm`; la palomita queda solo para «Guardado»). La línea dice «Todo lo anterior ya está en la cuenta. Lo nuevo se guardará en este teléfono hasta que vuelva la red.». Con el primer cambio pasa a «Sin conexión · 1 solo aquí» (`src/ui/saveStatus.ts`). La prueba de `saveStatus.test.ts` falla con la versión anterior, y la prueba de humo 613 comprueba el texto exacto. |

## Tercera revisión de Reemplazo Astra sobre `f2e15180` (R3, 15 dic): respuesta

| Nº | Hallazgo | ¿Real? | Arreglo y prueba (rutas desde `product/app/`) |
|---|---|---|---|
| 2 | La agenda decía «Falta $480.00» y el cancelado «Pagado $625.00» con la vista sin releer | **Real.** | `agendaAmount` recibe `viewStale` y dice «Saldo por leer» en vez de una cifra (`src/ui/OrdersScreen.tsx`). En el cancelado, la rama con lectura pendiente va antes: «Lo pagado se ve al volver a leer el pedido.», el acuerdo y «Volver a leer el pedido». El historial de movimientos, que sale de la misma lectura vieja, también espera (`src/ui/OrderDetail.tsx`). Pruebas: «Major 2 (R3)», dos, en `OrdersComponents.test.ts`. |
| R | Los textos «volver a entrar» eran falsos | **Real.** | El detalle y el aviso del pago dicen «El saldo se ve al volver a leer el pedido.». `REFRESH_FAILED` dice «Lo guardé, pero no pude volver a leer lo que ves; puede estar viejo.» (`src/shell/session-action.ts`). |
| S | Entrega no ofrecía releer; el botón apagado hablaba de saldo; faltaba la causa | **Real.** | Entrega tiene «Volver a leer el pedido», y su botón apagado es «Confirmar entrega». «Anotar pago», el pie, Entrega y «Confirmar cancelación» dicen debajo «Se activa al volver a leer el pedido.». Prueba «R y S (R3)». |
| T | `reread` vacío y «Confirmar cancelación» sin `stale` dejaban todo en verde | **Real.** | Una prueba de `useSession.test.ts` recorre «Volver a leer el pedido» con fallo (sigue pendiente, vuelve el aviso) y con éxito (se apaga y lee). «T (R3)» parte de un acuerdo ya elegido. Comprobado que cada una de las dos alteraciones rompe una prueba. |
| Guardar todo ahora sin red | Minor, fuera del pedido de esta ronda | Anotado | Queda para lote 6, junto con el arranque sin red (Pregunta). |

## QA del PR sobre `1a970b5f` (R4, 15 dic): cierre

La revisión R4 dejó 0 Blocker y 0 Major. Fable contestó las dos preguntas de R3. Rutas desde `product/app/`.

| Nº | Pedido | Arreglo y prueba |
|---|---|---|
| Historial | Se queda el título y debajo va una línea, sin cifras | «Historial del pedido» con la línea «El historial se ve al volver a leer el pedido.» (`src/ui/OrderDetail.tsx`, `OrderMovements`). |
| Aviso | Es un estado y no un evento; no habla en primera persona | `REFRESH_FAILED` dice «Tu cambio se guardó, pero esta pantalla puede mostrar datos anteriores.». `src/ui/StaleViewNotice.tsx` lo dibuja mientras `viewStale` siga activo, con «Volver a leer», o con «Volver a leer el pedido» en el detalle, Entrega y el comprobante. No tiene temporizador. Solo lo quita una lectura que funcione. |
| S | «Comprobante del pedido» y «Ver pagos» no decían su causa | Cada botón apagado (Anotar pago, Comprobante, Ver pagos, el paso del pie, Entrega y Confirmar cancelación) tiene la causa debajo. Quitar cualquiera de las cuatro causas del detalle rompe una prueba; lo comprobé una por una. |
| Y | La agenda decía «Saldo por leer» sin aviso | La agenda muestra el mismo aviso fijo con «Volver a leer». Prueba «Y» en `OrdersComponents.test.ts`. |
| Alcance | Fable acepta el aviso fijo solo en pedidos y agenda; extenderlo va al lote 6 | En las demás pantallas, el mensaje normal de relectura fallida dice el mismo texto, «Tu cambio se guardó, pero esta pantalla puede mostrar datos anteriores.», para que nadie repita el cambio. Prueba en `src/shell/floristError.test.ts`. |

## R5 y la integración de main (15 dic)

Rutas desde `product/app/`.

| Nº | Hallazgo | Arreglo y prueba |
|---|---|---|
| AA | «Volver a leer» no se veía ocupado ni decía si fallaba; dos paneles repetían el aviso en rojo | El botón dice «Leyendo…» mientras lee, y si falla aparece «No se pudo volver a leer. Prueba otra vez.» (`src/ui/StaleViewNotice.tsx`, `rereadLook`). `reread` devuelve si funcionó. «Continuar sin anticipo», «Motivo del cambio», el detalle y las hojas usan `screenMessage`, que nunca repite el aviso. Quitar el filtro del detalle rompe una prueba, y otra prohíbe `{api.message !== ''` en esos archivos. |
| SDD | La spec pedía siempre «Pago de $X anotado · Saldo $Y» y no cubría el excedente ni la vista sin releer | El requisito suma «Pagado de más $Z», la confirmación del excedente y la vista sin releer, con dos escenarios nuevos y sus filas en el mapa. «Settling the balance» cita también la prueba que comprueba que, sin saldo, no hay otro cobro. |
| Integración | El #401 trae su propio indicador de guardado | `saveStatus.ts` tiene la única decisión (`saveStateOf`) y el único texto (`saveStateText`, `OFFLINE_EMPTY_DETAIL`); el `SaveIndicator` del sistema los usa. Una prueba de `src/ui/system/Pills.test.ts` compara las dos salidas en todas las combinaciones y comprueba que la palomita va solo con «Guardado». La evidencia del lote 1 pasa a ser E-081. |
