## Why

Revisar mensaje todavía delega en un aviso desde el escritorio web de Cotizar. Hay texto y mecanismos de envío para la ficha anterior y una vía privada de fotos. El HTML v1.17 exige tarjeta, previsualización pública y elección independiente por opción. El contrato actual de dos opciones solo acepta el estado borrador. Se debe ampliar la validación en el servidor para una confirmación y su deshacer, conservando compatibilidad con los registros anteriores.

## What Changes

- Conectar Revisar mensaje al borrador real de una o dos opciones, con la tarjeta de Compartir cotización del v1.17. Controles de foto, anticipo, vigencia, Cómo comprar, mensaje y texto público. Ampliar, copiar, imprimir, descargar y abrir el selector de compartir de la web sin automatizar envíos.
- Usar únicamente los datos públicos autorizados. Proteger selección, cierre, sesión, cancelación y recuperación del borrador. Enlazar la confirmación explícita con el estado Por responder, sin suponer que descargar o compartir implica enviar.
- Validar en el dominio y en el servidor que la versión confirmada conserva datos, condiciones, folio y precios del taller. Impedir edición silenciosa, estados incompatibles y mezcla de registros. Mantener lectura y reversión de los borradores heredados.

## Capabilities

### Modified Capabilities

- `product-experience` · Revisar y compartir una cotización web del taller.

## Impact

[#524](https://github.com/IgnacioBarEsp/maca-cotizador/issues/524). El editor abre la tarjeta de v1.17. La aplicación web, el dominio y el servidor verifican la propuesta al confirmar y al deshacer. Sin envío automatizado. Enviar comunicaciones reales durante las pruebas, operar con datos de MACA, alta de cuentas, publicar enlaces de seguimiento o cobrar pedidos.
