# E-057 — Cotizar y Enviar P-06 A

El 10 de diciembre de 2026 se cerró el [cambio #253](../../../openspec/changes/archive/2026-12-11-redesign-quote-flow/design.md#evidencia-local). Los recorridos de Cotizar, Pedidos y Clientas se repitieron en Edge, a 360 × 800 y a 320 × 640, con personas ficticias. La revisión web sigue el alcance de [E-037](E-037-house-notices-cards-and-pills.md) y [E-039](E-039-app-soul-foundations.md).

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Revisión visual | PASS · Edge | Se cotejaron capturas de cada momento de la tarjeta con la maqueta A de la ronda 1, los tokens y los patrones de 08. La pregunta de «Ya la mandé», añadida tras la segunda revisión, se miró a 360 px, igual que «Por revisar» y el pedido que la cuenta no tomó, añadidos tras la tercera. |
| Elegido por delegación | P-06 A | [P-06](../ux/11-galeria.md#pantallas), registrada por el orquestador tras las críticas locales de gemma-26b y glm-4.7-flash, que prefirieron A. |
| Huecos y distancia | PASS | El botón va pegado a la tarjeta que mueve y su vuelta atrás, en la línea siguiente. Las preguntas se abren en el lugar de su fila. |
| Alcance de los patrones | PASS | Un botón de contorno por pantalla y lo demás en texto. Sin hojas, ventanas ni pie fijo. Divisores solo con cuatro filas o más. |
| Símbolos | PASS | Un dorado, el total de la tarjeta. El rojo, solo en «Cancelar cotización». |
| Familia | PASS | Crema plana, serif para el título y sans para verbos; la misma tarjeta que P-03 y el nombre «Apartar el pedido» de P-02. |
| Palabras ciertas | PASS · Edge | Ningún texto ni nombre hablado afirma que el mensaje salió. El regreso de la hoja tampoco suena ni vibra; el logro queda en «Ya la mandé». |
| Teclado, foco, nombres y roles | PASS · Edge | El foco vuelve a la acción que abrió cada pregunta, el resultado vive en una región hablada y los objetivos miden 48 px. |
| Texto ampliado | PASS · Edge | A 320 × 640 con el texto al 200 %, sin desplazamiento lateral ni palabras partidas. |
| Toques | PASS · medidos | F-01 usual 9 (antes 10). F-05, 3 · 10 (antes 3 · 11). De Cotizar a «Apartar el pedido» cuando la clienta contesta, 3. |
| Varios toques en el mismo lugar | PASS · Edge | Con 60 a 700 ms entre toques, «No la mandé» deja la cotización en borrador y «Ya la mandé» la deja por responder. Una vencida no estrena vigencia sin «Enviar», y «Sí, la mandé» la deja idéntica a como estaba. |
| Precios que cambiaron | PASS · Edge | Tras «No la mandé», vencida o no, la tarjeta dice «Por revisar» y lleva al aviso del editor. «Enviar» no aparece hasta pasar por ahí. |
| Dos teléfonos | PASS · workerd y Edge | Uno acepta sin conexión y aparta con anticipo; el otro toca «No la mandé». La cotización aceptada, el pedido y el pago quedan en la cuenta y en los dos. Si el otro además la corrigió, la envió otra vez, la rechazó o la canceló, el pedido sigue completo en «Pedidos por revisar», con el motivo, y su anticipo en «Pagos por revisar». Anotar el anticipo en otro pedido no quita la captura. Vale para todo rechazo `invalid` al crear un pedido. Los cambios y pagos rechazados después, la venta en tienda y los «recuperados» siguen pendientes en [#262](https://github.com/IgnacioBarEsp/maca-cotizador/issues/262). |
| Estados de error y de conexión | PASS · Edge | Hoja cerrada, hoja que no abre, regreso después de medianoche, fallo al guardar o al deshacer el envío, toque segundos después de medianoche, cambio de la socia e imagen que no se pudo preparar. |
| Servidor | PASS · workerd | La corrección limpia solo lo que escribió el envío, llega al segundo teléfono y queda en `change_log` con su autor. Ocho operaciones que intentan colar otro cambio se rechazan con su motivo. El Worker desplegado queda en SKIP hasta publicar. |
| Hoja de Android, WhatsApp, sonido, lector de pantalla y Galaxy S21 | SKIP | Sin medir en un teléfono. El código real de compartir se probó en Edge con una hoja simulada que contesta `CANCELED`. Lo demás pasa al lote de pruebas en el S21, [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254). |
| Pruebas de regresión | PASS | Vitest: App 701 pruebas en 61 archivos, con el contrato de flujos al día; Worker 164 en 18, más 7 de respaldo, con el aviso de `workerd` ya clasificado en [E-054](E-054-security-hardening.md); Shared 116 en 12. TypeScript sin errores. En Edge, los 20 recorridos de la app: `test-quote-flow` (21 de 21), `test-quote-share-android` (6 de 6) y los de Pedidos, Clientas, Catálogo, Precios y Ajustes. |
| Rollback | PASS | Una copia aislada de `3afb488` pasó App 675, Worker 155 y Shared 116. La app anterior leyó, editó y reenvió cotizaciones ya regresadas con «No la mandé», antes y después de vencer. El Worker anterior sirvió y aceptó esa misma ficha, y rechazó «No la mandé» de un APK más nuevo sin cambiar el registro: por eso el APK se regresa antes que el Worker. También admitió la aceptación que repite lo del envío, añadida tras la tercera revisión. El change no añade campos guardados. |

## Revisión adversarial

| Revisión | Hallazgos | Cierre |
|---|---|---|
| Primera, código y diseño, contexto limpio, sobre `314a9be` | 1 Blocker, 1 Major, 9 Minor, 2 Question | Blocker: la biblioteca contesta «cancelada» en Android aunque se elija WhatsApp, y la cotización quedaba como no enviada. Major: la pantalla afirmaba el envío y la corrección desaparecía al salir. Corregidos en `b31ffd4`, con siete Minor; los otros dos y las preguntas quedaron explicados en el diseño. |
| Segunda, sobre las correcciones, contexto limpio, en `b31ffd4` | 0 Blocker, 0 Major, 4 Minor, 1 Question | Minor 1, el doble toque, y Minor 4, un texto de la spec, corregidos. La pregunta del sonido se resolvió: el regreso de la hoja calla. Minor 2 y 3, aceptados. |
| Tercera, de código y solo de lectura, también en `b31ffd4` | 2 Major, 4 Minor, 2 Question | Major 1: un pedido pagado quedaba fuera si el otro teléfono tocaba «No la mandé»; se conservaba el pago, no los datos del pedido. También pasaba en `main` al rechazar o cancelar. Major 2: se reenviaba con precios de antes, sin aviso. Los dos y tres Minor, corregidos con pruebas que fallaban antes; el sonido tardío ya estaba resuelto. Detalle en el [diseño](../../../openspec/changes/archive/2026-12-11-redesign-quote-flow/design.md#tercera-lectura). |

**Aceptado.** Si la app elegida recibe solo la imagen, faltan el saludo y un texto que copiar; la imagen trae todos los datos y «Copiar texto» sería otro change. «Quedó por responder.» repite el título, y «Vencida · del 10 de diciembre» convive con la vigencia de la tarjeta: los textos se revisan con las floristas en [#63](https://github.com/IgnacioBarEsp/maca-cotizador/issues/63). Una hoja cerrada en Android queda «Por responder» hasta que ella toque «No la mandé». El servidor no pone límite de tiempo a esa corrección y `change_log` guarda quién y cuándo, sin los valores anteriores.

Un teléfono con la app anterior no repite lo del envío al aceptar: hay conflicto y esa versión no recupera el pedido completo. Los dos teléfonos se actualizan juntos.

Las correcciones de la tercera revisión las respaldan sus pruebas, que fallan con el código anterior, no una cuarta lectura. Las capturas y los informes se conservan fuera del repositorio.
