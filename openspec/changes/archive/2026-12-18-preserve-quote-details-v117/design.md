## Context

La propuesta en memoria admite encargo, canal y nombre independiente de cada ramo a medida. El escritor protegido de #498 conserva las dos recetas y sus importes pero no estos datos. Antes de conectar Guardar hay que conservarlos en la misma revisión, sin convertir una etiqueta interna en título para la clienta.

## Goals / Non-Goals

Guardar y reabrir en una sesión nueva del mismo taller recupera encargo, canal y ambos nombres sin alterar selección, precios ni recetas. La lectura histórica sigue siendo válida. Se rechazan encargos de más de 60 unidades UTF-16, canales no autorizados, nombres ajenos o de modelo, datos duplicados, exceso de bytes y pérdida silenciosa de los detalles por un escritor previo. El título del registro mantiene el valor neutro. El servicio impide quitar los detalles con una actualización anterior, conserva la revisión frente a reintentos o conflictos y no reintroduce datos tras anonimizar. La copia privada permite restaurarlos, la mensual los excluye. Queda fuera lo siguiente. Activar la interfaz, conservar identidades de cliente, adjuntar fotos, cambiar estados, quitar opciones, enviar mensajes, modificar importes, crear pedidos o importar datos reales.

## Decisions

La extensión opcional se guarda al final del valor canónico de versión 1 existente. Los importes y recetas siguen sujetos al validador previo y la suma de ambos contenidos al mismo límite. El lector anterior falla cerrado al no poder reconstruir el valor. El servicio impide reducir un registro con detalles a uno sin ellos. Se valida el nombre de cada opción a medida por su identificador y en el orden de la propuesta. El encargo conserva hasta 60 unidades UTF-16 como en el control original. Los cuatro canales válidos del borrador son WhatsApp, Instagram, Mostrador y Teléfono. No se modifica el canal histórico de una ficha de cliente. La copia privada y la retención siguen tratando todo el borrador como una unidad.

## Risks / Trade-offs

Perder los nombres al guardar o sincronizar, intercambiar opciones, exhibir un encargo interno en un texto público, introducir nuevos campos sin recuperación o cambiar datos antiguos. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Dejar desactivada la ruta. Suspender nuevas escrituras de opciones y conservar el lector compatible y el respaldo privado. Retirar por PR la nueva conexión tras verificar que no se pierden borradores. Restaurar en un almacén de laboratorio y comprobar registros previos junto con ambas opciones. No degradar la pareja a una receta ni poner en marcha una migración irreversible.
