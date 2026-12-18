## Context

El editor P-93 recibe datos controlados. Su anfitrión sintético solo sirve para ensayo. El catálogo por tamaño, la lectura de presupuesto y las transiciones de receta y precio ya tienen pruebas propias. La composición de dos opciones de #488 y la pantalla de #486 son dependencias de este trabajo. Falta enlazar esas piezas con los datos del taller sin repetir fórmulas del ensayo.

## Goals / Non-Goals

Desde tarjeta o presupuesto se abre el tamaño solicitado, con sus insumos, importes y regla vigente. Una selección de otro taller o con importe caducado se rechaza. Los eventos obsoletos no cambian la receta. Cambiar cantidad o tamaño sigue la referencia automática hasta una elección expresa. El precio incompleto no se publica ni permite revisar. Las dos opciones y la recuperación de una retirada son independientes. La misma propuesta produce los importes de la pantalla y los de la revisión, sin exponer claves privadas. No se inicia una escritura o reserva al proyectar un evento. Queda fuera lo siguiente. Modificar la estructura visual elegida, activar rutas, cambiar el esquema, escribir en disco, transmitir datos, adjuntar archivos o registrar pagos.

## Decisions

Mantener P-93 y las pantallas actuales. Abrir por identidad de taller, sesión, propuesta, opción y versión inmutable del catálogo aportada por el anfitrión. Exigir el ámbito capturado al presentar la operación. Recalcular la oferta elegida y rechazarla si cambió su importe. Proyectar montos y referencias mediante el dominio compartido. Separar el precio escrito parcialmente de la intención guardable. Ningún evento debe escribir ni reservar. La entrega del estado a la pantalla se verificará con su contrato actual.

## Risks / Trade-offs

Reutilizar datos de otra sesión, aplicar precios de muestra a un catálogo real, revisar un precio incompleto o asociar una foto privada al tamaño incorrecto. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Retirar por PR los adaptadores y sus pruebas. Repetir los contratos independientes de tamaño, presupuesto, receta y dos opciones.
