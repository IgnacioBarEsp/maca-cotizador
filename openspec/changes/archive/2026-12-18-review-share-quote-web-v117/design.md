## Context

Revisar mensaje todavía delega en un aviso desde el escritorio web de Cotizar. Hay texto y mecanismos de envío para la ficha anterior y una vía privada de fotos. El HTML v1.17 exige tarjeta, previsualización pública y elección independiente por opción. El contrato actual de dos opciones solo acepta el estado borrador. Se debe ampliar la validación en el servidor para una confirmación y su deshacer, conservando compatibilidad con los registros anteriores.

## Goals / Non-Goals

Revisar sin perder la edición ni alterar importes. La tarjeta coincide con los importes y el anticipo de cada opción. Fotos privadas excluidas por defecto y solo incorporadas para la opción elegida. En WebKit móvil y Edge se puede cambiar el contenido, ver el resultado, copiar el texto y descargar la tarjeta del HTML. Si el navegador cancela o carece de soporte se conserva la propuesta. Confirmar el envío es una decisión distinta de abrir el selector. Una cuenta vencida o de otro taller no puede recuperar el contenido. No exportar costo, fórmulas, notas internas, claves ni datos personales. Queda fuera lo siguiente. Enviar comunicaciones reales durante las pruebas, operar con datos de MACA, alta de cuentas, publicar enlaces de seguimiento o cobrar pedidos.

## Decisions

Mantener el diálogo y el orden de controles del HTML aprobado. Proyectar por lista permitida el contenido de una o dos opciones y calcular anticipos en centavos. Una referencia privada requiere selección individual. Preparar la imagen en el navegador y cancelar el resultado si cambian la sesión, la propuesta o las elecciones. Conservar las reglas anteriores para las fichas heredadas. El servidor verifica las transiciones en el taller, preserva el contenido confirmado y evita duplicados. Deshacer devuelve el borrador sin retirar mensajes de terceros.

## Risks / Trade-offs

Compartir una referencia privada, enviar cifras erróneas, mostrar contenido de otra sesión o cambiar el estado por cancelar. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar el recorrido web y mantener los registros y operaciones pendientes de cada taller. Comprobar restauración de la propuesta desde el mismo origen en el entorno aislado.
