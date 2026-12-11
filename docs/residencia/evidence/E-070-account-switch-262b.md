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

## Límites

- Revocar sigue sin botón en la app: se hace con el endpoint o en D1 (guía 06). La advertencia de D-053 está en el procedimiento, no en una confirmación en pantalla.
- La credencial nativa vive en SecureStore, fuera de la base. Si el corte cae justo después de limpiarla y antes del borrado, el teléfono pide entrar otra vez; la marca termina el cambio al abrir.
- Sin recorrido en navegador ni en teléfono: el entorno de la nube no tiene uno.

## Rollback

Revertir los commits de la rama. En web la base ya está en la versión 2; una app sin este cambio no la abre, así que el rollback incluye borrar los datos del sitio en ese navegador y volver a vincular, después de enviar lo pendiente.
