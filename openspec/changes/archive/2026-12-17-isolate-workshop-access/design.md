## Context

En 0ba430f9 el Worker verifica Firebase y asocia dispositivos a una cuenta. La lista de acceso y la base de datos son globales dentro del entorno. La regla de fundadoras de product-foundation permite administración sin fila. La cola local distingue cuentas. #393 y #355 tratan presentación en la app y no aíslan recursos de servidor.

## Goals / Non-Goals

Conservar validación de identidad en servidor. Rechazar invitada sin credencial, pendiente, persona ajena y cuenta permitida sin rol activo en modo aislado. Conservar acceso histórico en el punto de entrada actual. Exigir coincidencia del taller configurado por el servidor con las marcas de D1 y KV. Una configuración incompleta o cruzada se detiene sin leer datos de negocio ni emitir credenciales. El cliente no elige recursos. Verificar aislamiento entre dos talleres con claves de negocio repetidas. No reutilizar credenciales, permisos ni medios del otro taller. Aplicar revocación al reintentar y proteger la última administradora explícita. Se excluye lo siguiente. Producción, cuentas reales, migración o carga, cambios a la interfaz, nuevas dependencias, compartir una misma base entre talleres, cambiar la cola de la app o habilitar respaldos del nuevo entorno.

## Decisions

### Decisión de aislamiento

Un despliegue por taller con su D1, KV, credenciales de dispositivo y configuración Firebase. La entrada aislada siempre exige WORKSHOP_ID del servidor y su correspondencia con el valor workshop_id de meta y de KV. Los identificadores son opacos. La marca se prepara fuera de la API, nunca al recibir la primera petición. Solo el operador puede aprovisionar entornos. Una base no se clona con sus dispositivos o permisos. El catálogo inicial se copiará por separado, una vez, con control de versión. Los respaldos y la importación siguen deshabilitados en esta entrada. La aplicación actual y el Worker anterior conservan su destino. No apuntar dos entradas distintas a los mismos datos.

### Amenazas y privilegios

La invitada conserva espacio local vacío. Un token de identidad verificado permite solicitar acceso. La solicitud pendiente no concede membresía ni permite vincular. Solo la intersección de lista permitida, estado activo y rol conocido en la base del taller habilita una sesión. Un administrador opera únicamente en su taller. Una colaboradora conserva permisos acotados y no administra cuentas. La ausencia de rol no cuenta para retirar la última administradora. La cuenta de un dispositivo se revalida en cada solicitud. El token reciente de revocación también exige membresía local. Ninguna cabecera o campo de cliente dirige las consultas a otro taller.

Probar el error de recursos ausentes o cruzados tras el control por IP y antes de cualquier operación de negocio. No registrar identidad, credencial, marca, contenido o mensaje interno. El punto de salud conserva su prueba de proceso y no certifica aislamiento. Mantener el presupuesto D1. Recuperar la configuración apuntando solo al par original y probar una lectura autorizada y otra denegada.

### Fuera de la activación

No reasignar una sesión local o su cola a otro origen. El corte no habilita el cambio de taller en la app. Antes de activarlo, separar almacenamiento y cola por cuenta y entorno, completar prueba de respaldo y restauración, comprobar una administradora explícita en cada taller y retirar de forma controlada los permisos heredados. Prohibido activar un entorno con datos del otro.

## Risks / Trade-offs

Mezclar talleres, conceder permisos implícitos o dejar fuera a una administradora. Evitar cualquier activación real y ensayar recuperación con identidades sintéticas. Retirar la entrada aislada y revertir el cambio antes de autorizar el tráfico. Conservar cada almacén separado y sin reasignar credenciales. Comprobar que el acceso histórico funciona en sus propios recursos. Ensayar la recuperación del taller de laboratorio con una administradora explícita y marcas coincidentes. No requiere licencias, servicios, dependencias nuevas ni migración. [Evidencia](tasks.md).

### Revisión de la decisión antes de activar

Fijar también el proyecto de identidad esperado en la clave firebase_project_id de meta. La configuración FIREBASE_PROJECT_ID debe coincidir exactamente. En el ensayo las firmas locales usan el mismo proyecto simulado en ambos talleres. En instalaciones reales no compartir identidad de Firebase con otro entorno sin resolver primero la eliminación del inicio de sesión global en useSession.ts. Una identidad de prueba deberá pertenecer a un proyecto separado. Ningún marcador puede proceder del cuerpo o de la URL.

El acceso web existente se dirige al origen propio. Usar orígenes separados. En Android, app.config.js comprueba la distinción de paquetes de QA y producción. No reutilizar una instalación, claves, fotos ni operaciones pendientes al cambiar el destino de otra compilación. Estas condiciones se deben verificar antes de habilitar clientes. Las pruebas de API no prueban el aislamiento del almacenamiento de un teléfono físico.

La baja de la cuenta debe conservar el indicador de alcance de cuenta de D-054. Al readmitir a alguien, invalidar el acceso anterior sin comunicar el robo de un teléfono. Las credenciales obsoletas han de pedir una contraseña nueva sin borrar lo apartado por otra cuenta. Conservar la revocación explícita del dispositivo cuando exista.
