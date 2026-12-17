# Consulta de Android en el navegador · [#452](https://github.com/IgnacioBarEsp/maca-cotizador/issues/452)

La [política de contenido](../../../product/app/public/_headers) permite al [adaptador](../../../product/app/src/platform/productionApk.ts) consultar la ruta HTTPS exacta del listado de entregas de MACA. El resto de directivas permanece idéntico. No cambia la firma, no se envían datos del taller y no se habilita una pantalla.

## Amenaza, permiso y recuperación

Una página que pudiese comunicarse con todo el dominio de GitHub tendría acceso a más destinos de los necesarios. Se autoriza la ruta de listado con paginación. El navegador filtra el destino inicial. La política no filtra parámetros ni certifica descargas. El cliente sigue construyendo la dirección, omitiendo credenciales y rechazando redirecciones. No se carga código de terceros. Los orígenes de la aplicación y de identidad se conservan.

El [ensayo de Edge](../../../product/app/scripts/test-android-release-policy.mjs) usa un documento sintético, contexto nuevo y cabeceras HTTP. Intercepta todas las peticiones y bloquea el service worker. Requiere Edge, Node y la variable `MACA_PLAYWRIGHT_MODULE` apuntando al módulo local de Playwright. Ejecutar desde la raíz con `node --test product/app/scripts/test-android-release-policy.mjs`.

| Comprobación | Resultado |
| --- | --- |
| Política anterior | La aserción de la política nueva falló como se esperaba. El navegador rechazó el listado. |
| Política actual | 2/2. La segunda página llegó al interceptor. Se conservaron origen propio e identidad. |
| Destinos no autorizados | Se rechazaron una subruta, otro repositorio, otro dominio y HTTP. No llegaron al interceptor. En los destinos HTTPS se comprobó además la infracción de connect-src. |
| Reversión simulada | Al retirar el permiso, el listado volvió a bloquearse. Se conservaron origen propio e identidad. |
| Exportación Expo local | La cabecera de la exportación limpia coincidió byte por byte con la del árbol revisado. Sin segunda CSP en el HTML. WARN por preferencia de color de la consola de Expo sobre la del entorno. No afecta a la exportación. |

## Alcance de la segunda revisión

La revisión independiente de código y diseño no encontró Blocker ni Major. La cabecera de 0713615b se conservó en 76c04720. La copia generada en una exportación antigua no sirve como evidencia del ajuste. Se comprobó una exportación nueva en un directorio aislado. No cambian ubicación de acciones, patrones, símbolos ni familia visual. SKIP de mediciones de interfaz de la app, descarga física y producción.

**Límite de la reversión.** Workbox calcula la revisión de la página según su contenido. Una instalación que conserva el HTML anterior podría mantener también la cabecera anterior si se publica solo una actualización de cabeceras. Al revertir el permiso o activarlo para instalaciones existentes, comprobar la actualización efectiva del documento almacenado y la navegación tras recargar. Mantener la acción apagada hasta comprobar ese caso. No purgar los datos de trabajo ni los pendientes de sincronización.
