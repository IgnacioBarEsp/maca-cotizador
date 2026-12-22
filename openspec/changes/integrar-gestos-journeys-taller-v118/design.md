# Diseño: gestos web, contrato único y recorridos J1–J3 montados

## Contexto y límites

El canon es el HTML final v1.18 (P-134, D-064), acotado al tramo de gestos y recorridos de [#657](https://github.com/IgnacioBarEsp/maca-cotizador/issues/657). **No se compara con el prototipo antiguo/v1.17**; el único canon de esta fase es el HTML final v1.18 y los mínimos/protocolo de 08. La base es `344f4a5b`; #643, #645 y #647 están cerrados; #648, #651, #656 y #657 están abiertos y en progreso. Los contratos locales de #648 (`69b2a7b0`) y #651 (`19591c28`) y la propuesta local de #656 se leyeron en solo lectura para alinear nombres; no se cuentan como integrados ni se copian a un almacén paralelo. La referencia privada P-134 y su guía de entrega se leyeron en solo lectura; no se enlazan, copian ni versionan.

**Objetivo:** un solo motor de gestos web para las listas que ya tienen acciones equivalentes visibles, con umbrales exactos, prioridad a scroll y gestos del sistema, cancelación sin escritura al perder el puntero, supresión del clic síntoma, menú y teclado equivalentes, foco alternativo y movimiento reducido; acciones de pedidos/cotizaciones que solo llaman a los escritores y guardas existentes y ofrecen Deshacer real; coordinación de contrato con #656 sin segundo motor; J1–J3 montados en Edge con Worker local y D1 real aislado, con suites tempranas en paralelo y cierre solo tras integrar todos los ports.

**No objetivo:** implementar #648, #651 o #656; crear otro motor, otro almacén de preferencias o marcas, rutas, entidades, campos, migraciones o retención; tocar producción, APK, datos reales, capturas o fuentes privadas; abrir variantes visuales.

## Decisiones

### 1. Un solo motor y un contrato compartido con #656

El motor web de #657 es la única pieza que reconoce punteros, mide umbrales, abre bandejas y menús, suprime clics síntoma y administra foco/teclado/reducción de movimiento. Se implementa como pieza TS/React sin envolturas globales de prototipo ni copia literal del script privado; expone un registro de filas equivalente al contrato del canon y constantes/helpers reutilizables:

- registro de fila: selector, raíz opcional, `izq(el)` devuelve acciones (puede ser vacío), `der(el)` devuelve acción o `null` (solo Agenda), `menu(el)` devuelve `{ t, s, items }`, y un adaptador que traduce cada acción a la operación visible existente;
- acción: etiqueta, icono, tono semántico, soporte de `boton` cuando el soltar deba revelar una acción en vez de ejecutar, y `run` que invoca el camino visible existente;
- helpers exportados para #656: umbrales y reconocimiento de puntero, prioridad vertical/sistema, captura y cancelación (`pointercancel`, pérdida de captura, blur, ocultar pestaña, Escape), supresión de clic de 450 ms, consulta de movimiento reducido (`prefers-reduced-motion` o preferencia de #651) y apertura del menú de renglón con su foco/retorno.

#656 conserva la Agenda de pared F7 (desde 1180 px), el arrastre de post-it a día, el cesto, la caja, el pan del tablero y el cambio de semana en borde: no crea otro motor ni otro menú. Sus tarjetas registran el menú del pedido en el motor de #657 y sus gestos locales de pared consumen los helpers de umbral/cancelación/foco/movimiento reducido de #657. Las acciones de pared siguen siendo las de #656 sobre los escritores de #648: el cesto sobre activo abre Cancelar y nunca manda a Papelera; la caja sobre entregado archiva de forma reversible; nunca se borra ni edita dinero. #656 no implementa los gestos de fila de #657 y #657 no implementa la pared F7.

### 2. Umbrales y ciclo de vida exactos

Los valores de reconocimiento del canon se conservan exactos; las transiciones visuales usan los tokens de movimiento de #643/08 (120, 180, 220, 260, 400 y 800 ms) y con movimiento reducido son instantáneas:

| Regla | Valor exacto | Comportamiento |
|---|---|---|
| Puntero | primario, botón 0; un gesto a la vez | Ignora botones secundarios, punteros adicionales y eventos de otra `pointerId`; no inicia dentro de una bandeja/control excluido. |
| Espera y pulsación | 120 ms muestra presión; 500 ms abre menú | Si se mueve más de 7 px euclídeos antes, cancela pulsación y temporizadores; si no hay menú, no agenda pulsación larga. |
| Inicio horizontal | `|dx| > 9` y `|dx| > |dy| * 1.3` | Solo entonces pasa a deslizar, crea bandeja y captura el puntero; antes no llama `preventDefault`. |
| Prioridad vertical/scroll | `|dy| > 10` y `|dy| > |dx|` | Cancela el gesto y deja el scroll nativo; `touch-action: pan-y pinch-zoom`; cerrar bandeja/menú al hacer scroll. |
| Sistema y zoom primero | borde accesible del sistema (decisión de accesibilidad; 20 px de reserva si la plataforma lo admite, sin afirmar cifra literal de P-134) | No captura ni intercepta gestos que empiezan en el borde reservado, con más de un puntero o sobre controles nativos de edición; `pan-y pinch-zoom` deja intactos el zoom, el pinch y el desplazamiento del navegador. |
| Deslizar izquierdo | ancho 76 px por acción + 12 px de aire; límite `n * 76 + 12` (n incluye «Más» si hay menú) | Solo revela bandeja; nunca ejecuta al soltar. Abre si `-x > lim * .45` o `(v < -.35 && -x > 28)`; resistencia 0.25 más allá del límite. |
| Deslizar derecho | solo Agenda; listo si `x > min(110, w * .3)`; ejecuta al soltar si `x > min(110, w * .3)` o `(v > .5 && x > 48)` | Resistencia 0.3 más allá de `w * .55`; se ve la acción antes de soltar; no existe en Cotizaciones, Catálogo ni otras listas. |
| Clic síntoma | 450 ms | Tras deslizar, mantener, clic derecho o menú táctil, el clic siguiente sobre la misma fila se ignora en captura con `preventDefault`/`stopImmediatePropagation`; un toque normal sin umbral sigue abriendo la fila. |
| Pérdida de puntero | `pointercancel`, `lostpointercapture`, blur, pestaña oculta o Escape | Cancela sin ejecutar, sin escribir, sin disparar clic y sin dejar bandeja/transformación; limpia temporizadores y permite el siguiente puntero. Escape durante gesto activo no navega. |
| Menú | mantener 500 ms, clic derecho, tecla de menú o Mayús+F10 (`aria-keyshortcuts`) | Hoja inferior en teléfono/pointer grueso; menú junto al puntero en puntero fino y ancho >= 851, acotado a 8 px del viewport. Título/subtítulo, elementos `role=menuitem`, Cancelar en hoja; flechas/Tab recorren, Escape/velo/Cancelar cierran y devuelven foco al disparador. |
| Movimiento reducido | sistema `prefers-reduced-motion: reduce` o preferencia `reduceMotion`/`still` de #651 | Sin arrastre visual, rebote, escala, animación de hoja/popover ni fantasma; el estado cambia de golpe y se conservan texto, iconos, foco, Deshacer y confirmación. |
| Objetivos y foco | mínimo 48 px, foco visible, 200 % sin cortes | Se corrigen los 44/40 px del prototipo a 48; la bandeja usa 76 px de ancho por acción y alto >= 48; el menú popover usa alto >= 48; nada depende de hover. |

No hay animación de «vistazo» ni pista animada: la descubribilidad viene de que toda acción existe también en botón/menú visible y en teclado; el gesto solo acelera.

### 3. Acciones listadas y propiedad por superficie

Solo se registran listas que ya tienen acción visible equivalente en el renglón o su hoja. Las etiquetas y condiciones son las del canon y los textos visibles del taller:

| Superficie | Bandeja izquierda (revela; «Más» al final si hay menú) | Deslizamiento derecho | Menú del renglón (mantener/clic derecho/tecla/Mayús+F10) |
|---|---|---|---|
| Agenda, fila de pedido (teléfono y lista) | `Cobrar` si hay saldo > 0; `Entrega` si está activo y no entregado; `Archivar` si está entregado y no archivado; `Más` | Avanzar al siguiente paso real si existe; pide saldo solo cuando la comanda vigente/canon lo exige y, si el paso requiere hoja, la abre en vez de ejecutar | Siguiente paso (`Empezar a armar`, `Marcar listo`, `Salió a envío`, `Marcar entregado`, `Cobrar …`), `Anotar pago`, `Cambiar la entrega`, `Ver la receta`, `Ver el comprobante` si hay pagos, `Copiar folio`, `Archivar`/`Sacar del archivo`, `Reactivar pedido` si cancelado o `Cancelar pedido` si activo |
| Agenda, post-it de pared F7 (#656) | No aplica bandeja de fila; el menú es del motor | No aplica deslizamiento de fila; el arrastre a día/cesto/caja pertenece a #656 con contrato #657 | Mismo menú del pedido que la fila; las acciones de pared conservan las reglas de #656 |
| Cotizaciones (Inicio y Mis cotizaciones) | `Compartir` si no está convertida; `Archivar`/`Sacar` en Mis cotizaciones; `Más` | No existe | Si ya es pedido: `Ver el comprobante` si hay pagos, `Ver el pedido`, `Archivar`/`Sacar del archivo`. Si no: `Abrir la cotización`, `Compartir por WhatsApp`, `Copiar el mensaje`, `Guardar como ramo nuevo`, `Archivar`/`Sacar del archivo`, `Eliminar` (manda a Papelera con Deshacer) |
| Catálogo, tarjeta de ramo | No hay deslizamiento | No existe | `Cotizar este ramo`, `Añadir a Favoritos`/`Quitar de Favoritos` |
| Otras listas con acciones de renglón (Clientes, ficha, insumos, Mis pedidos, Papelera u otras de #645/#647/#648/#651) | Solo si su dueño registra un adaptador y la acción ya existe como botón/menú visible; sin acciones nuevas | Solo si el canon lo permite y el dueño lo acota; por defecto no | Mismo menú/acciones existentes; el motor no inventa etiquetas, permisos ni escritores |

Cada acción de la tabla se implementa como llamada al camino visible existente (botón/hoja) o al escritor autorizado que ese camino usa; no se duplica lógica de dominio. Si una lista no expone todavía una acción equivalente, no se registra gesto para ella.

### 4. Escritura solo por vía autorizada y Deshacer real

El motor y los adaptadores no escriben directamente registros, pagos, folios, marcas, historial ni preferencias. Las acciones se resuelven así:

- **Pedidos (#648):** toda mutación pasa por `applyOrder117`/`useOrders117` (o contrato integrado equivalente) con permiso `pedidos`, ámbito de taller/sesión, revisión exacta, `opId`, ACK y reconciliación. `Cobrar`/`Anotar pago` abre la hoja existente de pago; `Entrega`/`Cambiar la entrega` abre `Editar entrega` o su hoja existente; `Cancelar pedido` abre la hoja existente con nota y resultado (`credito`, `reembolso` o `ninguno`) y nunca manda a Papelera; `Reactivar pedido` conserva la guarda de administración; `Archivar`/`Sacar del archivo` usa `archiveOrder118`/`unarchiveOrder118` de #648; `Ver receta`/`Ver comprobante`/`Copiar folio` son lectura o portapapeles.
- **Avanzar:** resuelve el siguiente paso real de #648 (`prepare`, `ready`, `route`, `deliver`). Solicita saldo/cobro solo cuando la comanda vigente y el canon lo requieren (saldo pendiente positivo o paso que exige cobro), y si el siguiente paso pide receptor o ruta abre la hoja/flujo existente; no escribe por el gesto. Si el paso puede guardarse directo, llama al escritor existente con sus guardas; tras el ACK ofrece Deshacer. Deshacer usa el mismo escritor autorizado (`correct`/`moveOrder` con motivo existente `Se deshizo el cambio` o la operación inversa autorizada de #648) y añade una entrada de historial; nunca asigna el estado anterior en memoria ni borra historial. Si el estado cambió, falta permiso o la revisión es obsoleta, falla sin escribir y conserva el estado canónico.
- **Cotizaciones (#647/#635/#648):** `Compartir`/`Compartir por WhatsApp` usan el flujo existente de compartir y transición de envío con guardas y Deshacer; `Archivar`/`Sacar` usan las marcas de cotización de #647; `Eliminar` manda a la Papelera única con Deshacer (nunca borrado definitivo); `Guardar como ramo nuevo` abre la hoja existente; `Ver el pedido`/`Ver el comprobante` navegan o abren lectura.
- **Catálogo:** `Cotizar este ramo` abre el editor existente; favoritos usa el escritor reversible existente.
- **Preferencias (#651):** el motor solo lee `PREFERENCES_KEY`/`prefs117` y la señal de estilo para `reduceMotion`/`still`; no guarda preferencias.
- **Pendiente/error/conflicto:** mientras el ACK no llega, la UI no anuncia guardado; doble activación no duplica escrituras; fallo, sin red, permiso perdido, sesión/taller cambiado o conflicto conservan el estado confirmado y explican la causa. Los pagos y reversas son append-only; ninguna acción de gesto borra, edita o mueve dinero a Papelera.
- **Reversión:** acciones destructivas o que mueven dinero ofrecen Deshacer en el aviso, alcanzable con teclado y con tiempo suficiente; lo irreversible por naturaleza (borrar cuenta) nunca se ejecuta por gesto y conserva su confirmación. Deshacer no se sustituye por confirmación salvo la deuda heredada permitida por 08.

### 5. Foco, teclado, lector y alternativa

Toda fila con acciones conserva su control visible y su menú accesible; el gesto no es la única vía. `Enter`/`Space` abren la fila; `Shift+F10` o tecla de menú abren el menú del renglón enfocado; `Escape` cierra menú/bandeja o cancela gesto activo y devuelve foco al disparador; flechas y Tab recorren los elementos del menú; el foco visible usa el token de foco. Al ejecutar una acción que abre hoja, el foco va a la hoja y vuelve al control de origen al cerrarla; si la acción elimina o cambia la fila, el foco pasa al control equivalente vecino o al título de la sección y un anuncio vivo explica el resultado. Si la acción queda deshabilitada o pendiente, el control explica la causa y no se pierde el foco. Se respetan márgenes 20, objetivos 48, 200 % sin cortes, Día/Noche y lectura accesible; iconos decorativos ocultos y funcionales con nombre.

### 6. J1, J2 y J3 montados en Edge + Worker local + D1 real

Las tres suites de recorrido usan un patrón común, inspirado en los laboratorios locales del proyecto pero versionado de forma saneada y sin copiar scripts scratch, rutas privadas ni claves:

- **Montaje real:** se sirve la app web real (sin fixture que sustituya dominio, UI o transporte) y se ejecuta en Edge con Playwright. Se permite un bootstrap sintético mínimo de identidad/dispositivo (JWKS local sintético, allowlist ficticia, token firmado localmente, enlace `/api/v1/link` y credencial de dispositivo) y un catálogo mínimo de bootstrap cargado por la vía real del Worker si hace falta para abrir la UI; ese bootstrap se registra aparte y no cuenta como resultado transitado.
- **Worker y D1 reales:** el Worker real se empaqueta/bundlea en local (Miniflare/Wrangler con D1 real y migraciones aplicadas; sin red externa, salvo el JWKS sintético interceptado) y cada suite usa su propio D1 aislado, origen local y almacenamiento de navegador limpio. Las peticiones `/api/v1/*` de la app se enrutan al Worker local con `HttpTransport`/push/pull reales; no se inyectan registros de pedido, cotización, pago, archivo ni Papelera en D1 o IDB para simular el resultado.
- **Entrada por UI montada:** todo lo que el recorrido afirma haber creado, movido, cobrado, archivado, deshecho o entregado entra por la UI montada (formularios, hojas, gestos, menús y controles visibles), pasa por el motor real y el Worker real, y se verifica en D1 (registros, revisión, historial, pagos, marcas, sin restos de bootstrap mezclados) y en IDB/almacén local de la app (registros confirmados, cola/outbox sin pendientes falsos, lectura tras recarga). Las operaciones presembradas de bootstrap no se mezclan con los resultados transitados: los asserts identifican los IDs creados por el recorrido y comprueban que el bootstrap no aporta pedidos/cotizaciones/pagos ya resueltos.
- **Red, concurrencia y privacidad:** se inyectan fallos de red, timeouts, ACK perdidos, reintentos, respuestas 503/conflictos, dos contextos de sesión/dispositivo y enlaces públicos abiertos en contexto anónimo; se comprueban estados de carga/error/vacío/sin permiso, que no hay doble escritura, que el estado confirmado se conserva y que ningún dato privado (foto de referencia, costos, teléfonos, dinero, tokens) aparece en el enlace público o en capturas versionadas.
- **Límites y dispositivos:** móvil 360/390 con táctil y movimiento reducido, escritorio 1280 con mouse/teclado, Día/Noche, texto al 200 %, foco y lector. Datos, fotos y medios son ficticios/sintéticos; el spec no usa red externa ni secretos reales.

**J1 — La florista que cotiza y produce (P1), según `03-journeys`.** Desde UI limpia: recibir una solicitud ficticia con referencia de Instagram (imagen/descripción ficticia guardada en la cotización) y reconocer si parte de un modelo propio o desde cero; ensayar las tres entradas de cotización (F-01 desde un ramo, F-04 por presupuesto y F-03 ramo especial) con receta, referencias y precio final; verificar que la salida compartida con la clienta no lleva costos internos ni referencias privadas; confirmar la respuesta/aceptación y apartar (F-06) con anticipo **verificado** (pago con forma, fecha efectiva, quién lo capturó y saldo correcto), sin forzar cobro donde la comanda/canon no lo pide; organizar materiales/producción en Agenda y flujos de existencias/compras existentes; comprobar gestos/visibles en Agenda y Cotizaciones (bandeja revela sin ejecutar, menú por pulsación/clic derecho/Mayús+F10, deslizar derecho avanza con Deshacer usando escritores autorizados); entregar o esperar recolección con saldo avisado; cerrar y verificar historial en la ficha de la clienta y reporte de temporada; recargar y verificar D1/IDB, folio, historial y pagos. Las acciones auxiliares (cancelar, reactivar, archivar/desarchivar, corrección de etapa, descartar, enlaces públicos de otro pedido) van en pruebas separadas, no dentro del camino principal de J1.

**J2 — La compradora con diseño de referencia (C1/C2), según `03-journeys`.** Desde UI limpia: cotización con foto de referencia privada (si la vía integrada no la expone, la suite falla con causa visible y no simula la foto), receta y precio; compartir por el flujo externo/portapapeles existente y comprobar transición `Por responder` y `Deshacer`/`No la mandé`; aceptación y apartado para fecha; registrar el **anticipo por transferencia** con fecha efectiva y **recibo/comprobante con folio** (método transferencia, pago capturado, saldo); activar seguimiento y abrir el enlace público `#acceso=` en contexto Edge anónimo separado verificando que **no expone secretos, costos, dinero, teléfonos ni foto privada**; avanzar estados con gesto/menú y refrescar el contexto público; esperar y recoger: liquidar saldo y verificar **recolección por otra persona con nombre y folio** (sin fotos ni firmas); confirmar lectura tras recargar en D1/IDB. Acciones auxiliares (apagar/vencer enlace, reintentos, conflicto, cancelar) van en pruebas separadas.

**J3 — El remitente a distancia y su destinatario (C4), según `03-journeys`.** Desde UI limpia: capturar un pedido con **origen plataforma explícito** (sin cotización) con receta, bloque, importe acordado, comprador y referencia; completar **domicilio con referencias, zona, turno y dedicatoria/mensaje de tarjeta** por los campos estructurados existentes; registrar transferencia/anticipo y verificar que **el saldo se liquida antes de que salga el envío** cuando la regla lo exige, con comprobante/folio; activar seguimiento y abrir el enlace público en contexto anónimo; avanzar por gesto/menú hasta armando/listo/en camino; registrar la **recepción con nombre y parentesco de quien recibe, fecha y hora** (sin fotos ni firmas) y cobrar solo si la comanda vigente lo pide; confirmar **constancia pública de entregado** sin datos privados y verificar anonimización/privacidad según la política existente; comprobar D1/IDB, folio, historial, pagos y enlace. Acciones auxiliares (cancelar/reactivar, apagar/vencer enlace, conflicto/sesión cruzada, otra fecha) van en pruebas separadas.

Las acciones auxiliares de los tres recorridos se prueban en suites separadas para que el camino fuente de `03-journeys` no se contamine con estados extra ni operaciones presembradas.

### 7. Suites tempranas en paralelo y cierre

Las suites tempranas son señales, no sustituto de J1–J3 ni PASS de producto:

- **E0 · Motor aislado (ahora):** pruebas puras/DOM del motor con eventos de puntero reales simulados en navegador o DOM: umbrales exactos, velocidad, scroll/sistema, `pointercancel`/pérdida de captura/blur/Escape, supresión 450 ms, mantener 500 ms, menú/foco/teclado, `reduceMotion` y doble activación. No requiere #648/#651/#656 ni datos de producto.
- **E1 · Contrato de acciones (ahora, sobre adaptadores):** matriz de superficies/acciones listadas contra controles visibles existentes y llamadas a escritores autorizados (sin escribir dominio real); detecta acciones inventadas, etiquetas divergentes, botones ausentes o gestos sin equivalente.
- **E2 · Puertos (cuando haya ramas integradas o candidato combinado):** compatibilidad de nombres/contratos de #648 (`actions117`, `editDelivery`, `orderMarks118`, archivo/cancelación), #651 (`PREFERENCE_KEY`/`prefs117`, `workshopStyle118`, `reduceMotion`) y #656 (pared, contrato de gestos compartido, sin segundo motor); si el contrato cambia o falta, los adaptadores dependientes quedan pendientes con causa visible.
- **E3 · J1/J2/J3 montados (en paralelo, un Worker/D1/origen por suite):** cada recorrido corre como proceso/suite independiente con su propio D1 local aislado para poder ejecutarse en paralelo. Puede ejecutarse como candidato en cuanto exista una rama combinada de ports, pero solo se declara PASS de cierre cuando #648, #651 y #656 estén integrados en la base y la suite pase sobre esa base integrada.
- **E4 · Red/concurrencia/privacidad (en paralelo):** fallos de push/pull, ACK perdido, reintento, offline, dos contextos, permiso/sesión/taller cambiado, enlace público vencido/apagado, 200 %, Día/Noche, teclado, lector y movimiento reducido; comparte el patrón montado de E3 con D1 y contexto propios.

**Condición de cierre:** #657 no se archiva ni declara J1–J3 PASS mientras no estén integrados todos los ports: #643, #645, #647 y #649 cerrados; #648, #651, #653, #654, #655 y #656 integrados. Las suites E0/E1/E2 pueden avanzar antes, pero no sustituyen la cadena montada ni justifican stubs de dominio. Si un port se retrasa, sus adaptadores quedan en espera con causa y las acciones visibles existentes siguen funcionando sin gestos.

### 8. Alternativas comparadas

| Alternativa | Coste, mantenimiento y riesgo | Veredicto |
|---|---|---|
| Motor único + adaptadores de fila (elegida) | Un contrato, umbrales y accesibilidad una vez; #656 reutiliza y no duplica; coste de coordinar contratos abiertos, mitigado con E2 y cierre condicionado. | **Elegida.** |
| Gestos locales por pantalla | Duplica umbrales, cancelación, foco y menús; riesgo de divergencia con #656 y de doble activación. | **Descartada.** |
| Copiar literalmente el script privado del prototipo o envolver funciones globales | Depende de DOM/IDs de prototipo, duplica estilos sueltos y puede romper React/200 %/teclado; difícil de mantener. | **Descartada.** |
| Escribir directamente en estado local/registros al soltar | Da escrituras falsas, salta guardas/revisión/ACK, puede perder dinero o auditoría. | **Descartada.** |
| Recorridos con fixtures declarativos o estado inyectado | Rápido pero da falsos positivos; no prueba UI, Worker, D1, IDB, red ni enlaces externos. | **Descartada** para cierre; solo se admite bootstrap de identidad/catálogo separado de los resultados. |
| Pared F7 dentro de #657 o segundo motor en #656 | Rompe propiedad de #656 y duplica contrato. | **Descartada.** Se coordina contrato y #656 consume. |

## Flujos, lugares y toques (a medir en apply)

| Flujo | Tira (pantalla › acción › lugar › resultado) | Toques / gesto |
|---|---|---|
| F-05 / F-06 · Cotizaciones | Cotizaciones › deslizar fila o menú (dato) › Compartir/Archivar/Eliminar según acción existente › Deshacer en aviso | 1 gesto o 2 acciones por menú; mismo resultado que botón/menú visible; medir en Edge. |
| F-08 / F-09 · Agenda y pedido | Agenda › deslizar derecha (dato) › siguiente paso real o hoja de cobro/receptor › Deshacer si se guardó | 1 gesto o 2 acciones por menú; medir con saldo, domicilio y entrega. |
| F-08 / F-09b / F-27 · Archivo/cancelación | Agenda › bandeja/menú (dato) › Archivar/Cancelar/Entrega por hoja existente › Deshacer | 1 gesto para revelar + 1 toque; cancelar y archivar conservan su confirmación/Deshacer; medir. |
| F-11 · Catálogo | Catálogo › mantener/clic derecho/Mayús+F10 (dato) › Cotizar o Favoritos | 1 gesto + 1 toque; equivalente visible ya existe; medir. |
| J1–J3 · Recorridos montados | Strips de J1/J2/J3 en la sección 6; medir toques y tiempos de cada recorrido en Edge montado | Medición final en apply; sin cifras inventadas en la propuesta. |

**Regla 9 y reversión:** toda acción destructiva o de dinero conserva Deshacer (o confirmación para lo irreversible por naturaleza); avanzar/archivar/cancelar/eliminar ofrecen vuelta atrás por el escritor autorizado y conservan historial; cobrar/entregar abren su hoja y nunca se ejecutan solos; cerrar hojas devuelve foco al control de origen; todo gesto tiene botón/menú/teclado equivalentes.

## Riesgos y compensaciones

- **Contratos abiertos #648/#651/#653–#656:** congelar antes de codificar adaptadores; E2 detecta desvíos; no duplicar dominio/preferencias/motor; cierre condicionado a integración de todos los ports.
- **Doble activación o escritura por gesto involuntario:** umbrales exactos, scroll/sistema primero, cancelación total sin escritura, supresión de clic, doble toque protegido, `opId`/revisión/ACK, pruebas E0/E3/E4.
- **Pérdida de foco o de datos al desaparecer/archivar una fila:** foco alternativo vecino/título con anuncio, Deshacer accesible, conservación de registros, recarga y lectura D1/IDB.
- **Daño a dinero/folios/auditoría:** solo escritores existentes, centinelas de pagos, ninguna acción de gesto borra o edita movimientos; cancelar con reembolso usa reversa atómica existente y con crédito no toca pagos.
- **Privacidad y enlace público:** datos/fotos ficticios; enlace público solo con folio+código en fragmento, sin dinero, costos ni datos personales; apagar/vencer invalida; nunca se versionan capturas o fuentes privadas.
- **Falsos positivos de QA:** cadena montada app real + Worker local + D1 real + IDB + recarga + lectura D1; bootstrap separado; E3/E4 no usan fixtures declarativos en el resultado.

## Migración y rollback

No hay migración de datos, DDL, reescritura ni almacén nuevo. Los gestos son atajos: revertir el motor, adaptadores y documentación de #657 devuelve la UI a sus botones/menús visibles sin perder pedidos, pagos, folios, historial, cotizaciones, marcas ni preferencias. Si #656 consume el contrato, apagar sus gestos locales y conservar su menú visible; si se revierte #648/#651/#653–#656, retirar el adaptador dependiente sin tocar datos. Las suites de J1–J3 crean y limpian sus propios D1/temporales aislados; no hay limpieza sobre datos reales.
