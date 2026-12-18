## Context

El borrador de #488 conserva hasta dos opciones solo en memoria. El escritor actual de cotizaciones guarda una receta por registro protegido. optionGroupId no garantiza una escritura atómica entre dos registros y el diccionario limita el tamaño de cada campo. Hace falta una representación privada y acotada que recupere la pareja completa o rechace el conjunto antes de tocar el almacenamiento.

## Goals / Non-Goals

Una o dos opciones recuperan selección, orden, tamaño, líneas, precios, intenciones, descripciones y referencias privadas de foto sin copiar contenido binario. Los datos de sesión y la recuperación inmediata no se serializan. El contrato rechaza un taller o propuesta distintos, identidad de opción repetida, una versión desconocida, campo ajeno, monto incoherente, receta no recuperable y límites excedidos. Una entrada dañada no devuelve la primera opción sola y un fallo de serialización deja intacto el borrador anterior. Se ensayan límites de bytes con caracteres multibyte y restauración en otra sesión válida. Queda fuera lo siguiente. Cambiar el esquema, crear una migración, activar un escritor, subir adjuntos, enviar cotizaciones o alterar pantallas.

## Decisions

Mantener el borrador entero en un solo valor versionado. El ámbito de taller y propuesta se comprueba contra la sesión autorizada por el anfitrión. Conservar identificadores y el orden de las opciones y sus líneas. Validar entradas y recalcular importes con el dominio compartido. Los datos son privados, sin autorización de compartir ni fotos adjuntas en el contenido. No se incorpora ningún campo al diccionario en este paso. La integración posterior debe comprobar también los 32 KiB del registro completo y la retención.

## Risks / Trade-offs

Aceptar una mezcla de talleres, perder el orden, restaurar un precio corrupto, persistir identificadores de sesión o truncar una de las opciones. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Retirar el codificador y su prueba mediante PR. Repetir las pruebas previas de identidad y precio de las dos opciones. Ningún almacén se modifica en este cambio.
