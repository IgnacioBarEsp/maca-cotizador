# Guardar y reabrir el recorrido de Cotizar · #510

17 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/510) · [Modelo de datos](../10-data-model.md) · [Recorrido](E-506-recorrido-cotizar.md) · [Detalles](E-508-detalles-cotizar.md).

## Alcance

Ignacio delegó las decisiones técnicas y la entrega con revisión independiente. Cada taller controla sus propuestas. Este cambio conecta el [estado del editor](../../../product/app/src/quote/workspace117.ts) con el [escritor privado](../../../product/app/src/quote/saveWorkspace117.ts). Sin activación, cambios de diseño, datos de clientas ni credenciales. Se usaron propuestas sintéticas y dos dispositivos simulados.

La cuenta y el almacén deben corresponder a la sesión y al taller activos. La [matriz de acceso](../../../product/shared/src/domain/accounts.ts) y el [receptor](../../../product/server/src/sync.ts) siguen controlando las escrituras. Un resultado local no confirma la sincronización. La decisión de mostrarlo pertenece al anfitrión, que debe invalidar las lecturas al cambiar de vista, sesión o taller.

## Protección del borrador

- Al quitar una opción se conserva la posibilidad de Deshacer. Tras confirmar la retirada de una de dos opciones, el marcador en el valor privado identifica la que se quitó. El [contrato compartido](../../../product/shared/src/domain/quote-details117.ts) verifica que la otra conserve su identidad. Una operación posterior ordinaria no lleva el marcador.
- El marcador describe el gesto y no concede permisos por sí solo. Sigue vigente la autorización de la cuenta, el taller y la revisión del registro. La extensión comparte el límite de 16 KiB y la retención del borrador. No se añadió un índice público ni una tabla.
- El [motor](../../../product/shared/src/protocol/engine.ts) lee el registro y la última operación pendiente dentro de la misma cola de trabajo. El [adaptador](../../../product/app/src/quote/saveEditor117.ts) contrasta los campos y la versión local en la última comprobación síncrona antes de escribir. Una operación propia confirmada sigue siendo reconocible. Un cambio remoto con los mismos valores no sustituye la revisión leída. La identidad temporal de la edición queda en memoria.
- Un borrador sin detalles se puede actualizar. Un dispositivo anterior no puede quitar la extensión con un guardado parcial. Las dos versiones necesitan lectores compatibles antes de habilitar la ruta.

## Verificación

- Al guardar y reabrir en otra sesión se conservaron las dos recetas, la opción activa, los nombres, el precio, la cantidad, el encargo y el canal. El resultado indicaba guardado local.
- Mientras estuvo disponible Deshacer no se guardó la retirada. Tras deshacer, se guardaron los dos nombres con sus opciones originales.
- La retirada de la primera o de la segunda opción conservó la otra receta. Solo se guardó el identificador de la opción retirada, sin su nombre ni su contenido.
- Una sustitución, una retirada sin autorización o reutilizada y una edición de otra sesión se rechazaron sin modificar el borrador.
- El reintento obtuvo duplicado y el segundo dispositivo recibió conflicto. El respaldo privado recuperó la opción superviviente y la copia mensual omitió la extensión.

[Dominio](../../../product/shared/test/paired-quote117.test.ts), [aplicación](../../../product/app/src/quote/saveEditor117.test.ts), [dispositivos y servicio](../../../product/server/test/paired-quote117.test.ts) y [restauración](../../../product/server/test/backup.test.ts).

## Revisión independiente

La primera revisión detectó cuatro fallos mayores. El gesto Guardar entregaba otra referencia si había nombres. Una retirada antigua podía presentarse con una base nueva. El cambio de edición podía producirse mientras el motor consultaba operaciones pendientes. Los nombres de opciones ajenas se descartaban sin rechazar la actualización completa. La segunda revisión detectó que ese último caso aún se reproducía al pasar por el gesto. Se exigió la prueba del gesto y del escritor por separado.

Se reprodujo el guardado sobre una revisión ajena de contenido idéntico antes de corregirlo. Se retiró del estado devuelto la recuperación interna de una opción ya eliminada. Se conservó la retirada original al añadir y quitar una opción temporal. El contrato de la comprobación del motor conserva la compatibilidad con los consumidores de entrega que solo reciben el registro.

## Reversión

Suspender las escrituras nuevas y mantener la ruta desactivada. Conservar el lector de las extensiones ya escritas. Retirar la integración por PR sin aplanar propuestas ni eliminar la cola local. Se ensayó la restauración sobre un almacén de laboratorio vacío, la lectura de datos anteriores, el rechazo de una base obsoleta y la exclusión tras anonimizar. Sin migración masiva.

## Controles

DoR 13/13 y tipos de los tres paquetes correctos. Pasaron 69 pruebas dirigidas, 540 de dominio, 2131 de aplicación, 63 scripts de aplicación, 339 de servidor y 62 del constructor. La prueba del gesto con una clave ajena falló antes del arreglo y pasó después. La última revisión independiente cerró los cuatro hallazgos mayores sin observaciones pendientes. Se repitió el grupo dirigido por separado al coincidir dos salidas locales en el mismo archivo.

OpenSpec estricto 43/43 antes del archivo y Project OS estable en dos ejecuciones. Doctor 14 PASS, 2 WARN por árbol de trabajo y deuda de GitHub, 13 SKIP. Git normaliza finales de línea. El aviso de cancelación de workerd del grupo de respaldo ya se observaba [antes de este cambio](E-508-detalles-cotizar.md) y no apareció al aislar la nueva restauración. En Windows con Git Bash los scripts de servidor dieron 127 PASS, 4 FAIL y 1 SKIP sin keytool. Se exige repetir los cinco casos de APK en la [CI de Linux](../../../.github/workflows/product.yml) antes de integrar.

Se repitió el recorrido de Cotizar y comparar en Edge sin red con 72 capturas sintéticas de regresión. La prueba del dispositivo físico sigue aplazada.
