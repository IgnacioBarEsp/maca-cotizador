## Context

En 110c1339 la app separa QA y producción pero no distingue talleres en el paquete. La entrada aislada verifica D1, KV y proyecto solo en HTTP. El respaldo anterior carece de comprobación de destino por taller. El importador v1 compara nombres. #177 depende de variantes de #176 para la carga definitiva.

## Goals / Non-Goals

Separar aplicaciones por taller y origen con identidad estable, sin respaldo automático de Android. Rechazar configuración incompleta o cruzada y conservar variantes anteriores. Verificar cola, sesión, fotos y conmutación de cuenta en laboratorio. Verificar taller, proyecto, almacén y huella de llave antes de copiar. Ensayar restauración cifrada en base marcada vacía del mismo taller. Rechazar destino cruzado, copia incompleta y repetición destructiva. Conservar borrados y rotar época. Preparar sin escribir un lote por taller y versión con referencias estables, dependencias, huellas de contenido y permisos de foto. Bloquear referencias faltantes, cambios posteriores, duplicados o cruce de talleres. Ensayar reanudación, confirmación perdida y recuperación. Se excluye lo siguiente. Sin tocar datos privados, cuentas, interfaz, rutas públicas, cron activo ni despliegue de producción. No habilitar carga real ni cambiar el importador por nombre. Operador autorizado y validación física pendientes antes del uso real.

## Decisions

### Dispositivo

La identidad de instalación se deriva del taller opaco y del origen HTTPS canónico en una variante explícita. Vincular también la configuración de identidad. Un cambio produce otro paquete. Se mantienen los contenedores de aplicación del sistema operativo, SecureStore, SQLite cifrado y archivos locales. Desactivar restauración automática y actualizaciones que cambien el destino. Web sigue con origen exclusivo. No hay selector de taller dentro del proceso. Una operación iniciada termina en su origen. Repetir las pruebas de cambio de cuenta y reintento.

### Respaldo de laboratorio

El operador reserva D1 y KV exclusivos y marca taller, proyecto de identidad y huella de la clave pública antes de trabajar. Validar antes de retención y copia. Reutilizar cifrado, manifiesto diario, bitácora de borrados y política de retención. No exponer descifrado en HTTP ni persistir la clave privada en la nube. Validar integridad y marcas del contenido descifrado y del destino dentro de la operación atómica. Recuperar en otra base nueva, migrada y marcada, conservando la original y su KV. Una recuperación nunca clona un taller para otro. Restringir a laboratorio sin tráfico ni escritores concurrentes. Ensayar fallo y reintento.

### Precarga

Plan puro y determinista sobre metadatos de origen, por taller y versión. Comparar huellas de origen, recibos y destino actual, bloquear ediciones divergentes. Preparar insumos y presentaciones antes de recetas y fotos autorizadas. No usar nombres ni producir una segunda vía de escritura. Las decisiones sobre alias, costos, contenido y registro transaccional de recibos pertenecen a #177 y #176. Exclusivamente el operador conserva mapeos, autoriza materiales y comprueba restauración antes de importar. Ningún dato real se usa en el ensayo.

## Risks / Trade-offs

Mezclar instalaciones, sobrescribir una base o reenviar contenido privado al taller incorrecto. Trabajar en recursos sintéticos separados. Conservar el modo anterior sin enlazarlo al nuevo. Mantener el empaquetado y las entradas anteriores, desactivar la preparación y descartar solo el destino sintético fallido. Revertir el cambio de código si falla alguna frontera. Verificar las variantes existentes, restaurar al destino de ensayo separado y comprobar integridad, marcas y cola. Jamás sustituir la fuente por un ensayo. No requiere licencias, servicios, dependencias nuevas ni migración. [Evidencia](tasks.md).
