## Context

Más enumera Ajustes del taller con «Existencias y seguimiento de pedidos» y #557 conecta esa pantalla sin la sección de seguimiento, que se cubre aquí. No existe ruta pública: todo el servidor pide sesión. D-016 condiciona el enlace de seguimiento a un token no adivinable, un límite de peticiones y datos personales mínimos, y prohíbe avisos automáticos a clientes. La variante visual es la del HTML v1.17 aprobado por Ignacio, como en los demás bloques web; se registra en la galería antes de programar.

## Goals / Non-Goals

Una florista enciende el seguimiento para los pedidos nuevos o para uno anterior por su folio, elige la foto y comparte el enlace a mano. Quien tiene el enlace ve cómo va el pedido sin sesión y sin datos de nadie. La consulta deja de funcionar sola cuando ya no hace falta.

Fuera de alcance: avisos automáticos a clientes (D-016), dinero, pagos o saldo en la consulta, fotos de referencia, consultar con solo el folio, cambiar el formato del folio, la retención o su plazo (#549) y el resto de Ajustes del taller (#557).

## Decisions

Textos de la sección, en este orden: switch «Activar en pedidos nuevos»; small «Quien tenga el folio verá el avance y la foto elegida. Activa cada pedido anterior por separado.»; campo «Folio de un pedido anterior» (placeholder «Ej. MA-103»); con un folio encontrado, el switch «Activar para <folio>», «Ver seguimiento de <folio>» y «Ver pedido y elegir foto»; y el enlace «Abrir consulta de folio». El campo busca sin mayúsculas ni espacios entre los pedidos del taller activo; sin coincidencia dice «No encontré ese folio.» (texto propio, a contrastar).

Datos guardados, sin migración de esquema porque viven en el JSON del registro:

| Campo | Registro | Quién lo escribe | Contenido |
| --- | --- | --- | --- |
| `trackNew117` | `setting` | cuenta con «Editar catálogo, precios y reglas» | booleano opcional; ausente es apagado |
| `track117` | `order` | cuenta con «Gestionar pedidos y pagos» | JSON `{ on, photoKey? }` |
| `trackCode117` | `order` | solo el servidor (`SERVER_ONLY_FIELDS`) | 10 caracteres base32 sin vocales ni ambiguos, unos 50 bits |
| `trackSince117` | `order` | solo el servidor | instante del último encendido |

Con `trackNew117` encendido, el dispositivo crea cada pedido nuevo con `track117.on`. Encender un pedido es un `update` sobre la revisión leída; en la misma escritura el servidor genera `trackCode117` con `crypto.getRandomValues` y fija `trackSince117`. Volver a encender después de apagar genera un código nuevo, así que los enlaces anteriores dejan de abrir. Apagar no borra el código, solo cierra la consulta. No hay forma de elegir el código desde el dispositivo.

Código y enlace: el enlace que se comparte es `/seguimiento?folio=<folio>#<código>`. El fragmento no viaja al servidor web, no queda en sus registros ni en el encabezado Referer; la página lo lee y lo manda en el cuerpo de la consulta. «Abrir consulta de folio» abre la misma página vacía, que pide «Folio» y «Código». El folio solo nunca abre un pedido. Esto contradice la letra del small («Quien tenga el folio…») y por eso queda como pregunta abierta, no como cambio de texto.

Ruta pública: `POST /api/v1/public/track` con `{ folio, code }`, la única ruta sin dispositivo. El código se compara en tiempo constante. Límite de 10 consultas por minuto por IP y de 20 intentos fallidos por folio por hora; al pasarlo responde 429 sin decir si el folio existe. Folio inexistente, código equivocado, seguimiento apagado, caducado, pedido en otro taller o datos retirados responden lo mismo: 404 con «No encontramos un seguimiento con ese folio y código.» (texto propio, a contrastar). La respuesta lleva `Cache-Control: no-store` y `Referrer-Policy: no-referrer`, y la página pide `noindex`.

Lo que se muestra, en una lista blanca que sale de `projectReceipt` sin dinero: marca, folio, descripción, etapa pública (`stageDetail`: Apartado, Armando, Listo, Ya salió, Entregado o Cancelado), la barra de las cuatro etapas, modalidad («Envío» o «Recogen en tienda»), fecha, turno y la foto elegida. Nunca total, pagado, saldo, acuerdo de cancelación, nombre o teléfono de cliente o destinatario, domicilio, dedicatoria, notas, quién lo capturó ni fotos de referencia. El servidor arma la respuesta campo por campo; no se reenvía el registro.

Foto elegida: «Ver pedido y elegir foto» abre el pedido en su elección de foto. `track117.photoKey` acepta solo la foto que el comprobante ya puede usar (`sharePhotoKey` de su cotización) o la foto del ramo publicada en Mi página; el servidor rechaza una llave que esté en `imageKeys` del pedido o de la cotización. La imagen se sirve por la misma ruta pública, ligada al par folio y código, mientras la consulta esté vigente. Sin foto elegida la consulta no muestra foto.

Caducidad: la consulta responde mientras `track117.on` y hasta el primero de estos momentos: 7 días después de `deliveredAt` o `cancelledAt`, o `anonymizedAt`. Un pedido reactivado desde la Papelera (#555) vuelve a responder si sigue dentro del plazo. Los 7 días son propios y se contrastan con el HTML.

Permisos: encender `trackNew117` pide «Editar catálogo, precios y reglas»; encender o apagar un pedido y elegir su foto pide «Gestionar pedidos y pagos». El servidor vuelve a comprobar cada escritura; ocultar el switch no basta.

## Open Questions

1. El small dice «Quien tenga el folio verá el avance…», pero D-016 pide un token no adivinable y el folio es consecutivo. Propuesta: conservar el texto y abrir con folio y código, o cambiarlo a «Quien tenga el enlace…». Decide Ignacio u orquestador con el HTML.
2. El placeholder «Ej. MA-103» no es un folio real (`D3-0142`). Propuesta: «Ej. D3-0142».
3. La caducidad de 7 días, el texto de «no encontrado» y el de búsqueda sin coincidencia son propios; el HTML v1.17 puede traer los suyos.
4. Si la consulta debe mostrar la hora de entrega además del turno.

## Risks / Trade-offs

Enumerar pedidos: el folio no basta, el código tiene unos 50 bits y hay límite por IP y por folio. Filtrar datos: lista blanca en el servidor con prueba de que la respuesta no contiene ningún campo de `PERSONAL_FIELDS.order` ni dinero. Enlace viejo: apagar cierra al momento y volver a encender cambia el código. Foto de referencia publicada: el servidor rechaza esas llaves. Abuso de la ruta sin sesión: límite y respuesta sin estado. Una versión anterior de la app ignora `track117` y no ofrece la sección; la consulta funciona igual porque depende del servidor.

## Migration Plan

Sin migración de esquema: los campos son opcionales y ningún pedido existente los tiene, así que nada se publica hasta que una florista lo enciende. Reversión: apagar la ruta pública y ocultar la sección; los códigos quedan guardados sin efecto.
