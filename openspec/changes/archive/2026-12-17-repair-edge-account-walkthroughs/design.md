## Context

En 5d049536 los recorridos de cambio de cuenta y retención aún buscan la pestaña Ajustes. Hoy la abre con un botón y Guardado es otra ruta. El ensayo de #445 dejó 36 fallos y 2 cancelaciones.

## Goals / Non-Goals

Conservar aserciones de privacidad, foco, trabajo pendiente, borrado y retención. Ajuste local de Guardado en F-16. Sin cambios en permisos ni datos reales.

## Decisions

Entrar por los controles vigentes. El recorrido de cambio usa la sesión sintética. El de retención usa la sesión de la app con servicio ficticio y almacén cifrado. Ejecutar con Edge real y comprobar errores, anchos y escalas. La validación física se aplaza por indicación del usuario.

## Risks / Trade-offs

Un selector muy amplio puede ocultar una regresión. Verificar el estado persistido y los nombres accesibles. Revertir el ajuste local y los guiones juntos, conservar las pruebas originales y el estado de las cuentas. Repetir las comprobaciones de sesión y almacenamiento con Vitest y comparar el guion anterior. [Evidencia](tasks.md).

## Ajuste P-56 A-R2

F-16. Hoy → Ajustes → Cuenta → Guardado. Se lee la pérdida, se marca o borra junto al registro, se puede deshacer y se confirma el cambio al salir. Conservar los mismos toques. Usar el título serif compacto del sistema de #416 en esta pantalla y apilar las acciones recuperadas dentro del ancho disponible. Sin recortar ni limitar la escala. [Revisión](../../../../docs/residencia/evidence/E-447-edge.md).

La revisión de accesibilidad detectó el nombre en el panel interior de la hoja. El diálogo web debe recibirlo directamente. Mantener el texto y el cierre actuales.
