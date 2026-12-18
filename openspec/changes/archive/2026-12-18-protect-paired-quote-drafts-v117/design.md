## Context

El protocolo ya protege quote mediante revisiones y una cadena de operaciones. El escritor previo solo reconoce una receta. #492 representa dos recetas en un único valor privado de 16 KiB y #494 conserva motivos opcionales. Se necesita una única escritura protegida por taller sin permitir que un editor anterior borre la otra opción.

## Goals / Non-Goals

Una propuesta de una o dos recetas válidas sobrevive al cierre y a la sincronización sin mezclar sesiones. Las dos opciones y la receta principal se actualizan en una sola operación del protocolo existente. Taller equivocado o sin aislamiento, identificador ajeno, importe cambiado, segunda opción dañada, texto parcial, falta de autorización, fotos pendientes y exceso de bytes no acreditan una escritura correcta. El editor antiguo no aplasta la pareja, el cambio de estado no la degrada, y un reintento o conflicto conserva una versión completa. La anonimización descarta el contenido privado sin permitir reintroducirlo. Registros previos legibles sin migración masiva. Se ensayan copia, restauración y reversión con datos sintéticos. Queda fuera lo siguiente. activar la interfaz, modificar tarifas, publicar un servicio de producción, transmitir fotos, enviar una cotización, reservar pedidos o iniciar cobros.

## Decisions

Conservar una sola entidad protegida quote. El campo opcional draft117 lleva ambas opciones en el formato de #492. Validar siempre la proyección principal de la opción activa, sin duplicar motivos ni notas de línea en esa proyección. No admitir adjuntos hasta que se gestione su retención. El registro antiguo conserva su semántica. No convertir una pareja en una sola receta al editar o enviar. Rechazar campos incompatibles y borradores que superen el límite antes de encolar. El Worker liga la identidad al taller aislado y al identificador de operación de la propuesta. Conservar los límites de 16 KiB por campo y 32 KiB por registro. La retención y las copias anonimizadas excluyen la extensión. La verificación de acceso sigue en el servicio. Se usa la delegación de Ignacio para laboratorio y se aplaza el uso de datos reales.

## Risks / Trade-offs

Pérdida de una opción o escritura entre talleres, reintroducción de datos tras retención, rechazo de versiones anteriores, fuga de notas o edición concurrente sin aviso. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Dejar desactivada la ruta. Suspender nuevas escrituras de opciones y conservar el lector compatible y el respaldo privado. Retirar por PR la nueva conexión tras verificar que no se pierden borradores. Restaurar en un almacén de laboratorio y comprobar registros previos junto con ambas opciones. No degradar la pareja a una receta ni poner en marcha una migración irreversible.
