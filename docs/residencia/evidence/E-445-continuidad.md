# E-445 · Ensayo antes de conectar un taller

17 de diciembre de 2026 · [#445](https://github.com/IgnacioBarEsp/maca-cotizador/issues/445) · [Acceso](E-443-acceso-taller.md) · [Contrato](../../../openspec/specs/product-foundation/spec.md) · [Comprobaciones](../../../openspec/changes/archive/2026-12-17-rehearse-workshop-continuity/tasks.md).

## Límites

Estas comprobaciones usan muestras sintéticas y recursos locales. Siguen deshabilitados la carga privada, el cron del taller aislado y las rutas públicas nuevas. El operador conserva el mapeo cifrado fuera del repositorio. Ningún informe debe incluir cuentas, valores de configuración, identificadores de personas, catálogos, costos, fotos, credenciales ni archivos de recuperación. El responsable de los datos debe aprobar cualquier uso real.

## Dos instalaciones en un teléfono

La variante `APP_VARIANT=aislado` de [Expo](../../../product/app/app.config.js) usa `WORKSHOP_ID`, `EXPO_PUBLIC_API_URL` y `EXPO_PUBLIC_FIREBASE_API_KEY`. El identificador de instalación se deriva de los tres. La rotación de la clave pública también cambia el paquete. No compartir grupos de llavero. La compilación de laboratorio conserva la presentación actual. Comprobar la identidad del paquete antes de abrirlo.

El ensayo de configuración A → B → A devolvió dos identidades distintas y recuperó la primera. Coincidieron los identificadores de Android e iOS. Las actualizaciones OTA y las copias automáticas de Android quedaron desactivadas en la variante aislada. Las [pruebas de instalación](../../../product/app/scripts/workshop-install.test.mjs) también rechazan valores incompletos y orígenes ambiguos.

1. Preparar dos configuraciones de ensayo independientes. Usar en cada una una sola combinación de taller, origen HTTPS y proyecto de identidad. Comprobar el proyecto contra la marca de D1. Revisar el paquete resuelto y el del binario firmado con los mismos valores y entorno de compilación. Denegar la instalación si la identidad coincide con la de otro destino, QA o producción.
2. Instalar ambos paquetes en un dispositivo de ensayo. Comprobar que el almacenamiento de uno aparece vacío en el otro. En la web, usar un origen distinto por taller y servir la API en ese mismo origen. No reasignar un origen, paquete o proyecto ya usado a otro taller.
3. En A sin red, dejar un cambio y una foto sintéticos pendientes. Interrumpir un guardado y abrir B. Comprobar que no aparecen la sesión, foto ni operación de A. Usar la misma referencia de negocio en B con otro contenido. Restablecer la red, comprobar ambos destinos, repetir después de reiniciar y confirmar que cada operación llegó una sola vez.
4. Cambiar de cuenta dentro de A con trabajo pendiente. Volver y revisar cola, fotos, conflictos y rechazos. Revocar la cuenta, reintentar y verificar que B conserva su sesión. Antes de cambiar de paquete o rotar configuración, resolver los pendientes en el paquete original. No desinstalar para recuperar el acceso.

La separación de paquetes se comprueba en configuración. Los adaptadores locales y el recorrido web complementan esta prueba. Queda pendiente la comprobación en hardware, incluidos SQLCipher, SecureStore, reinstalación y restauración del sistema operativo.

## Comprobaciones adicionales de la instalación

El operador fija `WORKSHOP_PACKAGE` con el identificador aprobado independiente de los parámetros de compilación. El código público opaco de `EXPO_PUBLIC_WORKSHOP_ID` debe coincidir con `WORKSHOP_ID`. El paquete esperado lleva el prefijo `com.residencia.maca.w` seguido por los primeros 32 dígitos hexadecimales en minúscula de SHA-256 del arreglo JSON compacto de taller, origen y clave pública, en UTF-8. No derivar la autorización de los parámetros que se quieren validar. El ensayo rechazó el origen de B manteniendo la autorización de A.

Usar compilaciones nativas limpias y comprobar que el binario contiene ExpoApplication, el identificador autorizado y el marcador de taller. Si faltan el módulo y el marcador simultáneamente, el arranque histórico puede seguir disponible. No autorizar tal binario. [El arranque](../../../product/app/App.tsx) valida la identidad antes de abrir la sesión. Un desacuerdo deja la aplicación aislada sin montar. Volver al binario original y revisar el aprovisionamiento. No borrar datos. Antes de distribución falta diseñar la recuperación visible. El nombre y el icono se conservan. Usar perfiles de prueba separados o abrir cada paquete explícitamente por su identificador.

En [Edge con dos orígenes](../../../product/app/scripts/test-workshop-origins.mjs) pasaron escritura, recarga y borrado de A manteniendo B. Se probaron IndexedDB cifrado, foto, cola, registro y marcador sintético de sesión con las mismas claves. No hubo autenticación real. Para repetir, activar `MACA_WORKSHOP_ORIGINS=1` con Playwright disponible y ejecutar `node --test scripts/test-workshop-origins.mjs` en `product/app`.

**FAIL previo de recorridos auxiliares.** Los guiones de cambio de cuenta y retención en Edge buscan una pestaña Ajustes. En [la navegación vigente](../../../product/app/src/nav/routes.ts) Ajustes se abre con un botón desde Hoy. Esos recorridos se detuvieron antes de probar el flujo. No se cuentan como evidencia favorable. Las comprobaciones de cambio de cuenta realizadas con Vitest y el ensayo nuevo de orígenes son independientes.

## Recuperar sin cambiar de dueño

- [Procedimiento local](../../../product/server/src/workshop-backup.ts) de ensayo sin rutas públicas. Verificar en D1 las marcas `workshop_id`, `firebase_project_id` y `backup_key_thumbprint`, y en KV `workshop_id`. Solo el destino nuevo de laboratorio lleva `restore_ready` con valor `1`. La restauración consume esa autorización.
- Usar exclusivamente un laboratorio detenido, sin escritores simultáneos. Confirmar el taller, el proyecto y la huella de la llave pública por un canal independiente. Cada taller necesita D1, KV y un par de llaves propios. Mantener la clave privada fuera del Worker. Custodiar el recibo de la copia por separado.
- Ensayar con una base vacía, recién migrada y marcada para recuperación del mismo taller. La creación de la copia aplica retención y poda. La restauración conserva la fuente y reaplica los borrados de clientas posteriores al corte. La copia de D1 incluye cuentas y dispositivos. Conciliar por separado las revocaciones de cuentas y dispositivos desde el corte antes de permitir cualquier tráfico. Prohibido clonar la base como catálogo para otro taller.
- Un manifiesto publicado sin recibo impide repetir la copia de ese día. Descartarlo como punto de recuperación. Conservar las evidencias y ensayar de nuevo con otra fecha en el laboratorio.
- El contenido de las imágenes y el registro de borrados requieren el KV original íntegro. No suponer que recuperar D1 recupera un KV perdido. Si faltan el registro, los medios, el recibo o la clave, detener la recuperación. No usar el procedimiento histórico de restauración para saltar las comprobaciones.
- Tras restaurar, comparar conteos, época nueva, bajas, administradora explícita, lecturas denegadas, referencias a fotos y conflictos pendientes. No conmutar tráfico. Si falla, mantener aislado el destino y repetir en otra base vacía. No escribir de vuelta sobre la fuente.

## Preparar el catálogo sin importarlo

El [planificador](../../../product/shared/src/domain/workshop-preflight.ts) recibe metadatos, sin archivos ni contenido del catálogo. Un resultado nulo detiene el lote. Los identificadores pendientes son trabajo por revisar. Los verificados indican coincidencia de huellas aportadas por el operador.

1. Mantener el original bajo control del operador. Separar catálogo autorizado de clientes, cuentas, pedidos, folios, dispositivos y permisos. Resolver alias, unidades y variantes antes de generar metadatos. Registrar un costo pendiente como pendiente. Verificar el permiso de cada foto.
2. Preparar referencias estables de origen y huellas del contenido normalizado, incluidos tipo y dependencias. El planificador confía en esas huellas. El operador fija el destino y la versión por separado. Obtener solo el inventario del lote y los recibos del mismo taller y versión. No deducir equivalencias por el nombre visible.
3. Planear cada taller por separado incluso con el mismo catálogo inicial. Revisar dependencias y conflictos. Tras un corte, volver a leer inventario y recibos. Una divergencia exige conciliación sin sobrescribir ediciones locales.
4. Conservar únicamente los conteos y el resultado del ensayo fuera de la carpeta privada. El futuro escritor debe confirmar registro y recibo de forma atómica y volver a validar permisos, versión y contenido al escribir. [#176](https://github.com/IgnacioBarEsp/maca-cotizador/issues/176) y [#177](https://github.com/IgnacioBarEsp/maca-cotizador/issues/177) siguen abiertos. La preparación por sí sola no autoriza la importación.
