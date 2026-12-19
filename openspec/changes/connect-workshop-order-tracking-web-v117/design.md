## Context

Más enumera Ajustes del taller con «Existencias y seguimiento de pedidos» y #557 conecta esa pantalla sin la sección de seguimiento, que se cubre aquí. No existe ruta pública: todo el servidor pide sesión. D-016 condiciona el enlace de seguimiento a un token no adivinable, un límite de peticiones y datos personales mínimos, y prohíbe avisos automáticos a clientes. La variante visual es la del HTML v1.17 aprobado por Ignacio (Ajustes del taller y la página aparte `seguimiento-maca-v1.17.html`, que no se sube al repositorio), como en los demás bloques web; se registra en la galería antes de programar.

## Goals / Non-Goals

Una florista enciende el seguimiento para los pedidos nuevos o para uno anterior por su folio, elige la foto y comparte el enlace a mano. Quien tiene el enlace y el folio ve cómo va el pedido sin sesión y sin datos de nadie. La consulta deja de funcionar sola cuando ya no hace falta.

Fuera de alcance: avisos automáticos a clientes (D-016), dinero, pagos o saldo en la consulta, la hora de entrega, fotos de referencia, consultar con solo el folio, cambiar el formato del folio, la retención o su plazo (#549) y el resto de Ajustes del taller (#557).

## Decisions

Textos de la sección de Ajustes, en este orden: switch «Activar en pedidos nuevos»; small «Quien tenga el enlace y el folio verá el avance y la foto elegida. Activa cada pedido anterior por separado.»; campo «Folio de un pedido anterior» (placeholder «Ej. D3-0142»); con un folio encontrado, el switch «Activar para <folio>», «Ver seguimiento de <folio>» y «Ver pedido y elegir foto»; y el enlace «Abrir consulta de folio». El campo busca sin mayúsculas ni espacios entre los pedidos del taller activo.

Diferencias justificadas con v1.17, anotadas en `descartadas.md`: el small de v1.17 dice «Quien tenga el folio…», pero el folio es consecutivo y D-016 pide un token, así que abrir pide enlace y folio; y el placeholder de v1.17 «Ej. MA-103» no es un folio real.

Copiar enlace: en el pedido con seguimiento encendido, «Copiar enlace» copia el enlace con su código y muestra el aviso «Enlace copiado · Comparte también el folio».

Datos guardados, sin migración de esquema porque viven en el JSON del registro:

| Campo | Registro | Quién lo escribe | Contenido |
| --- | --- | --- | --- |
| `trackNew117` | `setting` | cuenta con «Editar catálogo, precios y reglas» | booleano opcional; ausente es apagado |
| `track117` | `order` | cuenta con «Gestionar pedidos y pagos» | JSON `{ on, photoKey? }` |
| `trackCode117` | `order` | solo el servidor (`SERVER_ONLY_FIELDS`) | 10 caracteres base32 sin vocales ni ambiguos, unos 50 bits |
| `trackSince117` | `order` | solo el servidor | instante del último encendido |

Con `trackNew117` encendido, el dispositivo crea cada pedido nuevo con `track117.on`. Encender un pedido es un `update` sobre la revisión leída; en la misma escritura el servidor genera `trackCode117` con `crypto.getRandomValues` y fija `trackSince117`. Volver a encender después de apagar genera un código nuevo, así que los enlaces anteriores dejan de abrir. Apagar no borra el código, solo cierra la consulta. No hay forma de elegir el código desde el dispositivo.

Código y enlace (decisión aprobada por el orquestador): el enlace que se comparte es `/seguimiento#acceso=<código>`. El fragmento no viaja al servidor web, no queda en sus registros ni en el encabezado Referer; la página lo lee y lo manda en el cuerpo de la consulta junto con el folio que escribe la persona. «Abrir consulta de folio» abre la misma página sin código. El folio solo nunca abre un pedido.

Página pública, textos literales de v1.17: título «¿Cómo va tu ramo?»; campo «Folio de cotización o pedido» con la ayuda «Escribe el folio que aparece en tu tarjeta.»; mientras carga «Buscando tu pedido…»; botones «Ver mi pedido» y «Consultar otro folio»; etiquetas «En vivo», «Ahora» y «Tu ramo · MACA».

Etapas literales de v1.17 según la modalidad (respuesta del orquestador):

| Estado del pedido | A domicilio (`envio`) | Recolección |
| --- | --- | --- |
| `pendiente_anticipo` | «Aceptada · Falta apartar» | «Aceptada · Falta apartar» |
| `confirmado` | «Apartado» | «Apartado» |
| `en_produccion` | «En preparación» | «En preparación» |
| `listo` | «Listo» | «Listo para recoger» |
| `en_camino` | «En camino» | no aplica |
| `entregado` | «Entregado» | «Recogido» |
| `cancelado` | «Pedido cancelado» | «Pedido cancelado» |

La etapa de cotización solo se muestra cuando el pedido ya existe: «Aceptada · Falta apartar» para un pedido sin anticipo. «Cotización», «Cotización aún no aceptada» y «Cotización vencida · Pide al taller que la actualice» quedan para un SDD propio de cotizaciones sueltas, que hoy no tienen folio.

Ruta pública: `POST /api/v1/public/track` con `{ folio, code }`, la única ruta sin dispositivo. El código se compara primero y en tiempo constante; el código correcto abre siempre, aunque el folio haya agotado intentos. Límite de 10 consultas por minuto por IP y de 20 intentos fallidos con código incorrecto por folio por hora; las consultas sin código no gastan intentos y el límite por folio solo frena códigos incorrectos (descartadas.md: el código tiene 49 bits y los folios son consecutivos). Al pasarlo responde 429 sin decir si el folio existe. Folio inexistente, código equivocado, seguimiento apagado, caducado, pedido en otro taller o datos retirados responden lo mismo: 404, que la página muestra con el único texto de v1.17 «No pudimos consultar este folio. Revisa el número o pide al taller que active este pedido.». Si la red falla, la página dice «No pudimos conectar con el taller. Intenta de nuevo.». La respuesta lleva `Cache-Control: no-store` y `Referrer-Policy: no-referrer`, y la página pide `noindex`; en `/seguimiento` y `/seguimiento/` los encabezados de Pages también lo indican y el `#acceso` se quita de la URL después de leerlo.

Lo que se muestra, en una lista blanca que sale de `projectReceipt` sin dinero: marca, folio, descripción, etapa de v1.17 según la modalidad, modalidad («Envío» o «Recogen en tienda»), fecha, turno y la foto elegida. Sin hora de entrega, como en v1.17. Nunca total, pagado, saldo, acuerdo de cancelación, nombre o teléfono de cliente o destinatario, domicilio, dedicatoria, notas, quién lo capturó ni fotos de referencia. El servidor arma la respuesta campo por campo; no se reenvía el registro.

Foto elegida: «Ver pedido y elegir foto» abre el pedido en su elección de foto. `track117.photoKey` acepta solo la foto que el comprobante ya puede usar (`sharePhotoKey` de su cotización) o la foto del ramo publicada en Mi página; el servidor rechaza una llave que esté en `imageKeys` del pedido o de la cotización. Una sola función de `product/shared` aplica esa regla en la app y en el Worker. El servidor vuelve a autorizar la foto en cada lectura pública: si la cotización deja de compartir imagen o el ramo se borra o cambia, la consulta omite la foto. Un pedido nuevo con una foto no permitida se crea sin foto de seguimiento, en vez de rechazarse. La imagen se sirve por la misma ruta pública, ligada al par folio y código, mientras la consulta esté vigente. Sin foto elegida la consulta no muestra foto.

Caducidad, como en v1.17: la consulta responde mientras `track117.on` y hasta el primero de estos momentos: cuando la entrega o la cancelación es más vieja que `retentionRecipientDays` de Reglas y precios (#549), o `anonymizedAt`. Un pedido reactivado desde la Papelera (#555) vuelve a responder si sigue dentro del plazo.

Permisos: encender `trackNew117` pide «Editar catálogo, precios y reglas»; encender o apagar un pedido, elegir su foto y copiar el enlace piden «Gestionar pedidos y pagos». El servidor vuelve a comprobar cada escritura; ocultar el switch no basta.

## Risks / Trade-offs

Enumerar pedidos: el folio no basta, el código tiene unos 50 bits y hay límite por IP y por folio. Filtrar datos: lista blanca en el servidor con prueba de que la respuesta no contiene ningún campo de `PERSONAL_FIELDS.order` ni dinero. Enlace viejo: apagar cierra al momento y volver a encender cambia el código. Foto de referencia publicada: el servidor rechaza esas llaves. Abuso de la ruta sin sesión: límite y respuesta sin estado. Una versión anterior de la app ignora `track117` y no ofrece la sección; la consulta funciona igual porque depende del servidor.

## Migration Plan

La migración `0009_track_failures.sql` crea la tabla `track_failures` (contador de intentos fallidos por folio y hora), su índice `track_failures_hour` para borrar horas viejas y el índice parcial `records_order_folio` para buscar pedidos por folio. Los campos de seguimiento son opcionales en el JSON del registro y ningún pedido existente los tiene, así que nada se publica hasta que una florista lo enciende. Reversión: apagar la ruta pública y ocultar la sección; los códigos quedan guardados sin efecto. Para revertir la migración 0009 se borra la tabla, sus índices y la fila de `d1_migrations`: `DROP INDEX IF EXISTS track_failures_hour; DROP TABLE track_failures; DROP INDEX IF EXISTS records_order_folio; DELETE FROM d1_migrations WHERE name = '0009_track_failures.sql';` (no toca ningún registro).
