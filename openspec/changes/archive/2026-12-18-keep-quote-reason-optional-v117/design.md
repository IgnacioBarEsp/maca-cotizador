## Context

D-013 y D-044, la interfaz aprobada y la ruta actual permiten continuar sin motivo de ajuste. El contrato anterior de product-quoting y los cambios #482 y #488 bloquean algunos descuentos, y los adaptadores en laboratorio lo heredan. Resolver antes de habilitar la ruta.

## Goals / Non-Goals

Una rebaja o promoción con importe válido se revisa con motivo vacío, ausente o informado. Los avisos de precio y costo se conservan sin requerir explicación. Dos opciones y su recuperación conservan sus motivos privados y sus precios por separado. La versión para compartir no expone el motivo. Precio nulo, incompleto o inválido, costos pendientes y ámbitos ajenos siguen impidiendo preparar la versión. Queda fuera lo siguiente. Modificar la apariencia de P-93, tocar pagos, modificar tarifas o activar conexiones de almacenamiento.

## Decisions

Se adopta la regla de D-013 y D-044 concordante con la vista aprobada. Separar el aviso de costo y la oferta de registrar una explicación del bloqueo de importes incompletos o no recuperables. Comprobar que la explicación informada se conserva en la opción privada y no se muestra a la clienta. No se cambian los pagos ni la pantalla.

## Risks / Trade-offs

Confundir el aviso sobre costo con autorización de importes inválidos, perder la razón introducida o incluirla en los datos para la clienta. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Revertir por PR el cambio de política aislado y mantener la ruta fuera de activación. Repetir pruebas de precios, opciones, editor y restauración sin migración de registros.
