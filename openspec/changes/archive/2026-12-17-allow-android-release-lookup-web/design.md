## Context

La app ya usa el origen propio y el proveedor de identidad. La acción de Android requiere una ruta pública de metadatos que incluye paginación por query. El navegador debe controlar el destino inicial incluso si otra parte de la app se equivoca.

## Goals / Non-Goals

Admitir la consulta paginada desde la app. La política no autoriza instalar, descargar en segundo plano, seguir redirecciones ni conceder acceso al taller. El cliente sigue obligado a omitir credenciales y rechazar redirecciones.

## Decisions

Añadir la ruta HTTPS exacta sin barra final únicamente a connect-src. Abrir el dominio completo ampliaría innecesariamente el alcance. Una pasarela nueva tampoco se justifica para un listado público. No se tocan permisos de scripts, imágenes ni marcos. Reproducir la política como cabecera de una página sintética de Edge. Aislar las solicitudes con interceptación local y registrar intentos para distinguir un bloqueo por CSP de un error de red.

## Risks / Trade-offs

La política filtra rutas, no parámetros o contenido de una petición, y no valida binarios. Conservar la minimización de datos y la selección del cliente. Verificar destinos hermanos, repositorio ajeno y reversión a la política previa. Retirar el permiso mediante reversión de la PR si aparece una conexión inesperada y validar la navegación existente.
