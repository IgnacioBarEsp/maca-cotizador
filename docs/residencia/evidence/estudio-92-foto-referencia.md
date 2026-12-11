# Estudio #92: foto de referencia de la clienta

- **Fecha:** 11 de diciembre de 2026.
- **Alcance:** solo estudio, sin código de la app. Se leyó `main` en `715a1b0` y la rama `sdd/issue-222-device-retention` en `a232c05`, que no se tocó.
- **Pedido:** dónde se agrega la foto y dónde se ve en la cotización y en el pedido, cuánto pesa, cómo viaja sin internet, cuándo se borra, cómo encaja con #222 y qué cabe antes del 14 de diciembre.
- **Base:** D-022, HU-03, CA-COT-09, [ADR-001 §5.1](../08-architecture-decision.md), [10-data-model §4 y §6](../10-data-model.md).

## En una línea

El dato, el servidor y la retención ya aceptan la foto. Lo que falta es la pantalla para agregarla y verla. Antes del 14 cabe una fila «Foto de la clienta» en la cotización y la foto en el detalle del pedido, siempre privada y sobre #222 ya integrado. El permiso para compartirla y el borrado de las fotos que pierden dueño quedan después.

## 1. Lo que ya existe en `main`

| Pieza | Dónde | Estado |
|---|---|---|
| Campo `imageKeys` en cotización y pedido, hasta 3 llaves de 32 hex | `product/shared/src/domain/dictionary.ts:153, 304, 355` | Listo |
| `shareImage`, falso por omisión: el permiso de la clienta para que la foto salga en lo compartido | `dictionary.ts:305` | El campo existe, la pantalla no |
| `imageKeys` es dato personal y la retención lo borra | `dictionary.ts:41-44` (`PERSONAL_FIELDS`) | Listo |
| Al convertir, el pedido copia `imageKeys` de la cotización y el servidor lo vuelve a sacar de la cotización aceptada | `shared/src/domain/order.ts:106-115`, `server/src/sync.ts:465` | Listo |
| En el pedido, `imageKeys` no se puede cambiar | `server/src/sync.ts:588` | Listo |
| En la cotización, `imageKeys` sigue editable después de enviarla: no está en `FROZEN_AFTER_SEND` | `shared/src/domain/quote.ts:28-32` | Listo |
| La foto de la tarjeta (`sharePhotoKey`) nunca puede ser una foto de referencia | `server/src/sync.ts:633-645`, `app/src/quote/share.ts:33-37` | Listo y probado |
| El comprobante del pedido usa la primera foto de referencia solo si `shareImage` es verdadero | `app/src/order/receipt.ts:8-12`, `ui/OrderReceiptScreen.tsx:28` | Listo; hoy nunca sale, porque nadie pone `shareImage` en verdadero |
| Tomar o elegir la foto, comprimirla a 1080 px y 400 KB o menos, WebP o JPEG | `app/src/platform/photo.ts` | Listo para el catálogo |
| Guardarla cifrada en el teléfono (`meta` `img:<llave>`), cola de subida y descarga una sola vez en el otro equipo | `app/src/catalog/images.ts` | Listo para el catálogo |
| Subida al Worker, escritura única por llave y lectura con `cache-control: private, no-store`, detrás de la autenticación del dispositivo | `server/src/images.ts`, `server/src/index.ts:79-81` | Listo |
| La retención del servidor borra de KV las llaves que lista `imageKeys`, salvo las que también son `photoKey` o `sharePhotoKey` | `server/src/retention.ts:166-226` | Listo |

Lo que **no** existe: nadie escribe `imageKeys` desde la app. El editor de cotización (`editableFields` en `app/src/quote/repository.ts:184-198`) no lo toca, así que un guardado tampoco lo borra. Ninguna pantalla lo muestra, salvo el comprobante con permiso. `QuoteRecord` ni siquiera lo lee.

## 2. Dónde se agrega

**En la cotización, con una fila «Foto de la clienta» junto a «Para»** (`ui/QuoteFlow.tsx:574`), con la misma forma de `EditorRow`.

- Al tocarla se elige «Tomar foto» o «Elegir de la galería», como en la ficha de un ramo (`RamoScreen.tsx`, `InsumoScreen.tsx`). La clienta manda la foto por WhatsApp. La florista la guarda en la galería y la elige desde ahí.
- Muestra hasta 3 miniaturas y luego deja de ofrecer «Agregar».
- Se puede agregar mientras la cotización no sea pedido, también después de enviarla. El servidor lo permite.
- Al convertir, las fotos pasan solas al pedido. Después ya no cambian.
- La fila entra en F-02 «Ajustar la receta y fijar el precio». Cuando exista F-03 «Cotizar desde cero o desde la foto» (#49), la foto será su primer paso: la variante A de P-09 «Ramo especial» la dejó fuera a propósito, a la espera de este estudio.
- **Recorte.** `takePhoto` pide un recorte fijo de 4:3 (`allowsEditing: true`, `aspect: [4, 3]`). Una captura vertical de WhatsApp perdería el ramo. Para la foto de referencia conviene un recorte libre: además sirve para quitar el nombre o el chat que salen en la captura. Hay que comprobarlo en el S21 antes de elegir. Es la única diferencia con la vía del catálogo.

**En el pedido no se agrega.** Un pedido sin cotización (venta en tienda F-06b, plataforma) nace sin foto y así se queda, porque `imageKeys` no se puede cambiar en un pedido. Si producción la necesitara ahí, es un cambio de regla del servidor y va después.

## 3. Dónde se ve

| Lugar | Qué se ve | Quién |
|---|---|---|
| Editor de cotización | Las miniaturas en la fila «Foto de la clienta»; al tocar una se ve completa, con «Quitar» | Florista |
| Tarjeta para la clienta (`QuoteShareScreen`) | **Nada.** Sigue mostrando la foto del catálogo. Una línea discreta «La foto de la clienta no sale aquí» evita la duda | Clienta |
| Detalle del pedido (`OrderDetail.tsx`) | La foto grande arriba de «Receta del ramo» (`OrderDetail.tsx:210`), con el título «Lo que pidió la clienta». La miniatura de la cabecera (`:164`) puede usar la primera foto cuando el pedido no tiene ramo del catálogo | Producción |
| Comprobante (`OrderReceiptScreen`) | Solo con `shareImage` verdadero. Sin una pantalla para dar ese permiso, nunca sale | Clienta |
| Catálogo, «Guardar como ramo nuevo» (F-17) | **Nada.** Muchas fotos son de otras florerías (D-022). Si algún día se permite, se copia a una llave nueva (`10-data-model` §4.3) para que la retención no la borre | — |

**Sin internet en el taller.** Hoy el otro equipo baja la foto la primera vez que la muestra (`resolveImage`). Si producción abre el pedido sin señal y nunca la vio, no la tiene. Bajar después de cada sincronización las fotos de los pedidos de hoy y mañana lo resuelve. Es una mejora pequeña y puede ir después del 14.

## 4. Cuánto pesa

- **Tope por foto:** 400 KB, lo exige el teléfono (`keepImage`) y el servidor (`IMAGE_MAX_BYTES`). Ancho máximo 1080 px. Calidades 0.72, 0.58, 0.45 y 0.32 hasta caber.
- **Tope por cotización:** 3 fotos, 1.2 MB como máximo. El pedido usa las mismas llaves y no duplica nada.
- **En el teléfono** se guarda en base64 dentro de `meta`, cifrado: unos 4/3 del tamaño, hasta 533 KB por foto.
- **Peso real:** falta medirlo. Con fotos ficticias en el S21, se anotan 5 casos (foto de cámara, captura vertical de WhatsApp, foto con fondo blanco) y se usa el promedio para el cálculo de abajo.

## 5. Cómo viaja sin internet

1. Al elegirla, la foto se comprime y se guarda cifrada en el teléfono con una llave aleatoria de 128 bits, y la llave entra en la cola de subida. Nunca espera a la red.
2. La cotización guarda la llave en `imageKeys` con una operación normal del outbox.
3. Al sincronizar, primero viajan los registros y luego las fotos de la cola (`useSession.ts:347`). Un 429 detiene la pasada y el resto espera a la siguiente.
4. El otro equipo recibe el registro con la llave. Mientras la foto no esté arriba, muestra el espacio vacío y la baja cuando ya existe, una sola vez, y la guarda cifrada.
5. Si el servidor rechaza la foto, sale de la cola y queda solo en ese teléfono, marcada como no subida (`rejectedPhotos`). Hay que mostrarlo en la fila con «No se pudo subir, se ve solo en este teléfono».

No hace falta nada nuevo en el protocolo: es la misma vía de las fotos del catálogo.

## 6. Almacenamiento y costo en el servidor

- **Dónde:** Workers KV, `img:<llave>`, plan gratuito, sin tarjeta. R2 queda descartado porque pide tarjeta (ADR-001).
- **Límites que importan** (tabla de servicios del ADR-001): 1 GB guardado, mil escrituras, mil borrados y cien mil lecturas al día.
- **Escrituras:** una por foto. Aun con 30 cotizaciones con foto al día y 3 fotos cada una son 90, lejos de mil. Comparte el tope con el respaldo diario y las fotos del catálogo.
- **Borrados:** la retención borra hasta 300 fotos por corrida (`RETENTION_MAX_IMAGE_DELETES`) y deja el resto para la siguiente.
- **El límite real es el espacio.** Una foto vive hasta 30 días después de la entrega o 90 días si la cotización no tuvo respuesta. Con el peor caso de 400 KB por foto:

| Fotos nuevas al día | Días que viven (aprox.) | Espacio |
|---|---|---|
| 10 | 120 | 480 MB |
| 20 | 120 | 960 MB |
| 10 a 250 KB | 120 | 300 MB |

Ese espacio lo comparten las fotos del catálogo y las 42 copias del respaldo. Hay margen para el volumen del ADR («unas cuantas fotos al día»), pero conviene que el panel de estado muestre cuánto ocupa `img:` y avise al 70 %. Nada de esto cuesta dinero: si KV se llena, la escritura falla y la foto se queda en la cola del teléfono, como dice el ADR.

**Desfase con el ADR:** §5.1 dice que las fotos se sirven con URL firmadas por HMAC de 10 minutos. El código las sirve por el Worker, con la credencial del dispositivo y `no-store`. Es igual de privado y no cambia este estudio, pero el ADR debe decir lo que hace el código.

## 7. Cuándo se borra

**En el servidor (ya hecho, #97):**

| Caso | Cuándo |
|---|---|
| Pedido entregado o cancelado | 30 días después; se borran también las de su cotización |
| Cotización rechazada o cancelada | 30 días después de cerrarla |
| Cotización enviada sin respuesta, o borrador | 90 días después |
| Cotización aceptada sin pedido vivo | 30 días después de aceptarla |

Una llave que también es foto del catálogo o de una tarjeta no se borra. Los plazos de 30 y 90 días siguen siendo propuesta hasta que MACA los confirme (D-044).

**En el teléfono (#222, rama `a232c05`).** El teléfono no calcula plazos: limpia cuando el servidor le manda el registro con `anonymizedAt`, o un borrado. En esa misma transacción quita `img:<llave>` de las fotos que ya no usa nadie. Nunca quita una foto que sigue en la cola de subida. Para que #92 quede cubierto sin cambiar #222:

1. Las fotos de referencia se guardan con `keepImage`, o sea en `img:<llave>`, y sus llaves van **solo** en `imageKeys`. Una lista aparte quedaría fuera de la limpieza.
2. Una foto de referencia nunca se pone en `photoKey` ni en `sharePhotoKey`: `imagesInUse` la protegería para siempre.
3. Las cachés en memoria siguen la regla de #222 (`useImage.ts`, una por sesión).
4. La pantalla nunca guarda una copia sin cifrar fuera de `meta`. La imagen preparada para compartir el comprobante pasa por `cleanShareCache`.
5. Riesgo heredado de #222: una descarga que termina justo después de la limpieza puede volver a guardar la foto hasta el siguiente borrado. El servidor ya no la entrega, así que la ventana es la de una descarga en curso.

**Dos huecos que #92 vuelve reales:**

- **Quitar una foto de un borrador.** La llave sale de `imageKeys`, pero la foto sigue en KV. La retención solo borra las llaves que un registro todavía lista, así que esa foto ya no se borra nunca. En el teléfono, #222 tampoco la limpia, porque ningún registro anonimizado la lista. Es un dato personal sin plazo.
- **Borrar una cotización o un pedido.** El servidor acepta el borrado de cualquier entidad y deja `fields = '{}'` (`sync.ts:312-330`). Las llaves se pierden y sus fotos quedan en KV sin dueño. Hoy la app no borra cotizaciones, así que todavía no pasa.

**Salida corta para el 14:** «Quitar» solo se ofrece mientras la foto no ha salido del teléfono (sigue en la cola). Una foto ya subida se queda hasta que la retención la borre. Así no hay fotos sin dueño.

**Salida completa, después:** un barrido en la corrida de retención que borre las `img:` que ningún registro vivo lista y que tengan más de 7 días (para no ganarle a una subida que llega antes que su registro). Listar KV cuesta una operación por cada mil llaves.

## 8. Privacidad

- Es un dato personal: puede mostrar nombres, teléfonos o mensajes del chat. Ya está en `PERSONAL_FIELDS`.
- Nunca sale en la tarjeta. En el comprobante, solo con `shareImage`. Ya hay pruebas de las dos cosas (`share.test.ts`, `OrdersComponents.test.ts:457-480`).
- **Una vez compartida, la retención ya no la alcanza:** queda en el WhatsApp de la clienta. Por eso el permiso es de la clienta y lo marca la florista a propósito, no por omisión.
- Muchas fotos son de otras florerías: nunca van al catálogo ni a la página.
- Las pruebas y capturas usan solo fotos ficticias, sin personas ni chats reales.
- El recorte libre del punto 2 ayuda a no guardar el chat.

## 9. Qué cabe antes del 14 y qué espera

**Antes del 14** (un change SDD con superficies `ui`, `data-migration-sync` y `documentation`, sobre #222 ya integrado):

1. Fila «Foto de la clienta» en el editor: agregar hasta 3, ver completa y «Quitar» solo mientras no se haya subido.
2. La foto en el detalle del pedido, sobre «Receta del ramo».
3. Una línea en la tarjeta: «La foto de la clienta no sale aquí».
4. `QuoteRecord` lee `imageKeys`; el editor escribe `imageKeys` con un parche propio, sin tocar `editableFields`.
5. F-02 y F-08/F-09 en `flows/registry.ts` y `10-flujos.md`, con el conteo de toques (agregar una foto suma unos 3).
6. Variante elegida con el protocolo 08 y anotada en la galería antes del código.
7. Pruebas: la foto se guarda y pasa al pedido; nunca sale en la tarjeta ni en el comprobante sin permiso; `sharePhotoKey` no acepta una referencia (ya existe); #222 limpia una foto de referencia de un registro anonimizado y respeta la que sigue en la cola; «Quitar» no aparece en una foto subida.
8. Recorrido en el S21 con fotos ficticias, que mide el peso real.

**Después del 14 o del 18:**

- Pantalla para el permiso `shareImage` y la foto en el comprobante.
- Barrido de fotos sin dueño en KV y limpieza en el borrado (sección 7).
- Bajar por adelantado las fotos de los pedidos de hoy y mañana (sección 3).
- Medidor de espacio de KV en el panel de estado (sección 6).
- Recibir la foto directamente desde «Compartir» de WhatsApp: pide configuración nativa y otra compilación.
- Foto en pedidos sin cotización: cambia la regla de `imageKeys` en el servidor.
- Corregir el ADR §5.1 (URL firmadas).

**Dependencias y orden:** integrar #222 primero, porque los dos tocan `catalog/images.ts` y la limpieza del teléfono. #49 (F-03) puede llegar después y reutiliza la misma fila. #253 y #256 no tocan estas pantallas.

**Horas:** #92 tiene 4 horas oficiales. Con el protocolo 08, las pruebas y el recorrido, el corte de arriba es realista para un día de trabajo de agente más su revisión adversarial.
