## Why

Los formularios aprobados por Ignacio necesitan conectarse con los servicios de la aplicación real. El laboratorio anterior no autoriza una cuenta ni envía correos.

## What Changes

- Montar el recorrido en la entrada real, bajo configuración expresa del taller y después de comprobar los bloqueos.
- Sustituir las ayudas de simulación por los textos conectados autorizados y comprobar acceso, registro, sesión pendiente, recuperación y política de invitada.
- Mantener el entorno de prueba separado del código que procesa formularios reales. Comprobar respuestas tardías y detectar si la instalación no corresponde.

## Capabilities

### Modified Capabilities

- `product-experience` incluye la entrada conectada desde la bienvenida del taller.

## Impact

[#463](https://github.com/IgnacioBarEsp/maca-cotizador/issues/463) afecta a interfaz y autenticación de cliente. Mantener la ruta actual sin activación expresa. Sin migrar almacenes, inscribir personas reales, añadir un segundo escritor, crear un tutorial ni cambiar servicios o dominios de producción.

## Alcance ampliado tras la revisión

[#463](https://github.com/IgnacioBarEsp/maca-cotizador/issues/463) incluye ahora la superficie de datos. DoR repetida con 13 controles correctos. Conservar el espacio de invitada al cambiar de sesión. Sin altas reales ni cambios en las instalaciones de producción.
