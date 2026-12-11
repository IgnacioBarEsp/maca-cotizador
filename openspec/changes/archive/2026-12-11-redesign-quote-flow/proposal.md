## Why

La auditoría de F-01 y F-05 en [10 Flujos](../../../../docs/residencia/ux/10-flujos.md) encontró dos puertas al mismo estado, un botón que no avanza y una cotización que queda «enviada» aunque no se haya mandado. [#253](https://github.com/IgnacioBarEsp/maca-cotizador/issues/253) lleva P-06 al plan de rediseño [#127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127). Se eligió por delegación la variante A con los ajustes de la ronda 2.

## What Changes

- «Enviar» es la única acción principal del borrador. La cotización pasa a `enviada` al abrir la hoja en Android, que no dice qué pasó después, y al volver de ella en el navegador. Sigue lista solo si la hoja no abrió o si el navegador avisa que se cerró. Ningún texto afirma que el mensaje salió.
- «No la mandé» regresa la cotización a borrador mientras nadie conteste, también al volver a abrirla o después de reiniciar la app, sin temporizador.
- «Ya la mandé», en texto, anota la que salió por otro medio. Es el único momento del envío que suena y vibra. Justo después de «No la mandé» pregunta, para que un doble toque no la regrese, y la deja como estaba.
- Si los precios cambiaron, «No la mandé» deja la cotización «Por revisar» y el botón lleva al editor, con su aviso, antes de enviar.
- Un pedido que la cuenta no tomó sigue completo en el teléfono, con el motivo, en «Pedidos por revisar», y su anticipo en «Pagos por revisar».
- El botón es siempre el siguiente paso: «Enviar», «Ya aceptó», «Hacer otra versión» si venció y «Apartar el pedido» o «Ver pedido» al aceptar. Un segundo toque inmediato se ignora.
- «Ya aceptó» y «No le interesó» no preguntan: ofrecen «Deshacer» y se escriben al salir, al seguir o al pasar la app a segundo plano. «Cancelar cotización» conserva su confirmación.
- El título dice el momento («Lista para enviar», «Por responder», «Vencida», «Aceptada», «Rechazada», «Cancelada»), con la clienta y la fecha debajo.
- Después de enviar, ‹ lleva a Cotizar o a la lista de origen. Regresar de «Apartar el pedido» abre la tarjeta.
- El dominio y el Worker aceptan `enviada` → `borrador` solo si limpia exactamente lo que escribió el envío. Una aceptación sin conexión vale sobre ese borrador si nada más cambió.

## Capabilities

### Modified Capabilities

- `product-quoting` actualiza los estados de la cotización y cómo se comparte.
- `product-experience` mueve el sonido del envío a «Ya la mandé».
- `product-orders` actualiza el nombre de la acción que abre «Apartar el pedido» y conserva completo el pedido que la cuenta no tomó.

## Impact

Interfaz, dominio compartido y una regla de validación del Worker. `QuoteShareScreen.tsx`, `QuoteFlow.tsx`, `Root.tsx`, `OrderWizard.tsx`, `quote/actions.ts`, `quote/repository.ts`, `shared/src/domain/quote.ts`, `server/src/sync.ts`, `order/payments.ts`, `order/repository.ts`, `OrdersScreen.tsx`, `deviceNotices.ts`, sus pruebas y los recorridos en Edge. Sale la dependencia `expo-clipboard`, que quedó sin uso. No cambian el esquema, el protocolo ni el texto que recibe la clienta. El Worker y la web se publican juntos; el APK, después: un Worker anterior rechaza «No la mandé». El riesgo principal es perder una respuesta si Android cierra la app antes de escribirla; por eso se escribe al pasar a segundo plano. Revertir el commit devuelve la pantalla anterior; las cotizaciones guardadas conservan su forma.
