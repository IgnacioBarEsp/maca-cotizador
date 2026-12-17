## Context

El HTML y sus cabeceras pueden cambiar independientemente. La página que entrega el service worker conserva las cabeceras de su respuesta. El Worker de sincronización no participa en esta decisión.

## Goals / Non-Goals

Actualizar el documento con su política. Mantener acceso sin red y datos del taller. La política vigente se respeta hasta recibir una actualización correcta. Sin solicitar datos de clientes, habilitar menús, modificar recursos privados ni alterar la directiva CSP.

## Decisions

Aplicar una transformación determinista al manifiesto de Workbox que combine la revisión original de index.html y una huella del archivo de cabeceras. El resto de entradas conserva sus revisiones. No crear una URL pública para _headers. Rechazar la compilación sin cabeceras o sin la página en lugar de generar una copia incompleta. No depender de fechas ni purgar las bases locales.

## Risks / Trade-offs

La actualización requiere red para instalar la siguiente copia. Un documento ya abierto aplica su política hasta la siguiente navegación. Verificar actualización y retirada con almacenamiento existente. En caso de error, revertir el generador y publicar la versión comprobada con las cabeceras correctas. Verificar la navegación y el estado local después de la recarga. Sin borrar colas.
