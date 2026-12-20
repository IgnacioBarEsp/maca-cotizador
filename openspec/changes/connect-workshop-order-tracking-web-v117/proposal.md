## Why

Más enumera «Ajustes del taller · Existencias y seguimiento de pedidos», pero no existe ningún seguimiento: la clienta o quien recibe el ramo pregunta por mensaje cómo va su pedido. D-016 deja el enlace público como posibilidad condicionada a un token no adivinable, un límite de peticiones y datos personales mínimos, y el folio es consecutivo, así que no basta para abrir un pedido.

## What Changes

- Agregar a Ajustes del taller la sección «Seguimiento de pedidos» de v1.17: «Activar en pedidos nuevos», el small, «Folio de un pedido anterior» (placeholder «Ej. D3-0142») con «Activar para <folio>», «Ver seguimiento de <folio>» y «Ver pedido y elegir foto», y el enlace «Abrir consulta de folio».
- Guardar el interruptor del taller en `setting.trackNew117` y el de cada pedido en `order.track117` (encendido y foto elegida). El servidor genera el código `order.trackCode117` al encender y uno nuevo al volver a encender.
- Agregar la consulta pública por folio y código, sin sesión, con límite de peticiones, una sola respuesta para todo lo que no abre y caducidad.
- Mostrar en la consulta, con los textos de v1.17, solo marca, folio, descripción, etapa, modalidad, fecha, turno y la foto elegida, reutilizando la proyección del comprobante sin dinero ni hora.
- Agregar «Copiar enlace» en el pedido con el aviso «Enlace copiado · Comparte también el folio».

## Capabilities

### Modified Capabilities

- `product-experience` · Seguimiento público de pedidos en la web v1.17.

## Impact

[#560](https://github.com/IgnacioBarEsp/maca-cotizador/issues/560). Toca Ajustes del taller (#557), el diccionario (`setting`, `order`), el servidor (ruta pública nueva fuera de la sesión), la retención (#549) y el comprobante. Fuera de alcance: avisos automáticos a clientes, dinero en la consulta, fotos de referencia, consultar con solo el folio, cambiar el formato del folio o la retención, y el resto de Ajustes del taller.
