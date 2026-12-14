# E-070 — Entrar con otra cuenta no pierde lo que no se envió, aunque se corte a medias (#262, parte B)

Fecha: 11 de diciembre de 2026. Issue: [#262](https://github.com/IgnacioBarEsp/maca-cotizador/issues/262). Rama: `nube/262b-cambio-cuenta`, sobre `nube/262a-avisos` (E-064). Atiende el Blocker y los Majors de la revisión de Codex sobre `68bafea` que tocan el cambio de cuenta, y trae la variante C de P-13 con los cambios pedidos.

## Resultado

| Caso | Antes (`68bafea`) | Ahora |
|---|---|---|
| Blocker: corte durante el cambio de cuenta | Se borraba la base y luego se escribía la copia: un corte entre las dos perdía lo no enviado | La copia se escribe y se relee **antes** de borrar. Una marca guarda el paso en curso y MACA lo retoma al abrir. Al volver, la copia se quita solo cuando la cola ya quedó restaurada |
| Copia incompleta | No se comprobaba | «No pude apartar lo que no se envió. No se borró nada: vuelve a intentarlo.» |
| Plan viejo | Se contaba lo pendiente con la sincronización y las fotos todavía activas | Primero se detienen escrituras, sincronización y subida de fotos; luego se decide. Los conflictos cuentan y viajan con la copia |
| Privacidad antes de verificar | Nombres, folios y correo completo de la cuenta anterior | Solo cantidades («2 pedidos y 1 pago») y el correo oculto, `a•••@ejemplo.com` |
| Borrar lo apartado | Un toque y la ventana | Pide la contraseña de la cuenta dueña y comprueba que sea esa cuenta; en la ventana, «Conservar» va primero |
| Revocar un teléfono | Sin decidir | Borra todo, también lo apartado (D-053). La guía 06 lo dice en el procedimiento de quien revoca |
| App vieja con la base nueva | Su borrado alcanzaba lo apartado, que vivía en `meta` | Lo apartado vive aparte; ver «App vieja» abajo |
| Diseño P-13 C | «Dejar pendiente» primero; el formulario seguía abierto | «Volver a la cuenta anterior», luego «Dejar pendiente y entrar» y debajo «Sigue solo en este teléfono». El formulario se pliega y el foco va a la decisión. «Volver» abre la contraseña de la cuenta anterior |
| 320 px con texto al 200 % | Desbordaban el correo, el botón de entrar y el texto de borrar | El correo parte por el dominio, los botones envuelven su texto y la ventana crece con el tamaño de letra |

## Cómo funciona el cambio

1. `switchAccount` aparta lo de la cuenta que sale (cambios, registros, fotos y conflictos) y escribe en la ranura `aside` la copia y una marca con el dispositivo nuevo. Es la primera escritura.
2. `finishSwitch` relee la copia y comprueba que tenga cada cambio pendiente. Si falta uno, quita la marca y avisa sin borrar nada.
3. Borra la base conservando la ranura y escribe el dispositivo nuevo **en la misma transacción** (`wipe({ keepAside, meta })`). Ese dato marca el borrado como hecho.
4. Si la cuenta que entra tenía algo apartado, lo restaura. La restauración es idempotente: no repite cambios que ya están en la cola.
5. Solo entonces quita su entrada de la copia y la marca.

`startSession` llama a `finishSwitch` al abrir, así que un corte en cualquier paso se retoma desde la marca.

## Cómo se comprobó

- `accountSwitch.test.ts`: un arnés corta en **cada** escritura (`saveLocalMutation`, `setMeta`, `applyPushResults`, `applyPullPage`, `replaceRecords`, `clearConflict`, `discardFailed`, `wipe`, `setAside` y la credencial). En cada corte se reabre, se corta otra vez en cada escritura del reintento, y se comprueba:
  - de ida (Ana sale, Bety entra): o nada cambió, o el teléfono es de Bety con lo de Ana apartado completo, con su conflicto, su foto, el aviso de M3 y el `installId`;
  - de vuelta (Ana regresa), con y sin trabajo propio de Bety: lo de Ana vuelve una sola vez y como su dispositivo, con conflicto, foto y folio; lo de Bety queda apartado.
- Copia incompleta: falla con el aviso y no se borra nada.
- Mutaciones que hacen fallar las pruebas: borrar sin `keepAside` (3), quitar la idempotencia de la restauración (2), no limpiar la credencial (3).
- Contrato de las tres bases (memoria, IndexedDB y SQLite): revocar borra lo apartado; un cambio de cuenta lo conserva y escribe el dispositivo en la misma transacción.
- Diseño y plan viejo: `deviceSwitch.test.ts` lee la pantalla y la sesión, porque la app no tiene pruebas de render. Comprueba el orden, el pliegue y el foco, que no se muestren nombres ni folios, la contraseña antes de borrar, «Conservar» primero, el envoltorio a 320 px, y que `retire()` y la sincronización en curso terminan antes de contar.

## App vieja

- **Web:** la base sube a la versión 2 con la tabla `aside`. Una app vieja pide la versión 1 y el navegador la rechaza (`VersionError`), así que no la abre y no puede borrar. Lo prueba `indexeddb-store.test.ts`. La consecuencia: quien vuelva a una versión vieja en el mismo navegador ve un error al abrir, no una base vacía.
- **Teléfono:** la tabla `aside` es nueva y el borrado de una app vieja solo conoce las cinco tablas de antes, así que no la alcanza. Lo prueba `sqlite-store.test.ts`. Android no instala una versión anterior encima de una nueva sin desinstalar, y desinstalar borra todo.
- No hay migración desde la copia en `meta` de `68bafea`: P-13 nunca se publicó.

## Comprobaciones

- app: `tsc` sin errores; `npm test` 66 archivos y 756 pruebas, más 9 de `node --test`.
- shared: `tsc` sin errores; 12 archivos y 118 pruebas.
- server: `tsc` sin errores; `npm test` 18 archivos y 171 pruebas, más 7 de `node --test`.
- `engine.ts` y `quote_not_accepted` sin tocar.
- Tras fusionar `nube/262a-avisos` con `main` (`465f043`): app 778 pruebas, shared 118, server 171, los mismos `node --test`, y los gates de project-os (sync, opsx, doctor, deuda) y `openspec:validate` en verde.

## Tras fusionar P-07 (`5332fde`, #277)

- «Tu cuenta y este teléfono» junta las dos cosas: los avisos de P-07, agrupados y con «Deshacer», y la decisión de P-13 con su foco y lo apartado. Borrar lo apartado conserva su ventana con «Conservar» primero, porque se pierde sin llegar a ninguna cuenta.
- La sincronización de #233 (sondeo quieto) sigue dejando la promesa que el cambio de cuenta espera antes de contar.
- El registro de acciones que borran suma a las entradas de P-07 las dos de P-13.
- app 70 archivos y 856 pruebas, más 15 de `node --test`; shared 127; server 171, más 7; `tsc` en los tres; gates de project-os y `openspec:validate` en verde.

## Pantalla de prueba de «Tu cuenta»

- `scripts/fixtures/settings-routes.tsx` da todos los campos de la sesión que lee la pantalla: lo perdido al restaurar, lo apartado, la decisión y sus acciones. `?recuperado`, `?apartado` y `?cambio` llenan cada parte con datos ficticios.
- `settingsFixture.test.ts` falla si la pantalla lee un campo de la sesión que la pantalla de prueba no da (regla de Orquestador).
- `scripts/test-account-switch.mjs` recorre en Edge lo perdido con «Deshacer», la decisión con su orden y su foco, y lo apartado con «Conservar» primero, a 360 px y a 320 y 360 px con texto al 200 %. En la nube no hay navegador: solo se comprobó que el paquete web de la pantalla de prueba se construye.

## Decisión al volver a «Tu cuenta» (`nube/262b-decision-al-volver`)

Orquestador corrió el recorrido en Edge sobre `6bc3533` (9 pasos en verde) y lo fusionó con 262a en `sdd/issue-262-account-switch` (`255bd35`). Encontró esto:

- La decisión vive en la sesión, pero el correo y la contraseña viven en la pantalla. Si la florista salía de «Tu cuenta» con la decisión abierta y volvía, los campos estaban vacíos, el formulario seguía plegado y «Dejar pendiente y entrar» quedaba apagado sin decir por qué.
- Ahora la pantalla muestra la decisión solo si la pidió ella misma: desde el formulario o desde lo apartado. Una decisión que encuentra al abrirse, o que llega de una entrada que terminó con la pantalla cerrada, la cierra como «Usar otra cuenta» y muestra el formulario. No se borra ni se vincula nada, y el aviso «Esta cuenta es otra» se va con ella.
- Salir con el botón de regresar o cambiar de pestaña desmonta la pantalla, así que esos casos pasan por esta regla. Con el bloqueo la pantalla se queda montada con sus campos, así que la decisión sigue completa.
- El mismo botón tenía el mismo problema al entrar con la cuenta de algo apartado mientras hay trabajo de otra cuenta sin enviar: pedía el correo y la contraseña del formulario. Ahora termina con la contraseña de esa cuenta (`signInParked` acepta `keepUnsent`).
- `?cambio` llega por el camino real: escribir correo y contraseña y pulsar «Entrar con mi cuenta». `?cambio=lento` responde a los 1.5 s para salir antes de que termine.
- El recorrido comprueba que «Dejar pendiente y entrar» está activo y que entra con el correo escrito. También cubre salir y volver, y la entrada que termina con la pantalla cerrada. La captura de borrar lo apartado espera a que la ventana termine de abrir.
- Comprobaciones: app 72 archivos y 873 pruebas, más 15 de `node --test`. `tsc` pasa en app, shared y server, y los gates de project-os y `openspec:validate` están en verde. El paquete web de la pantalla de prueba se construye. El recorrido en Edge lo corre Orquestador.

## Revisión nube de 262b (`aa96bf8`): lo apartado sin correo y dos textos

La revisión adversarial en la nube encontró un Major y varios Minor. Se corrigieron estos:

- **Major: lo apartado sin correo quedaba sin salida.** Un teléfono vinculado antes de esta versión no guardó `accountEmail`. Su trabajo apartado apagaba «Entrar con esa cuenta», y con otra cuenta dentro no había formulario: no se podía enviar ni borrar. Ahora la fila pide «Correo de esa cuenta» sobre la contraseña. `signInParked` y `discardParked` aceptan el correo escrito. Antes de vincular o borrar comprueban que el token sea de la dueña (`expectUid` en `link`). Si es otra cuenta: «Ese correo es de otra cuenta. No se cambió nada.» o «… No se borró nada.».
- **Mensajes que no se veían.** `floristError` cambiaba «Esa contraseña es de otra cuenta…» por «No pude guardar este cambio», porque ese comienzo no estaba en la lista de mensajes que se muestran tal cual. Se agregaron «esa contraseña» y «ese correo».
- **Minor: dos textos falsos en la decisión pedida desde lo apartado.** Con otra cuenta dentro, la decisión decía «la cuenta anterior» de la cuenta en la que ya está, ofrecía volver a ella con contraseña y ofrecía «Entrar con otro correo» sin formulario. Ahora dice «de la cuenta que usas ahora» (el encabezado ya llama «esta cuenta» a la que entra), su primera fila es «Seguir en la cuenta que usas ahora», que solo la cierra, y no muestra «Entrar con otro correo».
- **Minor: el chevron.** «Volver a la cuenta anterior» y «Entrar con esa cuenta» abren un campo ahí mismo, así que ya no llevan el chevron de «lleva a otra pantalla» (regla 6).
- **Minor: la galería.** La fila P-13 y su ronda 2 vuelven a [11-galeria.md](../ux/11-galeria.md), F-13b describe la decisión y lo apartado en [10-flujos.md](../ux/10-flujos.md) y en `flows/registry.ts`, y abajo está la «Revisión visual».

### Pruebas que fallaban antes del arreglo

Se corrieron contra `aa96bf8` sin el arreglo (fuente de `useSession.ts`, `DeviceScreen.tsx`, `switchCopy.ts`, `floristError.ts` y la pantalla de prueba devueltos a `aa96bf8`, pruebas nuevas puestas): **13 fallaron** de 37 en los tres archivos, 10 pruebas nuevas y 3 viejas cuyas aserciones se actualizaron. Las tres de `useSession.test.ts` fallan por lo que miden: la fila no trae `needsEmail`, el borrado dice «No pude comprobar de quién es esto» y el vínculo con otra cuenta no dice nada.

- `useSession.test.ts` monta la sesión real sobre IndexedDB falsa con lo de Ana apartado sin correo y Bety dentro:
  - la fila trae `needsEmail` y el correo y la contraseña de Ana lo borran;
  - con el correo de otra cuenta no se borra nada y lo dice;
  - con otra cuenta no se vincula nada, y con la de Ana `linkDevice` recibe el dispositivo apartado.
- `floristError.test.ts`: los tres mensajes de otra cuenta se muestran tal cual.
- `deviceSwitch.test.ts` lee el fuente: el campo del correo, «Seguir en la cuenta que usas ahora» sin «Entrar con otro correo» y las filas sin chevron.

Se actualizaron cuatro aserciones viejas, en tres pruebas, de `deviceSwitch.test.ts` que fijaban el comportamiento anterior (`canSignIn`, `keepReady`, la firma de `signInParked` y el mensaje de borrar).

### Comprobaciones tras el arreglo

- app: `tsc` sin errores. `vitest run --maxWorkers=2`: 72 archivos y 883 pruebas, todas PASS. Más 15 de `node --test`, PASS.
- shared y server no se tocaron.
- `openspec:validate`: 20 en verde. Gates de project-os (sync, opsx y deuda): PASS.
- `residency:state:check`: **FAIL** «sin change», igual que antes del arreglo: #262 no tiene change de OpenSpec activo, así que tampoco hay `tasks.md` ni `readiness.json` que actualizar.
- La pantalla de prueba tiene `?apartado=sin-correo` y `scripts/test-account-switch.mjs` tiene el paso «Lo apartado sin correo pide el correo de esa cuenta antes de entrar o borrar». **Pendiente**: aquí no hay navegador, así que ni ese paso ni los de `877a89c` se corrieron en Edge sobre este commit. La decisión pedida desde lo apartado tampoco tiene paso en el recorrido.

### Sigue abierto

- Minor 3 de la revisión: el `dataScope` nuevo se fija antes de `switchAccount`, y un `COPY_FAILED` saca a la florista de «Tu cuenta» sin que vea el aviso. No se tocó.
- Minor 6: las pruebas de la pantalla leen el fuente, y falta el recorrido en Edge.
- Preguntas para Ignacio: **resueltas por delegación** el 11 de diciembre de 2026 con D-054 (Q7) y D-055 (Q8). Ver la sección siguiente.

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-13 C ([galería](../ux/11-galeria.md#pantallas)). El correo de lo apartado sin correo es la variante A de su ronda 2: el campo en la misma fila. |
| Huecos y distancia | El correo va en la fila de lo apartado, sobre su contraseña, junto a «Entrar y enviarlo» y «Borrar sin enviarlo». La decisión sustituye al formulario en su lugar. Leído del código: sin capturas. |
| Alcance de los patrones | Campo y botón de contorno de la casa; la ventana de la casa solo para borrar. «Seguir en la cuenta que usas ahora» es una fila de acción que cierra la decisión, como «Entrar con otro correo». |
| Símbolos | El chevron sale de las dos filas que abren un campo ahí mismo; ahí solo marca ir a otra pantalla. |
| Familia | Crema plana, filas de acción del kit y sin cajas, como Clientes y Precios y descuentos. |

## Decisiones delegadas D-054, D-055 y D-056, y Q1 de la rerevisión

Ignacio delegó las preguntas el 11 de diciembre de 2026. Claude las decidió con la opción más segura para los datos y la más simple, y las registró en [03-decisions.md](../03-decisions.md#cambio-de-cuenta-en-un-teléfono-11-de-diciembre-de-2026).

| Caso | Antes | Ahora |
|---|---|---|
| D-054: la cuenta de Bety sale del allowlist | El servidor respondía `device_revoked`, igual que con un teléfono revocado, y se borraba también lo apartado de Ana | El servidor agrega `revoked: 'account'` (`auth.ts`), sin migración. El motor borra con `wipe({ keepAside: true })`, así que se va lo de Bety y lo apartado de Ana se queda. El aviso dice «Tu cuenta ya no tiene acceso a MACA y se borró lo suyo de este teléfono.» y, si hay algo apartado, «Lo de otras cuentas sigue aquí…». Una app anterior ignora el campo y borra todo (D-053) |
| D-053 se mantiene: teléfono revocado | Borra todo | Igual: borra todo, lo apartado incluido, y el aviso no cambia |
| D-054: el dispositivo apartado de Ana fue revocado | `linkDevice` con `relinkDeviceId` respondía `device_revoked` y Ana veía un error genérico, sin salida | `DeviceRevokedError`: Ana entra como un dispositivo nuevo y después se borra lo apartado. Si ese segundo vínculo falla, no se borra nada. El aviso dice «Este teléfono se había desconectado de tu cuenta, así que se borró lo tuyo que seguía solo aquí. Ya entraste con tu cuenta.» |
| D-055: cambios que el servidor ya había rechazado | Volvían a la cola y se reenviaban solos | La copia los guarda aparte (`failed`), con su motivo y su registro. Al volver pasan por la cola solo para llegar a la lista de rechazados en la misma escritura (`applyPushResults`). Siguen «por revisar» y detienen lo que viene detrás de su registro, como antes de salir |
| D-056: lo perdido al restaurar (`META.recovered`) | Pasaba a la cuenta que entraba, con nombres, domicilios y teléfonos | Se aparta con su dueña aunque no tenga nada sin enviar, y su fila solo dice cuánto («3 cosas perdidas al restaurar»). Vuelve cuando entra su dueña, sin repetir registros. Si entra la misma cuenta, o no se sabe de quién es, se queda donde está. La copia se relee antes de borrar, también para esta lista |
| Q1: correo guardado y otra cuenta detrás | «Ese correo es de otra cuenta», aunque la florista no escribió ningún correo | «Esa cuenta ya no es la que dejó esto aquí. No se cambió nada.» (o «… No se borró nada.»), al entrar y al borrar. `floristError` deja pasar «Esa cuenta…». Que exista una salida para lo apartado de una cuenta vuelta a crear queda como pregunta de producto |

Commit: el de esta sección en `sdd/issue-262-account-switch`, sobre `84c6fb03`.

### Pruebas que fallaban antes del arreglo

Se corrieron las pruebas nuevas y actualizadas contra `84c6fb03` (worktree aparte, con el código sin arreglar):

- **app: 16 fallan.**
  - `accountSwitch.test.ts`, 5: el arnés de cortes de ida y de vuelta, con lo rechazado y lo perdido de Ana y de Bety; la copia que pierde la lista de lo perdido; y lo rechazado que no se reenvía.
  - `accountLink.test.ts`, 2: el resumen con lo perdido, y lo perdido que viaja con su cuenta aunque no haya nada sin enviar.
  - `useSession.test.ts`, 4, con la sesión montada sobre IndexedDB falsa: con Bety dentro se veía la ficha de Ana, con su teléfono; sacar a Bety borraba lo de Ana con el aviso de teléfono revocado; el dispositivo revocado de Ana no entraba; y Q1.
  - `deviceSwitch.test.ts` y `floristError.test.ts`, 5: lectura del fuente y los textos nuevos.
- **shared: 2 fallan** en `engine.test.ts`: la cuenta fuera del allowlist conserva lo apartado, y el reporte dice el alcance.
- **server: 3 fallan** en `link.test.ts` y `session.test.ts`: la respuesta sin `revoked: 'account'`; con el motor real, lo apartado se borraba; y el reporte sin alcance.
- Pasan antes y después, como guardas: el teléfono revocado borra todo con su aviso de siempre; la misma cuenta conserva su lista de lo perdido; y un dispositivo revocado no dice `revoked: 'account'` aunque su cuenta también haya salido.

### Comprobaciones tras el arreglo

| Paquete | Comando | Resultado |
|---|---|---|
| `product/app` | `npx tsc --noEmit` | PASS (exit 0) |
| `product/app` | `npx vitest run --maxWorkers=2` | PASS: 73 archivos y 902 pruebas |
| `product/app` | `node --test` (3 guiones de `npm test`) | PASS: 15 de 15 |
| `product/shared` | `npx tsc --noEmit` | PASS (exit 0) |
| `product/shared` | `npx vitest run --maxWorkers=2` | PASS: 12 archivos y 129 pruebas |
| `product/server` | `npx tsc --noEmit` | PASS (exit 0) |
| `product/server` | `npx vitest run --maxWorkers=2` | PASS: 18 archivos y 174 pruebas. workerd imprimió el mismo «uncaught exception … Worker's code had hung» que en la rerevisión, sin hacer fallar ninguna prueba |
| raíz | `npm run openspec:validate` | PASS: 20 de 20 |
| raíz | `npm run project-os:check` | PASS |
| raíz | `npm run residency:state:check` | **FAIL** «sin change», igual que antes: #262 no tiene change de OpenSpec activo |

- Recorrido en Edge (`scripts/test-account-switch.mjs`): **SKIP, pendiente**. Aquí no hay navegador, y el recorrido no tiene todavía pasos para D-054 ni D-056.
- No se tocaron `recovered.ts`, `deviceNotices.ts` ni `payments.ts`: otra sesión los corrige en `sdd/issue-262-notices`. D-056 se resolvió en `accountLink.ts`, que solo lee `recoveredMeta`.

### Sigue abierto

- Si el corte cae entre devolver a la cola un cambio rechazado y pasarlo a rechazados, y además el siguiente arranque no puede terminar el cambio de cuenta (`finishSwitch` falla y la app abre igual), ese cambio podría enviarse una vez. El arnés cubre el corte con un arranque que sí termina.
- Con solo lo perdido apartado, el botón de la fila sigue diciendo «Entrar y enviarlo». Se revisa en Edge. **Resuelto** en la rerevisión 2 (m4), abajo.
- Q1: lo apartado de una cuenta borrada y vuelta a crear solo se libera con una revocación (D-053). Si debe tener otra salida es una decisión de producto, no se inventó aquí.
- Minor 3 y Minor 6 de la revisión siguen como estaban.

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-13 C, ronda 3 ([galería](../ux/11-galeria.md#pantallas)). Lo perdido de otra cuenta se cuenta en su fila (A). El dispositivo apartado revocado entra y lo dice (A). |
| Huecos y distancia | Sin piezas nuevas: dos avisos en el lugar del mensaje de siempre y una parte más en el texto de la fila. Leído del código: sin capturas. |
| Alcance de los patrones | Mensaje de la pantalla y fila de lo apartado, los de la casa. |
| Símbolos | Ninguno nuevo. |
| Familia | Igual que la ronda 2. Crítica externa y capturas: **SKIP, pendientes** para Edge. |

## Rerevisión 2 de 262b (`e7de49cb`): m1, m2, m4 y m5

La rerevisión adversarial 2 en la nube aprobó el cambio (0/0/5/2) y dejó cinco Minor y dos Question. Se corrigieron estos cuatro:

| Hallazgo | Antes | Ahora |
|---|---|---|
| m1: «Borrar …» de lo perdido sin la cuenta del toque | El borrado diferido se escribía en la sesión viva al salir de la pantalla. Si en la misma pantalla entraba otra cuenta, caía en la lista de esa cuenta (desde D-056 cada cuenta tiene la suya) | `dismissRecovered(entity, id, dataScope)` lleva la cuenta del toque, como los rechazos y los conflictos. En otra cuenta no escribe nada (`LocalWriteScopeError`, que la pantalla ignora) |
| m2: lo apartado de un dispositivo revocado | Se borraba antes de `switchAccount`. Si el cambio fallaba (`COPY_FAILED` u otro error), el aviso decía «No se borró nada» y ya se había borrado | `SwitchInput.dropParkedUid` lo marca en `SwitchMark.dropUid` y `finishSwitch` lo quita en su última escritura, junto con la marca. Si el cambio se detiene antes, sigue ahí y «No se borró nada» es verdad. Un corte después de la marca lo termina al abrir, también el borrado |
| m4: la fila apartada que solo trae lo perdido | «Entrar y enviarlo», «Borrar sin enviarlo» y «Solo esa cuenta puede enviarlo o borrarlo», aunque no hay nada que enviar | La sesión marca `onlyLost`, y la fila dice «Solo esa cuenta puede verlo o borrarlo.», «Entrar y verlo», «Borrar sin verlo» y, en la ventana, «¿Borrar 3 cosas perdidas al restaurar? Es la única copia que queda.». Con trabajo en la fila no cambia nada |
| m5: la barra tras salir la cuenta del allowlist | Hasta la siguiente pasada (hasta 12 s): «Entra otra vez con tu cuenta» y «Estado: este teléfono se desconectó de la cuenta», contra el aviso | Con `revoked: 'account'`: «Tu cuenta ya no tiene acceso» y «Estado: tu cuenta ya no tiene acceso a MACA». El teléfono revocado conserva sus textos |

Variantes y razón de m4 y m5: [galería, P-13 C ronda 4](../ux/11-galeria.md#pantallas). F-13b en [10-flujos.md](../ux/10-flujos.md) y la acción «Borrar sin verlo» en `flows/registry.ts`; los toques no cambian. D-054 a D-056 no cambian.

### Pruebas que fallaban antes del arreglo

Se corrieron contra `e7de49cb` (worktree aparte, código sin arreglar y las pruebas nuevas y actualizadas puestas): **13 fallan** de 922 en `product/app`.

- **8 pruebas nuevas:**
  - `useSession.test.ts`, 2, con la sesión montada sobre IndexedDB falsa: m1, Bety toca «Borrar», entra Ana en la misma pantalla y el borrado diferido vaciaba la lista de Ana; m2, con la copia de Bety que no se relee, el aviso decía «No pude apartar… No se borró nada» y lo apartado de Ana ya no estaba.
  - `accountSwitch.test.ts`, 1: m2, el arnés de cortes en cada escritura (y un segundo corte al retomar) con el dispositivo apartado revocado: o nada cambió y la copia de Ana sigue, o Ana entró como dispositivo nuevo, su copia se fue y lo de Bety quedó apartado entero.
  - `recoveredDismissScope.test.ts`, 2: la prueba de la rerevisión, metida en la suite (lee el fuente de la pantalla y de la sesión).
  - `deviceSwitch.test.ts`, 2: m4 (`parkedWords`, `onlyLost` y la pantalla) y m5 (`syncStateName` y `Root`).
  - `saveStatus.test.ts`, 1: m5.
- **5 aserciones viejas actualizadas,** que fijaban el fuente anterior: 3 de `deviceSwitch.test.ts` (`SWITCH_COPY.parkedEnter` y `SWITCH_COPY.erase` pasan a `words.enter` y `words.erase`), 1 de `floristError.test.ts` (ahora son 3 avisos con `dataScope`) y 1 de `sync-perdidas.test.ts` (la firma de `dismissRecovered`).
- **Guardas que pasan antes y después:**
  - «si el segundo vínculo falla no se borra nada» (`useSession.test.ts`), la prueba que la rerevisión echó en falta;
  - la copia de Bety que no se relee no borra la copia de Ana (`accountSwitch.test.ts`).
- **Mutaciones sobre el arreglo:**
  - sin el filtro de `dropUid` en `finishSwitch`: fallan 2 (el arnés de m2 y «D-054: si el dispositivo apartado de Ana fue revocado…»);
  - borrar lo apartado antes del segundo vínculo, como antes: fallan las 2 de m2 en `useSession.test.ts`, la guarda incluida.
- **Hueco del arnés que se cerró:** `betyPhone` usaba el mismo id de cambio (`cambio-0`) que `writesOf`. El segundo cambio leía su borrado como hecho, así que contaba 10 escrituras en vez de 12 y el arnés «de vuelta» nunca cortaba en las dos últimas (la credencial vieja y el borrado). Con un id propio cuenta 12 y pasa en todas.

### Comprobaciones tras el arreglo

| Paquete | Comando | Resultado |
|---|---|---|
| `product/app` | `npx tsc --noEmit` | PASS (exit 0) |
| `product/app` | `npx vitest run --maxWorkers=2` | PASS: 74 archivos y 922 pruebas |
| `product/app` | `node --test` (3 guiones de `npm test`) | PASS: 15 de 15 |
| `product/shared` y `product/server` | — | No se tocaron |
| raíz | `npm run openspec:validate` | PASS: 20 de 20 |
| raíz | `npm run project-os:check` | PASS |
| raíz | `npm run residency:state:check` | **FAIL** «sin change», igual que antes: #262 no tiene change de OpenSpec activo, así que no hay `tasks.md` ni `readiness.json` que actualizar |

- Recorrido en Edge: **SKIP, pendiente.** `scripts/test-account-switch.mjs` tiene el paso nuevo «Lo apartado que solo trae lo perdido dice «verlo», no «enviarlo»» sobre `?apartado=perdido`, pero aquí no hay navegador y no se corrió. Las capturas y la crítica externa de la ronda 4 también quedan pendientes.
- No se tocaron `recovered.ts`, `deviceNotices.ts` ni `payments.ts`. Sí se actualizó una aserción de `sync-perdidas.test.ts` que leía la firma vieja de `dismissRecovered`.

### Sigue abierto

- m3: la cuenta dentro sin credencial (`needs-password`) con su dispositivo revocado, o con la cuenta fuera del allowlist, se queda atorada y conserva los datos. No es regresión. D-053 y D-054 lo cubren en espíritu, pero arreglarlo borra datos desde un camino nuevo: al volver a vincular, no al sincronizar. Con `not_allowed` se borraría lo de la cuenta sin que el motor lo haya confirmado. Se deja para que Ignacio u Orquestador confirme que D-053/D-054 aplican ahí. Va con Qb. No se tocó.
- Qa (lo apartado de una cuenta borrada y vuelta a crear) y Qb (lo apartado de una cuenta que salió del allowlist se queda en el teléfono): decisiones de producto para Ignacio. No se inventaron.
- Si el cambio con el dispositivo apartado revocado se corta después de la marca, el siguiente arranque lo termina y borra lo apartado, pero el aviso `ASIDE_REVOKED` no se muestra en ese arranque.
- La decisión de cambio de cuenta cuenta lo perdido con lo «sin enviar» («… y 2 cosas perdidas al restaurar sin enviar»). Es la misma imprecisión que m4, pero en otro texto que la rerevisión no señaló. Queda para la revisión en Edge.
- Hueco de prueba de la rerevisión que no se cerró: quitar lo apartado de la cuenta que sale del allowlist (`useSession.ts`, manejador de revocación) no tiene prueba que falle sin la línea. Es defensiva: con la cuenta dentro, lo suyo ya no está apartado.
- Minor 3 y Minor 6 de la primera revisión siguen como estaban.

## Re-revisión 3 nube de 262b: m-A

La re-revisión 3 en la nube (sobre `786c9dcd`) encontró m-A, Minor: lo perdido que vuelve con su dueña por D-056 se saltaba la marca de m3.

| Hallazgo | Antes | Ahora |
|---|---|---|
| m-A: lo perdido que vuelve con su dueña (D-056) | `restoreParked` escribía `META.recovered` en un almacén recién borrado por `finishSwitch`, sin `META.restorePull`. Hasta el primer pull con `hasMore:false` (que no llega sin red), cada fila decía «Solo está en este teléfono.» y ofrecía «Borrar …», aunque la cuenta pudiera tenerlo (N2) | `restoreParked` pone `META.restorePull = '1'` en la misma escritura (`setMeta`) que devuelve la lista, solo si vuelve una lista. La fila queda sin acción y con el dato de m3 hasta que un pull llegue a su última página, como en el camino de `recoveredMeta` |

Variante: la A ya elegida para m3; no hay variante nueva ([galería, P-13 C ronda 5](../ux/11-galeria.md#pantallas)). F-13b en [10-flujos.md](../ux/10-flujos.md) lo dice en una frase; los toques y `flows/registry.ts` no cambian. D-054 a D-057 no cambian. No se tocó `recovered.ts`.

### Pruebas que fallaban antes del arreglo

Se corrieron con las pruebas nuevas y `accountLink.ts` sin arreglar (el arreglo quitado con `git apply -R` y vuelto a poner): **3 fallan** de 941 en `product/app` (1 archivo de 74).

- `accountSwitch.test.ts › #262 rerevisión 3 nube, m-A › back with Ana, before the first full pull…`: es la prueba de la re-revisión metida en la suite. Falla con `expected 'Solo está en este teléfono.' not to be 'Solo está en este teléfono.'`. Después del arreglo comprueba además que un pull con `hasMore:false` quita la marca y la fila vuelve a decir «Solo está en este teléfono.» y «Borrar pedido D7-0001».
- `accountSwitch.test.ts`, los dos arneses de cortes «de vuelta» (con y sin trabajo de Bety): `expectWayBack` ahora exige `META.restorePull = '1'` cuando Ana vuelve con su lista. Fallan con `expected null to be '1'`. Así cada corte y cada reintento comprueban que la marca llega con la lista.
- Guarda que pasa antes y después: «her work comes back without a lost list: no mark…». Sin lista que volver no se pone la marca.
- La prueba original de la re-revisión (`zz-rr3-262b-restorepull.test.ts`), copiada un momento a `src/shell/` y borrada después, pasa con el arreglo: 1 de 1.

### Comprobaciones tras el arreglo

| Paquete | Comando | Resultado |
|---|---|---|
| `product/app` | `npx tsc --noEmit` | PASS (exit 0) |
| `product/app` | `npx vitest run --maxWorkers=2` | PASS: 74 archivos y 941 pruebas |
| `product/app` | `node --test` (3 guiones de `npm test`) | PASS: 15 de 15 |
| `product/shared` y `product/server` | — | No se tocaron |
| raíz | `npm run openspec:validate` | PASS: 20 de 20 |
| raíz | `npm run residency:state:check` | **FAIL** «sin change», igual que antes: #262 no tiene change de OpenSpec activo, así que no hay `tasks.md` ni `readiness.json` que actualizar |

- Recorrido en Edge: **SKIP, pendiente.** Aquí no hay navegador. Falta ver la fila sin acción tras volver a la cuenta dueña, a 360 × 800 y a 320 × 640 con el texto al 200 %.

### Sigue abierto

- El nit de la re-revisión 3 sobre m3: el dato dice «toca «Guardar todo ahora»», pero esa fila no existe sin cuenta ni con `needs_password`. Vive en `recovered.ts`, que otra sesión cambia en paralelo; no se tocó. (Corrección del 12 de diciembre: ya resuelto por la fusión `759bfbdf`, que trae `signIn: needsLink` de 262a.)
- Lo abierto de la rerevisión 2 (m3 de 262b, Qa y Qb) sigue como estaba.

## Re-revisión 4 en la nube: nits 1 a 3 (12 de diciembre de 2026)

Decididos por Claude en la nube; Ignacio puede corregir.

| Nit | Qué cambió | Prueba |
|---|---|---|
| 1 | `recoveredSection(…, { deciding })`: con «Esta cuenta es otra» a la vista, la fila sin leer la cuenta dice «Falta revisar si tu cuenta lo tiene: primero contesta «Esta cuenta es otra», arriba.», sin nombrar el formulario ni «Guardar todo ahora», que no se dibujan. `DeviceScreen.tsx` pasa `deciding: prompt !== null`. Galería P-13 C ronda 6. | `recovered.test.ts`, 1 nueva y 1 ajustada; con el código de `759bfbd` fallan las 2. |
| 2 | Esta evidencia y la galería P-13 C ronda 5 llevan nota de corrección: el nit de «Guardar todo ahora» ya lo resolvió la fusión `759bfbdf`. | — |
| 3 | `10-flujos.md`: «El registro declara 44» y «Confirmar en su lugar» 21, contados en `flows/registry.ts` de esta rama (21, 10, 8 y 5). El comentario de `recoveredMeta` ya no dice «the business's data, not one account's»: dice que lo perdido es de la cuenta cuya restauración lo tomó (D-056). | `recovered.test.ts`, 1 nueva (falla con el comentario viejo). |

- Recorrido en Edge: **SKIP**, la nube no tiene navegador. Falta ver la fila con la pregunta del cambio de cuenta a la vista, a 360 × 800 y a 320 × 640 con texto al 200 %.

## Límites

- Revocar sigue sin botón en la app: se hace con el endpoint o en D1 (guía 06). La advertencia de D-053 está en el procedimiento, no en una confirmación en pantalla.
- La credencial nativa vive en SecureStore, fuera de la base. Si el corte cae justo después de limpiarla y antes del borrado, el teléfono pide entrar otra vez; la marca termina el cambio al abrir.
- Sin recorrido en navegador ni en teléfono: el entorno de la nube no tiene uno.

## Rollback

Revertir los commits de la rama. En web la base ya está en la versión 2; una app sin este cambio no la abre, así que el rollback incluye borrar los datos del sitio en ese navegador y volver a vincular, después de enviar lo pendiente.

D-054 a D-056 se revierten con su commit. El campo `revoked: 'account'` del servidor es compatible hacia atrás: una app que no lo conoce borra todo, como antes. Una copia apartada con `failed` o `recovered`, leída por una versión anterior de esta rama, pierde esas dos partes; la rama no se ha publicado.

## Cierre en la PC

13 de diciembre de 2026, orquestador, datos ficticios. Rama `sdd/issue-262-account-switch` con `main` (#268 y #281) y el change `recover-rejected-sync-work`.

- `sdd:ready:propose -- --issue 262`: PASS 13 de 13.
- Edge: `test-account-switch.mjs` 25 de 25 a 360 × 800, 320 × 640 y texto al 200 %. El paso de «Borrar sin verlo» buscaba la pregunta como texto; es el nombre de la ventana, como en toda `ConfirmWindow`, y se corrigió el recorrido (`81533ddd`). `test-payment-recovery.mjs` en verde. Toda la pila hasta #49 pasó los 26 recorridos.
- Comparación con la galería: la decisión, lo perdido al restaurar y lo apartado coinciden con P-13 C y P-18.
- Reversa web, ensayada en Edge con IndexedDB real: la versión 1 guarda un pedido y una operación pendiente; la 2 los conserva y agrega `aside`; la app de la versión 1 recibe `VersionError` y no borra nada; la 2 vuelve a abrir con lo apartado intacto; borrando los datos del sitio, la 1 abre vacía para volver a vincular.
- Barrido de secretos del diff: sin coincidencias.
- m3, Qa y Qb: decididos en [D-058](../03-decisions.md) (se conserva lo apartado, sin camino nuevo que borre); no son deuda sino comportamiento decidido.
- Pendiente fuera de este cambio: TalkBack y el teléfono, en #254.

