## Context

P-06 rediseña Cotizar y Enviar por sus flujos F-01 (cotizar desde un ramo) y F-05 (enviar y dar seguimiento) de [10 Flujos](../../../docs/residencia/ux/10-flujos.md). La variante A de la ronda 1 se eligió por delegación con los ajustes de la ronda 2 para la [galería](../../../docs/residencia/ux/11-galeria.md). La línea base está en [brownfield-baseline.md](brownfield-baseline.md).

## Goals / Non-Goals

Objetivo: que «Por responder» diga la verdad, que el botón sea el siguiente paso y que cada gesto tenga vuelta atrás. No cambian la tarjeta de la clienta, el texto compartido, el editor, la portada, «Tus cotizaciones», el esquema ni el protocolo.

## Qué avisa Android al compartir

Verificado el 10 de diciembre de 2026 en la documentación y en el código instalado (Expo SDK 57, React Native 0.86.3, react-native-share 12.3.1):

| Camino | Qué avisa Android | Fuente |
|---|---|---|
| Solo texto, `Share.share` de React Native | Siempre resuelve `sharedAction`. `dismissedAction` existe solo en iOS. No distingue cerrar la hoja de elegir una app. | [React Native, Share](https://reactnative.dev/docs/share); `Libraries/Share/Share.js` y `ShareModule.kt` del paquete instalado |
| Tarjeta en imagen, `Share.open` de react-native-share | La app elegida (`IntentSender` con `EXTRA_CHOSEN_COMPONENT`) o que se canceló (`RESULT_CANCELED`). | `ShareIntent.java`, `TargetChosenReceiver.java` y `RNShareImpl.java` del paquete instalado |
| Navegador, `navigator.share` | Rechaza con `AbortError` al cerrar; resuelve al elegir destino. | `product/app/src/platform/share.ts` y su recorrido en Edge |

En ningún camino se sabe si el mensaje salió. La app no lo afirma: con aviso de cierre sigue «Lista para enviar»; en los demás casos pasa a «Por responder» con «No la mandé» a la vista. El comportamiento de react-native-share se leyó en su código; falta verlo en el S21 (lote de APK).

## Decisions

| Decisión | Por qué |
|---|---|
| Escribir `enviada` al volver de la hoja, no al abrirla | Cerrar la hoja dejaba la cotización enviada y congelada. |
| «No la mandé» sin temporizador, hasta salir de la pantalla | El teléfono no siempre avisa; un tiempo fijo castiga a quien vuelve despacio de WhatsApp. Abierta después, la vuelta es «Hacer otra versión». |
| Transición real `enviada` → `borrador` en el dominio y el Worker, limitada a limpiar `WRITTEN_BY_SEND` | Diferir la escritura perdería el envío si Android cierra la app mientras la florista está en WhatsApp. El servidor rechaza cualquier otro cambio en esa operación. |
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

- **Orden de publicación.** El Worker va antes que la app. Uno anterior rechaza «No la mandé» con `bad_state_transition` y el teléfono lo muestra como aviso por revisar.
- **Respuesta sin escribir.** Si el teléfono se apaga antes de pasar a segundo plano, la respuesta se pierde y la cotización sigue «Por responder». Después de escribirse ya no hay «Deshacer».
- **Enviar texto en Android.** Nunca avisa del cierre: «No la mandé» es la única corrección en ese camino.
- **Pendiente en el S21:** que la hoja con imagen avise el cierre, que Android cierre la app con la hoja abierta y TalkBack.
- **Registro compartido.** `registry.ts`, `10-flujos.md`, `11-galeria.md` y una línea de `designContract.test.ts` se editan al integrar P-05 (#250), que los tiene abiertos. Hasta entonces esa línea del contrato falla en esta rama.

## Evidencia local

- Vitest App: 643 de 644 pruebas en esta rama; la que falla busca el nombre anterior del botón en `designContract.test.ts`. Con las ediciones compartidas aplicadas, 644 de 644. Shared: 116 de 116. Worker: 156 de 156, con el aviso de `workerd` ya clasificado en E-054. TypeScript sin errores en los tres.
- Recorrido nuevo `product/app/scripts/test-quote-flow.mjs` en Edge, con datos ficticios: F-01 en 9 toques, F-05 en 3 · 10 y, cuando la clienta contesta, 3 de Cotizar a «Apartar el pedido». Antes: 10 y 3 · 11. Cubre hoja cerrada, «No la mandé», «Ya la mandé», «Deshacer», doble toque, salida, segundo plano, fallo al guardar y regreso del pedido, a 360 × 800 y a 320 × 640 con todo el texto al 200 %. Cero errores y avisos de consola.
- Recorridos actualizados a las palabras nuevas y en verde: vista previa, entrada, editor, fechas especiales, conversión y relaciones de clienta. También en verde, sin cambios: precio, comprobante y filtros.
- OpenSpec estricto válido.
- Capturas y hoja de contacto en la carpeta privada de la galería, fuera del repositorio.
