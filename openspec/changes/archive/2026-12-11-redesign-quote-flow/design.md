## Context

P-06 rediseña Cotizar y Enviar por sus flujos F-01 (cotizar desde un ramo) y F-05 (enviar y dar seguimiento) de [10 Flujos](../../../../docs/residencia/ux/10-flujos.md). La variante A de la ronda 1 se eligió por delegación con los ajustes de la ronda 2 para la [galería](../../../../docs/residencia/ux/11-galeria.md). La línea base está en [brownfield-baseline.md](brownfield-baseline.md).

## Goals / Non-Goals

Objetivo: que «Por responder» diga la verdad, que el botón sea el siguiente paso y que cada gesto tenga vuelta atrás. No cambian la tarjeta de la clienta, el texto compartido, el editor, la portada, «Tus cotizaciones», el esquema ni el protocolo.

## Qué avisa Android al compartir

Verificado el 10 de diciembre de 2026 en la documentación y en el código instalado (Expo SDK 57, React Native 0.86.3, react-native-share 12.3.1):

| Camino | Qué avisa Android | Fuente |
|---|---|---|
| Solo texto, `Share.share` de React Native | Siempre resuelve `sharedAction`. `dismissedAction` existe solo en iOS. No distingue cerrar la hoja de elegir una app. | [React Native, Share](https://reactnative.dev/docs/share); `Libraries/Share/Share.js` y `ShareModule.kt` del paquete instalado |
| Tarjeta en imagen, `Share.open` de react-native-share | `CANCELED` siempre, también al elegir WhatsApp. El aviso de la app elegida nunca llega: `TargetChosenReceiver` le pone componente explícito (`setClass`) a un receptor que solo se registra en ejecución y no está en el manifiesto. Al volver, `onActivityResult` recibe `RESULT_CANCELED`. | `TargetChosenReceiver.java`, `RNShareImpl.java` y `AndroidManifest.xml` del paquete instalado; [PR 1784](https://github.com/react-native-share/react-native-share/pull/1784), abierto |
| Navegador, `navigator.share` | Rechaza con `AbortError` si se cierra; resuelve al elegir destino. | [Web Share, W3C](https://www.w3.org/TR/web-share/); en Android, [`ShareHelper.java` de Chromium](https://chromium.googlesource.com/chromium/src/+/main/components/browser_ui/share/android/java/src/org/chromium/components/browser_ui/share/ShareHelper.java) sí recibe la app elegida y explica que, sin ese aviso, `RESULT_CANCELED` no sirve |
| iOS | `dismissedAction` en texto y `completed` en `completionWithItemsHandler`. La app no se publica en iOS. | [React Native, Share](https://reactnative.dev/docs/share); `RNShare.mm` del paquete instalado |

En ningún camino se sabe si el mensaje salió, y la app no lo afirma. En Android **todo** regreso es «no se sabe», con imagen o sin ella y diga lo que diga la biblioteca: pasa a «Por responder» con «No la mandé». Solo un error al abrir la hoja la deja lista. El cierre se cree únicamente en el navegador y en iOS, donde el contrato lo garantiza. No se parchea la biblioteca: aun corregida, seguiría sin decir si el mensaje salió. Se leyó en el código; falta verlo en el S21 ([#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254)).

## Decisions

| Decisión | Por qué |
|---|---|
| En Android, escribir cuando la hoja tapa la app; en el navegador, al volver | El regreso de Android no informa nada y esperar solo arriesga el dato: si el teléfono cierra la app detrás de WhatsApp, ya quedó «Por responder». Si la hoja no abrió, se deshace. En el navegador el cierre sí es confiable y no escribe nada. |
| La fecha y la vigencia son las del toque en «Enviar» | Volver después de medianoche ya no cambia la fecha que la clienta tiene en su tarjeta. |
| Palabras ciertas en los dos casos: «desde hoy», «del 6 de diciembre» si venció y «Quedó por responder.» | «Enviada hoy» y «Quedó como enviada.» afirmaban algo que la app no sabe. «Enviar otra vez» nombra el botón que se repite, no el mensaje. |
| «No la mandé» mientras nadie conteste, sin temporizador | Al enviar va bajo el botón, donde se acaba de actuar. Al abrirla después, o tras reiniciar la app, es una fila de texto bajo las respuestas: no compite con «Ya aceptó». Sale del estado guardado, no de la pantalla. |
| También en una vencida | Vencida es `enviada` con fecha pasada: si nunca salió, sigue siendo falso contarla como propuesta, y «Hacer otra versión» dejaría dos. El envío nuevo estrena fecha y vigencia. El servidor no pone límite de tiempo: rechazaría la corrección legítima de un teléfono que estuvo sin conexión y detendría lo que venga detrás. El riesgo, cambiar el precio de una que la clienta sí recibió, es el mismo antes de vencer; la dice una de las dos cuentas y `change_log` guarda quién y cuándo, sin los valores anteriores. |
| La imagen compartida vive 5 minutos tras el regreso de Android | Con el falso `CANCELED` se borraba al instante, quizá mientras WhatsApp la leía. Solo se borra enseguida si la hoja no abrió o el cierre es seguro. |
| No copiar el texto al portapapeles en Android | Dependía del nombre de la app elegida, que no llega. Copiar siempre pisaría lo que ella tenía copiado, también al cerrar la hoja, y el aviso «pégalo en el chat» sería falso. La imagen ya lleva el ramo, el total, la vigencia y el anticipo. Aplica también al comprobante del pedido, que usa la misma llamada. `expo-clipboard` quedó sin uso y se retiró: solo salen su línea y su entrada del lockfile. |
| Transición real `enviada` → `borrador` en el dominio y el Worker, limitada a limpiar `WRITTEN_BY_SEND` | La corrección debe llegar también a la otra cuenta. El servidor rechaza cualquier otro cambio en esa operación. |
| «Ya la mandé» como acción de texto bajo «Enviar» | Cubre lo que salió por otro medio sin competir con el botón. Sustituye al «Ya aceptó» que la maqueta ponía en el borrador. |
| El sonido y la vibración del logro, solo con «Ya la mandé» | Al volver de la hoja no se sabe si salió: celebrarlo lo afirmaría. «Ya la mandé» es palabra de la florista y conserva el momento que Ignacio eligió por oído (#116), «marcada como enviada». «Ya aceptó» sigue vibrando sin sonido, porque la canasta de «Apartar el pedido» suena un paso después. |
| Tras «No la mandé», «Ya la mandé» pregunta en su lugar «¿Sí la mandaste? Quedará como estaba.» | Las dos filas se sustituyen bajo el dedo. Un reloj solo cubre el doble toque rápido; la pregunta cubre cualquiera, porque el segundo toque cae en ella y no escribe. Por eso no es un «Deshacer» de un toque, aunque deshace: devuelve la cotización idéntica, con la fecha, la vigencia, el anticipo y la foto que tiene la clienta. Antes la fechaba hoy, y la app decía otra vigencia que la tarjeta enviada. Solo pregunta en esa visita; al abrir el borrador después, «Ya la mandé» actúa en un toque y la fecha hoy. |
| Con precios distintos a los de hoy, «No la mandé» lleva a «Por revisar» | La vista previa no pasa por el editor, donde vive el aviso: la tarjeta salía con precios y «antes $X» viejos y vigencia nueva. El botón es «Ajustar la cotización», con el mismo aviso debajo. Ella decide allí, con «Usar los precios de hoy» o sin cambiar nada. No hay «Enviar» con otro nombre: un toque repetido en «No la mandé» no debe abrir la hoja. Cuesta 2 toques más, solo en ese caso. |
| Aceptar repite lo que escribió el envío, y vale sobre un «No la mandé» ajeno | Un teléfono sin conexión acepta y aparta con anticipo; el otro la regresa a borrador. La clienta sí contestó, así que esa respuesta pesa más que «no la mandé». El servidor no adivina: el regreso debe ser el único cambio desde la revisión que vio el teléfono. Si además se editó, se envió otra vez, se rechazó o se canceló, hay conflicto. No se añade una pregunta a «No la mandé»: el daño se quita en su origen y el gesto es reversible (regla 9). |
| Un pedido que la cuenta no tomó se conserva completo | Con `quote_not_accepted` quedaba el pago suelto, y sin anticipo, solo un aviso genérico; resolverlo borraba la dirección, la fecha y el mensaje. Ya pasaba en `main` si la socia rechazaba o cancelaba la cotización. Ahora usa la recuperación de F-16 que existía solo para la cotización borrada, con el motivo. Vale para cualquier motivo `invalid` al crear el pedido: es la misma condición. El anticipo sale además en «Pagos por revisar», con el folio de su pedido, para anotarlo en el nuevo. Anotarlo no quita la captura, y «Ya lo revisé por separado» no aparece ahí porque la borraría; descartar el pedido con el anticipo pendiente nombra su importe. |
| El alta del pedido no espera a que se confirme la aceptación | Esperar solo sirve si el alta también se detiene cuando la aceptación queda en conflicto. Entonces un pedido pagado seguiría en la agenda de un teléfono sin llegar nunca a la cuenta, con un aviso genérico en Ajustes. Es más claro que pase enseguida a «Pedidos por revisar». Lo estudia [#262](https://github.com/IgnacioBarEsp/maca-cotizador/issues/262), con los demás rechazos. |
| Un toque pasada la medianoche vale con la fecha de la tarjeta | El reloj de la pantalla se actualiza cada 30 segundos. Si la tarjeta aún dice la vigencia de ayer, esa es la que recibe la clienta. |
| Tras «Ya la mandé», «No la mandé» va en su fila y no junto al resultado | El dedo queda sobre texto sin acción. Ella acaba de afirmarlo, así que la corrección no necesita estar al lado. |
| «Ya aceptó» y «No le interesó» con «Deshacer» y escritura diferida | Son respuestas habituales: deshacer pesa menos que confirmar. `aceptada` es terminal y sostiene el pedido, así que el modelo no retrocede; la respuesta espera en la pantalla y se escribe al salir, al seguir o al pasar a segundo plano. |
| «Cancelar cotización» conserva su pregunta | Es definitiva y poco frecuente. |
| Ignorar el toque que llega antes de 400 ms de un cambio de estado | El botón cambia de función en el mismo lugar: un doble toque no debe saltarse un paso. |
| Si la socia cambió la cotización, vale su cambio | La respuesta pendiente se descarta y se avisa «Tu socia cambió esta cotización. Revísala.». |
| «Apartar el pedido» en lugar de «Convertir en pedido» | Es el título de la pantalla que abre (P-02). |
| Regreso «Cotización» desde el pedido | La etiqueta ya no depende del estado. |

### Ajustes respecto de la maqueta A

- La maqueta llevaba «Ya aceptó» en «Lista para enviar»; lo cubre «Ya la mandé» seguido del botón.
- «Cancelar cotización» queda bajo el borde a 360 × 800: es la acción menos frecuente y la tarjeta de la clienta no se recorta para subirla.
- «Deshacer» y «No la mandé» comparten el lugar, justo bajo el botón.
- La app dice «enviar»; «la mandé» es la voz de la florista al contestar. Por eso conviven «Enviar», «Ya la mandé» y «No la mandé», y los avisos de la app ya no dicen «mandar».

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-06 A con los ajustes de la ronda 2 («No la mandé», «Ya la mandé», doble toque). gemma-26b local y glm-4.7-flash local prefirieron A; la rúbrica de 08 coincide. |
| Huecos y distancia | El botón va pegado a la tarjeta que mueve y su vuelta atrás, en la línea siguiente. El título dice el momento y la clienta antes de la tarjeta. |
| Alcance de los patrones | Un botón de contorno por pantalla. Lo demás es texto. Sin hojas, ventanas ni pie fijo. Divisores solo con cuatro filas o más. |
| Símbolos | Un dorado, el del total de la tarjeta. Las acciones de texto van en azul; el rojo, solo en «Cancelar cotización». |
| Familia | Crema plana, serif para el título, sans para verbos; la misma tarjeta que P-03 y el nombre que usa P-02. |

Reglas que se rompen: ninguna intencional.

## Revisión adversarial

Dos lecturas en contexto limpio, de código y diseño. La primera, sobre `314a9be`: 1 Blocker, 1 Major, 9 Minor y 2 Question; se corrigieron en `b31ffd4`. La segunda, sobre esa corrección: 0 Blocker, 0 Major, 4 Minor y 1 Question. Las correcciones de la segunda son posteriores a ella y las respaldan sus pruebas. Una tercera lectura, también sobre `b31ffd4`, encontró dos Major más; están abajo.

- **Minor 1, corregido.** Un doble toque en «No la mandé» la volvía a anotar, y a una vencida le daba vigencia nueva. Ahora el segundo toque cae en una pregunta o en texto. Se probó con 60 a 700 ms entre toques y con cuatro toques seguidos.
- **Minor 2, aceptado.** Si la app elegida recibe solo la imagen, faltan el saludo y un texto que se pueda copiar. La imagen ya trae todos los datos y no es una pérdida frente a `main`. «Copiar texto» sería una acción visible nueva y pide su propio change.
- **Minor 3, aceptado.** «Quedó por responder.» acompaña al título, pero es el único aviso hablado del resultado y no afirma el envío. «Vencida · del 10 de diciembre» puede leerse como la fecha en que venció; la tarjeta, justo debajo, dice la vigencia. Los textos se revisan con las floristas en [#63](https://github.com/IgnacioBarEsp/maca-cotizador/issues/63).
- **Minor 4, corregido.** El delta ya dice el texto real: «El texto quedó copiado; pégalo en el chat».
- **Question, resuelta.** Volver de la hoja ya no suena ni vibra; el logro queda en «Ya la mandé».

### Tercera lectura

Sobre `b31ffd4`, sin ejecutar pruebas: 2 Major, 4 Minor y 2 Question. Cada punto se reprodujo con una prueba que fallaba antes de corregirlo.

- **Major 1, corregido.** El pedido pagado que se quedaba fuera cuando el otro teléfono tocaba «No la mandé». El pago no se borraba, pero el pedido sí. La misma pérdida existía en `main` al rechazar o cancelar.
- **Major 2, corregido.** Enviar otra vez con precios de antes y sin aviso.
- **Minor 1, 2 y 3, corregidos.** «Ya la mandé» por error cambiaba lo que tiene la clienta; si no se podía deshacer el envío, faltaba «No la mandé»; y un toque tras la medianoche dejaba salir el mensaje con la cotización en borrador. Si la socia cambia el borrador en ese momento, sigue en borrador, a propósito, con un aviso que lo dice.
- **Minor 5, ya resuelto** en `b1d76a3`: ningún regreso de la hoja suena. Si Android tarda más de 1.5 s en abrir la hoja de texto, la cotización queda «Por responder» antes, sin otro efecto.
- **Question 1.** Escribir durante una sincronización es seguro: el motor lo pone en fila.
- **Question 2.** «No la mandé» no necesita historial propio: `change_log` guarda quién y cuándo, y para la florista es otra vez un borrador.

## Risks / Trade-offs

- **Orden de publicación.** `deploy-qa.yml` publica el Worker y la web en un solo paso, y su rollback regresa los dos. Solo el APK va aparte, y va después: un Worker anterior rechaza «No la mandé» con `bad_state_transition`, el teléfono lo muestra como aviso por revisar y retiene lo posterior de esa cotización.
- **Hoja cerrada en Android.** Queda «Por responder» hasta que ella toque «No la mandé». Es el costo de no adivinar; antes, la que sí se mandó quedaba como no enviada.
- **Tocar «No la mandé» por error.** «Ya la mandé» pregunta y la deja como estaba. Al salir de la tarjeta se pierde esa vuelta exacta: después, «Ya la mandé» la fecha hoy.
- **La socia cambia el borrador mientras sale el mensaje.** Queda en borrador con sus cambios y el aviso dice «Esta cotización cambió mientras la enviabas. Revísala y envíala otra vez.». Marcarla enviada congelaría un precio que la clienta no recibió.
- **Sincronización en curso al enviar.** La escritura espera su turno detrás de ella, así que no se mezclan. Si Android cerrara la app justo en esa espera, la cotización seguiría en borrador.
- **App anterior en un teléfono.** Su aceptación no repite lo del envío: hay conflicto y, en esa versión, el pedido no se recupera completo. Los dos teléfonos deben actualizarse juntos.
- **Sin hoja de compartir en el navegador.** Copiar el texto ya la deja «Por responder» antes de pegarlo. Se acepta: el aviso dice qué falta y «No la mandé» lo corrige.
- **Respuesta sin escribir.** Si el teléfono se apaga antes de pasar a segundo plano, la respuesta se pierde y la cotización sigue «Por responder». Después de escribirse ya no hay «Deshacer».
- **Respuesta guardada sin aviso.** Apagar la pantalla guarda la respuesta y quita «Deshacer». Es la decisión de no perderla; «Hacer otra versión» es la salida.
- **Pendiente en el S21 (SKIP, #254):** enviar con imagen y sin ella, cerrar la hoja, cerrar la app con la hoja abierta y TalkBack.

## Evidencia local

Verificación del 10 de diciembre de 2026 en la rama `sdd/issue-253-quote-flow`, con `main` (`3afb488`, [#250](https://github.com/IgnacioBarEsp/maca-cotizador/issues/250) incluido) integrado y con personas ficticias.

| Validación | Resultado |
|---|---|
| Vitest y TypeScript | PASS. App 701 de 701 en 61 archivos, contrato de flujos y de diseño incluidos; Shared 116 de 116; Worker 164 de 164 y 7 de respaldo, con el aviso de `workerd` ya clasificado en E-054. TypeScript sin errores en los tres. |
| Recorrido P-06 en Edge | PASS. `test-quote-flow.mjs`, 21 de 21 pasos a 360 × 800 y a 320 × 640 con el texto al 200 %. Cero errores y avisos de consola. |
| Toques medidos | F-01, 9 (antes 10). F-05, 3 · 10 (antes 3 · 11). Cuando la clienta contesta, 3 de Cotizar a «Apartar el pedido». |
| Varios toques en el mismo lugar | PASS. «No la mandé» con 120 a 700 ms entre toques, recién enviada, abierta después y vencida: queda en borrador, sin fecha ni vigencia. «Ya la mandé» con 60 a 700 ms: queda por responder. Tres casos fallan con la pantalla anterior. |
| Código de compartir de Android en Edge | PASS, simulado. `test-quote-share-android.mjs`, 6 de 6: `share.native.ts` real y una hoja que contesta `CANCELED`. Queda «Por responder», se escribe con la hoja abierta, la imagen no se borra, un error al abrir la deja lista y el regreso no suena ni vibra. No reemplaza al teléfono. |
| Otros recorridos en Edge | PASS. Los otros 18: cotización (`test-quote-editor`, `test-quote-entry`, `test-quote-preview`, `test-price-flow`), pedidos (`test-order-conversion`, `test-order-detail`, `test-order-receipt`, `test-payment-recovery`), clientas (`test-clients-flow`, `test-client-relationships`, `test-list-filters`) y los demás de `product/app/scripts/`. |
| Teléfono | SKIP. La hoja real con WhatsApp, cerrarla, la app cerrada por Android, el sonido, TalkBack y el texto al 200 % no se midieron. Pasan al lote de pruebas en el S21, [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254). |
| Revisión adversarial | PASS. Dos lecturas, resumidas arriba y en [E-057](../../../../docs/residencia/evidence/E-057-quote-flow-p06-archive.md). |
| Rollback | PASS. Copia aislada de `3afb488`: App 675, Worker 155 y Shared 116 pruebas. Además, dos ensayos con datos de la versión nueva: la app anterior lee como borrador una cotización regresada con «No la mandé», antes y después de vencer, la edita y la envía con fecha y vigencia nuevas; el Worker anterior sirve esa misma ficha, acepta su edición y su envío, y rechaza «No la mandé» de un APK más nuevo con `bad_state_transition`, sin cambiar el registro. |
| Documentación | PASS. Enlaces relativos del cambio, E-057, la galería, 10 Flujos y el registro de actualizaciones; protocolo 08, flujos 10 y galería 11 a dos saltos del README; revisión de las seis guías. |
| Secretos y dependencias | PASS. Barrido del diff contra `main` sin firmas de credenciales ni claves privadas. Sale `expo-clipboard`, sin uso; `npm ci --dry-run` acepta el lockfile. |

- No hay recordatorios de cotizaciones; los avisos del teléfono son de fechas especiales y pedidos. Lo que sigue a una cotización son su fecha, su vigencia y su lugar en «Pendientes», y los tres salen del envío nuevo.
- Las capturas quedan en la carpeta privada de la galería, fuera del repositorio.
