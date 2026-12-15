# Lote 1 · capturas de antes y después

A 360 × 800, con datos ficticios de la fixture. «Antes» es la toma del paquete de la auditoría (#390); «después» la recaptura de este lote con `capturar-aspecto*.mjs`. La lista de veredictos está en [V-LISTA-LOTE1.md](../V-LISTA-LOTE1.md).

| Nº | Qué muestra | Antes | Después |
|---|---|---|---|
| 03 | Cotización: importes en un formato | [antes](03-antes.png) | [después](03-despues.png) |
| 06 | Detalle de pedido (imagen estable, V14) | [antes](06-antes.png) | [después](06-despues.png) |
| 32 | Guardado y avisos: «3 por resolver» = 3 filas (V4); el rechazo dice «Bórralo aquí y vuelve a crearlo con otro nombre» | [antes](32-antes.png) | [después](32-despues.png) |
| 33 | Catálogo con avisos | [antes](33-antes.png) | [después](33-despues.png) |
| 36 | Copias por recapturar cuentan: «2 por resolver» (V3) | [antes](36-antes.png) | [después](36-despues.png) |
| 102 | Acceso: correo inválido | [antes](102-antes.png) | [después](102-despues.png) |
| 103 | Acceso: clave equivocada (V10) | [antes](103-antes.png) | [después](103-despues.png) |
| 104 | Acceso: cuenta inexistente | [antes](104-antes.png) | [después](104-despues.png) |
| 105 | Acceso: sin red (V10) | [antes](105-antes.png) | [después](105-despues.png) |
| 108 | Acceso: enlace enviado sin error heredado | [antes](108-antes.png) | [después](108-despues.png) |
| 118 | Crear cuenta con un correo que ya tiene cuenta y otra contraseña: «Correo o contraseña incorrectos.» (simulador corregido) | [antes](118-antes.png) | [después](118-despues.png) |
| 203 | Editor: «+» una flor; sin interruptor de temporada sin precios de temporada (V6) | [antes](203-antes.png) | [después](203-despues.png) |
| 204 |  | [antes](204-antes.png) | sin toma: el interruptor ya no aparece (ver 203) |
| 211 | Ramo especial: buscar escribe en el buscador (V13) |
| 212b | Cantidad: escribir «2abc» deja «2» (punto 8) | — (toma nueva) | [después](212b-despues.png) | [antes](211-antes.png) | [después](211-despues.png) |
| 224 | Apartar: «Sugerido $X» y una salida llena (punto 6) | [antes](224-antes.png) | [después](224-despues.png) |
| 230 | Detalle antes de cobrar | [antes](230-antes.png) | [después](230-despues.png) |
| 231 | Hoja «Anotar pago» con «Falta» arriba (punto 1) y «Completar anticipo» que descuenta lo pagado | [antes](231-antes.png) | [después](231-despues.png) |
| 232 | «Liquidar restante · $480.00» | [antes](232-antes.png) | [después](232-despues.png) |
| 233 | Fecha y nota | [antes](233-antes.png) | [después](233-despues.png) |
| 234 | Cobrado: «Pago de $480.00 anotado · Saldo $0.00» (V1) | [antes](234-antes.png) | [después](234-despues.png) |
| 235 | Historial de pagos (V18) | [antes](235-antes.png) | [después](235-despues.png) |
| 239 | Comprobante en la misma sesión, después de liquidar: «Pagado ✓» | [antes](239-antes.png) | [después](239-despues.png) |
| 320 | Hoja de cancelación con folio y «Pagado» (punto 2) | [antes](320-antes.png) | [después](320-despues.png) |
| 321 | Cancelado: «Pagado $40.00» y su acuerdo, sin cobrar ni entregar (V2) | [antes](321-antes.png) | [después](321-despues.png) |
| 322 | Detalle con pagos | [antes](322-antes.png) | [después](322-despues.png) |
| 323 | Historial abierto (V18) | [antes](323-antes.png) | [después](323-despues.png) |
| 328 | Precios: fila quitada | [antes](328-antes.png) | [después](328-despues.png) |
| 329 | «Descartar cambios» repone la fila (V9) | [antes](329-antes.png) | [después](329-despues.png) |
| 330 | Deshacer | [antes](330-antes.png) | [después](330-despues.png) |
| 412 | Guardado y avisos al día: «Guardado · hora» | [antes](412-antes.png) | [después](412-despues.png) |
| 436 | Ayuda › Cómo sale el precio | [antes](436-antes.png) | [después](436-despues.png) |
| 437 | Tarifas con su porcentaje real: «Al 67 %» y «Al 65 %» (V5) | [antes](437-antes.png) | [después](437-despues.png) |

## Prueba de humo del piloto

Una sola sesión con la cuenta de Ana Ficticia, como en el piloto:
- cotizar Ramo Luna (en la fixture cuesta $780.00, no $1,040.00), enviarla, aceptarla y apartar con el anticipo sugerido;
- cobrar el resto con doble toque y Enter repetido sobre «Guardar pago»: queda un solo pago;
- ver el historial, «Guardado y avisos» con red y luego sin red con la vista abierta;
- revisar la agenda, donde queda 1 aceptada sin pedido, la de la fixture;
- entregar sin red, abrir el comprobante y volver a Ajustes sin red;
- recuperar la red con «Guardar todo ahora», y comprobar que la hora de «Guardado» se mueve;
- abrir la ficha de la clienta.

Las cifras salen del total. La prueba también rechaza los textos fuera de la lista cerrada. Se corre con `MACA_ASPECTO_SOLO=humo node scripts/capturar-aspecto.mjs <carpeta>`. Cada aserción lee solo su hoja, su fila o su aviso (Astra R2, 14). Dio 26 de 26 PASS, sin tomas fallidas.

- [humo-600-cotizar-ramo-luna](humo-600-cotizar-ramo-luna.png)
- [humo-601-para-la-clienta](humo-601-para-la-clienta.png)
- [humo-602-tarjeta](humo-602-tarjeta.png)
- [humo-603-enviada](humo-603-enviada.png)
- [humo-604-aceptada](humo-604-aceptada.png)
- [humo-605-apartar](humo-605-apartar.png)
- [humo-606-apartar-fecha-y-anticipo](humo-606-apartar-fecha-y-anticipo.png)
- [humo-607-pedido](humo-607-pedido.png)
- [humo-608-cobrar](humo-608-cobrar.png)
- [humo-609-cobrar-liquidar](humo-609-cobrar-liquidar.png)
- [humo-610-cobrado](humo-610-cobrado.png)
- [humo-611-historial](humo-611-historial.png)
- [humo-612-guardado-con-red](humo-612-guardado-con-red.png)
- [humo-613-sin-red-vista-abierta](humo-613-sin-red-vista-abierta.png)
- [humo-614-agenda](humo-614-agenda.png)
- [humo-615-entregar](humo-615-entregar.png)
- [humo-616-entregado](humo-616-entregado.png)
- [humo-617-comprobante](humo-617-comprobante.png)
- [humo-618-guardado-sin-red](humo-618-guardado-sin-red.png)
- [humo-619-guardado-de-vuelta](humo-619-guardado-de-vuelta.png)
- [humo-620-ficha](humo-620-ficha.png)
