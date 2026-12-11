## Context

P-06 rediseña Cotizar y Enviar por sus flujos F-01 (cotizar desde un ramo) y F-05 (enviar y dar seguimiento) de [10 Flujos](../../../docs/residencia/ux/10-flujos.md). La variante A de la ronda 1 se eligió por delegación con los ajustes de la ronda 2 para la [galería](../../../docs/residencia/ux/11-galeria.md). La línea base está en [brownfield-baseline.md](brownfield-baseline.md).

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
| En Android, escribir cuando la hoja tapa la app; en el navegador, al volver | El regreso de Android no informa nada y esperar solo arriesga el dato: si el teléfono cierra la app detrás de WhatsApp, ya quedó «Por responder». El sonido y la vibración esperan el regreso (#116). Si la hoja no abrió, se deshace. En el navegador el cierre sí es confiable y no escribe nada. |
| La fecha y la vigencia son las del toque en «Enviar» | Volver después de medianoche ya no cambia la fecha que la clienta tiene en su tarjeta. |
| Palabras ciertas en los dos casos: «desde hoy», «del 6 de diciembre» si venció y «Quedó por responder.» | «Enviada hoy» y «Quedó como enviada.» afirmaban algo que la app no sabe. «Enviar otra vez» nombra el botón que se repite, no el mensaje. |
| «No la mandé» mientras nadie conteste, sin temporizador | Al enviar va bajo el botón, donde se acaba de actuar. Al abrirla después, o tras reiniciar la app, es una fila de texto bajo las respuestas: no compite con «Ya aceptó». Sale del estado guardado, no de la pantalla. |
| También en una vencida | Vencida es `enviada` con fecha pasada: si nunca salió, sigue siendo falso contarla como propuesta, y «Hacer otra versión» dejaría dos. El envío nuevo estrena fecha y vigencia. El servidor no pone límite de tiempo: rechazaría la corrección legítima de un teléfono que estuvo sin conexión y detendría lo que venga detrás. El riesgo, cambiar el precio de una que la clienta sí recibió, es el mismo antes de vencer; la dice una de las dos cuentas y `change_log` guarda quién y cuándo, sin los valores anteriores. |
| La imagen compartida vive 5 minutos tras el regreso de Android | Con el falso `CANCELED` se borraba al instante, quizá mientras WhatsApp la leía. Solo se borra enseguida si la hoja no abrió o el cierre es seguro. |
| No copiar el texto al portapapeles en Android | Dependía del nombre de la app elegida, que no llega. Copiar siempre pisaría lo que ella tenía copiado, también al cerrar la hoja, y el aviso «pégalo en el chat» sería falso. La imagen ya lleva el ramo, el total, la vigencia y el anticipo. Aplica también al comprobante del pedido, que usa la misma llamada. `expo-clipboard` queda instalado sin uso; retirarlo pide su propio change. |
| Transición real `enviada` → `borrador` en el dominio y el Worker, limitada a limpiar `WRITTEN_BY_SEND` | La corrección debe llegar también a la otra cuenta. El servidor rechaza cualquier otro cambio en esa operación. |
| «Ya la mandé» como acción de texto bajo «Enviar» | Cubre lo que salió por otro medio sin competir con el botón. Sustituye al «Ya aceptó» que la maqueta ponía en el borrador. |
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

## Risks / Trade-offs

- **Orden de publicación.** `deploy-qa.yml` publica el Worker y la web en un solo paso, y su rollback regresa los dos. Solo el APK va aparte, y va después: un Worker anterior rechaza «No la mandé» con `bad_state_transition`, el teléfono lo muestra como aviso por revisar y retiene lo posterior de esa cotización.
- **Hoja cerrada en Android.** Queda «Por responder» hasta que ella toque «No la mandé». Es el costo de no adivinar; antes, la que sí se mandó quedaba como no enviada.
- **Tocar «No la mandé» por error.** «Ya la mandé» la regresa a «Por responder», con fecha de hoy.
- **Sin hoja de compartir en el navegador.** Copiar el texto ya la deja «Por responder» antes de pegarlo. Se acepta: el aviso dice qué falta y «No la mandé» lo corrige.
- **Respuesta sin escribir.** Si el teléfono se apaga antes de pasar a segundo plano, la respuesta se pierde y la cotización sigue «Por responder». Después de escribirse ya no hay «Deshacer».
- **Respuesta guardada sin aviso.** Apagar la pantalla guarda la respuesta y quita «Deshacer». Es la decisión de no perderla; «Hacer otra versión» es la salida.
- **Pendiente en el S21 (SKIP, #254):** enviar con imagen y sin ella, cerrar la hoja, cerrar la app con la hoja abierta y TalkBack.

## Evidencia local

- Vitest App: 691 de 691 pruebas en 61 archivos, ya con P-05 (#250) integrado. Shared: 116 de 116. Worker: 157 de 157, con el aviso de `workerd` ya clasificado en E-054. TypeScript sin errores en los tres.
- Recorrido nuevo `product/app/scripts/test-quote-flow.mjs` en Edge, con datos ficticios: F-01 en 9 toques, F-05 en 3 · 10 y, cuando la clienta contesta, 3 de Cotizar a «Apartar el pedido». Antes: 10 y 3 · 11. Cubre hoja cerrada, «No la mandé» al momento, al volver a abrirla y vencida, la corrección reenviada con fecha y vigencia nuevas, el regreso después de medianoche, «Ya la mandé», «Deshacer», doble toque, salida, segundo plano, fallo al guardar y regreso del pedido, a 360 × 800 y a 320 × 640 con todo el texto al 200 %. Cero errores y avisos de consola.
- Recorrido nuevo `product/app/scripts/test-quote-share-android.mjs`: la tarjeta con el código real de `share.native.ts` y una hoja que contesta `CANCELED` después de compartir. Queda «Por responder», se escribe con la hoja abierta, la imagen no se borra y un error al abrir la deja lista. No reemplaza al teléfono.
- No hay recordatorios de cotizaciones; los avisos del teléfono son de fechas especiales y pedidos. Lo que sigue a una cotización son su fecha, su vigencia y su lugar en «Pendientes», y los tres salen del envío nuevo.
- Recorridos actualizados a las palabras nuevas y en verde: vista previa, entrada, editor, fechas especiales, conversión y relaciones de clienta. También en verde, sin cambios: los demás recorridos de `product/app/scripts/`.
- OpenSpec estricto válido.
- Capturas y hoja de contacto en la carpeta privada de la galería, fuera del repositorio.
