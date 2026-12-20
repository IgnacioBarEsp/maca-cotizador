## Why

La Bienvenida real de D-063 conserva la entrada aislada de v1.17 con la marca. Ignacio autorizó que la foto y el adorno aprobados de E-467 sean visibles antes de iniciar sesión. [Issue #569](https://github.com/IgnacioBarEsp/maca-cotizador/issues/569).

## What Changes

- Recuperar los dos archivos verificados de un namespace KV dedicado desde la exportación web del entorno protegido `qa`.
- Aplicar la verificación existente de taller exacto, tamaño y huella antes de aceptar el paquete y publicar.
- Conservar la ruta actual sin arte cuando el secreto de configuración está ausente.

## Capabilities

- `release-pipeline`: exportación de Bienvenida autorizada en D-063.

## Impact

Exportación web de D-063, almacenamiento remoto dedicado y documentación. El cambio excluye APK, otros talleres, respaldo y prototipos del usuario. Se integra después de activar Pedidos para evitar cambios durante sus dos fases. Dos lecturas por publicación configurada.
