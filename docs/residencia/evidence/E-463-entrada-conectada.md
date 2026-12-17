# Entrada conectada · #463

17 de diciembre de 2026 · base 90cf3f7d · [#463](https://github.com/IgnacioBarEsp/maca-cotizador/issues/463). Alcance de interfaz y sesión. [Flujo](../ux/10-flujos.md) y [galería](../ux/11-galeria.md).

## Revisión visual

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-87. HTML v1.17 con los cambios de texto de [P-86](E-461-formularios.md). Se descartan la hoja anterior y los atajos de prueba para la entrada conectada. |
| Huecos | Conservar la composición y el orden al retirar los avisos de simulación. El espacio del aviso ausente se elimina. |
| Alcance | El formulario ocupa la pantalla. La salida recupera el origen. Una solicitud sin aprobar no concede membresía. |
| Símbolo | Marca con nombre, controles con etiqueta y flecha con Volver. |
| Familia | P-85 y P-86, radio 5, objetivos de al menos 48 px, margen móvil de 20 px, foco, texto al doble, contraste y temas. |

Se mantienen el título y los botones de la referencia. «Con tu cuenta puedes entrar desde otros dispositivos» sustituye la limitación del navegador. Para el acceso real se usan «Correo», «Contraseña», «Repite la contraseña» y «Enviar enlace». El texto de aprobación no atribuye permisos a una persona concreta. La fotografía y el adorno privados solo se ensayan localmente. Distribuir medios queda sujeto al control de publicación.

## Amenazas y límites de sesión

- Configuración cruzada. No seleccionar esta ruta con una identidad distinta. Las marcas del servidor, la identidad de la instalación y el aislamiento del almacén siguen siendo independientes del selector de interfaz.
- Estado local anterior. La bienvenida vista no permite saltar una restricción de invitada. Una sesión bloqueada sigue oculta.
- Autorización. Distinguir alta pendiente, cuenta vinculada, error y recuperación. No inferir permisos del nombre ni del correo.
- Trabajo sin sincronizar. No escoger por la operadora ante una decisión de movimiento o borrado. Conservar los controles de la sesión.
- Claves. Limitar su uso a los métodos de identidad. Mantenerlas fuera de almacenamiento propio del formulario, capturas y registros. No realizar envíos reales en laboratorio.
- Reversión. Desactivar la entrada específica y reconstruir la misma instalación sin cambiar origen, credenciales ni almacenes.

## Revisión independiente y pruebas de diagnóstico

El 17 de diciembre, la revisión independiente de código y diseño encontró tres problemas mayores antes de la integración.

1. Alguien con trabajo local no podía iniciar sesión si se le quitaba la opción de entrar sin cuenta. El cambio anterior exigía elegir entre borrar y trasladar. Se amplió [#463](https://github.com/IgnacioBarEsp/maca-cotizador/issues/463) y se repitió la revisión de preparación, 13/13. La referencia guarda la invitada aparte. [Decisión](../descartadas.md).
2. La regla del ensayo no detectaba claves comunes ni contaba bien los caracteres suplementarios. Usar la [regla compartida](../../../product/shared/src/domain/password-rule.ts) al crear una cuenta.
3. Los límites del ensayo recortaban las credenciales y se había desactivado el gestor de contraseñas. En la ruta conectada se conservan íntegras. La prueba de vocabulario marca «dispositivos». Ignacio autorizó esa frase, que se exige en las dos notas exactas de Bienvenida. Siguen detectándose cambios en la frase y usos en otro archivo.

Detalles menores. Un error de conexión o una solicitud pendiente no deben señalar la clave como incorrecta. Confirmar el envío del enlace con un aviso de estado. Evitar que el siguiente perfil vea avisos de entrada. Comprobar el origen y la cantidad de respuestas negativas de identidad.

## Aislamiento de compilación

**FAIL inicial.** Cuatro exportaciones simultáneas compartieron la caché de Metro. Los cuatro paquetes resultaron idénticos y correspondían al caso con invitada. Se rechazaron todos. **Corrección de laboratorio.** Usar carpeta temporal y caché propias por configuración, limpiar la caché de esa exportación y contrastar el contenido final y el comportamiento de cada variante. La publicación queda condicionada a que el proceso de entrega aísle las compilaciones y verifique sus destinos.

**WARN clasificado.** Playwright avisa literalmente «Service Worker registration blocked by Playwright» al bloquear el registro para controlar todas las respuestas del ensayo. La prueba permite solo ese aviso. La comprobación sin conexión requiere otra ejecución con el registro habilitado. Los avisos de formato de consola de Metro corresponden a las variables de color y al primer uso de la caché vacía.

## Ensayos de entrada

La app es una exportación web de Expo. Los servicios de identidad, cuenta y lectura se sustituyen en Edge, sin solicitudes a personas ni a entornos reales. El perfil de invitada trabaja con su propia cola. La versión de la pantalla de bienvenida se obtiene de la aplicación. Los medios privados no están en este paquete. El diseño final aún requiere su contraste.

- [Entrada y recuperación](../../../product/app/scripts/test-connected-entry-117.mjs). Al faltar el destino o pertenecer a otro taller, se conserva el arranque anterior sin solicitudes de identidad. Después de entrar como invitada, la misma instalación exige la cuenta al pasar a acceso restringido. Una solicitud aceptada queda pendiente y no abre pestañas del taller ni siquiera tras recargar. La recuperación usa solo el correo. Al crear la cuenta, el formulario rechaza una clave común y cuatro símbolos de dos unidades UTF-16 antes de enviar. Se verifican etiquetas, autocompletado y credenciales largas sin recorte.
- [Vinculación controlada](../../../product/app/scripts/test-active-entry-117.mjs). Un doble envío produce una sola vinculación. Recuperar la contraseña no abre el taller. Durante la espera de aprobación el taller no recibe los datos de la invitada. La clienta guardada sin cuenta no aparece en el taller y vuelve al habilitar de nuevo la invitada. El servidor simulado deniega el primer intento por espera de aprobación. Solo una credencial de equipo emitida tras la aprobación permite la primera lectura. La sesión permanece al recargar. Las llamadas inesperadas, incluidos intentos de subir datos, invalidan el recorrido.
- [Distribución y acceso](../../../product/app/scripts/test-connected-layout-117.mjs). Se examinaron 24 vistas conectadas, con luz y noche, cuatro estados y tres tamaños. Teclado, foco en el regreso, nombres accesibles, objetivos de al menos 48 px y ausencia de palabras partidas. Texto al doble a 320 px y tamaño normal a 360 y 1024 px. La nota sobre una administradora describe el rol efectivo sin identificar al personal. Las capturas del ensayo conectado quedan en el archivo local de contraste. Sin prueba de locución ni de instalación física.

## Trabajo local

La operadora conserva el trabajo de invitada en la instalación. Ignacio autorizó la separación que establece v1.17 y delegó el desarrollo. Para el ensayo se usaron registros, identificadores y fotos sintéticos. No se otorga a ninguna cuenta permiso para importarlos. El equipo es responsable de conservar la copia local. Perder el equipo o la clave puede hacerla irrecuperable.

La [transición de cuenta](../../../product/app/src/shell/accountLink.ts) guarda la marca de transición antes de cambiar de identidad. [IndexedDB](../../../product/app/src/storage/indexeddb-store.ts) conserva las filas con los campos protegidos en una segunda clave de la colección existente. [SQLite](../../../product/app/src/storage/sqlite-store.ts) utiliza tablas separadas dentro de la misma base cifrada en Android. Reutilizan el escritor y la transacción que cambia la identidad. No se guardan claves de cuenta en la copia de invitada.

[Pruebas de interrupción](../../../product/app/src/shell/guestSwitch117.test.ts) y [contrato de ambos almacenes](../../../product/app/src/storage/guest117.contract.ts). Los cortes anteriores y posteriores al cambio recuperan la foto una sola vez. La baja de cuenta conserva la copia y la del equipo la elimina. La prueba SQLite se ejecuta con el motor de Node. La apertura con SQLCipher y el comportamiento físico quedan pendientes. No hay cambio de esquema del servidor.

Para revertir, impedir nuevas activaciones, conservar el lector compatible y terminar cualquier transición. Tras cerrar la cuenta, comprobar que se recuperan los registros sin cuenta con su cola y fotos. No instalar una compilación anterior que desconozca una marca o una copia de invitada. Retirar la entrada solo tras verificar el acceso anterior, la política de invitada y el aislamiento. Si una verificación falla, mantener la instalación protegida con el lector compatible.

## Pruebas de fallo y corrección

| Hallazgo independiente | Comprobación |
|---|---|
| La sesión anterior podía seguir visible tras un error de lectura al salir. | [Sesión montada](../../../product/app/src/shell/useSession.test.ts). Se inyectó un fallo de lectura justo al reabrir el espacio local. Antes quedaba publicada la identidad anterior. Ahora se retira y el catálogo queda vacío hasta reabrir. Un motor retirado tampoco puede publicar una lectura posterior. |
| Faltaba invalidar la vista cuando fallaba la limpieza tras una baja. | El mismo ensayo con baja de cuenta y fallo de lectura del trabajo apartado reprodujo la identidad visible. Después de la corrección, la revocación precede a las lecturas secundarias y se retira la vista incluso si la limpieza falla. |
| La falta de espacio podía dejar un intento que se repetía en cada arranque. | Si aún no se confirmó la escritura, se quita solo la marca fallida de invitada. Si ya se confirmó, la reapertura termina el cambio. Se probaron ambos casos. |
| Un error de lectura se trataba como ausencia de trabajo apartado. | Se rechaza el cambio antes de reemplazar la copia ante una lectura fallida o una estructura inválida. Se conserva la copia original. |
| SQLite aceptaba metadatos que impedían restaurar en IndexedDB. | Se aplicó la misma lista de metadatos admitidos en ambos casos. Un campo desconocido conserva su valor y detiene la restauración. |

El flujo sin permisos se prueba con las reglas del servidor aislado de [#443](E-443-acceso-taller.md). La política de interfaz no sustituye la autorización del servidor. No se ha creado ninguna cuenta en este ensayo.

## Cierre local

- PASS · Tipos en la aplicación y el dominio. Aplicación 1959 pruebas y 43 de scripts. Dominio 419. Servidor 6 en los dos archivos de talleres y membresía. Se ejecutaron las suites completas tras los filtros de diagnóstico de la app.
- PASS · Siete ejecuciones conectadas en Edge. Se comprobaron los paquetes base, cruzado, con invitada y restringido. Las cuatro compilaciones tienen huellas distintas y ninguna cadena de simulación de entrada detectada. Repetición de 12 casos de Bienvenida y formularios de laboratorio.
- PASS · 63 pruebas de persistencia y recuperación incluidas en el total de la app. El segundo intento tras restaurar no añade filas. No se cargó información de producción.
- PASS · Revisión independiente de código y diseño tras los reintentos. Sin bloqueos ni hallazgos mayores abiertos. Entrega de medios y validación física fuera de este cambio. La revisión no equivale a publicación.
- PASS · OpenSpec 43/43 antes de archivar. Constructor 62. Dos ejecuciones estables de Project OS. El control de secretos señaló 20 usos de nombres de parámetros, tipos y valores de prueba sintéticos. Revisión manual sin credenciales reales, directorios privados ni dependencias nuevas.
- WARN · Doctor con 14 PASS, dos avisos por el árbol en trabajo y el control remoto de deuda que el doctor no ejecuta, 13 SKIP y cero FAIL. Las omisiones no prueban las superficies. Se verificaron por separado interfaz, autenticación y datos.

Implementación de producto y pruebas exclusivamente con DeepSeek V4.1 Flash 1214 por OpenCode Go, identificador `opencode-go/deepseek-v4.1-flash` verificado el 17 de diciembre en el catálogo del proveedor y la lista local. Dirección, documentación, pruebas repetidas y revisión independientes del implementador.
