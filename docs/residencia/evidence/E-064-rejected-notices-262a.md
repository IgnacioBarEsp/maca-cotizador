# E-064 — Lo que la cuenta rechazó llega a la florista, con qué fue y cómo corregirlo (#262, parte A)

Fecha: 11 de diciembre de 2026. Issue: [#262](https://github.com/IgnacioBarEsp/maca-cotizador/issues/262). Rama: `nube/262a-avisos`, sobre `bc81ab9` (main con P-06), con `nube/253-pruebas-revision` fusionada. El cambio de cuenta y P-13 van aparte, en `nube/262b-cambio-cuenta` (E-070).

## Resultado

| Caso | Antes | Ahora |
|---|---|---|
| M1: aviso de un cambio de pedido rechazado | «Pedido.» | «Pedido D1-0007 …» |
| M2: pago rechazado por inválido | Quedaba enterrado | Espera en «Pagos por revisar» |
| M3: registros perdidos al restaurar el servidor | Nadie los leía | «Se perdió al restaurar tu cuenta» los lista con «Ya lo volví a capturar» |
| Aviso de un pago rechazado | «Pago. Este pago no se sumó…» | «Pago de $350.00, del 8 de diciembre, en efectivo. …» y la revisión muestra fecha y forma de pago |
| Pago rechazado por fecha futura | Al anotarlo volvía a fallar con la misma fecha | La revisión pide el día en que se recibió y anota con ese |
| Dos teléfonos con el mismo rechazo | Nada avisaba | Antes de volver a capturar: «Ya hay un pago igual en …» o «Ya hay un pedido igual en tu cuenta: …». Solo avisa |
| n1: «No la mandé» y «Ya la mandé» | La aceptación caía en conflicto | Vale solo si receta, precios, clienta y textos son los de la versión aceptada |
| n1: misma fecha de envío y otro precio o receta | (revisión de Codex) Se aceptaba | Conflicto: el pedido y su pago quedan por revisar |
| n2: el teléfono que tocó «No la mandé» | No se enteraba | «Tu socia ya tenía la respuesta de la clienta: «…» quedó aceptada.» |
| q1: sin catálogo cargado | «Quedó lista para enviar.» | Dice que los precios no se revisaron; se puede enviar igual |

## Cómo se comprobó

- n1: la aceptación repite `ACCEPTED_VERSION` (lo congelado al enviar más la clienta). Pruebas del Worker con dos teléfonos: misma fecha y otro precio, misma fecha y otro título, y app anterior que no repite la versión; las tres quedan en conflicto. «No la mandé» y «Ya la mandé» sin cambios sigue valiendo.
- M3: un `SyncEngine` real cambia de época con `MemoryRecordStore`; la prueba lee la sección que dibuja la pantalla (`recoveredSection`), no busca texto en el código. Quitar la fila deja las demás.
- Pago con fecha futura: `reconcilePayment` con la misma fecha falla; con el día corregido queda anotado con ese día.
- Pago o pedido igual: mismo importe, día y forma de pago; o misma descripción, día de entrega y total.

## Comprobaciones

- app: `tsc` sin errores; `npm test` 63 archivos y 714 pruebas, más 9 de `node --test`.
- shared: `tsc` sin errores; 12 archivos y 116 pruebas.
- server: `tsc` sin errores; `npm test` 18 archivos y 169 pruebas, más 7 de `node --test`.
- `quote_not_accepted` y `engine.ts` sin tocar.
- Tras fusionar `main` (`465f043`) el 11 de diciembre: app 64 archivos y 736 pruebas, shared 116, server 169, los mismos `node --test`, `export:web:local`, y los gates de project-os (sync, opsx, doctor, deuda) y `openspec:validate` en verde.

## Tras fusionar P-07 (`5332fde`, #277)

- Los avisos de «Tu cuenta» siguen el diseño de P-07: se agrupan por ficha y se quitan con «Deshacer» hasta salir de la pantalla. #262 conserva dentro de ese diseño el folio del pedido (M1) y el importe, la fecha y la forma del pago rechazado (M2).
- M3 pasa al mismo diseño: «Ya lo volví a capturar» deja la línea «Quitaste el aviso de pedido D1-0007.» con «Deshacer», y la fila se borra al salir de «Tu cuenta», sin tapar el mensaje de la pantalla siguiente.
- El aviso de n2 solo se busca tras una sincronización que trajo algo; el sondeo quieto de #233 no lee nada más.
- app 67 archivos y 814 pruebas, más 15 de `node --test`; shared 125; server 169, más 7; `tsc` en los tres; `export:web:local`; gates de project-os y `openspec:validate` en verde.

## Límites

- El servidor no guarda el contenido de las revisiones: n1 compara la versión que repite el teléfono con la actual. Si la socia cambió algo y luego lo regresó igual, cuenta como la misma versión, que es lo que la clienta tiene.
- El aviso de pago o pedido igual compara campos; dos pagos legítimos del mismo importe, día y forma también lo muestran. Por eso no bloquea.
- Sin recorrido en navegador: el entorno de la nube no tiene uno.

## Rollback

Revertir los commits de la rama. Ningún dato nuevo se guarda en la cuenta: la aceptación solo repite campos que ya tenía.
