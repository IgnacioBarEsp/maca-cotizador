# Agenda y gestión de pedidos · #531

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/531) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Apartado](E-529-apartar-web.md).

## Elección anterior a la implementación

Ignacio eligió el HTML v1.17 como referencia exclusiva. P-104 conecta F-07, F-08 y F-09 con la variante web de taller. Las referencias son `agenda`, `agCalendar`, `agTools`, `agendaList`, `agRow`, `detail`, `payDialog` y `receiptData`. En #529 se ve un resumen del pedido apartado. La pestaña Agenda aún devuelve un aviso. El destino es la ficha recuperada desde el mismo pedido y desde la agenda.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-104. Agenda y pedido de v1.17, en la variante web del taller. |
| Huecos | Fecha, filtros, entregas y búsqueda de folio. En escritorio el calendario acompaña la lista. En móvil se abre desde la fecha. El detalle separa entrega y pagos. |
| Alcance | La fila abre el pedido. El siguiente paso y el comprobante se mantienen al pie. Registrar un pago permite anular ese movimiento. Las salidas y entregas se confirman en el pedido. |
| Símbolo | Fechas con texto, importe, estado y folio. No depender del color. Objetivos de 48 px y foco visible. |
| Familia | Tinta y papel, Caslon y Jakarta. Estructura del HTML v1.17. La confirmación identifica pedido, importe y efecto. |

Se usan datos y fotos sintéticos en el ensayo. El comprobante no muestra costos, direcciones, notas, credenciales ni el nombre de quien recibió un pago. No se envía nada durante la verificación.

## Alcance y diferencias

DeepSeek V4.1 Flash 1214 mediante OpenCode Go implementó la variante, los controles del motor y sus pruebas. Codex dirigió, revisó y verificó. El cambio usa registros existentes y no incorpora una migración ni un servicio externo. Los cambios del taller se guardan en la sesión. La agenda lee los pedidos que tienen una reserva válida y corresponden a la versión aceptada de su cotización.

Las reglas «Semana» y «Anotar pago» del HTML difieren de las anteriores. En este taller se cuentan siete días desde hoy y se rechaza un importe mayor a la deuda, según `rangeOrders` y `savePay` de v1.17. Ver [decisiones aplazadas](../descartadas.md). La ficha de reparto muestra datos que no deben salir ni en el comprobante ni en la lista general. Solo esta última conserva la zona en lugar de la calle.

## Revisión y pruebas

- El primer recorrido en Edge se detuvo al intentar marcar listo. El paso se obtenía del texto visible. Se cambió para usar el estado guardado del pedido.
- La primera entrega en WebKit llegó al comprobante y falló en «Pago completo». La cola de sincronización no indica una deuda. El comprobante usa el total y los movimientos vigentes.
- La lectura independiente detectó una ventana entre la revisión del saldo y la escritura. El motor espera la comprobación dentro de la cola de mutaciones antes de persistir. Se conserva el control síncrono anterior. Una prueba suspende esa comprobación, agrega una segunda escritura, rechaza la primera y verifica que solo la segunda persiste.
- PASS en tipos del dominio y servidor. Dominio 551/551 y Worker local 345/345. El mensaje de interrupción de workerd corresponde al ensayo de corte. Los scripts del servidor en Windows dieron 124 PASS, 7 FAIL y 1 SKIP de firma y publicación Android por entorno Bash y keytool. Comprobar por separado en Linux.

## Evidencia de aplicación

WebKit móvil emulado a 390 × 844 y Edge a 1366 × 850. Prueba sintética en la aplicación exportada con IndexedDB cifrada y sin conexión a clientes. Comando de recorrido en `product/app` con `MACA_BOOKING_TEST=1` y `node scripts/test-workshop-quote-117.mjs`. El control sin la variante conserva la aplicación anterior.

1. La búsqueda por folio devuelve un solo pedido. Edge recupera la cuenta tras bloquear y vuelve a la misma venta. La ficha concuerda con el día y la modalidad seleccionados, incluso al abrir desde la cotización.
2. Anular el anticipo devuelve el saldo al total y no permite anularlo dos veces. En Edge el anticipo es de $3.12 y quedan $12.48. En WebKit el envío cuesta $1.01 y el anticipo de $3.32 deja $13.29. El intento de cobrar por encima del saldo no genera movimiento.
3. La recolección y el envío se completan con saldo cero. Se valida la preparación, el cambio a listo y, en envío, la salida a ruta. Se rechaza una entrega con fecha futura. El diálogo distingue quien recibe el ramo de quien registró el pago.
4. El comprobante muestra el folio y el pago completo sin nombre de cliente ni dirección. Edge muestra $15.60 y WebKit $16.61. No se envió ningún comprobante. La prueba de envío por WhatsApp y el dispositivo físico siguen pendientes.

Revisión de código y diseño por un asiento independiente. Se corrigieron también los bloqueos ante conflictos del mismo folio, las cifras antiguas tras fallos de lectura, la reversión de pagos en cancelados y los controles de contraste y foco. En una segunda ronda la actualización por sondeo cerraba la entrega en WebKit. Ahora se distingue un cambio de datos de una lectura idéntica. Una nueva lectura conserva la selección y la escritura se vuelve a comprobar con los datos vigentes.

Las advertencias de WebKit sobre `interactive-widget` corresponden a una directiva de viewport ignorada. La verificación no sustituye un iPhone físico. El cambio de finales de línea CRLF a LF es el de Git en Windows.

## Reversión

Si falla la recuperación, se mezcla información o no coincide el saldo, desactivar la variante del taller para la web y volver al paquete de control. Conservar la sesión y la cola. Revisar historial y folio antes de repetir un pago. No eliminar ni recrear el pedido.

### Resultado local

PASS en tipos de aplicación, 2.272 pruebas de aplicación y 63 de scripts. PASS en ambos recorridos completos con el paquete web v5. Se probaron dos casillas consecutivas de preparación en envío, se comprobó que la calle no sale en Agenda y se corrigió la lectura del evento al actualizar cada casilla. La recarga de cambios del taller limpia el aviso del saldo anterior. Se corrigió el borde de búsqueda a #6f7f8f. El control independiente releyó estas tres correcciones sin bloqueantes ni mayores abiertos. Queda como detalle menor la proximidad de las dos equis al buscar en móvil, una para cerrar y otra para borrar, ambas con nombre accesible.

Referencias locales en `contraste-1214-20261217` de la máquina de ensayo. Capturas sintéticas `531-shots-edge5` y `531-shots-webkit5` para detalle, agenda, diálogo de pago y recibo. Comparación con el resumen de #529. Registros `531-e2e-control.log`, `531-e2e-edge5.log`, `531-e2e-webkit5.log`, `531-a3-app.log`, `531-shared-gate.log` y `531-server-gate.log`. El envío real y el alta de producción quedan fuera de este encargo.

Prueba adicional de WebKit en 360 × 800 con la fuente de raíz al 200 %. La primera captura mostró un salto de línea dentro de la palabra Agenda. Se ajustó el espacio de las flores según la escala del texto. Se conserva el ensayo sintético en `synthetic-zoom-531.mjs` fuera del repositorio. PASS del recorrido y del control de ancho en v6. En la captura `531-shots-zoom6` el título vuelve a caber. A esta escala extrema el selector cerrado abrevia el final de «Todos los pedidos». Observación menor.
