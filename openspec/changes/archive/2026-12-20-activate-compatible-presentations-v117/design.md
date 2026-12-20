## Context

Worker admite una versión externa exacta con un error estructurado que lleva a actualizar en la app. La versión de cada operación persistida refleja la que la creó.

## Goals / Non-Goals

Rechazar lectores 4 antes de entregar datos de presentación. Mantener e interpretar operaciones pendientes 4 que respeten revisiones y reglas actuales. Conservar el tratamiento de precios históricos y el estado de revisión de cambios incompatibles. No migrar mediante rellenar las revisiones con el valor remoto actual.

## Decisions

Incrementar transporte a 5 en la app y Worker. Acompañar con la entrada de recuperación v1.17 #594, que conserva el almacenamiento y ofrece actualizar sin credenciales adicionales. El servidor compara las revisiones de operaciones nacidas en 4 o 5 según el contrato vigente. Reuse checks de idempotencia y guardas actuales.

No habilitar el escritor de presentaciones hasta pasar pruebas de cliente anterior y actual, cola, respaldo y restauración, y los flujos del taller en Edge PC/WebKit móvil. Registrar la prueba física de iPhone como diferida.

## Risks / Trade-offs

Caché de una pestaña anterior, respuesta de una operación perdida, cola de una socia con acceso revocado y retroceso a un lector que ignora las opciones.

## Migration Plan

Desplegar el Worker y su app con el mismo corte de repositorio. Ensayar reversión con un lector 5 que mantenga la semántica de presentaciones y compruebe el respaldo. Bloquear escrituras nuevas si hay un fallo comprobado y conservar la cola para revisión. No volver a abrir lectura 4 de datos activos.

## Corte de publicación y reversión

El primer despliegue usa `preparar_reversion_presentaciones` y publica el lector 5 con la escritura nueva en pausa. Tras comprobar su sonda, `activar_presentaciones` valida la revisión de compatibilidad, el estado `pausa` y el ID exacto del Worker activo al 100 %. Si algún valor falta, difiere o está duplicado, el proceso termina antes de migrar. Las dos entradas son excluyentes. El regreso tras la activación conserva ese lector 5 y los datos. Una publicación posterior exige y conserva un lector 5 en estado `activo`. El ensayo usa datos ficticios y comprueba que las cuentas y la cola se conservan.

El control sólo aplica al flujo real de producción definido en D-063. La activación incluye las transacciones de unión y Papelera de presentaciones de #609 al integrarlas. El registro de publicación separa preparación, ensayo y habilitación.

Durante el lector de reversión se conservan las pantallas P-106 y P-107. El control de activación deshabilita edición de presentaciones cuando está en pausa, incluida la unión. Las lecturas y ediciones legadas que pasan el contrato siguen disponibles. La comprobación del corte se limita a la ficha, la carga de presentaciones y existencias; los controles retoman su estado al activar.

La publicación previa [#621](https://github.com/IgnacioBarEsp/maca-cotizador/issues/621) entrega la acción Actualizar con transporte 4 y escrituras nuevas en pausa. El lector 5 se publica sobre esa versión y queda como restauración comprobada antes de activar la escritura de #609.
