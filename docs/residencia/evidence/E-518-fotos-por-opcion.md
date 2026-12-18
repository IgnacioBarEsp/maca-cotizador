# Referencias privadas por opción · #518

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/518) · [Modelo](../10-data-model.md) · [Guardado](E-510-guardar-recorrido.md).

## Contraste previo y decisión

El HTML v1.17 conserva la foto adjunta por opción. Adjuntar, reemplazar o quitar una foto de trabajo no equivale a elegirla para una tarjeta. Las referencias adjuntas, las fotos de catálogo y las fotos elegidas para una tarjeta tienen permisos distintos. Este cambio solo prepara el guardado privado de claves. Se mantiene desactivada la salida de imágenes.

El [formato interno](../../../product/shared/src/domain/quote-draft117.ts) reconoce una clave hexadecimal de 32 caracteres. La [proyección](../../../product/shared/src/domain/paired-quote117.ts) la rechazaba y exigía una lista fija de campos. El [índice privado](../../../product/shared/src/domain/dictionary.ts) ya cubre las referencias de cotización y pedido. La [retención local](../../../product/shared/src/protocol/retention.ts) y la [retención del servidor](../../../product/server/src/retention.ts) leen imageKeys. Solo las claves, jamás los bytes de la imagen, pertenecen al borrador.

Se conserva el índice de todas las referencias vivas en orden de opción, sin duplicaciones y con notas vacías. Después de retirar la última foto se escribe el índice vacío explícito. Eliminar los campos del parche dejaría datos anteriores en la fusión. Los borradores anteriores sin índice siguen admitidos. Se mantiene el rechazo de campos adicionales, asociación contradictoria, escritura antigua y cualquier salida al cliente. Verificar por separado que una versión antigua no puede vaciar un índice al sobrescribir.

## Contrato y pruebas

Cada opción conserva su clave y su precio al cambiar la selección. Los borradores anteriores sin índice siguen siendo legibles. Una clave inválida o un índice incoherente se rechazan sin cambiar el registro. La última retirada deja el índice vacío y conserva las referencias compartidas. La restauración diaria recupera la referencia de su opción y el mensual excluye las claves privadas. Las claves únicas se ordenan por la posición de la opción en la pareja guardada. Cuando ambas usan la misma imagen, la referencia se incluye una vez y se conserva en cada parte.

- [Dominio](../../../product/shared/test/paired-quote117.test.ts). La vista para el cliente no obtiene la clave. El registro anonimizado pierde el borrador privado y su índice.
- [Aplicación](../../../product/app/src/quote/saveEditor117.test.ts). Alta, reapertura, reemplazo, escritura obsoleta y retirada. Se verifican el puerto de sesión y el taller.
- [Sincronización](../../../product/server/test/paired-quote117.test.ts). La repetición del vaciado y un cambio antiguo no restauran una foto. Se comprueban dos copias locales y KV con dos imágenes. Al retirar las referencias, una sigue usándose y la otra desaparece de los dos dispositivos y de KV tras procesar la cola. Un tercer dispositivo que conserva un conflicto sigue necesitando y conservando su copia local.
- [Respaldo](../../../product/server/test/backup.test.ts). La restauración SQL conserva la clave de la opción original y el índice vacío tras retirar la opción que tenía foto. Entre la purga y el respaldo se inyecta una clave pendiente. El respaldo diario cifrado la conserva. El mensual descarta incluso la fila de la cola.

## Revisión independiente y reversión

La revisión detectó imágenes retiradas sin purga, comprobaciones incompletas tras restaurar y repetir operaciones, pérdida de referencias de un conflicto nuevo y posible salida de la cola en la copia mensual. Se corrigieron y se revisaron los cambios. La limpieza de KV se programa en la transacción de la cotización. La purga vuelve a comprobar otras referencias antes de borrar. La escritura local revalida la sesión después de calcular qué imágenes siguen en uso.

Ensayo con claves y contenido sintéticos. El respaldo diario restaura las referencias de los registros. Esta prueba no acredita restauración de archivos binarios desde otro almacenamiento. No se habilitó la selección ni el envío de fotos. Para revertir, mantener lector compatible y limpieza pendiente, detener nuevas escrituras de adjuntos, verificar recuperación de borradores previos y retirar por PR el cambio de escritura. Evitar desplegar un lector anterior sobre borradores con adjuntos.

La advertencia al cerrar el motor local de Workflows coincide con [E-038](E-038-encrypted-backup-and-restore-drill.md). El control de tipos detectó dos propiedades opcionales en la prueba del índice. Se corrigió comprobando el tipo antes de construir el registro incompleto. Git normaliza finales de línea.

Pasaron los tipos y las pruebas locales. Aplicación 2191 y 63 comprobaciones de scripts, dominio 543, servidor 341 y constructor 62. Project OS estable en dos ejecuciones. Doctor con 14 PASS, 2 WARN por trabajo local y deuda de GitHub y 13 SKIP.
