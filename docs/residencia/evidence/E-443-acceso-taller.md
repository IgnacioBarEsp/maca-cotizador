# E-443 · Acceso por taller

17 de diciembre de 2026 · [Incidencia](https://github.com/IgnacioBarEsp/maca-cotizador/issues/443) · [Contrato](../../../openspec/specs/product-foundation/spec.md) · [Diseño](../../../openspec/changes/archive/2026-12-17-isolate-workshop-access/design.md) · [Evidencias y reversión](../../../openspec/changes/archive/2026-12-17-isolate-workshop-access/tasks.md).

## Qué está habilitado

El [Worker actual](../../../product/server/src/index.ts) sigue siendo la entrada configurada. [La entrada aislada](../../../product/server/src/isolated.ts) se probó localmente y carece de ruta pública configurada y de tarea de respaldo. No se ha dado acceso a personas, importado un catálogo ni activado otro entorno. La regla de fundadoras sigue limitada al modo histórico.

## Lectura del contrato

| Situación | Resultado en la entrada aislada |
|---|---|
| Invitada sin dispositivo | El servidor no entrega el contenido del taller. La app puede seguir trabajando localmente. |
| Solicitud pendiente | Una solicitud no concede acceso. El token reciente permite actualizar el correo pendiente sin aprobar la cuenta. |
| Cuenta permitida sin rol activo | No obtiene credencial ni cuenta como administradora. |
| Colaboradora activa | Conserva sus permisos. No administra personas. |
| Administradora activa | Gestiona únicamente el taller de la entrada. No puede retirar la última administración explícita. |
| Baja y readmisión | El dispositivo retirado recibe la revocación de cuenta. La readmisión invalida las credenciales previas y obliga a identificarse otra vez. No se comunica el robo del teléfono. |
| Configuración ausente, cruzada o sin respuesta | Se detiene la operación. La respuesta de error no divulga claves de recursos ni identidades. |

## Antes de conectar un taller real

1. Preparar un despliegue exclusivo con origen web y paquete Android propios. Verificar el origen y el almacenamiento cifrado por instalación. No apuntar una instalación con datos, fotos o cola pendiente a otro entorno.
2. Reservar una base D1 y un espacio KV exclusivos del taller. No vincularlos al Worker histórico. La marca `workshop_id` en la tabla `meta` y en KV debe coincidir con `WORKSHOP_ID`. El proyecto de identidad fijado en la clave `firebase_project_id` de `meta` debe coincidir con `FIREBASE_PROJECT_ID`. Son claves de configuración. No copiar valores a este expediente. El cliente no puede sobrescribirlas.
3. Separar el proyecto Firebase de ensayo del real. No permitir borrado global de una identidad compartida entre entornos. Usar únicamente el mapeo privado del operador. No crear cuentas desde nombres. Confirmar membresías permitidas y activas con al menos una administradora explícita por taller.
4. Antes de habilitar escrituras, ensayar un respaldo y una restauración por taller. La carga de catálogo se prepara aparte. No duplicar dispositivos, credenciales, permisos, movimientos ni datos personales al inicializar el taller de prueba.
5. Verificar en laboratorio una lectura permitida, una denegada y dos talleres con la misma clave de negocio y fotos distintas. Repetir con dispositivo revocado y sin red. Probar también colas, copias, sesiones en teléfonos compartidos y cambio de cuenta durante un guardado. Una respuesta correcta de `/health` solo demuestra que el proceso responde.

## Si una comprobación falla

No habilitar tráfico. Si ya lo hubiera, cerrar el acceso de la entrada afectada antes de reparar su configuración. Mantener cada almacén en su origen. Comprobar marcas, administradora, credenciales y aislamiento antes de reabrir. No volver a conectar el Worker histórico a los recursos del taller aislado. El cambio no necesita migraciones de esquema.

## El entorno de QA como producción del taller (18 de diciembre de 2026)

Desde [D-063](../03-decisions.md#producción-del-taller-18-de-diciembre-de-2026), el entorno «qa» es la producción del taller y se publica solo a mano, con «Publicar taller (producción)».

- Las marcas `workshop_id` y `firebase_project_id` de `meta` y la clave `workshop_id` de KV no cambian. El despliegue las siembra solo si faltan y falla sin escribir si alguna difiere. No se copian sus valores a este expediente.
- `FIREBASE_PROJECT_ID` sigue siendo el de `QA_FIREBASE_PROJECT_ID`: el proyecto de Firebase de QA pasa a ser el real del taller. El paso 3 de «Antes de conectar un taller real» se cumple separando las pruebas: van solo al laboratorio local, con `taller-ficticio` y sus propias marcas, nunca a este entorno.
- Ninguna prueba crea cuentas, dispositivos ni datos en la D1 o el KV de «qa».
