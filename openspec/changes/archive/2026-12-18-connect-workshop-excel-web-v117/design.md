## Context

F-11 ya permite importar archivos con la pantalla anterior. El mantenimiento web de insumos de #535 muestra Pegar desde Excel. Falta pegar, revisar, confirmar y deshacer en la interfaz de v1.17. #261 y #264 cubren la pantalla anterior.

## Goals / Non-Goals

La florista pega, revisa, deja pendiente y recupera las filas en su sesión del taller. No se aplica ningún costo sin confirmación. La carga actualiza el costo habitual del insumo o crea una ficha. Una fila incorrecta, un duplicado no resuelto o la falta de permiso impiden la carga. Deshacer restituye los costos anteriores y la revisión. Descartar pide confirmación. El trabajo de otra sesión queda aislado. Queda fuera lo siguiente. Sin leer archivos privados, modificar el importador de archivos anterior ni cambiar la política de sincronización entre equipos.

## Decisions

Guardar el borrador en el almacenamiento protegido de la sesión, separado por taller y cuenta. Comparar el catálogo con la base revisada al confirmar. Validar todas las filas elegidas y actualizar registros, cola local y borrador en la misma transacción de IndexedDB. Reutilizar el protocolo para sincronizar cada material. Mantener la vigencia, el precio de temporada y el número de unidades por paquete. Deshacer exige que las fichas sigan vigentes. Retirar de la lista los materiales nuevos sin borrar referencias.

## Risks / Trade-offs

Carga parcial, alteración de un paquete o temporada, pérdida de revisión, doble aplicación o acceso entre cuentas. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar la variante web conservando la lectura de los registros existentes. Deshacer la operación con base vigente o revisar los costos por clave tras sincronizar. Conservar la cola local y las cotizaciones anteriores.
