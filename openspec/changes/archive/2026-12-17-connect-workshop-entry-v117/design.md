## Context

Ignacio mantiene el diseño v1.17 con las sustituciones de texto registradas en [P-86](../../../../docs/residencia/ux/11-galeria.md). El servidor valida membresía y permisos. El flujo de entrada solo refleja el resultado.

## Goals / Non-Goals

Usar la sesión y el almacén de la instalación actual. No activar otros talleres, reemplazar el control del servidor, cargar medios privados al repositorio ni habilitar producción. Dejar la distribución de medios autorizados para su propio control.

## Decisions

Activación por coincidencia exacta del taller configurado y el taller objetivo, sin parámetros de URL. La política de invitada se declara por taller. La marca de Bienvenida vista no exime del requisito de sesión. La selección de entrada ocurre tras las comprobaciones de carga y bloqueo y conserva el ancho v1.17. La vista libera las claves al terminar y evita que una segunda pulsación genere otra solicitud. Los adaptadores de prueba viven fuera del producto. Los textos de simulación tampoco deben aparecer en el paquete conectado.

## Risks / Trade-offs

No utilizar el estado pendiente para abrir datos. En un cambio de cuenta o ante trabajo local se respetan las decisiones del flujo existente. No descartar, trasladar ni combinar datos de forma automática. Excluir las claves de registros, errores y capturas. Probar denegación, espera, reintento, interrupción y recuperación. Desactivar la configuración específica y volver al paquete anterior si se abre la cuenta equivocada, se omite un bloqueo o se pierde el acceso. Mantener la identidad de la instalación en la reversión.

## Espacio de invitada

La referencia mantiene el trabajo sin cuenta aparte. Al autorizar una vinculación, conservar localmente los registros sin cuenta con su cola, fotos, incidencias y preferencias dentro del mismo almacén protegido. Reutilizar la transacción que instala la identidad, con marca de recuperación. No enviar, borrar ni fusionar el trabajo de invitada. Mantener aparte las credenciales y el trabajo de otras cuentas. Ante un fallo de capacidad o de integridad, detener el cambio. No abrir un segundo escritor. La ruta de cambio de cuenta con trabajo pendiente sigue en Cuenta.

Al salir, recuperar el espacio sin cuenta sin exponerlo en la entrada restringida. La baja de cuenta conserva la invitada. La de equipo y el olvido confirmado de la clave la retiran. Las marcas de recuperación deben resistir interrupciones y reintentos. Probar ambas persistencias con datos sintéticos. No degradar a una versión que ignore una copia existente. Para revertir, conservar primero el lector compatible, terminar la transición, recuperar la invitada y comprobar el contenido antes de retirar la activación. No usar la restauración como vía para obtener los permisos del taller.
