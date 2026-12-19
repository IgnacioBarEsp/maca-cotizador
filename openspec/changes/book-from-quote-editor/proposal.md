## Why

En producción, tocar «Apartar pedido», «Volver» o una pestaña con el borrador abierto muestra «Esta función aún no está disponible.» y no hace nada. Apartar desde una cotización ya existe, pero desde el borrador hay que dar siete toques por otras pantallas.

## What Changes

- «Apartar pedido» del borrador guarda, anota la cotización como enviada por otro medio (sin folio y con la tarjeta que propone la revisión) y aceptada en la opción a la vista, y abre Apartar. Con dos opciones el botón dice «Apartar opción N».
- «Volver» en Apartar abierto así deshace la aceptación y el envío y reabre el borrador, mientras no exista el pedido.
- Sin permiso de pedidos no se escribe nada y se avisa. Si algo falla se deshace lo anotado y se queda el borrador con aviso.
- «Volver» y la barra del borrador guardan como «Guardar y salir» y van a donde se tocó con «Borrador guardado en Mis cotizaciones»; si no guarda, no sale.
- «⋮» y el botón de cuenta siguen con el aviso: quedan como seguimiento.

## Capabilities

### Modified Capabilities

- `product-experience` · Apartar desde el borrador y salir del borrador en el taller web v1.17.

## Impact

[#597](https://github.com/IgnacioBarEsp/maca-cotizador/issues/597). Afecta la entrada web v1.17: el escritorio de cotizar, el editor, la respuesta y su anfitrión. Usa las escrituras de revisión que ya existen (`confirm`, `answer`, `undo`); no cambia el formato de los registros, el protocolo ni el servidor. La versión nativa no cambia.
