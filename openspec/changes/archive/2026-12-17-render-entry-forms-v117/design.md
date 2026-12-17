## Context

El HTML mantiene la marca y el ramo y reemplaza la parte de acciones de [Bienvenida](../../../../product/app/src/ui/Welcome117.tsx) por un formulario con su propio título. Se usa la única variante elegida por Ignacio para [F-13 y F-13b](../../../../docs/residencia/ux/10-flujos.md).

## Goals / Non-Goals

Verificar los tres destinos, errores, recuperación, navegación de regreso y estado pendiente en un entorno aislado. La prueba no envía correos ni registra personas. El anfitrión es responsable de la autenticación y de autorizar la entrada en una integración posterior.

## Decisions

Reutilizar la composición de P-85 y mantener la descarga exclusiva de la Bienvenida inicial en esta ruta. Vaciar datos al abandonar el formulario. No copiar una clave a mensajes, capturas, almacenamiento o registros. Evitar el segundo envío y descartar respuestas de vistas anteriores. El anfitrión de prueba aporta avisos de simulación y ejemplos ficticios. Las ayudas para identidades de ejemplo no habilitan acceso real.

## Risks / Trade-offs

Una validación del ejemplo no debe pasar al servicio de identidad. La política real y los textos conectados se revisarán antes de montar el acceso real. Si aparecen elementos del ensayo en la exportación, una respuesta modifica otra vista o se recorta una acción, revertir mediante PR hasta P-85 y repetir pruebas de flujos, Bienvenida, descarga y exportación.

La primera validación con los formularios presentes detectó la etiqueta «Olvidé mi clave» en dos contextos. La ruta de recuperación se clasifica por archivo como navegación sin guardar. Se restringe esa clasificación a la acción concreta mediante prueba. La acción de borrar los datos de este navegador desde el bloqueo local conserva su confirmación.
