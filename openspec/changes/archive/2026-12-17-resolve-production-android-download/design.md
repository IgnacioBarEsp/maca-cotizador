## Context

La acción existe en dos puntos del HTML. Una URL fija caduca. La entrega marcada como última puede ser una preliminar. El contrato de producción existente aporta notas de firma y comprobación y dos archivos de versión fija.

## Goals / Non-Goals

Resolver una descarga bajo demanda sin depender de sesión ni de datos del taller. El operador de publicación mantiene la firma y su aprobación. La pantalla y el disparo de la descarga corresponden al siguiente cambio. Sin generar APK ni modificar CI.

## Decisions

Consultar solo las entregas del repositorio público por HTTPS con credenciales omitidas y sin información de referencia, caché ni redirecciones solicitadas. Diez páginas como máximo, cien registros por página y doce segundos en total. Elegir primero la mayor versión publicada de producción. Rechazar la búsqueda incompleta y una entrega seleccionada incompleta o ambigua. No sustituirla con una anterior. Comparar con la versión instalada.

La confianza se apoya en el repositorio oficial y en la publicación controlada de su flujo de producción. Exigir procedencia de los archivos del bot de Actions, nombres exactos, URL exacta, tamaño positivo, estado completo y correspondencia del digest del APK con las notas del flujo. Las notas describen la verificación que ya hizo el flujo. Consultar metadatos no verifica criptográficamente el binario ni instala software. Una publicación manual sin estas pruebas queda bloqueada. Mantener la aprobación D-060 y validar el certificado y los bytes antes de habilitar una entrega real.

La acción entrega estado de falta de versión, error, cancelación o disponibilidad y solo en este último caso una URL directa construida por el cliente. Agrupa pulsaciones simultáneas del mismo control. Se puede cancelar al salir y volver a intentar sin conservar un destino antiguo.

## Risks / Trade-offs

La búsqueda puede fallar sin red, por límite de consultas o por cambios del proveedor. No registrar datos ni enviar credenciales. El dispositivo conserva su versión. Para revertir, retirar el adaptador y sus pruebas sin cambiar releases, sesiones o almacenamiento. Verificar que el resto de la aplicación sigue independiente.
