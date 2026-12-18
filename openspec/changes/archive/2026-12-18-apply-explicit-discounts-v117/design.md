## Context

El editor ya conserva precios manuales, referencias y motivos privados. El contraste de #494 interpretó el motivo opcional del precio libre como aplicable también al gesto «Aplicar descuento». En v1.17 la hoja de descuento sí exige un motivo y la promoción vigente lo añade. El importe fijo y los borradores antiguos siguen siendo legibles. Falta el contrato puro del gesto, sin modificar el editor anterior.

## Goals / Non-Goals

Una rebaja en pesos exige cantidad positiva menor que el precio de la opción y un motivo no vacío. El importe resultante queda fijo, incluso tras editar la receta. Se rechazan decimales inválidos e importes que dejarían el precio a cero. Una promoción solo se ofrece en su vigencia local, incluidos sus extremos. Se calcula desde la primera referencia regular, con redondeo a centavos y motivo automático, sin acumular otra rebaja. Una edición obsoleta, un importe parcial o un gesto ajeno no cambian datos. Se puede guardar una propuesta con un motivo borrado. Al revisarla para compartir se exige el motivo solo si está marcado un descuento o una promoción. No se filtra el motivo al cliente ni se bloquea el precio manual ordinario. Queda fuera lo siguiente. Cambiar pantallas, crear promociones del taller, cargar un catálogo privado, modificar la base histórica o activar el envío y la publicación.

## Decisions

El HTML permite fijar un precio ordinario con el campo de ajuste vacío. La hoja de descuento descuenta pesos al importe actual y exige un motivo. Una promoción vigente descuenta su porcentaje de la primera referencia normal y compone el motivo automáticamente. La razón puede borrarse durante la edición y el guardado privado. Antes de presentar al cliente las opciones hay que restablecer el motivo de una rebaja identificada como tal. Se limita esta excepción de D-013 y D-044 a la ruta v1.17 elegida por Ignacio. El lector actual de #494 sigue devolviendo el importe fijo sin bloquear el guardado. El nuevo control de revisión no se usa para guardar. Se conserva el precio final escrito y se validan importes con centavos enteros y redondeo exacto.

## Risks / Trade-offs

Cobrar un importe equivocado al apilar promociones, confundir el ajuste libre y el descuento o perder la razón privada de la otra opción. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Revertir por PR el cambio de política aislado y mantener la ruta fuera de activación. Repetir pruebas de precios, opciones, editor y restauración sin migración de registros.
