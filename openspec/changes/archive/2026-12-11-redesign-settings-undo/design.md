## Context

P-07 rediseña F-12, F-14 y «Quitar aviso» de F-16 en [10 Flujos](../../../../docs/residencia/ux/10-flujos.md). La línea base está en [brownfield-baseline.md](brownfield-baseline.md). La variante «C en Ajustes» se eligió por delegación: conserva el lugar que Ignacio aprobó en [#135](https://github.com/IgnacioBarEsp/maca-cotizador/issues/135) («Ajustes A»), el interruptor por fecha de C y el «Deshacer» en su lugar de A.

## Goals / Non-Goals

Objetivo: que nada de Ajustes se pierda por un toque y que las fechas se vean de la misma familia que las demás filas. No se sacan de Ajustes ni se sincronizan, y no cambian los cumpleaños (134-B), el orden de la cuenta (#174), el modo oscuro (#136), «Calcular porcentaje» ni el Worker.

## Decisions

| Decisión | Por qué |
|---|---|
| Las fechas son la última fila del tablero | Su lista crece hacia abajo y no mueve Precios ni las demás filas. |
| Con el general apagado no hay interruptores de fecha | Así nunca hay una fecha «encendida» que no avisa. Cada una recuerda su elección. |
| Una línea fina separa el nombre del interruptor | El nombre abre la fecha y el interruptor la apaga, como en los ajustes de Android. Con texto grande la línea se quita para que el nombre no se parta. |
| Las fechas de México solo se apagan | Apagar cubre lo que se buscaba al quitarlas y hace innecesario «Restaurar fechas de México». «Volver al 25 de diciembre» regresa una sola fecha. |
| Un campo para el día, «15 de mayo» | Es como lo escribe la florista; el alta baja de 5 a 4 toques. |
| «Deshacer» sin reloj, hasta salir | Aquí nada apura, y una cuenta de segundos castiga a quien lee despacio o usa TalkBack. |
| Quitar una fecha propia se escribe al momento; quitar un aviso, al salir | La fecha debe dejar de avisar ya, y son dos datos que se vuelven a escribir. Un aviso puede llevarse una ficha entera. |
| El aviso dice «Borrar» con el nombre solo si borra | La etiqueta sale de la misma función que decide en el motor, `discardErases`. |
| Precios y reglas nunca se borran | Son un solo ajuste que MACA siempre tiene; su aviso dice «Quitar aviso» aunque nunca hayan llegado a la cuenta (r2-5). |
| Todos los títulos de pantalla crecen hasta 130 % | A 320 px un título de 28 px más grande parte palabras. Es la alternativa A de #190 aplicada a los títulos: el resto del texto sí llega al 200 % (r2-1, r2-2). |
| «Deshacer» una fecha solo con lugar para ella | Con la lista llena otra vez, «Deshacer» se iría sin devolver la fecha; por eso ya no se ofrece (r2-3). |

### Una sola clave para las fechas

`maca-special-dates-v2` es la única clave que esta versión escribe: todas las fechas, con nombre, día e interruptor, en una sola escritura. Si esa escritura falla, el guardado falla y nada cambió (r4).

- **Lo ya guardado:** `maca-special-dates-v1` se lee una sola vez, cuando la clave nueva no existe, para traer lo que haya. Cada fecha que traiga avisa; una de México que no está fue quitada antes y vuelve apagada. Esa clave no se vuelve a escribir ni a comparar.
- **Clave dañada:** se rescata cada fecha que todavía se puede leer, aunque el texto esté cortado. Si no queda ninguna, vuelven las de fábrica con el interruptor general apagado. En los dos casos la lista dice «No pude leer todas tus fechas guardadas. Revísalas: lo que cambies se guarda de nuevo.» y nada se escribe hasta que ella guarde algo.
- **Límite:** las 30 son las propias; las de México no cuentan. El tope se aplica al agregar, nunca al leer: si hay más guardadas, se conservan todas y solo se impide agregar otra. Con 30 la pantalla dice por qué no cabe otra en una sola línea. «Deshacer» respeta el mismo límite: con un solo lugar, el segundo dice que no volvió.
- **Segundo teléfono:** cada uno guarda sus fechas. No hay nada que sincronizar ni que se contradiga.

**Decisión: no se promete volver a la versión anterior.** Las rondas 1 a 3 mantenían una copia en `maca-special-dates-v1` para que la versión anterior siguiera leyendo las fechas, con un sello y una conciliación al abrir. La cuarta revisión encontró tres Major que nacían de esa convivencia. Se quitó la copia porque nadie puede volver: Android exige desinstalar la app para instalar una versión anterior, y eso borra sus datos; en la web la versión anterior no tiene avisos de fechas. La compilación `7959e9d`, que repartía las fechas en otras claves, no llegó a ningún teléfono, así que sus claves no se importan.

### Qué pasa con un aviso mientras «Deshacer» está abierto

| Caso | Resultado |
|---|---|
| Sale de la pantalla o cambia de pestaña | Se escribe |
| MACA se bloquea y vuelve | Nada se escribe; «Deshacer» sigue ahí |
| La app pasa a segundo plano o se cierra | Nada se escribe; el aviso vuelve al abrir |
| Entra otra cuenta o se desconecta el teléfono | Nada se escribe: la acción va atada al `dataScope` del toque |
| La ficha cambió y ahora la acción borraría sin haberlo dicho | No borra y el aviso se queda |
| Llega otro aviso de la misma ficha, o se vuelve a guardar | El aviso se muestra de nuevo y se pregunta otra vez; salir no borra |
| La ficha tiene varios rechazos | Son un solo aviso, con un «Borrar» y un «Deshacer» que los regresa todos |
| Una cotización, un pedido o un ramo nombra la ficha | Nunca se borra: la acción dice «Quitar aviso» |
| La escritura al salir falla | El aviso sigue en la lista y el mensaje dice «No pude quitar ese aviso.»; si todo va bien, no toca el mensaje de la pantalla nueva |

Precios y reglas son un solo ajuste que siempre existe. `discardErases` nunca lo borra: su aviso dice «Quitar aviso» y el ajuste se queda en el teléfono, aunque nunca haya llegado a la cuenta (r2-5).

### Ajustes respecto de la maqueta

- «sigue Navidad» pasó a «próxima: Navidad», por la crítica externa: se leía como navegación.
- Cada aviso dice en una línea si la ficha está solo en este teléfono o si la cuenta conserva lo guardado.
- «Borraste Ramo Luna.» pasó a «Ramo Luna se borra al salir de aquí.»: mientras «Deshacer» está abierto, todavía no se borra. «Quitaste el aviso de …» se queda, porque el aviso sí salió de la pantalla.
- «Agregar precio» y «Guardar precios» siguen la ronda 2: el primero lleva su nombre y el segundo va de contorno.
- Con texto grande, el precio de «Precios y descuentos» baja bajo el nombre: a 320 px y 200 % partía palabras y cifras.

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | [P-07](../../../../docs/residencia/ux/11-galeria.md#pantallas) «C en Ajustes», con los ajustes de la ronda 2. gemma-4-26b local revisó 13 capturas. |
| Huecos y distancia | La lista crece hacia abajo; cada «Deshacer» queda donde estaba lo que se quitó. |
| Alcance de los patrones | Hoja corta de dos datos y un botón de contorno; interruptor con nombre en sans, el de Preferencias. |
| Símbolos | Un solo dorado, el moño. El interruptor siempre es «te avisa». Rojo solo en «Borrar …». |
| Familia | La fila general usa la serif y el dato de las demás; sin cajas ni botón lleno. |

Regla que se rompe: la 1, una tarea por pantalla, por la aprobación de «Ajustes A».

### Correcciones de las dos revisiones adversariales

Las dos revisaron `7072592` desde un contexto limpio. Primera: 0 Blocker, 2 Major, 9 Minor y 2 Question. Segunda: 0 Blocker, 0 Major y 8 Minor. Cada corrección con datos o cálculo tiene una prueba que falló antes.

| Hallazgo | Respuesta |
|---|---|
| M1 · «Deshacer» no conservaba un ramo con dos avisos | Corregido. Un aviso por ficha, y el motor solo borra si ningún otro aviso, cambio en camino o registro la nombra. |
| M2 · Precios partía cifras al 200 % | Corregido. Desde 130 % de texto «costo × 2.60» baja bajo el nombre y «Vendes en» y «ganas» van en dos líneas. Los números de las dos reglas crecen hasta 1.2. El título de pantalla crece hasta 1.3 (36 px): más grande parte «descuentos» y «cotizamos hoy?» a 320 px. |
| «Agregar precio» tiraba el borrador descartado | Corregido. Solo un cambio real lo reemplaza. |
| «Deshacer» de «Descartar cambios» al cambiar de pestaña (m7) | Se decidió que cambiar de pestaña es salir, como en fechas y avisos. El bloqueo lo conserva. |
| «próxima» nombraba una fecha cuyo aviso ya pasó | Corregido. Es la que avisará primero. |
| Límite de 30, también en «Deshacer» (m1, m2) | Corregido, ver «Una sola clave para las fechas». |
| Copia de una fecha encendida en la clave de apagadas (m3) | Corregido; desde la ronda 4 no hay clave de apagadas, ver «Una sola clave para las fechas». |
| Mensaje de la pantalla nueva borrado y error genérico (m4) | Corregido, ver la tabla anterior. |
| Cotización o pedido con una clienta borrada (m5) | Corregido en el teléfono. El Worker sigue sin validar `clientId` de una cotización; queda fuera de este change. |
| El precio quitado volvía a otra línea (m6) | Corregido. La línea y el lugar salen de la misma lista. |
| Clave de avisos dañada encendía fechas apagadas (m8) | Corregido, ver «Una sola clave para las fechas». |
| Dos fechas con el mismo nombre suenan igual en TalkBack | Corregido. El interruptor dice también el día. |

**Preguntas**

- **Avisos bloqueados por Android.** Se acepta que los interruptores sigan encendidos: guardan la elección de la florista. La línea bajo el general dice qué permitir.
- **Día escrito.** Se aceptan «1ro», «1º» y «primero de enero». Un año se rechaza porque la fecha se repite cada año. «mayo 15» se rechaza con el ejemplo del orden correcto.

**Se queda igual**

- Si un ramo nuevo rechazado se vuelve a guardar, se envía como edición y el servidor contesta `unknown_record`. El aviso vuelve y nada se pierde. Viene de antes y se arregla en el motor de guardado, no aquí.
- Si se quita el aviso de una ficha que otro registro usa, la ficha queda en el teléfono sin llegar a la cuenta hasta que se vuelva a guardar.

### Correcciones de la tercera revisión

Orquestador revisó `7959e9d`: 0 Blocker, 3 Major y 4 Minor. Las tres Major venían de repartir las fechas en tres claves; se resolvieron con una sola clave nueva, sin agregar otra. Las pruebas nuevas de fechas fallan 4 veces con el código de `7959e9d`. Las tres primeras respuestas de esta tabla dependían de la copia para la versión anterior; la cuarta revisión quitó esa copia y las reemplaza.

| Hallazgo | Respuesta |
|---|---|
| Fecha cambiada: con 30 propias, «Navidad del taller» (20 de diciembre) volvía como «Navidad», el 25 | Corregido. Lo que no cabía en la copia vuelve de la clave nueva con su nombre, día e interruptor. |
| Aviso revivido: la versión anterior restauró Navidad, la florista la quitó y al volver aparecía encendida | Corregido. Si la copia muestra que restauró y la fecha no está, vuelve apagada. |
| Aviso perdido: un corte después de la tercera clave apagaba Día de la Mujer | Corregido. Una sola escritura guarda todo; la copia cortada se reconoce y se reescribe al abrir. |
| «Deshacer» dos veces con un solo lugar aceptaba el segundo en falso | Corregido. El segundo dice «No volvió …: ya tienes 30 fechas tuyas.» |
| Agenda sin tope de título | Corregido. El día de Agenda ya mide 51 px y no crece; el tope es obligatorio en el componente y una prueba revisa cada título con filtro. |
| F-16 describía mal cuándo aparece «Borrar»; F-14 decía «dato» | Corregido en el registro y en 10 Flujos. |
| La galería decía «fusionada» y que las cuatro acciones tenían «Deshacer» | Corregido: «programada», y «Restaurar fechas de México» desaparece. |
| `test-catalog-tabs.mjs` esperaba 42 px | Corregido a 36.4 px, el tope de 1.3. |

### Correcciones de la cuarta revisión

Codex revisó `d695fb7`: 3 Major, los tres por convivir con la versión anterior, y ajustes visibles. Se resolvieron quitando la copia, no agregando reglas. Las pruebas nuevas de fechas fallan 8 veces con el código de `d695fb7`.

| Hallazgo | Respuesta |
|---|---|
| La copia para la versión anterior, con su sello y la conciliación al abrir | Quitada. Una sola clave; la vieja solo se importa cuando la nueva no existe. |
| Una clave nueva dañada caía a la copia | Corregido. Se rescatan las fechas válidas, o vuelven las de fábrica con el general apagado, con aviso de revisar y sin escribir hasta que ella guarde. |
| El tope de 30 cortaba al leer | Corregido. Se aplica solo al agregar. |
| La especificación prometía volver a la versión anterior | Quitado, con la decisión y su razón. |
| «Ya tienes 30 fechas tuyas» salía dos veces | Corregido: una sola línea. |
| F-16 y la cuenta de «Deshacer» en 10 Flujos | Corregido: tres de las cuatro acciones sin vuelta atrás tienen «Deshacer»; la cuarta desaparece. |
| Faltaba la variante B en la galería | Agregada, con por qué se descartó. |
| El recorrido de Edge fallaba con «El foco quedó en null» | Corregido. `bringBackSpecialDate` del fixture devuelve si la fecha volvió. |

### Para #222: cerrar la cuenta no borra las fechas

Cuando la cuenta desconecta el teléfono, `useSession.ts` borra los registros y la credencial, pero no `maca-special-dates-v2` ni la `maca-special-dates-v1` que dejó una versión anterior. «Borrar lo de este navegador» (`forgetLocalData`) tampoco. Los nombres de las fechas propias pueden ser personales y el aviso dice que «se borró lo guardado en él». La limpieza vive en [#222](https://github.com/IgnacioBarEsp/maca-cotizador/issues/222), rama `sdd/issue-222-device-retention`: debe vaciar las dos claves, el estado en memoria y los recordatorios `maca-fechas-`. La primera clave ya se quedaba antes de este change.

## Risks / Trade-offs

- Quitar una fecha propia y cerrar la app pierde el «Deshacer». Se acepta: son un nombre y un día.
- Si guardar falla al salir de la cuenta, el aviso sigue en la lista y hay que volver a tocarlo.
- En la web, Precios y Tu cuenta conservan casi todo su texto en tamaño fijo; el tablero, las fechas, la hoja y los títulos sí crecen con el navegador. En el teléfono crece todo, con los topes anotados.
- El tope del título de pantalla es del componente compartido y se ve en todas las pantallas cuando el texto pasa de 130 %. Desde r2-1 también lo llevan Bienvenida, Cotizaciones, la ficha del ramo, la del insumo y Catálogo; una prueba revisa que ningún texto de 28 px quede sin él.

## Dependencia con P-06

[#253](https://github.com/IgnacioBarEsp/maca-cotizador/issues/253) ya está en `main`. Al fusionarlo, este change puso al día `registry.ts`, 10 Flujos y la galería, y `flowContract.test.ts` pasa.

## Evidencia local

Verificación del 11 de diciembre de 2026 en `sdd/issue-256-settings-undo` y, tras la segunda revisión, en `nube/256-settings-undo` y `nube/256-archivo-e059`, con datos ficticios. El recorrido P-07 en Edge es anterior a las correcciones de las rondas 2 a 4 y se repite antes del PR.

| Validación | Resultado |
|---|---|
| TypeScript | PASS. App, Shared y Worker sin errores. |
| Vitest | PASS. App 769 de 769 en 61 archivos tras la ronda 4 y la fusión con `main` en `465f043`, con `flowContract.test.ts` en verde. Shared 125 PASS. Pruebas de scripts 9 PASS. Worker 155 PASS antes de la ronda 2; este change no toca el Worker. |
| Recorrido P-07 en Edge | PASS. `test-settings-undo.mjs`, 20 pasos en cada tamaño antes de la ronda 4; la ronda 4 agrega el paso de la clave dañada: 360 × 800 al 100 %, 320 × 640 al 200 % y 360 × 800 al 200 %. Cero errores de consola, ninguna palabra ni cifra partida, ningún texto sobre el margen. |
| Qué se simuló en el texto al 200 % | Edge no tiene el `fontScale` de Android. `scaleEveryText` multiplica los tamaños en `rem` y también los escritos en px, y respeta los topes. Precios se midió además al 115, 130 y 145 % y con precios de miles. No se midió en un teléfono. La evidencia anterior solo escalaba `rem` y no medía Precios ni Tu cuenta. |
| Dos avisos de una ficha | PASS en Vitest y Edge: quitar uno, los dos, salir, bloquear, cambiar de cuenta, volver a guardar y otro rechazo con «Deshacer» abierto. |
| Cierre de la app | PASS simulado. Los registros se guardan en IndexedDB y la página se recarga con «Deshacer» abierto: la ficha y sus avisos siguen. No se cerró la app en un teléfono. |
| Toques medidos | F-14: 4 (antes 5). F-12: 3 hasta «Calcular porcentaje»; cambiar un precio y guardarlo, 4 desde Ajustes. F-16: 2. |
| Fechas anteriores | PASS en Vitest. Sin clave nueva, lo guardado por la versión anterior se importa una vez, con más de 30 si las hay, y esa clave no se vuelve a escribir. Con clave nueva, la vieja no se lee. No se ensaya volver a la versión anterior: ver la decisión en «Una sola clave para las fechas». |
| Otros recorridos en Edge | PASS. Los 18 recorridos restantes de `product/app/scripts`. |
| Barra de estado, TalkBack, teclado y avisos reales en Android | SKIP. No se midieron en un teléfono; van al lote del S21. |
| Revisión adversarial | Cuatro. Primera: 0 Blocker y 2 Major, corregidos. Segunda: 0 Blocker, 0 Major y 5 Minor, corregidos en `4866a62` y `7959e9d`. Tercera, de Orquestador sobre `7959e9d`: 0 Blocker, 3 Major y 4 Minor, corregidos en `fc9b2bc` y `344fd31`. Cuarta, de Codex sobre `d695fb7`: 3 Major y ajustes visibles, corregidos en `c92ac94`. Cada corrección de código tiene una prueba que fallaba antes. |
