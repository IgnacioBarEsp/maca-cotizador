# E-072 — Turnos, días sin envío y zonas, P-11 parte 1

El 11 de diciembre de 2026 se programó la base de [#95](https://github.com/IgnacioBarEsp/maca-cotizador/issues/95) según la variante B′ de [P-11](../ux/propuestas/P-11/README.md) con la ronda 2b, en el [change program-delivery-shifts-zones](../../../openspec/changes/program-delivery-shifts-zones/design.md). Esta parte cubre los datos, el Worker, el reintento entre dos teléfonos y el asistente del pedido. Las pantallas quedan para la parte 2. Todas las pruebas usan datos ficticios.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Pruebas antes del código | PASS · Vitest | Con el código de `main` 1bd5eb6 y solo los módulos puros nuevos copiados, fallan 5 de 6 pruebas del Worker, 3 de 3 de la app y 2 de 18 de Shared. Con `main` sin tocar, las tres suites fallan al importar los módulos que faltan. |
| Turno con pedidos futuros | PASS · Vitest | Cambiar sus horas crea un turno nuevo en la misma posición y apaga el anterior con `replacedBy`. Uno con pedidos solo se apaga; uno sin pedidos se quita y «Deshacer» lo devuelve con su id y en su lugar. |
| Igualar días (ronda 2b) | PASS · Vitest | Los días elegidos quedan iguales al de origen: se reemplazan sus turnos, se nombra lo que se va y «Deshacer» lo regresa. |
| Worker exige revisión | PASS · Vitest | Turnos, zonas y fechas sin `baseRevision` dan `missing_revision`; con una revisión vieja, `stale_revision`, sin aplicar nada. `quoteValidDays` sigue sin pedirla. |
| Dos teléfonos, filas distintas | PASS · Vitest | Un turno de 19:30 y la zona «Centro» desde la misma revisión: la segunda escritura se reaplica sola y quedan las dos. |
| Dos teléfonos, mismo dato | PASS · Vitest | Horas distintas en el mismo turno: queda la otra y se guarda la pregunta. «Usar la mía» escribe la mía; «Conservar la otra» no escribe. Zona quitada por el otro: «Volver a ponerlo» la devuelve. |
| Diccionario | PASS · Vitest | Un turno que no empieza antes de terminar, apagado con días o reemplazado por sí mismo se rechaza. |
| Asistente del pedido | PASS · Vitest | No ofrece turnos apagados ni turnos en una fecha sin envío, y los ordena por hora. |
| Regresión | PASS | App 817 pruebas en 67 archivos y 33 de scripts; Shared 143 en 13; Worker 170 en 19 y la prueba de respaldo. TypeScript sin errores en los tres paquetes. OpenSpec estricto 21 de 21. `residency:state:test` 15 de 15 y `design:test` 19 de 19. |
| `registry.ts` y `theme.ts` | Sin tocar | `theme.ts` no lo cambia ninguna rama. `flows/registry.ts` también lo cambian `nube/262b-cambio-cuenta`, `nube/262-recuperar-rechazados`, `nube/262-sobre-b1174c2` y `nube/flujos-al-dia`, así que F-18 espera a que Orquestador lo coordine. |
| `sdd:ready:propose` | SKIP | No corre en la nube: GraphQL bloqueado. |
| Capturas a 360, 320 y 200 %, recorrido en Edge y revisión adversarial | SKIP | No hay pantallas nuevas en esta parte. Le tocan a Orquestador con la parte 2. |

## Revisión visual

Las respuestas son las de la ronda 2 de [P-11](../ux/propuestas/P-11/README.md#8-ronda-2-de-b-elegida). Esta parte no dibuja pantallas; se revisan otra vez con las capturas de la parte 2.

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-11 B′, la semana primero, con la ronda 2 y la ronda 2b (igualar días reemplaza). La fila de la galería la pega el orquestador. |
| Huecos y acciones lejos | No. «Agregar turno» y «Copiar a otros días» viven junto a los interruptores que mueven. |
| Patrón fuera de su alcance | La hoja del turno captura 3 datos y «Copiar a otros días» uno solo, dentro de la hoja del día. Las fichas de días quedan solo para igualar días: [Local]. |
| Un símbolo, dos significados | No. El interruptor dice «sale este día»; la ficha dice «dejar este día igual». |
| Familia | Sí, la de «Fechas especiales» en Ajustes. |

## Límites conocidos

- Una escritura de turnos de la app nueva hace que un guardado de precios pendiente en la app anterior llegue como conflicto y quede para revisar.
- Las operaciones de cada escritura se guardan en el teléfono con el `opId` de esa escritura, desde la revisión en la nube del 11 de diciembre. Se olvidan en el siguiente guardado o reintento cuando el Worker ya aceptó la escritura, así que en reposo queda a lo más la entrada del último guardado. Antes la llave era el parche y las entradas crecían sin límite: el texto anterior de este punto no era cierto. Si la app se cierra entre guardar las operaciones y encolar la escritura, esa entrada se borra en el siguiente guardado.
- Desde D-057, las filas anteriores escondidas que conservan pedidos no cuentan en el tope de 10 turnos a la vista; se guardan hasta 30 filas en total, sin borrar ni compactar ninguna. Con 30 filas guardadas, ya no se pueden cambiar horas con pedidos a horas que ninguna fila anterior tenga (unos 27 cambios así con el seed). El aviso lo dice con la verdad y solo pide quitar un turno si alguno se puede quitar. Volver a horas que una fila anterior tenía sigue sin agregar fila.
- La app anterior a #95 valida 10 filas en total: con más de 10 filas guardadas, un teléfono con esa versión no puede guardar precios ni reglas hasta actualizarse (D-057).
- Si la tienda llena a la vez las 30 zonas, las 60 fechas especiales y las 30 filas de turnos con nombres de 120 caracteres con acentos, el ajuste completo pasa de 32 KB y el guardado se rechaza con un texto técnico (`bad_fields:registro:tamaño`). Con 10 filas ya llegaba a 32,7 KB en ese extremo; con nombres usuales queda muy por debajo.
- La app anterior no conoce las fechas sin envío y puede ofrecer un turno en un festivo; el Worker solo avisa (D-018).
- El texto de la pregunta no dice «hace un momento»: el teléfono no sabe cuándo escribió el otro.

## Parte 2: pantallas

Rama `nube/p11-pantallas` (parte 1 más `sdd/issue-262-account-switch`).

| Prueba | Resultado | Detalle |
|---|---|---|
| Textos de la pantalla | PASS · Vitest | `deliveryRules.test.ts`, 10 pruebas: horas, días, resúmenes, fechas sin envío, avisos y la pregunta con los dos valores. |
| Deshacer horas nuevas | PASS · Vitest | `shift-unreplace`: la lista vuelve como estaba; si un pedido ya usa el turno nuevo, queda apagado y el aviso lo dice. |
| Revisión de Orquestador en Edge | Corregido | Aviso y «Deshacer» bajo su fila y con el foco; pregunta con ambos valores; «en tienda»; captura tras la animación. |
| Contrato de flujos | PASS | F-18 en `flows/registry.ts`; «Quitar», «Quitar turno» y «Quitar zona» con «Deshacer». |
| Regresión | PASS | App 890 pruebas en 74 archivos y 15 de scripts; Shared 146; Worker 177 en 19. TypeScript sin errores en los tres. OpenSpec estricto 21 de 21; `residency:state:check`, `residency:state:test` 33 y `design:test` 19. |
| Revisión en la nube: M1 | PASS · Vitest | `product/server/test/delivery.test.ts`: apagar, encender y volver a apagar el lunes sin red, con el otro teléfono adelante. Los dos teléfonos quedan con el lunes apagado y sin conflicto suelto. Con el código de `b60ad2b`, la cuenta queda con `[1,2,3,4,5,6]`. |
| Revisión en la nube: m1 | PASS · Vitest | Mismo archivo: tras 5 guardados aceptados solo queda la entrada del último. Con `b60ad2b` quedaban 5 entradas por parche. |
| Revisión en la nube: M2 | PASS · Vitest | `product/shared/test/delivery.test.ts`, 3 pruebas: 8 cambios de horario con pedidos que vuelven a horas anteriores terminan en 7 filas y sin error. La fila que vuelve y su «Deshacer» dejan la lista como estaba. Con 10 filas y ninguna quitable, el aviso no pide quitar una. `deliveryRules.test.ts` cuenta los turnos que «Quitar turno» puede quitar. Con `b60ad2b` fallan las 4. |
| Regresión tras la revisión en la nube | PASS | TypeScript sin errores en Shared, Worker y App. Vitest con `--maxWorkers=2`: Shared 149 en 13 archivos; Worker 179 en 19 y `respaldo.test.mjs` 7 de 7; App 891 en 74 y 17 de scripts. OpenSpec estricto 21 de 21. |
| Re-revisión en la nube: N1 | PASS · Vitest | `product/server/test/delivery.test.ts`, 2 pruebas: con la tienda listando los conflictos por `opId` (como IndexedDB) y «encender» al final, apagar, encender y volver a apagar el sábado deja el sábado apagado en los dos teléfonos; con la tienda listando al revés, renombrar A→B→C deja C sin pregunta falsa. Se reaplica por la posición de cada escritura en la lista de operaciones guardadas, que sigue el orden de guardado, así que memoria, SQLite e IndexedDB dan lo mismo. Con el código de `05ee4b1f` fallan las 2 (`expected [ 6 ] to not include 6` y `expected 1 to be +0`). La prueba del re-revisor (`server-zz-rr95.test.ts`) también pasa. |
| Re-revisión en la nube: m-N1 | PASS · Vitest | `deliveryRules.test.ts`: el «Deshacer» de unas horas que trajeron de vuelta una fila anterior cuenta solo los pedidos que la tomaron desde el cambio (`unreplaceOutcome`); sin ninguno, no deja aviso. Con `05ee4b1f` falla (`unreplaceOutcome is not a function`; la pantalla contaba los 12 pedidos viejos). |
| D-057 (tarea 2b.4) | PASS · Vitest | `product/shared/test/delivery.test.ts`, 5 pruebas nuevas: ocho cambios a horas nuevas aceptados con 3 turnos a la vista y 8 filas escondidas; validador de 10 a la vista y 30 en total; con 10 a la vista se cambian horas y agregar pide quitar uno hablando solo de los 10; «Deshacer» con 10 a la vista no pasa de 10; aviso honesto al tope de 30. `product/server/test/delivery.test.ts`: el Worker acepta 10 a la vista con 5 escondidas y 3 con 27, y rechaza 11 a la vista y 31 filas. Con `05ee4b1f` fallan las 6 de Shared (la sexta es la prueba de topes reescrita) y la del Worker. La prueba del re-revisor (`shared-zz-rr95.test.ts`) también pasa. Dos pruebas anteriores que fijaban el tope de 10 filas para cambiar horas se reescribieron con D-057. |
| Regresión tras la re-revisión en la nube | PASS | TypeScript sin errores en Shared, Worker y App. Vitest con `--maxWorkers=2`: Shared 154 en 13 archivos; Worker 182 en 19 (workerd imprime una línea `uncaught exception … Worker's code had hung` sin ninguna prueba fallida, igual que antes del arreglo); App 910 en 75 y 17 de 17 en `node --test` de scripts. OpenSpec estricto 21 de 21, `residency:state:check` PASS y `design:test` 19 de 19. |
| Recorrido en Edge de la re-revisión en la nube | SKIP | El aviso de tope de 10 a la vista, el de 30 guardados y el «Deshacer» de una fila que volvió no se recorrieron: la nube no tiene navegador. Queda para Orquestador. |
| Recorrido en Edge de la revisión en la nube | SKIP | El aviso de tope y la fila que vuelve no se recorrieron: la nube no tiene navegador. Queda para Orquestador. |
| Recorrido en Edge | SKIP | `scripts/test-delivery-rules.mjs` a 360 y 320 px, también con texto al 200 %: un día que se queda sin turnos, un turno con 3 pedidos que se apaga, copiar días, la pregunta entre dos teléfonos y zonas. Escrito en la nube sin navegador; le toca a Orquestador. |
| Capturas y revisión adversarial | SKIP | Orquestador. |
| `sdd:ready:propose` | SKIP | GraphQL bloqueado en la nube. |
