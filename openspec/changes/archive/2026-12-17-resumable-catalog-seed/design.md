## Context

Catálogo por taller. El operador controla la fuente normalizada y la aprobación. El Worker es dueño del acceso, de la sincronización y de las copias. El motor de precios conserva el contrato de #176. El expediente no contiene archivos del taller.

## Goals / Non-Goals

La preparación debe explicar qué se cargará y qué queda detenido. Al repetir se preservan las ediciones. No se habilita una ruta HTTP, UI, cuenta, carga real ni modificación del importador v1. El límite interno es una operación de catálogo confirmada por vez. El operador revisa con la versión exacta del lote y del destino.

## Decisions

Un origen opaco del taller determina el ID, independiente del nombre y de la versión del archivo. La huella del contenido original se guarda en la misma alta, inmutable. El manifiesto privado conserva la correspondencia, procedencia de costos y fotos. No guardar rutas o metadatos privados en el catálogo. Los campos de compra y sus identificadores se conservan dentro del insumo. Las recetas referencian el ID calculado y la compra del insumo correspondiente. Se verifica la versión vigente de las dependencias antes de crear el ramo.

La búsqueda por nombre de v1 pierde la identidad al renombrar. Una tabla de recibos separada exige migración, respaldo y transacción adicionales. Reutilizar el alta única del protocolo y su clave evita esa separación. Usar una llave de foto derivada del contenido y el taller permite repetir la carga sin crear dos fotos. Se comprueban aprobación, tamaño y formato antes de enviar. Los ensayos se hacen en D1 y KV locales. Sin dependencias, licencias, servicios ni costes contratados adicionales. Se mantiene el entorno de ADR-001 y la misma capacidad de mantenimiento.

## Risks / Trade-offs

La fila se confirma antes de guardar la imagen. Una interrupción puede dejar la llave sin foto en KV. La misma clave permite reintentar y conciliar sin sobrescribir una foto cambiada por el taller. Detener el proceso si cambian destino, época, permisos o huella del lote. Las bajas y conflictos requieren revisión. No se reescriben los registros hallados. Preservar respaldo y colas antes de revertir. Al restaurar en un destino de ensayo aislado verificar referencias, importes, época e imágenes antes de reanudar. Si ya existen recibos, mantener lectores compatibles. Sin cambios de esquema D1.

## Frontera de confianza

Un cliente ordinario no puede emitir huellas de carga. La operación interna usa la cuenta administradora activa y la época vigente del taller. Para que una baja, edición o revocación concurrente no invalide el plan entre la lectura y el alta, el lote de D1 debe confirmar los permisos, la época y las revisiones de los materiales usados por la receta. El registro de sincronización y la confirmación del alta se revierten juntos ante una discrepancia.

La carga avanza en grupos de hasta dos filas del mismo plan aprobado. Los insumos preceden a los modelos. El operador registra el desplazamiento confirmado y usa el mismo si se pierde la respuesta. Una receta relee las dependencias persistidas, incluidas las de grupos previos. Se usa un presupuesto compartido por operación del Worker. La revisión de un lote completo se hace en laboratorio antes de permitir una carga real.
