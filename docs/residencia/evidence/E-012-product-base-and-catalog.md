# E-012 — Base del producto y catálogo

- **Estado:** implementado y verificado en local; revisión adversarial con sus Majors corregidos; se integra por PR.
- **Fecha:** 13 de noviembre de 2026.
- **Issues / Project:** [#40](https://github.com/IgnacioBarEsp/maca-cotizador/issues/40), con [#41](https://github.com/IgnacioBarEsp/maca-cotizador/issues/41), [#42](https://github.com/IgnacioBarEsp/maca-cotizador/issues/42) y la importación de [#43](https://github.com/IgnacioBarEsp/maca-cotizador/issues/43) / [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
- **Cambio OpenSpec:** `build-product-base-and-catalog`, con las capabilities nuevas `product-foundation` y `product-catalog`.
- **Superficies (D-042):** `documentation`, `ui`, `auth-security`, `backend-api` y `data-migration-sync`. No declara `infra-deploy`: no despliega nada.
- **Datos privados:** el código, las pruebas, el archivo de importación y esta nota usan solo datos ficticios (D-031).
- **Horas:** #40 a #43 conservan sus horas oficiales del backlog. Horas reales: las registra Ignacio en su bitácora.

## Qué se construyó

| Carpeta | Contenido | Pruebas |
|---|---|---|
| `product/shared` | Protocolo v1 del spike; aritmética racional exacta; costo y referencias; diccionario de `setting`, `material` y `model`; catálogo; semilla de ajustes; importación de la lista de insumos | 47 pruebas en 5 archivos (Vitest en Node) |
| `product/server` | Worker del spike con validación del diccionario sobre el registro resultante, campos inmutables, operaciones permitidas por entidad, página de pull de 500 registros y 256 KB en bytes UTF-8, `uid` en el vínculo y siembra de `setting/global` (migración `0003`) | 82 pruebas en 9 archivos (Vitest en `workerd`) |
| `product/app` | App Expo SDK 57: almacén cifrado, vínculo, bloqueo, sincronización y las pantallas de materiales, modelos, ajustes, importación y dispositivo | 55 pruebas en 6 archivos (Vitest en Node) |
| `.github/workflows/product.yml` | Tipos, pruebas y exportación web de las tres carpetas en cada PR que toque `product/` | La primera ejecución es la del PR. `main` no tiene protección de rama, así que la regla de fusionar solo con los tres jobs en verde es de procedimiento (D-043) y se comprueba en cada PR |

Las decisiones de implementación están en el [diseño del change](../../../openspec/changes/archive/2026-11-13-build-product-base-and-catalog/design.md): navegación propia en lugar de Expo Router, la importación como pantalla de la app y no como script, y los cambios de dependencias.

## Pruebas automáticas

Ejecución limpia (`npm ci`, tipos y pruebas) de las tres carpetas el 13 de noviembre de 2026, como la hará el CI, y nueva ejecución después de las correcciones de la revisión:

| Carpeta | Tipos | Pruebas | Notas |
|---|---|---|---|
| `shared` | PASS | 47/47 PASS | Incluye los montos con coma y los nombres de `Object.prototype` |
| `server` | PASS | 82/82 PASS (79 a 101 s) | Incluye la suite del spike portada y `catalog.test.ts` nuevo |
| `app` | PASS | 55/55 PASS | Exportación web PASS y service worker con 6 archivos precargados |

Criterios cubiertos por pruebas: CA-CAT-01 (búsqueda por sinónimo sin acentos y aviso de nombre repetido en el repositorio; la parte de pantalla, con la prueba en el navegador, porque la app no tiene pruebas de componentes), CA-CAT-02 y CA-CAT-03 (precio unitario exacto, fracción de paquete, 100/3 × 3 = 100), CA-CAT-04 (el costo sigue al precio del material), CA-CAT-05 (adicional sin factor: 310, 230 y 225), CA-CAT-06 (material en uso solo se desactiva) y CA-CAT-07 (importación con fila inválida y duplicado reportados con su línea).

**Avisos clasificados:**
- `npm warn allow-scripts` de npm 11 en `server` (esbuild y workerd tienen scripts de instalación). Esperado: son binarios de las herramientas de desarrollo; las pruebas corren igual.
- `warning: Bundler cache is empty, rebuilding` de Expo. Esperado con `--clear`.
- `npm warn deprecated` (uuid 7, glob 11) al instalar la app. Vienen de las herramientas de Expo; se clasifican en la auditoría.

## Auditoría de dependencias (debt-822796e64295)

| Carpeta | Hallazgos | Solo producción (`--omit=dev`) | Clasificación |
|---|---|---|---|
| `shared` | 0 | 0 | Vitest subió de 4.1.11 a 4.1.12 (parche del 15 de octubre de 2026) y cerró los 2 moderados de `@vitest/mocker` |
| `server` | 6 altos | 0 | `wrangler`, `miniflare`, `undici`, `sharp`, `zod` y el pool de pruebas: herramientas de desarrollo y despliegue, no código del Worker |
| `app` | 17 (3 bajos, 11 moderados, 3 altos) | 13 | `@expo/cli`, `node-forge`, `zod`, `glob`, `xcode` y otros de la CLI y la configuración de Expo |

Los paquetes de la app aparecen en producción porque `expo` los declara como dependencias, pero son herramientas de compilación. Se comprobó con los source maps de los bundles exportados: el web contiene 18 paquetes y el JavaScript de Android 32, y **ninguno** de los marcados está entre ellos. Decisión: no aplicar `npm audit fix`, que cambiaría versiones transitivas de la CLI fuera del conjunto probado del SDK 57. Las herramientas se vuelven a auditar en la puerta de seguridad previa al despliegue en las cuentas de MACA ([#62](https://github.com/IgnacioBarEsp/maca-cotizador/issues/62), D-043), que es cuando `wrangler` despliega y la CLI de Expo compila el APK de entrega. Con esto la deuda queda resuelta: el SDK 57 tiene versiones exactas, la auditoría está revisada y se aplicó la única actualización compatible.

## Prueba en el navegador (13 de noviembre de 2026)

App exportada y servida por el Worker local en el mismo origen (`wrangler dev` con `wrangler.app.jsonc`), en modo local sin vincular, con datos ficticios:

| Comprobación | Resultado |
|---|---|
| Crear la frase de acceso: una frase débil muestra el motivo; una válida abre la app | PASS |
| Material con paquete de 10 a $250.00: precio por tallo $25.00 | PASS |
| Adicional sin factor: el tipo Adicional apaga el factor | PASS |
| Modelo con 4 tallos y la tarjeta: costo $150.00 y referencias $310.00, $230.00 y $225.00 | PASS (CA-CAT-05) |
| Variante Jumbo ×2: costo $300.00 y referencias $620.00, $460.00 y $450.00 | PASS (CA-CAT-03) |
| Borrar un material que usa una receta: lo impide y ofrece desactivarlo | PASS (CA-CAT-06) |
| Subir el paquete a $300.00: el modelo pasa solo a $170.00 y $362.00 | PASS (CA-CAT-04) |
| Importar el archivo ficticio: 7 filas, 5 importadas, 2 con error (líneas 5 y 6) y 3 nombres repetidos con su línea | PASS (CA-CAT-07) |
| Importar con punto y coma: «12,50» se lee como 2.50, «1,2,3» se rechaza y la vista previa muestra cada precio | PASS |
| Formulario abierto, cinco minutos simulados sin uso: se bloquea, el formulario sigue montado y al desbloquear conserva lo escrito | PASS |
| IndexedDB guarda los campos sellados (`sealed`); ningún nombre ni precio en claro en registros ni outbox | PASS |
| Recargar: frase incorrecta rechazada; la correcta recupera los datos | PASS |
| Servidor apagado: la app abre desde el service worker y lee sus datos cifrados | PASS |
| Ancho de 375 px: sin desborde horizontal | PASS |

## Revisión de interfaz (perfil ui)

- **Comparación con la verdad de referencia.** Los importes de la tabla anterior coinciden con los valores esperados de [11-acceptance-criteria](../11-acceptance-criteria.md) y con las pruebas automáticas del dominio.
- **Teclado y tecnologías de asistencia.** Los 10 controles de la pantalla principal son enfocables, tienen nombre accesible y miden al menos 44 px. Los botones se dibujan como `<button>` nativos, así que Enter y Espacio los activan. Las pestañas, opciones e interruptores anuncian su estado con `aria-selected` y `aria-checked`; la revisión encontró que `accessibilityState` no llegaba al DOM en web y se cambió a atributos `aria-*`. Enter activa pestañas, opciones e interruptores, y se agregó Espacio para interruptores y opciones (WAI-ARIA). El interruptor visual queda oculto al lector porque la fila entera es el control. El error de cada campo va en su nombre accesible y se anuncia al aparecer. En Android, Atrás cierra el formulario o el selector abierto en lugar de mandar la app a segundo plano. La revisión con TalkBack en el S21 pasa al change del cotizador, con la prueba en el teléfono.
- **Estados.** Cargando («Abriendo MACA…», «Cargando el catálogo…»), vacío (sin materiales, sin modelos, sin resultados), error (frase incorrecta, validación del diccionario, rechazos del servidor con su motivo) y sin conexión (aviso con el número de pendientes, app abierta sin servidor).

## Seguridad (perfil auth-security)

**Modelo de amenazas del vínculo, el bloqueo y el cifrado:**

| Amenaza | Control | Evidencia |
|---|---|---|
| Una cuenta que no es de MACA se vincula | El Worker verifica el token de Firebase y exige el `uid` en el allowlist; sin él no crea dispositivo | `link.test.ts`: cuenta autorregistrada rechazada sin dispositivo; tokens vencidos, de otro proyecto, firmados con otra llave, con contraseña de hace más de 5 minutos o mal formados, rechazados |
| Robo de la credencial del dispositivo en el servidor | Solo se guarda su hash SHA-256; la comparación es de tiempo constante y no revela el estado del dispositivo | `link.test.ts` |
| Teléfono perdido | Revocar el dispositivo exige una contraseña reciente; el dispositivo revocado borra sus datos al sincronizar | `session.test.ts` |
| Una cuenta deja de estar autorizada | Sus dispositivos dejan de sincronizar | `link.test.ts` |
| Copia del almacenamiento del teléfono | SQLCipher con llave aleatoria de 256 bits en SecureStore, legible solo con el teléfono desbloqueado | Validado en el S21 en E-009; el producto usa el mismo código |
| Copia del perfil del navegador | AES-GCM con llave derivada de la frase (PBKDF2, 600 000 iteraciones); frase de 10 caracteres o más con letras; la llave no se guarda | `web-crypto.test.ts` y la inspección de IndexedDB de arriba |
| Alguien toma el teléfono o la computadora desbloqueados | Bloqueo tras cinco minutos fuera de la app en los dos, y en web también tras cinco minutos sin clic ni tecla; el teléfono además tiene su propio apagado de pantalla. PIN o biometría en el teléfono, frase en web. El bloqueo tapa las pantallas sin desmontarlas | En web, prueba con el reloj adelantado (tabla de la prueba en el navegador); en el teléfono, con la prueba en el S21 |
| Datos inválidos o de más desde un cliente modificado | El Worker valida el registro resultante con el mismo diccionario, los campos inmutables y las operaciones por entidad | `catalog.test.ts` del servidor |
| Dos pestañas mezclan cambios | Una sola pestaña activa por navegador | Código del spike, sin cambios |

**Riesgo aceptado:** el Worker no comprueba que `createdBy` sea el `uid` de la cuenta que crea el registro. Un cliente modificado de una cuenta autorizada podría atribuir un registro a la otra. La bitácora del servidor (`change_log.actor` y `updated_by`) registra el código real del dispositivo en cada cambio, y las dos cuentas son de MACA.

- **Revisión de privilegios.** El Worker no tiene cuentas de administración ni rutas sin credencial, salvo el vínculo, que exige un token de Firebase de una cuenta del allowlist. La app solo declara en Android los permisos de biometría, además de los base de Expo; al quitar `expo-notifications` se quitó el de notificaciones.
- **Ruta de recuperación.** Frase olvidada en web: se cierra el almacén, se borra la copia del navegador y se vincula otra vez; lo sincronizado vuelve y lo pendiente se pierde, como avisa la pantalla (`store.test.ts`: tras olvidar la frase con el almacén abierto, una frase nueva abre una base vacía). Llave perdida en el teléfono: la base se recrea y el dispositivo se vincula otra vez (código del spike, validado en E-009). Sesión caducada: el outbox se conserva y solo se pide la contraseña (`session.test.ts`).
- **Barrido de secretos.** Comprobador de solo lectura sobre los 124 archivos nuevos o modificados: los únicos hallazgos del producto son tokens de prueba falsos (`no-es-un-jwt`); el resto son entradas ya clasificadas del spike y del ADR.

## Contrato del Worker (perfil backend-api)

- **Revisión del contrato.** Rutas y formas del protocolo v1 sin cambios. Las diferencias son las de la [sección 8 del modelo](../10-data-model.md): entidades `setting` y `model`, motivos `bad_fields:<campo>:<problema>`, `immutable_field:<campo>` y `kind_not_allowed`, página de pull acotada por bytes y `uid` en la respuesta del vínculo.
- **Rutas de error.** Cubiertas por las pruebas: campo desconocido, enumeración inválida, registro resultante inválido, autor cambiado, `setting` creado o borrado, receta vacía o de 61 líneas.
- **Compatibilidad.** No hay datos desplegados ni clientes publicados, así que no hay compatibilidad hacia atrás que mantener. El orden de despliegue (primero el Worker, después la app) está en la sección 8 del modelo.
- **Prueba operativa.** El Worker local respondió a la app web en el mismo origen y aplicó las migraciones 0001 a 0003. `budget.test.ts` lee el encabezado de diagnóstico `x-d1-statements` en los push para comprobar el presupuesto de D1; `x-batch-retries` existe pero ninguna prueba lo lee.

## Datos y sincronización (perfil data-migration-sync)

- **Migraciones.** `0003_seed_setting.sql` se aplica después de `0001` y `0002` sobre una base vacía; la prueba compara la semilla con la del código.
- **Ensayo de respaldo y restauración (local, datos ficticios):** migraciones sobre una base A, dos materiales y un modelo ficticios, respaldo con `wrangler d1 export` (88 líneas), restauración en una base B nueva y comparación por hash de registros, bitácora y meta. **PASS:** 4 registros, 4 entradas de bitácora y 2 de meta idénticos, y la base restaurada no pide migraciones. El cambio de época que avisa a los dispositivos de una restauración lo prueba `session.test.ts`; el ensayo con la base desplegada es el gate de D-041.
- **Reversión de la migración.** No hay datos desplegados: revertir es revertir el PR y recrear la base local. La siembra no se borra con una migración inversa porque `setting` no se borra desde ningún lado.
- **Integridad y concurrencia.** Las pruebas portadas del spike siguen pasando: fusión por campo de dos dispositivos, reintentos idempotentes, borrado que gana, página de pull acotada que entrega todos los registros y el simulador de convergencia.
- **Aprobación del dueño de los datos.** El diccionario lo aprobó Ignacio por delegación al cerrar #32 (D-044). Este change no carga datos reales; el catálogo real se carga en el bloque del despliegue.
- **Privacidad y retención.** El catálogo no tiene datos personales. Los plazos de retención quedan sembrados en `setting/global` como propuesta, pendientes de MACA (D-044).

## Revisión adversarial independiente (13 de noviembre de 2026)

Un revisor con contexto limpio revisó el change en solo lectura y corrió las tres suites. Resultado: **0 Blockers, 5 Majors, 8 Minors y 1 Question.** Todo se atendió:

| Hallazgo | Corrección |
|---|---|
| M1: un formulario abierto pisaba el cambio que la otra cuenta sincronizó mientras tanto, y uno de un registro borrado se volvía «nuevo» | El parche se calcula contra los valores que el formulario mostró al abrirse y la vista guarda el registro de ese momento; prueba de pull durante la edición y de registro borrado |
| M2: en Android la app se bloqueaba cada cinco minutos aunque se usara, y el bloqueo desmontaba lo que se estaba editando | En el teléfono solo cuenta el tiempo fuera de la app; en web también la inactividad. El bloqueo tapa las pantallas sin desmontarlas (prueba en el navegador) |
| M3: «Olvidé mi frase» desde el bloqueo dejaba la app esperando para siempre | Se cierra el almacén abierto, cada conexión cede ante un borrado y la promesa solo termina cuando el borrado terminó; `store.test.ts`, que falla con el código anterior |
| M4: el requisito del CI decía que no se fusiona con un fallo, pero `main` no tiene protección | El requisito queda como regla de procedimiento del dueño, comprobada en cada PR; cambiar la protección de rama es una decisión aparte que requiere aprobación |
| M5: `parseMoney` tomaba cualquier coma como separador de miles («12,50» daba $1,250.00) | La coma solo vale en grupos de tres cifras o como decimal final; lo demás se rechaza. La importación muestra cómo leyó cada precio |
| m1: `constructor` o `__proto__` pasaban el diccionario por `Object.prototype` | `Object.hasOwn` y prueba negativa |
| m2: la página de pull medía caracteres, no bytes | Bytes UTF-8 y prueba con texto acentuado, que falla con el conteo anterior |
| m3: la siembra no está en la primera migración | Redacción corregida en la spec y en el modelo |
| m4: E-012 decía que las pruebas leen los dos encabezados de diagnóstico en cada petición | Corregido |
| m5: Atrás de Android mandaba la app a segundo plano desde un formulario | Atrás cierra el formulario o el selector |
| m6: la guía 03 no tenía la prueba en el S21 del bloque del cotizador | Actualizada |
| m7: CA-CAT-01 se daba por cubierto sin prueba de componente, y editar o desactivar modelos no tenía prueba | Prueba de edición y desactivación de modelos; E-012 dice qué cubre el navegador y qué el repositorio |
| m8: los errores de los campos no llegaban al lector de pantalla | El error va en el nombre accesible del campo y se anuncia al aparecer |
| Q1: ¿pegar texto cuenta como importar un archivo? | En web se puede elegir el archivo CSV; en el teléfono se pegan las celdas. La spec lo dice así |

Además, la prueba en el navegador encontró que un formulario nuevo mostraba errores antes de escribir; ahora aparecen al escribir algo inválido o al intentar guardar.

## Re-verificación (13 de noviembre de 2026)

El mismo revisor volvió a correr las tres suites y sus scripts de la primera pasada sobre el código corregido. Resultado: **los 5 Majors resueltos y 0 Blockers o Majors nuevos**; dejó 4 Minors, corregidos antes del archivo:

| Hallazgo | Corrección |
|---|---|
| N1: Atrás en la pantalla de bloqueo cerraba el formulario oculto | `useBack` se desactiva mientras la app está bloqueada |
| N2: un monto de esta nota se había perdido al escribirla | Corregido |
| N3: un sinónimo con coma se partía al editar otro campo | Si el texto de sinónimos no cambió, se conserva la lista guardada; la importación también separa por comas, así que ningún sinónimo guardado lleva una |
| N4: la región que anuncia el error se creaba junto con el error | La región existe desde que se abre el formulario y el error se escribe dentro; comprobado en el navegador. TalkBack se revisa en el S21 |

## Lo que no cubre este change

- **Prueba en el Galaxy S21 y con dos dispositivos reales.** Necesita el entorno de prueba desplegado y una cuenta de Firebase, que llegan en el bloque del cotizador (24 de noviembre al 1 de diciembre, D-043). Este change cubre la sincronización entre dos dispositivos con las pruebas del Worker en `workerd`. La prueba en el teléfono, con TalkBack, la suite de contrato en el dispositivo y la alineación de 16 KB del APK, pasa al change del cotizador.
- **Medición de CPU del pull.** Miniflare no mide el tiempo de CPU de producción; se mide en el entorno de prueba desplegado.

## Corrección de la auditoría de la app (#232, 14 de diciembre de 2026)

Corrige la afirmación de #301 de «0 vulnerabilidades de producción»: `npm audit --omit=dev` en `product/app` reportaba 13 hallazgos (8 moderados, 4 altos, 1 crítico). Los 13 viven en la cadena de herramientas (`expo` los declara como dependencias), no en el código que llega al APK o al bundle web.

| Paquete | Gravedad | Cadena | Resultado |
|---|---|---|---|
| `cross-spawn` | crítico | CLI y Metro | Corregido (7.1.5) con `npm audit fix` |
| `node-forge` | alto | servidor de desarrollo de la CLI | Corregido (1.4.5) |
| `ws` | alto | Metro | Corregido (7.5.15 y 8.23.2) |
| `terser` | moderado | minificador del bundle | Corregido (5.51.4) |
| `zod` 3.25.76 | alto | `@expo/cli` (validación de configuración propia) | **Queda**: el arreglo exige zod 4.6.6, otra versión mayor que `@expo/cli` 57 no acepta. Solo herramienta, no entra al bundle |
| `@expo/cli` | alto | hereda `zod` | **Queda**, por la misma causa |
| `glob`, `minimatch`, `@expo/fingerprint`, `expo` | moderado | CLI y configuración | **Queda**: el arreglo propone `expo@52` (bajar de SDK, rechazado) |
| `css-what`, `css-select`, `react-native-svg` | moderado | análisis de CSS dentro de SVG | **Queda**: el arreglo propone `react-native-svg@10` (rebaja de mayor). La app no usa `SvgXml`, `SvgCss` ni `SvgUri` con SVG ajenos |

Después: 9 hallazgos (7 moderados, 2 altos, 0 críticos), todos de herramientas. Se aplicó `npm audit fix` sin `--force` y sin `overrides`. Verificación: `tsc --noEmit` limpio, `vitest run --pool=threads` 1147/1147 y `export:web:local` correcto. Se reevalúan al subir de SDK de Expo y en la puerta de seguridad previa al despliegue (#62).
