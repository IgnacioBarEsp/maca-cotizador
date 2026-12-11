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
- Las operaciones se guardan en el teléfono antes de encolar la escritura; si la app se cierra entre los dos pasos, queda una entrada sin uso que no cambia nada.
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
| Recorrido en Edge | SKIP | `scripts/test-delivery-rules.mjs` a 360 y 320 px, también con texto al 200 %: un día que se queda sin turnos, un turno con 3 pedidos que se apaga, copiar días, la pregunta entre dos teléfonos y zonas. Escrito en la nube sin navegador; le toca a Orquestador. |
| Capturas y revisión adversarial | SKIP | Orquestador. |
| `sdd:ready:propose` | SKIP | GraphQL bloqueado en la nube. |
