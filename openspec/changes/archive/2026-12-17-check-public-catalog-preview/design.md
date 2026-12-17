## Context

En aa21c78a y en la base de pruebas 0a9d9915 la landing expone un catálogo y recursos propios. La especificación describe navegación y medios. Falta una prueba aislada que verifique la frontera de una revisión confirmada sin conectar el taller ni cambiar el sitio.

## Goals / Non-Goals

Proyectar solo los campos públicos autorizados y mantener orden e identificadores públicos. Rechazar un catálogo vacío, campos privados y claves duplicadas. No admitir precios sin autorización o vencidos, imágenes retiradas o referencias GLB inválidas. Confirmar exactamente la vista previa sobre la revisión vigente y rechazar concurrencia. Una reversión genera otra revisión con permisos actuales y nunca restaura un medio retirado. Se excluye lo siguiente. Publicar, cambiar landing o interfaz, conectar datos, gestionar permisos reales, generar 3D, servir el seguimiento de pedidos o cerrar #118.

## Decisions

Un modelo de referencia vive únicamente en la prueba. Separa la lista de contenido público de las autorizaciones de uso y fechas, que nunca aparecen en la proyección. Usa identificadores sintéticos sin relación con claves de taller. Un permiso es específico del elemento, del tipo de medio y del recurso exacto. Un campo inesperado invalida la revisión completa. Se admiten precio y GLB opcionales.

La vista previa fija el contenido y la revisión base. La confirmación vuelve a proyectar con los permisos actuales y exige igualdad con la vista previa y con la revisión vigente antes del cambio atómico en memoria. La reversión recorre el mismo contrato y rechaza una foto sin permiso. No hay recuperación ciega de un archivo antiguo. La comprobación de referencias GLB no certifica los bytes, el renderizador o la disponibilidad en red.

El adaptador futuro necesita volver a verificar permisos en servidor, traducir claves privadamente y publicar en una sola transacción. Debe conservar las secciones fijas y aislar los enlaces privados de seguimiento. Hasta que exista ese adaptador esta prueba documenta expectativas y no evalúa el sitio desplegado.

## Risks / Trade-offs

Confundir una prueba de contrato con la implementación del publicador o exponer metadatos privados. Revertir la prueba y su documentación. Comprobar la suite base y las huellas del sitio sin activar ningún escritor. No requiere licencias, servicios, dependencias nuevas ni migración. [Evidencia](tasks.md).
