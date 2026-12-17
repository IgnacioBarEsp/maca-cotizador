## Why

[#443](https://github.com/IgnacioBarEsp/maca-cotizador/issues/443) · En el modo histórico existe administración implícita. Se necesita otra entrada de servidor para un taller por entorno, que no ascienda solicitudes pendientes ni cuentas sin rol. Se ensaya sin habilitar cuentas o recursos reales.

## What Changes

Entrada HTTP aislada por despliegue, autorización y recursos del Worker, pruebas con dos bases y dos almacenes locales. Caracterizar también sesión local, rol histórico y recuperación. Conservar validación de identidad en servidor. Rechazar invitada sin credencial, pendiente, persona ajena y cuenta permitida sin rol activo en modo aislado. Conservar acceso histórico en el punto de entrada actual. Exigir coincidencia del taller configurado por el servidor con las marcas de D1 y KV. Una configuración incompleta o cruzada se detiene sin leer datos de negocio ni emitir credenciales. El cliente no elige recursos. Verificar aislamiento entre dos talleres con claves de negocio repetidas. No reutilizar credenciales, permisos ni medios del otro taller. Aplicar revocación al reintentar y proteger la última administradora explícita.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

product-foundation · Acceso explícito al taller aislado

## Impact

Mezclar talleres, conceder permisos implícitos o dejar fuera a una administradora. Evitar cualquier activación real y ensayar recuperación con identidades sintéticas. Retirar la entrada aislada y revertir el cambio antes de autorizar el tráfico. Conservar cada almacén separado y sin reasignar credenciales. Comprobar que el acceso histórico funciona en sus propios recursos. Ensayar la recuperación del taller de laboratorio con una administradora explícita y marcas coincidentes. Fuera del alcance. Producción, cuentas reales, migración o carga, cambios a la interfaz, nuevas dependencias, compartir una misma base entre talleres, cambiar la cola de la app o habilitar respaldos del nuevo entorno. Ver [diseño](design.md) y [línea base](brownfield-baseline.md).
