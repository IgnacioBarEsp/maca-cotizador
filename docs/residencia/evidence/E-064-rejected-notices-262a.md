# E-064 — Lo que la cuenta rechazó llega a la florista, con qué fue y cómo corregirlo (#262, parte A)

Fecha: 11 de diciembre de 2026. Issue: [#262](https://github.com/IgnacioBarEsp/maca-cotizador/issues/262). Rama: `nube/262a-avisos`, hoy `sdd/issue-262-notices`, sobre `bc81ab9` (main con P-06), con `nube/253-pruebas-revision` fusionada. El cambio de cuenta y P-13 van aparte, en `nube/262b-cambio-cuenta` (E-070).

## Resultado

| Caso | Antes | Ahora |
|---|---|---|
| M1: aviso de un cambio de pedido rechazado | «Pedido.» | «Pedido D1-0007 …» |
| M2: pago rechazado por inválido | Quedaba enterrado | Espera en «Pagos por revisar» |
| M3: registros perdidos al restaurar el servidor | Nadie los leía | «Se perdió al restaurar tu cuenta» los lista con lo necesario para recapturarlos y «Borrar …» con su nombre, «Solo está en este teléfono.» y «Deshacer» (P-18) |
| Aviso de un pago rechazado | «Pago. Este pago no se sumó…» | «Pago de $350.00, del 8 de diciembre, en efectivo. …» y la revisión muestra fecha y forma de pago |
| Pago rechazado por fecha futura | Al anotarlo volvía a fallar con la misma fecha | La revisión pide el día en que se recibió y anota con ese |
| Dos teléfonos con el mismo rechazo | Nada avisaba | Antes de volver a capturar: «Ya hay un pago igual en …» o «Ya hay un pedido igual en tu cuenta: …». Solo avisa |
| n1: «No la mandé» y «Ya la mandé» | La aceptación caía en conflicto | Vale solo si receta, precios, clienta y textos son los de la versión aceptada |
| n1: misma fecha de envío y otro precio o receta | (revisión de Codex) Se aceptaba | Conflicto: el pedido y su pago quedan por revisar |
| n2: el teléfono que tocó «No la mandé» | No se enteraba | «Tu socia ya tenía la respuesta de la clienta: «…» quedó aceptada.» |
| q1: sin catálogo cargado | «Quedó lista para enviar.» | Dice que los precios no se revisaron; se puede enviar igual |
| Anulación rechazada | «Pago de $350.00 … Este pago no se sumó.» y, en «Pagos por revisar», «No se sumó al pedido…» | «Anulación de $350.00 … No se aplicó: el pago original sigue contando.» y «Esta anulación no se aplicó…» |
| «Deshacer» del aviso de un pedido | «Quitaste el aviso de Pedido.» | «Quitaste el aviso de pedido D1-0007.», también en un conflicto |
| Lo perdido al restaurar, detalle (re-revisión N1) | Sin tarjeta, teléfono de quien recibe ni referencias; ramo, insumo y ajuste sin nada; cotización sin receta | Lo principal que solo existe en esa copia (la re-revisión 2 mostró que no era todo; ver m2): tarjeta, teléfono, referencias, turno, receta, nota y envío del pedido; receta de ramo y cotización; precio y unidades del insumo; lo que cambió del ajuste |
| Lo perdido que la cuenta tiene en otra versión (N2) | «Borrar pedido D1-0007 · Solo está en este teléfono.» con D1-0007 en Pedidos | «Tu cuenta tiene otra versión, en Pedidos: compárala y corrige lo que falte.» y «Quitar la copia de pedido D1-0007», con «Deshacer» |
| Anulación rechazada sin el pago original o sin el pedido (N3) | «No se aplicó: el pago original sigue contando.» | «… tu cuenta no tiene el pago que anulaba.» o «… tu cuenta no tiene ese pedido.»; sin afirmar nada si el rechazo no lo dice |
| Ajuste perdido que solo cambió el anticipo o una promoción (re-revisión 2, m1) | «Tu cuenta tiene otra versión, en Precios y descuentos…», aunque el anticipo está en Reglas de tus cotizaciones; una promoción sola quedaba sin detalle y pedía corregir | La fila se llama y manda a donde se escribe lo distinto (Precios y descuentos, Reglas de tus cotizaciones o Ajustes); «(promoción)» en su precio; sin detalle, «no hay nada que corregir» |
| Lo que «Borrar …» se llevaba sin mostrarlo (m2) | Sin la nota del pago, las opciones de la receta del ramo, el texto para la clienta, el estado y el tamaño de la cotización, la zona, quién recoge ni el canal de la ficha | Se muestran; una recolección dice «Recoge …», no «recibe». Lo que esta versión no deja escribir y lo que la app llena sola no se muestra, y los documentos ya no dicen «todo» |
| Antes del primer pull completo tras restaurar (m3) | Un pedido que la cuenta sí tiene decía «Solo está en este teléfono.» con «Borrar pedido D1-0007» | «Falta revisar si tu cuenta lo tiene: conéctate y toca «Guardar todo ahora».», sin acción, hasta que un pull llegue a su última página |
| Sinónimos de un insumo perdido (re-revisión 3, m-D) | «Borrar insumo …» se los llevaba sin mostrarlos, y los documentos decían que no se escriben | «También le dicen: …» en el detalle, con las mismas comas que ese campo |
| Fila sin leer la cuenta, sin cuenta o con la contraseña vencida (re-revisión 3, nit) | «… toca «Guardar todo ahora».», una fila que en ese estado no existe | «… escribe tu correo y contraseña y toca «Entrar con mi cuenta».» |

## Cómo se comprobó

- n1: la aceptación repite `ACCEPTED_VERSION` (lo congelado al enviar más la clienta). Pruebas del Worker con dos teléfonos: misma fecha y otro precio, misma fecha y otro título, y app anterior que no repite la versión; las tres quedan en conflicto. «No la mandé» y «Ya la mandé» sin cambios sigue valiendo.
- M3: un `SyncEngine` real cambia de época con `MemoryRecordStore`; la prueba lee la sección que dibuja la pantalla (`recoveredSection`); que la pantalla y la sesión la usen lo comprueba buscando texto en `DeviceScreen.tsx` y `useSession.ts`. Quitar la fila deja las demás.
- Pago con fecha futura: `reconcilePayment` con la misma fecha falla; con el día corregido queda anotado con ese día.
- Pago o pedido igual: mismo importe, día y forma de pago; o misma descripción, día de entrega y total.

## Comprobaciones

- app: `tsc` sin errores; `npm test` 63 archivos y 714 pruebas, más 9 de `node --test`.
- shared: `tsc` sin errores; 12 archivos y 116 pruebas.
- server: `tsc` sin errores; `npm test` 18 archivos y 169 pruebas, más 7 de `node --test`.
- `quote_not_accepted` y `engine.ts` sin tocar.
- Tras fusionar `main` (`465f043`) el 11 de diciembre: app 64 archivos y 736 pruebas, shared 116, server 169, los mismos `node --test`, `export:web:local`, y los gates de project-os (sync, opsx, doctor, deuda) y `openspec:validate` en verde.

## Tras fusionar P-07 (`5332fde`, #277)

- Los avisos de «Tu cuenta» siguen el diseño de P-07: se agrupan por ficha y se quitan con «Deshacer» hasta salir de la pantalla. #262 conserva dentro de ese diseño el folio del pedido (M1) y el importe, la fecha y la forma del pago rechazado (M2).
- M3 pasa al mismo diseño: «Ya lo volví a capturar» deja la línea «Quitaste el aviso de pedido D1-0007.» con «Deshacer», y la fila se borra al salir de «Tu cuenta», sin tapar el mensaje de la pantalla siguiente. (Superado: el arreglo de la revisión nube cambió esa acción por «Borrar …», y el de la re-revisión suma «Quitar la copia de …»; ver más abajo.)
- El aviso de n2 solo se busca tras una sincronización que trajo algo; el sondeo quieto de #233 no lee nada más.
- app 67 archivos y 814 pruebas, más 15 de `node --test`; shared 125; server 169, más 7; `tsc` en los tres; `export:web:local`; gates de project-os y `openspec:validate` en verde.

## Revisión visual

| Comprobación | Veredicto y evidencia |
|---|---|
| Revisión visual | SKIP en Edge: en la nube no hay navegador. Se leyó el código contra 08; las capturas a 360 × 800 y a 320 × 640 con el texto al 200 % se harán en la PC. |
| Elegido por delegación | P-18 B (agente en la nube): los datos para recapturar bajo cada fila y «Borrar …» con su «Deshacer», como P-07. Fila y variantes en la [galería](../ux/11-galeria.md#pantallas). Las demás piezas visibles de #262 son datos dentro de P-01 F′ y P-06, anotados como `[Local]` en la galería. |
| Huecos y distancia | PASS en el código: el detalle va entre el nombre de la fila y su acción, sin hueco; «Borrar …» queda bajo lo que borra. |
| Alcance de los patrones | PASS en el código: `ActionRow` en rojo, el texto pequeño de dato y «Deshacer» en su lugar, como los avisos de P-07. Sin globo ni hoja. |
| Símbolos | PASS: ningún símbolo nuevo. El rojo solo marca la acción que borra, como en P-07. |
| Familia | PASS en el código: mismas piezas y mismas frases que «Borrar …» de los avisos de P-07 («Solo está en este teléfono.», «… se borra al salir de aquí.»). El nombre cambia de forma: P-07 dice «Borrar Ramo Luna» y P-18, «Borrar ramo «Ramo Luna»». |
| Texto al 200 % y 320 px | SKIP: el detalle es texto en columna, sin anchos fijos; sin comprobar en un navegador. |
| Lector de pantalla | SKIP: sin dispositivo. La línea «Deshacer» anuncia «conservar pedido D1-0007». |

## Arreglo de la revisión nube 262a (11 de diciembre de 2026)

La revisión adversarial independiente (`revision-nube-262a.md`) dejó 0 Blocker, 2 Major, 4 Minor y 3 Question. Este arreglo cubre:

- **M1.** «Se perdió al restaurar tu cuenta» muestra con qué recapturar cada registro (`RecoveredEntry.detail`, que es opcional para no cambiar la firma que usa 262b). La acción ya no es «Ya lo volví a capturar»: dice «Borrar pedido D1-0007», en rojo, con «Solo está en este teléfono.», y su «Deshacer» dice «Pedido D1-0007 se borra al salir de aquí.». `Borrar` ya está en `GUARDED_VERBS`. El contrato de flujos ahora lee también `src/sync`, y la acción está declarada en `registry.ts` con `deshacer`. F-16 suma el paso.
- **M2.** P-18 está en la galería y F-16 en `10-flujos.md`. Esta evidencia lleva la «Revisión visual» y cubre los últimos commits:
  - `5960639` le da a la pantalla de prueba la lista de lo perdido.
  - `f8a2e31` hace que `test-payment-recovery.mjs` espere «30 de noviembre · Efectivo». No consta su corrida en Edge.
  - `ffaf4aa` no repite «Revísalo en Pedidos».
- **m2.** El «Deshacer» del aviso o del conflicto de un pedido nombra el folio, en minúscula a media frase.
- **m3.** Una anulación rechazada se llama «Anulación de $350.00» en el aviso, en «Pagos por revisar» (`paymentReviewLine`) y en lo perdido al restaurar, con el importe sin signo.

Cada arreglo tiene su prueba en la suite de la app. Las 9 pruebas fallaron contra `ffaf4aa` antes del arreglo y pasan después:

- `sync-perdidas.test.ts` (M3, ampliada).
- `recovered.test.ts`, que es nuevo y tiene 3 pruebas.
- 3 en `deviceNotices.test.ts`.
- 2 en `payments.test.ts`.

La prueba del contrato de flujos marcó «Acción sin declarar: «Borrar …» en src/sync/recovered.ts» hasta declararla.

Quedan pendientes:

- m1 (n2 atribuye a la socia una aceptación local) y m4 (la fecha futura con el reloj adelantado).
- Q1 a Q3: Q1 es una decisión de Ignacio (lo perdido de una cuenta se muestra en otra) y la resuelve 262b.
- El encabezado y la introducción de la sección (regla 8), que siguen como estaban.

Comprobaciones tras el arreglo:

- app: `tsc` sin errores; vitest 69 archivos y 835 pruebas (antes 68 y 827), más 15 de `node --test`.
- shared y server sin tocar.
- `openspec:validate` en verde.

## Arreglo de la re-revisión nube 262a (11 de diciembre de 2026)

La re-revisión (`rerevision-nube-262a.md`, sobre `5ed8a2d`) dejó nuevos 0 Blocker, 1 Major, 2 Minor y 1 Question. Este arreglo cubre N1, N2 y N3. Q-N4 la resuelve 262b; `useSession.ts` y `link()` no se tocaron.

- **N1 (Major).** `sync/recovered.ts` muestra todo lo que solo existe en la copia:
  - Pedido: estado, turno si no hay hora, referencias, «Tel. de quien recibe», mensaje de la tarjeta, receta, nota y el envío dentro del total.
  - Cotización: ramo de origen, receta y motivo del precio.
  - Ramo: receta con el nombre de cada insumo (de lo perdido o del teléfono; si no está, «un insumo que ya no está»), descripción, técnica, envoltura y tamaños.
  - Insumo: tipo, precio por paquete con sus unidades, temporada, «Se cobra a su precio» y nota.
  - Ajuste: precios, anticipo y vigencia de las cotizaciones, solo lo que difiere de la versión de la cuenta. El resto del registro (turnos, zonas, retención) no se escribe en la app.
  - Ficha: también su nota.
- **N2 (Minor).** `readRecovered` marca `inAccount` cuando el teléfono tiene el registro vivo tras la restauración. Esa fila dice «Tu cuenta tiene otra versión, en Pedidos: compárala y corrige lo que falte.» y su acción es «Quitar la copia de pedido D1-0007», declarada en `registry.ts` con `deshacer`. La introducción pide también corregir lo distinto cuando hay filas así.
- **N3 (Minor).** `reversalOutcome(reason)` en `order/payments.ts`. Solo `reversal_mismatch` dice que «el pago original sigue contando». `unknown_payment`, `gone` y `unknown_order` dicen qué falta en la cuenta, y otro motivo no afirma nada. Lo usan el aviso de Tu cuenta y `paymentReviewLine`, que ahora recibe `reason`.
- **Nit.** En `DeviceScreen.tsx`, la clave de cada línea del detalle ya no se rompe con dos líneas iguales.
- **Documentos.** P-18 ronda 2 en la galería, F-16 en `10-flujos.md` y `registry.ts`, y los conteos de acciones del registro (41: 18, 10, 8 y 5; el texto decía 38, que ya no era cierto antes de este arreglo).

**Pruebas que fallan antes y pasan después.** En un worktree temporal en `5ed8a2d`, con las 4 suites nuevas o cambiadas y el código sin arreglar: 10 fallaron y 33 pasaron. Las 10 que fallaron:

- `recovered.test.ts`: 6 de N1 y 1 de N2.
- `deviceNotices.test.ts`: 1 de N3.
- `payments.test.ts`: 1 de N3.
- `sync-perdidas.test.ts`: M3, ampliada con estado, receta y envío.

Con el `recovered.ts` arreglado y el `registry.ts` anterior, `flowContract.test.ts` falla con «Acción sin declarar: «Quitar la copia de …»». Las 4 pruebas de reproducción del revisor (`rerevision262a.test.ts`), copiadas aparte y borradas después, pasan 4 de 4 con el arreglo.

**Comprobaciones tras el arreglo:**

- app: `tsc` sin errores; vitest 69 archivos y 845 pruebas (antes 835), más 15 de `node --test`.
- `openspec:validate`: 20 pasaron, 0 fallaron.
- shared y server sin tocar.

**Revisión visual de esta ronda:**

| Comprobación | Veredicto y evidencia |
|---|---|
| Revisión visual | SKIP en Edge: aquí no hay navegador. Se leyó el código contra 08. |
| Huecos y distancia | PASS en el código: el detalle sigue entre el nombre y la acción; la línea nueva de la fila (otra versión) usa el mismo texto pequeño de dato. |
| Símbolos | PASS: ninguno nuevo; «Quitar la copia de …» va en el mismo rojo, porque también borra lo único que tiene ese cambio. |
| Texto al 200 % y 320 px | SKIP: una receta larga hace una línea larga, que se parte en varias. En Edge se debe ver si conviene el globo «Ver todo» (variante A de la ronda 2). |
| Lector de pantalla | SKIP: sin dispositivo. El «Deshacer» de la fila nueva anuncia «conservar la copia de pedido D1-0007». |

## Arreglo de la re-revisión 2 nube 262a (11 de diciembre de 2026)

La re-revisión 2 (`rerevision2-nube-262a.md`, sobre `afc2c00`) aprobó con nuevos 0 Blocker, 0 Major, 3 Minor y 2 Question. Este arreglo cubre los tres Minor. `useSession.ts` no se tocó: lo corrige 262b.

- **m1.** `sync/recovered.ts`: la fila de un ajuste se llama como el lugar donde se escribe lo distinto y su dato manda ahí. Los precios van a «Precios y descuentos»; el anticipo y la vigencia, a «Reglas de tus cotizaciones»; los dos a la vez, a «Ajustes». Un precio que es promoción dice «(promoción)». Si nada de lo distinto se escribe en la app, la fila no tiene detalle, dice que no hay nada que corregir y la introducción no pide corregir.
- **m2.** Se suman la nota del pago, las opciones de cada línea de la receta de un ramo, el estado, el tamaño y el «Texto para la clienta» de una cotización, la zona del envío, «Recoge otra persona: …» o «Recoge …» en una recolección (antes decía «recibe», el nit de la re-revisión) y el canal de la ficha. No se muestran los minutos de preparación ni el medio de entrega, que esta versión no deja escribir, ni lo que la app llena sola. (Corregido en la ronda siguiente: esta línea decía también «los sinónimos», pero sí se escriben, en «También le dicen»; ver m-D abajo. En la rama de #49 decía además «el presupuesto»: esa rama trae «Por presupuesto» de #48, el presupuesto sí se escribe y la cotización perdida lo muestra junto al precio (re-revisión 4 nube, m-1; frase corregida en la re-revisión del arreglo, nit 2).) Por eso el comentario de `RecoveredEntry.detail`, F-16, la galería, esta evidencia y su índice ya no dicen «todo».
- **m3.** `shared/src/protocol/engine.ts`: `changeEpoch` anota `META.restorePull = '1'` y el pull lo quita al llegar a una página con `hasMore: false`. Mientras esté, `readRecovered` marca `unchecked` en lo que el teléfono no tiene y la fila dice «Falta revisar si tu cuenta lo tiene: conéctate y toca «Guardar todo ahora».», sin acción (`action: null`; `DeviceScreen.tsx` no dibuja la fila de acción). La introducción dice «antes de volver a capturarlo, conéctate para revisar qué tiene tu cuenta». `recoveredMeta`, que lleva la lista a través de un borrado del teléfono (P-13), lleva también la marca, porque el teléfono borrado todavía no leyó nada de la cuenta.
- **Documentos.** P-18 ronda 3 en la galería (variante A de la fila sin leer la cuenta, por delegación), F-16 en `10-flujos.md` y su paso en `registry.ts`. Ninguna acción nueva: el contrato de flujos no cambia.

**Pruebas que fallan antes y pasan después.** Las pruebas nuevas se corrieron contra el código de `afc2c00` (solo con los archivos de prueba cambiados) antes de tocar el código:

- app, `src/sync/recovered.test.ts`: 16 fallaron y 12 pasaron. Fallaron las 6 del revisor (2 de m1, 3 de m2 y 1 de m3) y 10 más: 3 de m1 (nombre y lugar por lo que cambió, la promoción nombrada y el ajuste sin nada que corregir), 4 de m2 (opciones con nota, estado y tamaño de la cotización, zona y quién recoge, canal de la ficha) y 3 de m3 (la fila sin acción y la introducción, el pull cortado a la mitad y la marca en `recoveredMeta`). Pasó antes, como debe, el control «tras leer la cuenta completa vuelve “Solo está en este teléfono.” y lo que la cuenta tiene dice “otra versión”».
- shared, `test/engine.test.ts`: 1 falló y 17 pasaron. Falló «el cambio de copia deja anotado que falta leer la cuenta completa». «Un pull que llega a la última página lo quita» pasaba antes sin probar nada, porque la llave no existía.

Las 6 pruebas de reproducción del revisor (`rerevision2-262a.test.ts`), copiadas aparte y borradas después, pasan 6 de 6 con el arreglo.

**Comprobaciones tras el arreglo (`--maxWorkers=2`):**

- app: `tsc` sin errores; vitest 69 archivos y 862 pruebas (antes 845), más 15 de `node --test`.
- shared: `tsc` sin errores; vitest 12 archivos y 127 pruebas (antes 125).
- server, porque usa el motor de shared: `tsc` sin errores; vitest 18 archivos y 169 pruebas, más 7 de `node --test`.
- `openspec:validate`: ver el informe de entrega (`arreglo-nube-262a-3.md`).

**Revisión visual de esta ronda:**

| Comprobación | Veredicto y evidencia |
|---|---|
| Revisión visual | SKIP en Edge: aquí no hay navegador. Se leyó el código contra 08. |
| Elegido por delegación | P-18 B ronda 3; para la fila sin leer la cuenta, la variante A (sin acción). Ver la galería. |
| Huecos y distancia | PASS en el código: sin acción, la fila termina en su dato; no queda una fila de acción vacía. |
| Textos que mienten | PASS en el código: ni «Solo está en este teléfono.» ni «Borrar …» antes de leer la cuenta; el ajuste manda a su pantalla; sin detalle no pide corregir. |
| Texto al 200 % y 320 px | SKIP: sin comprobar en un navegador. El recorrido en Edge queda pendiente. |
| Lector de pantalla | SKIP: sin dispositivo. |

**Sigue abierto.** Q-A (lo perdido visible con otra cuenta) lo resuelve 262b. Q-B (turnos y zonas de #95 en la fila del ajuste) toca a quien fusione #95 o 262a después de la otra: `settingLines` lo dice en su comentario. `pricingMode` no se muestra, porque la app lee los precios siempre como independientes (`readCatalog`).

## Arreglo de la re-revisión 3 nube 262a (11 de diciembre de 2026)

La re-revisión 3 (`rerevision3-nube.md`, sobre `d65a97a5`) aprobó con nuevos 0 Blocker, 0 Major y 4 Minor, más 5 nits. A 262a le tocan m-D y el nit de «Guardar todo ahora». m-A es de 262b (`accountLink.ts`), y m-B y m-C son de #95: no se tocaron aquí, ni `settingLines` ni `settingPlace`.

- **m-D.** `sync/recovered.ts`, rama `material`: el detalle suma «También le dicen: …» con los sinónimos, que `InsumoScreen` escribe en «Más» → «También le dicen» y `catalog/repository.ts` guarda como lista JSON. Sin sinónimos, o con una lista que no es lista, no hay línea. El comentario de `RecoveredEntry.detail`, la ronda 3 de la galería y la línea de m2 de esta evidencia ya no dicen que no se escriben; F-16 en `10-flujos.md` los nombra.
- **Nit de «Guardar todo ahora».** `recoveredSection(entries, { signIn })`: con `signIn`, la fila que todavía no leyó la cuenta dice «Falta revisar si tu cuenta lo tiene: escribe tu correo y contraseña y toca «Entrar con mi cuenta».». `DeviceScreen.tsx` pasa `signIn: needsLink`, la misma condición que dibuja el formulario en vez de «Guardar todo ahora». Sin `signIn`, el texto no cambia.
- **Documentos.** P-18 ronda 4 en la galería (variante A del dato, por delegación) y F-16 en `10-flujos.md`. `registry.ts` no cambia: ninguna acción nueva ni distinta, y el contrato de flujos sigue en verde.
- **Sin `tasks.md` ni `readiness.json`:** esta rama no tiene un cambio de OpenSpec abierto para #262 (`openspec/changes/` solo tiene `archive/` y uno ajeno). La evidencia de esta ronda vive aquí.

**Pruebas que fallan antes y pasan después.** Las 5 pruebas nuevas, en `src/sync/recovered.test.ts › re-revisión 3 nube 262a`, se corrieron contra el código de `d65a97a5` (solo con el archivo de prueba cambiado) antes de tocar el código: 4 fallaron y 29 pasaron en el archivo. Fallaron «un insumo perdido muestra los nombres que escribió en «También le dicen»», «el comentario del detalle ya no dice que los sinónimos no se escriben», «si hay que entrar con la cuenta, la fila … nombra «Entrar con mi cuenta»» y ««Tu cuenta» le dice a la sección cuándo dibuja el formulario». Pasó antes, como debe, el control «sin sinónimos, o con una lista que no es lista, no agrega la línea». La prueba del revisor (`app-zz-rr3-262a-sinonimos.test.ts`), copiada aparte y borrada después, falló antes (`expected 'Flor · $300.00 · 25 tallos' to contain 'SINONIMO_FICTICIO_UNO'`) y pasa después, 1 de 1. `sync-perdidas.test.ts` cambia su búsqueda de texto en `DeviceScreen.tsx` a `recoveredSection(api.recovered, { signIn: needsLink })`.

**Comprobaciones tras el arreglo (`--maxWorkers=2`):**

- app: `tsc` sin errores; vitest 69 archivos y 867 pruebas (antes 862), más 15 de `node --test`. Única línea de aviso: `ExperimentalWarning: SQLite is an experimental feature`, de Node, la misma de siempre; ninguna prueba falla.
- shared y server sin tocar.
- `openspec:validate`: 20 pasaron, 0 fallaron.

**Revisión visual de esta ronda:**

| Comprobación | Veredicto y evidencia |
|---|---|
| Revisión visual | SKIP en Edge: aquí no hay navegador. Se leyó el código contra 08. |
| Elegido por delegación | P-18 B ronda 4; para el dato sin leer la cuenta, la variante A (el texto según lo que la pantalla muestra). Ver la galería. |
| Huecos y distancia | PASS en el código: la línea de los sinónimos es una línea más del detalle, con el mismo texto apagado; el dato sigue en texto pequeño. |
| Textos que mienten | PASS en el código: la fila ya no nombra «Guardar todo ahora» cuando la pantalla muestra el formulario, y los sinónimos se ven antes de «Borrar insumo …». |
| Texto al 200 % y 320 px | SKIP: sin navegador. El recorrido en Edge queda pendiente. |
| Lector de pantalla | SKIP: sin dispositivo. |

**Sigue abierto.** Al fusionar 262a en 262b: allí `needsLink` también es falso mientras se ve la pregunta del cambio de cuenta (`&& !prompt`), y `sync-perdidas.test.ts` cambia en una línea vecina; quien fusione debe conservar `{ signIn: needsLink }` y las dos búsquedas de texto. Q-B, m-A, m-B y m-C siguen en sus ramas.

## Límites

- El servidor no guarda el contenido de las revisiones: n1 compara la versión que repite el teléfono con la actual. Si la socia cambió algo y luego lo regresó igual, cuenta como la misma versión, que es lo que la clienta tiene.
- El aviso de pago o pedido igual compara campos; dos pagos legítimos del mismo importe, día y forma también lo muestran. Por eso no bloquea.
- Sin recorrido en navegador: el entorno de la nube no tiene uno. Queda por correr en Edge, en la PC: `test-payment-recovery.mjs` (cambió en `f8a2e31`) y «Tu cuenta» con lo perdido sembrado, con el detalle, «Borrar …» y su «Deshacer», a 360 × 800 y a 320 × 640 con el texto al 200 %. El recorrido de 262b (`test-account-switch.mjs`) todavía busca «Ya lo volví a capturar» y debe pasar a «Borrar pedido D1-0007» al fusionar esta parte. El recorrido en Edge de esta ronda (detalle completo, la fila de «otra versión» con «Quitar la copia de …» y la anulación sin pago original) también queda pendiente.

## Rollback

Revertir los commits de la rama. Ningún dato nuevo se guarda en la cuenta: la aceptación solo repite campos que ya tenía.
