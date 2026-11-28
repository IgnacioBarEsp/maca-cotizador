# E-015 — Cotizador desde un ramo

Estado al 27 de noviembre de 2026. Verificación local del cambio [#112](https://github.com/IgnacioBarEsp/maca-cotizador/issues/112).

| Verificación | Resultado | Evidencia |
|---|---|---|
| Dominio compartido | PASS | 72 pruebas y TypeScript |
| Worker | PASS | 98 pruebas de workerd, 12 semillas de convergencia y presupuesto D1 comprobado |
| App | PASS | 137 pruebas y TypeScript después de los ajustes de autoguardado, vista previa y vigencia |
| Edge en perfil aislado | PASS | 16 escenarios y 0 errores de consola. Precio en dos toques, descuento con motivo, cliente obligatorio, teléfono repetido, aviso de precio, búsqueda, vencimiento derivado y reenvío congelado |
| Tarjeta compartida en Edge | PASS | PNG real de 370 × 272. La prueba simuló el destino y el portapapeles. Los centinelas de costos, receta, nota y teléfono no aparecen |
| Datos privados CA-COT-03 | PASS | Casos 1 a 5 coinciden en costo y referencias. El diagnóstico coincide con el costo correcto y confirma el desvío descrito en [E-013](E-013-calculation-validation-cases.md) |
| Catálogo ficticio (6.2) | PASS | [Lista y recetas](catalogo-demo-cotizador.md). El 28 de noviembre de 2026 se cargaron en QA, por las pantallas reales y con la cuenta ficticia B, los 20 insumos del CSV con «Cargar mi lista de Excel» y los ocho ramos con su receta y su foto. Los ocho precios al 100 % coincidieron con los esperados, y la cuenta A los recibió en un segundo navegador. Capturas en la carpeta privada |
| APK de prueba local | PASS en Android emulado | ADB reportó 16 384 bytes por página. Se probó arranque, edición sin conexión, persistencia, ficha, tarjeta y hoja de compartir de Android. El APK interno de EAS conserva su gate independiente. |
| Galaxy S21 con dos dispositivos (6.4) | PASS | Sincronización en ambos sentidos, sin conexión, compartir real por WhatsApp como texto e imagen, toques y accesibilidad. Ver [Galaxy S21](#galaxy-s21-27-de-noviembre-de-2026). Hápticos confirmados (selección y éxito) y movimiento medido cuadro por cuadro |

La interfaz conserva la dirección B, con el precio a la vista al abrir el ramo y una tarjeta de envío separada de los controles internos. Para B-4, «Lista para enviar» y su PNG incluyen la foto del ramo del catálogo cuando está disponible; se verificó en la web (Edge sin ventana) y queda pendiente repetirlo en el S21. Al enviar, la llave de esa foto se congela en la cotización (`sharePhotoKey`), así que al volver a compartir sale la misma aunque después cambie la del ramo. La tarjeta también incluye el anticipo y la fecha exacta de vigencia. La exportación conserva el valor de `shareImage` y excluye la imagen de referencia del cliente.

- PASS en Edge sin ventana bajo la política de contenido de QA. La tarjeta mostró la foto ficticia cargada desde el catálogo y el PNG de 370 × 444 incluyó 53 609 píxeles del color centinela. El destino de compartir se simuló. TypeScript, 137 tests de la app y OpenSpec en modo estricto pasaron.

## Verdad visual contra la dirección B

Capturas de la web de QA con datos ficticios (la foto del ramo es una imagen generada para la prueba) junto a las pantallas 1, 3 y 4 de la dirección B del [plan de experiencia](../ux/05-plan-de-experiencia-maca.md).

| Pantalla | Comparación | Diferencias y por qué |
|---|---|---|
| Cotizar (B-1) | ![Cotizar junto a B-1](img/E-015/comparacion-cotizar.png) | Iguales el encabezado de marca, la pregunta y los tres caminos con su ilustración. «Por presupuesto» y «Ramo especial» dicen «Muy pronto» porque llegan en sus propios cambios. No hay pestaña «Pedidos» hasta el cambio de pedidos, para que ninguna pestaña quede vacía. La pastilla dice «Guardado solo aquí» o «Todo guardado» según el estado real de la sincronización |
| La cotización (B-3) | ![Cotización junto a B-3, versión rechazada](img/E-015/comparacion-cotizacion.png) | Esta captura es la versión que Ignacio rechazó el 28 de noviembre (ver abajo). Lo que se conserva: el precio se ve en cuanto se abre el ramo (2 toques), «Usar precios de temporada», y la misma pantalla es la cotización y se guarda sola en lugar de «Cotizar este ramo» |
| Lista para enviar (B-4) | ![Lista para enviar junto a B-4](img/E-015/comparacion-lista-para-enviar.png) | La tarjeta muestra la fecha exacta de vigencia y el anticipo. Se agregan «Compartir como imagen» y «Ya la envié». «Ya aceptó: convertir en pedido» queda como «Ya aceptó» en la cotización enviada, sin pedido, hasta el cambio de pedidos. Esta captura es anterior a la foto en la tarjeta; la versión con foto está en la [captura del S21](img/E-015/s21-lista-para-enviar.png) |

| Cotizaciones | Clientes |
|---|---|
| ![Cotizaciones con filtros por estado](img/E-015/06-cotizaciones.png) | ![Clientes con búsqueda y nueva ficha](img/E-015/08-clientes.png) |

### Corrección de la cotización, 28 de noviembre de 2026

En el Galaxy S21, Ignacio encontró genérica la cotización. Los − y + estaban apilados bajo cada flor, con «Cambiar por…» y «Quitar» sueltos. El precio final era un campo de formulario. Los ramos quedaban de uno en uno pegados a la izquierda, con un hueco a la derecha. La tabla de arriba justificaba esas diferencias en lugar de corregirlas. Se corrigió en `634e994` tomando como norma la tarjeta que recibe el cliente:

- **La receta** usa filas compactas como la pantalla 3: nombre y precio por unidad a la izquierda, − cantidad + a la derecha con la unidad bajo el número, y líneas finas entre flores. Tocar «Cambiar» abre la pantalla para cambiar o quitar esa flor. «Ramo» usa la misma fila.
- **El precio final** se escribe en el panel crema-dorado, con la serif grande como el «TOTAL» de la tarjeta, y a su lado los precios de referencia y lo que cuesta. Los motivos solo aparecen cuando el precio deja de ser el del 100 %.
- **Los ramos** van en columnas medidas: dos en el teléfono, tres o cuatro en pantallas anchas.

La regla y su prueba quedan en el [contrato visual](../ux/07-contrato-visual.md). `designContract.test.ts` falló en las 7 comprobaciones con el diseño anterior y pasa con el corregido. APK `634e994` (SHA-256 que empieza en `90db724f011bf378`, 16 KB PASS) en el S21, con datos y fotos ficticios:

| Desde un ramo | Precio final | Receta |
|---|---|---|
| ![Ramos en dos columnas](img/E-015/s21-desde-un-ramo.png) | ![Panel crema-dorado del precio final](img/E-015/s21-precio-final.png) | ![Receta en filas compactas](img/E-015/s21-receta.png) |

«Cotizaciones» y «Clientes» no tienen pantalla propia en la dirección B; siguen su encabezado, sus tarjetas, sus colores y su tipografía. Los toques medidos en el teléfono están en la [tabla del Galaxy S21](#galaxy-s21-27-de-noviembre-de-2026): el precio a la vista en 2 toques y compartir en 2.

## Revisión adversarial local

| Hallazgo | Ajuste verificado |
|---|---|
| Una edición de otra cuenta podía quedar congelada al enviar una tarjeta abierta | El repositorio comprueba la versión vista y los datos de la tarjeta antes de cambiar el estado. Cubierto en app y Edge |
| Una recarga fallida tras una escritura podía provocar un segundo guardado | La sesión conserva el resultado de la escritura y programa el push. Cubierto por pruebas de app |
| Un fallo en un guardado activo podía perder el temporizador de la edición posterior | El autoguardado reintenta la edición reciente. Cubierto por pruebas de app |
| Cambiar solo la vigencia podía reescribir precios actualizados por la socia | Se omiten los campos sin editar. Cubierto por pruebas de app |
| La cadena de revisiones podía tomar como propia una operación de otra instalación | El Worker exige que la cadena sea de la misma instalación. La prueba de dos cuentas conserva la cotización enviada y reporta conflicto |
| El Worker podía aceptar fechas incoherentes o atribuir un alta a otra cuenta | Comprueba fechas de transición, congela el cliente al enviar y valida la autoría con la cuenta autenticada |

En Edge se midió escala 0.97, transición de 120 ms y vuelta a escala 1 al interrumpir el toque. Con movimiento reducido y en los controles de cantidad se observó respuesta inmediata sin escala. La revisión estática de movimiento se contrastó en Edge. En el S21 se midió cuadro por cuadro (tarea 5.1): escala 0.97 en unos 100 ms y sin escala con las animaciones quitadas.

## Android emulado y archivo de EAS

- Android 15 API 35, imagen Google APIs de 16 KB, x86_64. El APK release local del código nativo de `1c6a7d5` se compiló con Gradle 9.3.1 desde una ruta corta de Windows después de que Ninja falló en la ruta larga. SHA-256 `cb85665b850f374e9e475498f2698b9412bd34be18ee5a3a77b4eb431878ee01`. El verificador reportó 20 bibliotecas compatibles, incluida SQLite. La instalación y el arranque pasaron. La suite de contrato de almacenamiento pasó 10 de 10 en SQLCipher, ejecutada desde «Ayuda técnica» del APK.
- Con un ramo ficticio: precio disponible en dos toques, historial vacío si solo se consulta y borrador persistente al ajustar cantidad sin red, forzar el cierre y abrir de nuevo. Al preparar el envío, el precio bajo exigió motivo. Guardar la ficha abrió la tarjeta. Compartir como imagen abrió el selector real de Android. Se cerró el selector y se registró la aceptación. No hubo destinatario real.
- EAS CLI 24.8.0, `build:inspect --platform android --profile preview --stage archive`. El verificador aceptó 111 archivos de `product/app` y `product/shared`. La configuración raíz omitía inicialmente el producto. Se corrigió en `53dbdf3`.
- En Edge se verificó que el campo de precio conserva un único indicador de foco visible color tinta de 2 px. El recorrido adversarial de 16 escenarios pasó en la misma exportación, con 0 errores de consola.

## Revisión adversarial independiente 8.1, 28 de noviembre de 2026

Un revisor independiente leyó en solo lectura el diff completo del cotizador contra `main` desde tres frentes: técnico (diccionario, Worker, sincronización y fuga en lo compartido), mirada de florista con las 10 heurísticas de Nielsen, y movimiento. Resultado: 0 Blockers, 3 Majors, 16 Minors y 5 Questions. Los tres Major y los Minor de riesgo se corrigieron en `bd74d88` (escritos por Codex y revisados); app 163, shared 74 y server 100 pruebas pasan.

| # | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| 1 | Major | «Ya aceptó», «No le interesó» y «Cancelar cotización» cerraban la cotización con un toque, sin confirmar ni regreso | Corregido: confirmación en palabras de florista y «Hacer otra versión» disponible después de cerrar (`quote/actions.test.ts`) |
| 2 | Major | El precio final se quedaba viejo al cambiar cantidades, tamaño o temporada | Corregido: sigue al precio al 100 % mientras la florista no escribe el suyo; si lo escribió, se respeta y se ofrece «Usar $X» (`manualPriceReferenceCents`, probado) |
| 3 | Major | Los avisos de cambios rechazados o encimados no nombraban la cotización ni la ficha («Dato «»: Revisa costCents.») | Corregido: nombran la cotización, la ficha o el ramo y dicen qué hacer (`ui/deviceNotices.test.ts`) |
| 4 | Minor | Motivo, ramo, tamaño y presupuesto se podían cambiar después de enviar | Corregido: congelados en shared y Worker, con prueba |
| 5 | Minor | `sharePhotoKey` se aceptaba en un borrador forjado | Corregido: el Worker solo lo fija al enviar y rechaza una llave que coincida con una imagen de referencia |
| 6 | Minor | El tope de 16 KB llegaba antes de las 60 líneas y el aviso no lo decía | Corregido: aviso del límite de 16 KB |
| 7 | Minor | Montos de líneas sin tope de entero seguro | Corregido: enteros seguros en shared y Worker |
| 8 | Minor | La prueba de centinelas cubre la función que arma lo compartido, no la composición de la pantalla | Aceptado: la pantalla solo pasa esos cinco campos por firma; se revisa en la sesión |
| 9 | Minor | «+52 1 …» no se reconocía como el mismo teléfono | Corregido: se normaliza y se detecta como repetido |
| 10 | Minor | «Compartir por WhatsApp» manda texto sin la foto de la tarjeta | Aceptado: la imagen sale con «Compartir como imagen»; el texto es el camino rápido. Se revisa con las floristas |
| 11 | Minor | Un precio bajo el costo daba el aviso de descuento y podía mostrar «×-0.50» | Corregido: aviso propio y sin factor negativo |
| 12 | Minor | Una «Vencida» se podía reenviar con su fecha pasada | Corregido: ofrece otra versión en lugar de reenviar |
| 13 | Minor | No se puede descartar un borrador | Corregido en `7650ab4`: «Descartar borrador», con confirmación |
| 14 | Minor | «Quitar» una línea no tiene «Deshacer» | Corregido en `7650ab4`: aviso «Quitaste …» con «Deshacer» durante cinco segundos |
| 15 | Minor | Los cambios de «Mis precios» no llegan a los borradores abiertos | Aceptado: «Usar los precios de hoy» actualiza un borrador; se registra como deuda |
| 16 | Minor | «Hacer otra versión» toma el precio al 100 % de hoy y borra el motivo | Corregido en `7650ab4`: parte del precio negociado y su motivo, con el aviso «Usar $X» si la referencia cambió |
| 17 | Minor | El título que ve el cliente no se edita en la cotización | Corregido en `7650ab4`: «Nombre para tu cliente», congelado al enviar |
| 18 | Minor | En el teléfono, un aviso se desvanecía 150 ms sobre la pantalla siguiente | Corregido: la salida se omite al desmontar la pantalla |
| 19 | Minor | Un aviso que sale a media entrada salta primero a opaco | Diferido: se revisa en el S21 con la escala de animación a 10× |
| 20 a 24 | Question | Inicio de la respuesta al toque en el hilo de JS, filas con retraso 0 al desplazar, cliente congelado contra la fusión de #97, cotizaciones ocultas que no pasan el diccionario local, `sentAt` futuro | Registradas: las dos de movimiento se verifican en el S21; las técnicas pasan al registro de deuda y a #97 |

Lo que el revisor intentó romper y se sostiene: el diccionario y el Worker rechazan números que no salen de las líneas, cambios a lo congelado, autoría forjada, borrados revividos, saltos de estado y campos que solo escribe el servidor. Lo compartido nunca lleva costo, referencias, factor, motivo, receta, notas, teléfono ni imágenes de referencia por los caminos normales. El movimiento cumple los números de la tarea 5.1.

### Deuda que se saldó antes del merge

El gate de deuda de CI pausó el plan del producto en 6 de 5 unidades. Se corrigieron con pruebas dos de las cuatro deudas menores de la revisión 8.1, y el plan quedó en 4 de 5:

- **Fechas en el futuro.** El Worker rechaza un envío, una aceptación o un cierre con fecha más de 6 horas en el futuro, sin cambiar la revisión. El margen tolera un reloj un poco adelantado (`quote.test.ts`).
- **Cotización que no se puede abrir.** Si llega una cotización que esta versión de la app no puede mostrar, «Cotizaciones» avisa cuántas son y pide actualizar la app. Los registros del spike no cuentan (`repository.test.ts`).

## Dependencias nuevas y sus licencias

El cotizador agregó cinco dependencias a la app, todas con versión exacta y licencia MIT, leída del `package.json` instalado de cada paquete el 28 de noviembre de 2026:

| Paquete | Versión | Licencia | Para qué |
|---|---|---|---|
| `expo-haptics` | 57.0.3 | MIT | Vibración de selección en − y + y de éxito al enviar |
| `expo-sharing` | 57.0.27 | MIT | Hoja de compartir del sistema para la imagen de la cotización |
| `react-native-view-shot` | 5.1.0 | MIT | Convertir la tarjeta «Lista para enviar» en imagen |
| `react-native-reanimated` | 4.5.1 | MIT | Respuesta al toque y avisos animados |
| `react-native-worklets` | 0.10.1 | MIT | Motor que usa Reanimated 4 |

Ninguna tiene costo ni pide cuenta de terceros.

## Seguridad de lo compartido y de los datos de clientes

- **Lo que sale al cliente.** El texto y la imagen se arman con `buildSharedQuote`, que solo recibe el nombre del ramo, la descripción pública, el precio final, la vigencia y el anticipo. La prueba «comparte solo los campos públicos (CA-NOT-01)» pone valores centinela en el costo, las referencias, el factor, el motivo, la receta, la nota interna, el teléfono y la imagen de referencia del cliente, y comprueba que ninguno aparece. En Edge, el PNG de la tarjeta tampoco los mostró.
- **La foto de la tarjeta** es la del ramo del catálogo y se congela al enviar (`sharePhotoKey`); nunca es una imagen que mandó el cliente (D-022).
- **Los datos de clientes** viven cifrados en el dispositivo (D-033) y el Worker valida cada ficha con el diccionario: teléfono en E.164, autoría de la cuenta autenticada, y campos de fusión y anonimización que solo escribe el servidor.
- **Nada personal real.** Todas las pruebas, capturas y cotizaciones de QA usan clientes y ramos ficticios; los datos reales de clientes esperan los plazos de retención que confirme MACA (D-019).

## Galaxy S21, 27 de noviembre de 2026

Samsung Galaxy S21 (SM-G991U, Android 15) con el APK de vista previa compilado desde `adbe690` (arm64, 16 KB PASS), conectado a QA con la cuenta ficticia A; la web de QA con la cuenta ficticia B. Datos y foto del ramo ficticios: la foto es una imagen generada para la prueba, sin nada de MACA. Ignacio escribió las contraseñas y compartió desde su teléfono; lo demás se condujo por ADB.

| Prueba | Resultado | Medición |
|---|---|---|
| De la web al teléfono | PASS | Un borrador creado en la web apareció en «Cotizaciones» del S21 a los 8.7 s de salir de la cotización, con «La hizo tu socia» (meta de unos 12 s; más de 20 s es defecto) |
| Del teléfono a la web | PASS | Un cambio de precio en el S21 apareció en la web a los 1.0 s |
| Sin conexión | PASS | Con modo avión **y Wi-Fi apagado** (en Samsung, el modo avión solo no corta el Wi-Fi), la barra dijo «2 por enviar al tener internet» con la cotización guardada en el teléfono |
| Al volver la conexión | PASS | «Todo guardado» a los 18.8 s de quitar el modo avión, incluida la reconexión del Wi-Fi; la web recibió la cotización a los 20.0 s |
| Tarjeta con foto (B-4) | PASS | «Lista para enviar» mostró la foto del ramo, el total, la vigencia, el anticipo y «No incluye tus costos ni tus precios de referencia.» |
| Compartir real por WhatsApp | PASS | Ignacio compartió a su propio chat como texto y como imagen; el mensaje no trajo costos ni precios de referencia |
| Toques | PASS | Precio a la vista en 2 toques («Desde un ramo» y el ramo). Compartir: 2 toques («Lista para enviar» y «Compartir por WhatsApp»), más 2 para elegir cliente si falta, porque el cliente es obligatorio para enviar |
| Hápticos | PASS | Ignacio confirmó en el S21 el tic en cada toque de − y + y la vibración de éxito al tocar «Ya la envié» y al confirmar «Ya aceptó». En la web no se llama a los hápticos (prueba `platform/haptics.test.ts`) |
| Almacenamiento cifrado en el teléfono (6.3) | PASS | APK `076fcc1`: «Revisar que todo guarde bien» dio «10 de 10 revisiones pasan» con SQLCipher |
| Accesibilidad (nombres y tamaños) | PASS; 4 Minor corregidos | En «Cotizar», la cotización y «Lista para enviar», todos los controles tienen un nombre que dice qué hacen (por ejemplo, «Agregar uno de Flor ficticia QA»). Dos campos medían menos de 48 dp; se corrigieron en `4b81256`. En las pantallas de #110 (Catálogo, ramo, flores e insumos, Más) todos los controles tienen nombre; los dos buscadores medían 46 dp y se corrigieron en `65eb08d` (48 px medidos en Edge) |

La revisión de accesibilidad leyó el árbol de accesibilidad del teléfono (nombre y tamaño de cada control tocable) en lugar de recorrerlo con TalkBack a mano. El interruptor de temporada aparece sin nombre en ese árbol, pero está oculto para TalkBack a propósito: la fila completa es el control y dice «Usar precios de temporada». La prueba de pasillo con personas se hace en la sesión con las floristas del 2 o 3 de diciembre (plan 10), que mide toques, tiempos y dudas con los mismos encargos.

| De la web al S21 | Sin conexión | Al volver la conexión | Lista para enviar |
|---|---|---|---|
| ![El borrador de la web en el S21](img/E-015/s21-dos-dispositivos.png) | ![Barra con dos cambios por enviar](img/E-015/s21-sin-conexion.png) | ![Barra con todo guardado](img/E-015/s21-reconexion.png) | ![Tarjeta con foto ficticia](img/E-015/s21-lista-para-enviar.png) |

## La web en Chrome del Galaxy S21 (5.3), 28 de noviembre de 2026

QA desplegado desde `1695edf`, abierto en Chrome del S21 y revisado por DevTools sobre USB (solo la pestaña de MACA), en la pantalla de la clave del navegador. Lista de síntomas de la guía `mobile-native`:

| Síntoma | Resultado | Medición en el S21 |
|---|---|---|
| Hover que se queda pegado | PASS | `(hover: none)` en el teléfono |
| Destello gris al tocar | PASS | `-webkit-tap-highlight-color` transparente |
| Altura de `100vh` que tapa la barra | PASS | La raíz usa `100dvh` y mide igual que la ventana (717 px) |
| Campos que hacen zoom al escribir | PASS | Campos a 16 px |
| Toques con retraso | PASS | `touch-action: manipulation` en los controles |
| Deslizar hacia abajo recarga la página | PASS | `overscroll-behavior: none`; un deslizamiento real hacia abajo no recargó |
| Mantener presionado selecciona el texto del botón | PASS | `user-select: none` en los controles |
| Barra de estado de otro color | PASS | `theme-color` `#7998B5`, el del encabezado; esquema claro |
| Texto que el navegador agranda | PASS | `text-size-adjust: 100%` |
| Teclado adecuado en montos y teléfono | PASS en código | `inputMode` decimal en montos y numérico en vigencia y anticipo; la pantalla de la clave no tiene montos |
| Contenido bajo el notch | Necesita iPhone | `viewport-fit=cover` con `SafeAreaProvider`; en Chrome de Android no aplica |
| Carruseles que desplazan al revés | No aplica | La app no tiene carruseles |

## Vínculo de dispositivos contra QA (6.1), 27 de noviembre de 2026

Pruebas contra la API de QA desplegada desde `c2d169a`, con las cuentas ficticias A y B. Antes y después de cada bloque de negativos se compararon en memoria las tablas de D1 (dispositivos, lista permitida, registros, cambios, operaciones, folios y credenciales): ningún negativo escribió nada.

| Caso | Esperado | Resultado |
|---|---|---|
| Vínculo sin token | 401 `unauthenticated` | PASS |
| Firma alterada en un token recién emitido | 401 `unauthenticated` | PASS |
| Token sin formato JWT | 401 `unauthenticated` | PASS |
| B intenta revincular la instalación de A | 403 `not_allowed` | PASS |
| A intenta revincular una instalación inexistente | 403 `not_allowed` | PASS |
| A intenta revincular su propia instalación revocada | 401 `device_revoked` | PASS |
| Pull con una credencial ya revocada | 401 `device_revoked` | PASS |
| Cuenta válida del mismo proyecto fuera de la lista permitida | 403 `not_allowed` | SKIP en este despliegue: se observó con A y B antes de agregarlas a la lista (sección siguiente) |
| Token auténtico de otro proyecto de Firebase | 401 `unauthenticated` | SKIP: el segundo proyecto de prueba no tiene cuentas con credenciales disponibles |
| Token auténtico vencido | 401 `unauthenticated` | SKIP: se probó la firma alterada; no se presentó un token auténtico vencido |

Configuración de Firebase del proyecto de QA (consulta de solo lectura):

| Control de D-041 | Resultado |
|---|---|
| Protección contra enumeración de correos | PASS, activada |
| Registro de cuentas por las propias usuarias deshabilitado | PASS desde el 28 de noviembre de 2026 (antes FAIL) |
| Borrado de cuentas por las propias usuarias deshabilitado | PASS desde el 28 de noviembre de 2026 (antes FAIL) |

Los dos FAIL del 27 de noviembre eran de configuración del proyecto de prueba, no del Worker: aunque alguien creara una cuenta, el Worker la rechazaba con 403 mientras no estuviera en la lista permitida. El 28 de noviembre Ignacio desactivó en la consola de Firebase el registro y el borrado de cuentas por las propias usuarias, porque es un ajuste de seguridad de su cuenta. Una consulta de solo lectura confirmó los dos controles deshabilitados y la protección contra enumeración activa.

Costo: Firebase sigue en el plan Spark, sin facturación vinculada (consulta de facturación, HTTP 200). En Cloudflare, las consultas de medio de pago devolvieron 403 con las credenciales de despliegue; el plan gratuito sin tarjeta consta en E-009. Ver la vista de facturación de la cuenta queda como comprobación manual de Ignacio: sin medio de pago registrado, el plan gratuito no genera cargos.

## Entorno ficticio desplegado

- Web y Worker de QA con D1 y KV independientes. El acceso y las referencias de la versión desplegada se conservan en la carpeta privada. Las tres migraciones D1 pasaron.
- La página, `manifest.json` y `sw.js` devolvieron HTTP 200. `/api/v1/pull` sin credencial devolvió HTTP 401.
- Firebase se verificó en Spark, USD 0 al mes. Se crearon dos usuarias ficticias. Ambas obtuvieron `403 not_allowed` antes de agregar sus UIDs a D1. Las contraseñas de prueba quedan fuera del repositorio.
- PASS en la API desplegada. Dos cuentas y dos instalaciones preservaron autoría y revisión. Del alta al pull inmediato se observaron 503 ms. Al editar en sentido inverso con pull programado a 12 s se observaron 12.250 s. D1 empleó 8 sentencias para alta, 10 para edición y 4 para cada pull. El Worker rechazó costo incoherente, cambio de origen y teléfono fuera de E.164 sin cambiar la revisión.
- PASS en la API desplegada el 27 de noviembre de 2026. La cuenta B recibió el borrador creado por A en 12.230 s desde la confirmación del alta, con pull programado a los 12 s, autoría de A y revisión 1. A lo marcó como enviado y B recibió la revisión 2. El Worker rechazó el cambio de precio de B con `frozen_quote:finalPriceCents`. Otro pull confirmó el estado enviado, el precio original y la revisión 2.
- PASS en rollback. Se desplegó temporalmente una segunda versión y se restauró la versión anterior al 100 %. Los probes de página, manifiesto y consulta sin sesión volvieron a dar 200, 200 y 401.
- PASS en CPU del Worker desplegado el 27 de noviembre de 2026. En una segunda ejecución del mismo flujo, Wrangler Tail registró `cpuTime` de 3 ms para el push que creó una cotización y 4 ms para el pull incremental que la devolvió. Ambas solicitudes fueron HTTP 200 y quedaron bajo el máximo de 10 ms. La pareja se identificó por el orden de las solicitudes etiquetadas en la sesión de prueba. Los 12.227 s observados en el cliente para esta ejecución incluyen la espera programada.
- PASS en respaldo y restauración local el 28 de noviembre de 2026. Sobre una base D1 local vacía se aplicaron las migraciones 0001 a 0003 (este cambio no agrega migraciones) y se cargaron dos flores, un ramo, una clienta y una cotización enviada, todo ficticio. `wrangler d1 export` y la restauración en otra base local dieron registros (6), bitácora (6) y meta (2) idénticos por hash. No se tocó ninguna base remota.
- Quedan el negativo con un token auténtico de un proyecto Firebase distinto y las pruebas en hardware. Las pruebas de sincronización anteriores corresponden a clientes de prueba de la API.
