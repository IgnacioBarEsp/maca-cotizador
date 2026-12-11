# P-11 · Turnos, días sin envío y zonas (#95)

Ronda 1 de estructura y ronda 2 de la variante elegida, 11 de diciembre de 2026. Estado: **prototipo**. El orquestador
eligió B por delegación, con un ajuste (sección 8); Ignacio puede cambiarla. Aquí no hay código de la app; los prototipos usan solo los tokens de `product/app/src/ui/theme.ts` y datos
ficticios.

| Archivo | Qué es |
|---|---|
| [prototipo-a.html](prototipo-a.html) | A · De la casa: todo en Reglas, edición en el lugar |
| [prototipo-b.html](prototipo-b.html) | B · La semana primero (**recomendada**) |
| [prototipo-c.html](prototipo-c.html) | C · Una pantalla por regla |
| [prototipo-b-ronda2.html](prototipo-b-ronda2.html) | B · ronda 2, con el ajuste del orquestador (**elegida**) |
| `p11.css`, `generar.py` | Estilo compartido y el script que escribe los tres HTML (`python3 generar.py <carpeta>`) |

Cada HTML pone los marcos a 360 × 800, y el último repite la pantalla principal con el texto al 200 %.
**No capturé imágenes:** en este entorno no hay navegador. Las capturas para
`docs/residencia/private/diseno/galeria/P-11/` y la crítica externa quedan para el orquestador.

## 0. Antes de dibujar

**¿Se arregla con un dato o un nombre?** No. Ninguna pantalla escribe `shifts`, `zones` ni `noDeliveryDates`: hoy
cambiarlos pide una migración.

**Modelo mental de las floristas:**
1. Piensan por día y por turno: «el lunes salimos más tarde», «el domingo no hay envío». Así lo publica MACA en
   «¿Cómo comprar?» (E-007 H6, resumido en `shared/src/domain/seed.ts`).
2. Los festivos se deciden fecha por fecha, y en la práctica hay excepciones (D-018, E-007 H5).
3. La zona solo sugiere el costo; el costo real se escribe en cada pedido (D-027).

**Flujo.** No existe. Se propone **F-18 «Turnos, días sin envío y zonas»**, en Ajustes. Su tira, para la variante B,
está en la sección 5. Se agrega a `10-flujos.md` y a `flows/registry.ts` en el change que la programe.

## 1. Lo que hay hoy en `main` (715a1b0)

- `setting.shifts` es una lista JSON `[{id, label, start, end, weekdays}]`, con 10 como máximo. `zones` admite 30 y
  `noDeliveryDates`, 60 (`dictionary.ts:238-245`).
- `isShift` e `isZone` no rechazan llaves extra dentro de cada fila. En cambio, `validateRecord` sí rechaza una llave
  desconocida de primer nivel en cualquier entidad (`dictionary.ts:464-467`).
- El asistente del pedido filtra los turnos solo por día de la semana (`OrderWizard.tsx:145`). **Nadie lee
  `noDeliveryWeekdays` ni `noDeliveryDates`:** el domingo no tiene envío solo porque ningún turno lo incluye.
- El pedido guarda solo `shiftId`. El detalle, el recibo y los recordatorios buscan el nombre y las horas en el ajuste
  actual (`OrderDetail.tsx:43`, `OrderReceiptScreen.tsx:33`, `useSession.ts:150`). La agenda busca la zona por
  `zoneId` y, si no la encuentra, usa la colonia o «Domicilio en el pedido» (`agenda.ts:85-89`).
- En el servidor, `setting` se fusiona por campo, y una lista cuenta como un solo campo: gana la última escritura.
  Solo los precios exigen `baseRevision` (`sync.ts:262-276`).
- La app vieja valida el ajuste completo antes de guardar precios o reglas (`catalog/repository.ts:481`) y valida
  cada pedido al leerlo (`order/repository.ts:107`).

## 2. Tres estructuras

Los toques se estimaron sobre el prototipo; no son una medición. Se empieza en Ajustes, y tocar un campo y elegir la
hora cuentan un toque cada uno.
- **Caso usual:** cambiar la hora en que termina un turno.
- **Caso largo:** lo anterior, más una fecha sin envío y una zona nueva con su costo.
- **Cerrar un día:** que el lunes quede sin envío.

| | A · Todo en Reglas | B · La semana primero | C · Una pantalla por regla |
|---|---|---|---|
| Dónde vive | Debajo de la vigencia y el anticipo, en tres secciones | Reglas → «Días y horas de envío» (semana, fechas y turnos) y «Zonas de envío» | Reglas → tres filas, cada una con su pantalla |
| Dónde se edita | En la fila, que se abre ahí mismo | Hoja corta del día (interruptores) y hoja corta del turno | Hoja corta en cada pantalla |
| Usual · largo | **5 · 13** | 6 · 16 | 6 · 18 |
| Cerrar un día | 7 | **6** | 8 |
| Al 200 % | Unas cuatro pantallas de alto | La semana llena la primera vista; el resto baja | Pantallas cortas |

### A · De la casa: todo en Reglas

Cuatro preguntas:
- **Huecos y acciones lejos:** no hay huecos, pero «Guardar reglas» de la vigencia y el anticipo convive con tres
  guardados más en la misma pantalla. Al 200 %, las zonas quedan a cuatro pantallas del título.
- **Patrón fuera de su alcance:** el editor en línea captura 4 datos (nombre, dos horas y días). La regla 9 manda eso a
  una hoja corta.
- **Un símbolo, dos significados:** no.
- **Familia:** sí, la de «Fechas especiales» en Ajustes.

Reglas: rompe la **1** (cuatro tareas en una pantalla) y la **9**. Es la que menos toques pide.

### B · La semana primero (recomendada)

Cuatro preguntas:
- **Huecos y acciones lejos:** no. Cada día y cada turno se tocan donde se leen. «Agregar fecha» y «Agregar turno»
  quedan al final de su lista.
- **Patrón fuera de su alcance:**
  - Elegir varios días no tiene patrón en la tabla 3: la «Fila con check» es para elegir una sola opción. Se
    proponen las **fichas de días** como `[Local]`.
  - La hoja del día usa interruptores, como Preferencias.
- **Un símbolo, dos significados:** no. Quité el «›» de las filas que abren una hoja; queda solo donde se va a otra
  pantalla.
- **Familia:** sí. Usa la crema plana, divisores entre los 7 días (regla 2), un solo botón de contorno por hoja y nada
  dorado. El moño queda solo en Reglas.

Reglas: no rompe ninguna. Agrega un patrón local (fichas de días). Se parece al horario por día con horas especiales
para festivos que usan los perfiles de negocio en los mapas. Es un patrón conocido; no lo consulté hoy.

Riesgo: los días de un turno se cambian por dos caminos, la hoja del día y la del turno. Los dos escriben el mismo
dato y la semana se redibuja al cerrar la hoja, así que no se contradicen. Hay que comprobarlo en la ronda 2.

### C · Una pantalla por regla

Cuatro preguntas:
- **Huecos y acciones lejos:** Reglas y «Días sin envío» quedan casi vacías. El domingo sin envío se explica en una
  pantalla, pero se cambia en otra («Ver turnos»).
- **Patrón fuera de su alcance:** ninguno, aparte de las mismas fichas de días.
- **Un símbolo, dos significados:** no.
- **Familia:** sí, la de Precios y descuentos.

Reglas: no rompe ninguna. Es la más predecible, pero la que más toques pide, y para ver un día hay que cruzar dos
pantallas.

### Recomendación: B

Responde la pregunta que hacen la florista y la clienta: «¿qué sale el sábado?». Además:
- un día sin turnos se lee como «Sin envío», en vez de quedar escondido en las fichas de cada turno;
- dos turnos que se cruzan se ven en la fila de su día;
- cerrar o abrir un día cuesta 6 toques;
- capturar un turno sigue en una hoja corta (regla 9).

Pierde contra A por uno a tres toques, a cambio de no romper las reglas 1 y 9. C queda de respaldo.

## 3. Casos difíciles (valen para las tres)

### Un pedido apartado en un turno que cambia o se apaga

Si las horas se cambian en el mismo turno, cambia lo que se le prometió a la clienta, porque el pedido solo guarda el
id. La propuesta:
- **Cambiar el nombre o los días:** el turno conserva su id. Los pedidos apartados conservan su turno y sus horas;
  quitar un día solo deja de ofrecerlo en pedidos nuevos.
- **Cambiar las horas cuando hay pedidos futuros en ese turno:** se guarda un turno nuevo (id nuevo, en la misma
  posición). El anterior queda apagado con `off: true`, `weekdays: []` y `replacedBy`. Los pedidos siguen apuntando al
  anterior y conservan su horario. Sin pedidos futuros, se edita en el lugar.
- **Apagar:** `off: true`, `weekdays: []` y `lastWeekdays` para poder encenderlo como estaba. Un turno que ningún
  pedido usa se puede quitar con «Quitar turno»; uno con pedidos solo se apaga.
- **Después de guardar:** el aviso dice «4 pedidos ya apartados en Tarde conservan 4:00 a 7:00 p. m.», con «Ver
  pedidos» y «Deshacer». No se mueven pedidos: moverlos cambia lo prometido, y eso se hace en el pedido (P-01).
- **Editar un pedido de un turno apagado:** el asistente debe seguir mostrando su turno elegido. Hoy lo perdería,
  porque filtra por día.
- **Agregar una fecha sin envío o cerrar un día que ya tiene pedidos:** el aviso dice cuántos hay, y siguen apartados.
  D-018 avisa; no bloquea.

### Dos teléfonos editan a la vez

Hoy la segunda escritura borra la primera sin aviso. La propuesta es escribir turnos, fechas y zonas con
`baseRevision`, como los precios:
- Cada cambio es una operación pequeña sobre una fila (agregar, cambiar, apagar o quitar, por id).
- Si el servidor responde `stale_revision`, la app aplica la misma operación sobre la lista nueva y reenvía, sin
  preguntar.
- Solo si la otra persona cambió la misma fila, la hoja muestra las dos versiones: «En el otro teléfono la dejaron en 4:00 a 8:00 p. m.»,
  con «Conservar la otra» (azul) y «Usar la mía».
- Sin conexión, la operación espera en la cola y se aplica sobre la lista nueva al llegar.

### Un día sin turnos, o dos turnos que se cruzan

- **Un día sin turnos es un día sin envío.** El día sin envío de cada semana sale de los turnos; no es un segundo dato.
  `noDeliveryWeekdays` se escribe igual a esa cuenta para que el registro no se contradiga, aunque hoy nadie lo lee.
  Ese día se puede recoger en tienda.
- **Dos turnos que se cruzan:** se permite y se avisa en la hoja («Se cruza con Tarde de 4:00 a 4:30 p. m.»), porque
  puede haber dos repartidores. Que un turno termine antes de empezar sí se bloquea, porque es un dato imposible. La
  lista se ordena por hora de inicio.

### Deshacer al quitar un turno o una zona

- Quitar es inmediato, y la fila dice «Quitaste Zona Sur · Deshacer» hasta salir de la pantalla, como en P-03 y P-04.
  Deshacer vuelve a escribir la fila con su mismo id y en su posición, así que no falla aunque otro teléfono ya haya
  sincronizado.
- **Turno con pedidos:** no se quita, solo se apaga.
- **Zona con pedidos:** se puede quitar. El pedido conserva su costo (`shippingCents`) y su domicilio, y la agenda ya
  cae a la colonia.
- Las fechas sin envío que ya pasaron se limpian al guardar, para no llegar al tope de 60.

## 4. Servidor y versión anterior

**Cambios:**
1. `shared/src/domain/dictionary.ts`: `isShift` valida `off` (booleano), `replacedBy` (id) y `lastWeekdays`, y exige
   que `start` sea menor que `end`. **No se agrega ningún campo de primer nivel** a `setting` ni a `order`.
2. `server/src/sync.ts`: un update de `setting` que toque `shifts`, `zones`, `noDeliveryWeekdays` o `noDeliveryDates`
   exige `baseRevision` y responde `stale_revision` si no coincide. Es el mismo camino que ya usan los precios.
3. Sin migración: el seed de `0003_seed_setting.sql` sigue siendo válido.
4. En la app (otro change): el lector de turnos omite los apagados al ofrecer, el asistente respeta `noDeliveryDates`
   y conserva el turno del pedido aunque esté apagado.

**¿Sigue funcionando la versión anterior de la app?** Sí, para leer y para apartar:
- Filtra los turnos por día, y un turno apagado tiene `weekdays: []`: nunca lo ofrece.
- Los pedidos viejos encuentran su turno por id, y las llaves nuevas dentro de cada turno no las rechaza su validador.
- Nunca escribe turnos ni zonas, así que no le afecta que el servidor pida `baseRevision` para ellos. Sus otros
  guardados de ajustes suben la revisión, y la app nueva vuelve a aplicar su cambio encima.

Tres límites mientras haya teléfonos con la versión anterior:
- **Topes:** la app vieja valida el ajuste completo antes de guardar precios o reglas. Si la lista pasa de 10 turnos
  (contando los apagados), de 30 zonas o de 60 fechas, ese teléfono ya no puede guardar precios. La app nueva no deja
  pasar 30 zonas ni 60 fechas. Desde D-057 sí puede guardar más de 10 filas de turnos (hasta 30, contando las anteriores
  escondidas que conservan pedidos), así que un teléfono con la versión anterior deja de poder guardar precios en cuanto
  hay más de 10 filas, hasta que se actualiza.
- **El pedido no guarda una copia del turno:** una llave nueva en `order` haría ese pedido ilegible en la app vieja.
  Por eso se conservan los turnos apagados en vez de copiar el horario al pedido.
- **Festivos:** la app vieja no conoce las fechas sin envío y puede ofrecer turnos en un festivo. Como D-018 solo
  avisa, se acepta mientras se actualiza.

## 5. Tira de F-18 (variante B, ya con la ronda 2)

| Paso | Pantalla | Acción | Dónde | Queda |
|---|---|---|---|---|
| 1 | Ajustes | «Reglas de tus cotizaciones» | Pantalla | Reglas |
| 2 | Reglas | «Días y horas de envío» o «Zonas de envío» | Pantalla | La semana o las zonas |
| 3 | Días y horas | Tocar un día; un interruptor por turno, «Agregar turno» o «Copiar a otros días»; «Listo» | Hoja corta | El día con sus turnos |
| 4 | Días y horas | Tocar un turno; nombre y horas; «Guardar turno» | Hoja corta | El turno y su aviso de pedidos |
| 5 | Días y horas | «Agregar fecha»; la fecha; «Agregar fecha» | Hoja corta | La fecha y su aviso de pedidos |
| 6 | Zonas | «Agregar zona»; nombre y costo; «Guardar zona» | Hoja corta | La zona |

- **Lo que viaja:** nada entre pasos.
- **Salir o deshacer:** «‹ Atrás» o «Cancelar» antes de guardar; «Deshacer» en el lugar de lo quitado y en el aviso de
  pedidos.
- **Acciones que borran:** «Quitar turno», «Quitar fecha» y «Quitar zona» se deshacen ahí mismo, sin confirmar.
- **Toques:** 6 en el caso usual y 16 en el largo (estimados).

## 6. Fuera de esta parte

- Fechas con envío en un día cerrado (`specialDates`). Al programarlas conviene llamarlas «Fechas con envío»: «Fechas
  especiales» ya nombra los recordatorios del teléfono en Ajustes.
- La hora de corte para cambiar de turno.
- Zonas por mapa.
- Mover pedidos de turno.
- Las demás reglas con aviso y motivo de #95.

## 7. Borrador de la fila de galería (la pega el orquestador)

| P | Pantalla y flujo | Variantes | Elegida | Quién y por qué | Críticas externas | Regla que rompe | Estado |
|---|---|---|---|---|---|---|---|
| P-11 | Turnos, días sin envío y zonas (F-18) | A casa: todo en Reglas · B la semana primero · C una pantalla por regla | B′ | Delegación (orquestador). Responde «¿qué sale el sábado?», hace visible el día sin envío y los cruces, y cierra un día en 6 toques (estimados). Ronda 2: los días de un turno se cambian solo en la hoja del día, y cada día nombra sus turnos. | Pendiente. | [Local] Fichas de días para igualar otros días a uno. | prototipo |

## 8. Ronda 2 de B (elegida)

El orquestador eligió B con un ajuste: **los días de un turno se cambian en un solo lugar, la hoja del día.** También
pidió el nombre del turno en cada fila de la semana y el caso de dos teléfonos. Prototipo:
[prototipo-b-ronda2.html](prototipo-b-ronda2.html), con los marcos R1 a R8.

### Qué cambió

- **La semana nombra sus turnos.** Cada día lleva una línea por turno, «Tarde · 4:00 a 7:00 p. m.». El domingo dice
  «Sin envío» (R1).
- **La hoja del turno ya no tiene días.** Guarda nombre, hora de inicio y hora de fin, y apagar o quitar. Debajo del
  nombre dice cuándo sale («Sale de lunes a sábado») como dato, sin control (R5).
- **Un turno nuevo nace en un día.** «Agregar turno» queda al final de los interruptores de la hoja del día. La misma
  hoja cambia de contenido a nombre y horas; no se abre otra hoja encima (R3, regla 10). Al guardar, el turno sale ese
  día y vuelve encendido a la lista de la hoja. En la lista de Turnos de la pantalla ya no hay «Agregar turno», para
  que no nazca un turno sin días.
- **Igualar otros días a uno (decidido en la ronda 2b).** «Copiar a otros días», en la misma hoja, deja los días que
  se elijan **iguales** a ese día: **reemplaza** sus turnos, no los suma (R4 y R4b). Antes del toque, la hoja dice lo
  que se va («El sábado deja de tener Sábado temprano. Sus 2 pedidos apartados lo conservan.»). El botón lo dice
  con su verbo, «Igualar 4 días», y después queda «Miércoles a sábado quedaron igual que el martes» con «Deshacer».
  Por qué reemplazar y no sumar:
  - El resultado se lee de un vistazo: las filas de esos días quedan idénticas a la del día de origen. Sumar deja
    cada día distinto, y hay que revisar fila por fila qué quedó.
  - Sumar puede meter cruces sin que se note. Si se suma el martes al lunes, el lunes queda con Mañana y Mañana de
    lunes, que se cruzan.
  - Lo que se pierde no se esconde: se nombra antes del toque, se deshace en uno, y los pedidos apartados conservan su
    turno, porque el turno sigue existiendo; solo deja de ofrecerse ese día.
  - Para agregar un turno a días que ya tienen otros, el camino corto sigue siendo el interruptor de cada día.

  Sin esta acción, un turno nuevo de martes a sábado sube de 17 a 23 toques.
- **El cruce se avisa en la hoja del día,** que es donde ocurre: «Mañana y Mañana de lunes se cruzan de 12:00 a
  2:00 p. m.» (R2). Se puede guardar igual.

### Toques (estimados sobre el prototipo, desde Ajustes)

| Caso | Ronda 1 | Ronda 2 |
|---|---|---|
| Cambiar la hora en que termina un turno | 6 | 6 |
| Cerrar el lunes | 6 | 6 |
| Turno nuevo de martes a sábado | 14 | 17 (con «Igualar 4 días») |
| Largo: un turno, una fecha y una zona | 16 | 16 |

El turno nuevo cuesta 3 toques más; a cambio, los días de un turno se ven y se cambian en un solo sitio.

### Dos teléfonos

Cada cambio viaja como una operación pequeña:
- nombre u horas de un turno, por su id;
- un turno que sale o no sale un día, por turno y día;
- turno nuevo, apagado o quitado;
- fecha o zona agregada, cambiada o quitada.

El servidor exige `baseRevision` para estos campos (sección 4). Si responde `stale_revision`, la app aplica la misma
operación sobre la lista nueva y reenvía, sin preguntar:
- **Cambios en filas distintas,** o en el mismo turno en días distintos: entran los dos y no se pregunta nada.
- **Los dos hicieron lo mismo:** no cambia nada.
- **El otro teléfono cambió las horas y creó un turno nuevo:** la operación sigue `replacedBy` y se aplica al turno
  vigente.
- **Los dos cambiaron el mismo dato con valores distintos** (las horas de Tarde, o si Tarde sale el lunes): la hoja
  muestra la otra versión, «En el otro teléfono dejaron Tarde en 4:00 a 8:00 p. m. hace un momento», con «Conservar
  la otra» (azul, la que conserva) y «Usar la mía» (R5).
- **El otro teléfono quitó el turno:** «En el otro teléfono quitaron Tarde», con «Volver a ponerlo».
- **Sin conexión:** la operación espera en la cola. Si al llegar hace falta preguntar y la hoja ya se cerró, la
  pregunta queda bajo la fila del turno en «Días y horas de envío» hasta que se responda.

### Cuatro preguntas (ronda 2)

- **Huecos y acciones lejos:** no. «Agregar turno» y «Copiar a otros días» viven junto a los interruptores que mueven.
- **Patrón fuera de su alcance:**
  - El «+» al final de la lista de la hoja agrega una fila igual a las demás.
  - La hoja del turno captura 3 datos.
  - «Copiar a otros días» captura uno solo (los días), por debajo de los 2 a 4 de la hoja corta; se acepta porque
    vive dentro de la hoja del día y no abre otra.
  - Las fichas de días quedan solo para igualar días: `[Local]`.
- **Un símbolo, dos significados:** no. El interruptor dice «sale este día»; la ficha dice «dejar este día igual».
- **Familia:** igual que en la ronda 1.

Reglas: no rompe ninguna. La hoja que cambia de contenido cumple la regla 10, porque no se apila.

### Lo que no cambia

Los casos difíciles de la sección 3, los cambios del servidor y la compatibilidad de la sección 4, y las zonas (B6 de
la ronda 1).

### Horas que no se parten

Una hora nunca se parte entre líneas: «4:00», «p.» y «m.» van unidos por espacio duro (U+00A0). Los prototipos ya lo
hacen en todas las horas. En la app basta con armar cada hora con `formatShopClockTime`
(`product/app/src/catalog/format.ts`), que ya usa ese espacio. Un rango («4:00 a 7:00 p. m.») solo puede partirse
después de la «a».

### Cuándo se programa

Cuando P-07 esté en `main`; todavía no. La variante y esta ronda quedan en `nube/95-turnos-zonas`, sin PR.
