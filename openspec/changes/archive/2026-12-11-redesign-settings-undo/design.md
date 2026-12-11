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

### Dos claves para las fechas

`maca-special-dates-v1` guarda solo las fechas que avisan, con la forma de siempre. `maca-special-dates-off-v1` guarda las apagadas.

- **Versión anterior en el mismo teléfono:** lee la primera clave. Una fecha apagada no está ahí, así que no avisa. La segunda clave no la toca, y la fecha reaparece al volver a la versión nueva.
- **Segundo teléfono:** cada uno guarda sus fechas. No hay nada que sincronizar ni que se contradiga.
- **Lo ya guardado:** se lee igual. Una fecha de México que no está en ninguna clave fue quitada antes; vuelve apagada.
- **Escritura cortada:** primero se escriben las apagadas, junto con las que se vuelven a encender, y después las que avisan. Al leer, la que avisa gana. En cualquier corte la fecha está al menos en una clave. Con las dos escritas, la copia de la que volvió a avisar se quita; si esa tercera escritura falla, la quita el siguiente guardado.
- **Límite:** las 30 son las propias; las de México no cuentan. Con 30 la pantalla dice por qué no cabe otra. «Deshacer» respeta el mismo límite.
- **Versión anterior con más de 30 fechas:** lee solo las primeras 30 y, al guardar, escribe solo esas. Por eso las propias se escriben primero: las que quedarían fuera son de México. Una tercera clave, `maca-special-dates-overflow-v1`, anota cuáles de México que avisan quedaron después del lugar 30, y se escribe antes que la de avisos. Al volver a esta versión, una de México que falta en las dos claves y está en esa nota sigue encendida, porque la versión anterior nunca la vio (r2-4).
- **Clave dañada:** si no se puede leer la de avisos, las de México que apagó siguen apagadas. Sus fechas propias encendidas de esa clave se pierden; nada en el teléfono permite recuperarlas.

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
| Límite de 30, también en «Deshacer» (m1, m2) | Corregido, ver «Dos claves». |
| Copia de una fecha encendida en la clave de apagadas (m3) | Corregido, ver «Dos claves». |
| Mensaje de la pantalla nueva borrado y error genérico (m4) | Corregido, ver la tabla anterior. |
| Cotización o pedido con una clienta borrada (m5) | Corregido en el teléfono. El Worker sigue sin validar `clientId` de una cotización; queda fuera de este change. |
| El precio quitado volvía a otra línea (m6) | Corregido. La línea y el lugar salen de la misma lista. |
| Clave de avisos dañada encendía fechas apagadas (m8) | Corregido, ver «Dos claves». |
| Dos fechas con el mismo nombre suenan igual en TalkBack | Corregido. El interruptor dice también el día. |

**Preguntas**

- **Avisos bloqueados por Android.** Se acepta que los interruptores sigan encendidos: guardan la elección de la florista. La línea bajo el general dice qué permitir.
- **Día escrito.** Se aceptan «1ro», «1º» y «primero de enero». Un año se rechaza porque la fecha se repite cada año. «mayo 15» se rechaza con el ejemplo del orden correcto.

**Se queda igual**

- Si un ramo nuevo rechazado se vuelve a guardar, se envía como edición y el servidor contesta `unknown_record`. El aviso vuelve y nada se pierde. Viene de antes y se arregla en el motor de guardado, no aquí.
- Si se quita el aviso de una ficha que otro registro usa, la ficha queda en el teléfono sin llegar a la cuenta hasta que se vuelva a guardar.

### Para #222: cerrar la cuenta no borra las fechas

Cuando la cuenta desconecta el teléfono, `useSession.ts` borra los registros y la credencial, pero no `maca-special-dates-v1` ni `maca-special-dates-off-v1`. «Borrar lo de este navegador» (`forgetLocalData`) tampoco. Los nombres de las fechas propias pueden ser personales y el aviso dice que «se borró lo guardado en él». La limpieza vive en [#222](https://github.com/IgnacioBarEsp/maca-cotizador/issues/222), rama `sdd/issue-222-device-retention`: debe vaciar las tres claves, el estado en memoria y los recordatorios `maca-fechas-`. La primera clave ya se quedaba antes de este change.

## Risks / Trade-offs

- Quitar una fecha propia y cerrar la app pierde el «Deshacer». Se acepta: son un nombre y un día.
- Si guardar falla al salir de la cuenta, el aviso sigue en la lista y hay que volver a tocarlo.
- En la web, Precios y Tu cuenta conservan casi todo su texto en tamaño fijo; el tablero, las fechas, la hoja y los títulos sí crecen con el navegador. En el teléfono crece todo, con los topes anotados.
- El tope del título de pantalla es del componente compartido y se ve en todas las pantallas cuando el texto pasa de 130 %. Desde r2-1 también lo llevan Bienvenida, Cotizaciones, la ficha del ramo, la del insumo y Catálogo; una prueba revisa que ningún texto de 28 px quede sin él.

## Dependencia con P-06

[#253](https://github.com/IgnacioBarEsp/maca-cotizador/issues/253) ya está en `main`. Al fusionarlo, este change puso al día `registry.ts`, 10 Flujos y la galería, y `flowContract.test.ts` pasa.

## Evidencia local

Verificación del 11 de diciembre de 2026 en `sdd/issue-256-settings-undo` y, tras la segunda revisión, en `nube/256-settings-undo`, con datos ficticios. El recorrido P-07 en Edge es anterior a las correcciones de la ronda 2 y se repite antes del PR.

| Validación | Resultado |
|---|---|
| TypeScript | PASS. App, Shared y Worker sin errores. |
| Vitest | PASS. App 747 de 747 en 61 archivos, con `flowContract.test.ts` en verde tras fusionar `main` con P-06. Shared 125 PASS. Worker 155 PASS antes de la ronda 2; este change no toca el Worker. |
| Recorrido P-07 en Edge | PASS. `test-settings-undo.mjs`, 20 pasos en cada tamaño: 360 × 800 al 100 %, 320 × 640 al 200 % y 360 × 800 al 200 %. Cero errores de consola, ninguna palabra ni cifra partida, ningún texto sobre el margen. |
| Qué se simuló en el texto al 200 % | Edge no tiene el `fontScale` de Android. `scaleEveryText` multiplica los tamaños en `rem` y también los escritos en px, y respeta los topes. Precios se midió además al 115, 130 y 145 % y con precios de miles. No se midió en un teléfono. La evidencia anterior solo escalaba `rem` y no medía Precios ni Tu cuenta. |
| Dos avisos de una ficha | PASS en Vitest y Edge: quitar uno, los dos, salir, bloquear, cambiar de cuenta, volver a guardar y otro rechazo con «Deshacer» abierto. |
| Cierre de la app | PASS simulado. Los registros se guardan en IndexedDB y la página se recarga con «Deshacer» abierto: la ficha y sus avisos siguen. No se cerró la app en un teléfono. |
| Toques medidos | F-14: 4 (antes 5). F-12: 3 hasta «Calcular porcentaje»; cambiar un precio y guardarlo, 4 desde Ajustes. F-16: 2. |
| Fechas anteriores y vuelta atrás | PASS. Con las correcciones de la ronda 2, el código de `main` en `b1174c2` leyó 37 fechas escritas por esta versión (30 propias y siete de México, una apagada), vio 30, guardó un cambio, y la vuelta conservó las 37: las seis de México encendidas siguen encendidas, la apagada sigue apagada y el cambio de `main` se queda. |
| Otros recorridos en Edge | PASS. Los 18 recorridos restantes de `product/app/scripts`. |
| Barra de estado, TalkBack, teclado y avisos reales en Android | SKIP. No se midieron en un teléfono; van al lote del S21. |
| Revisión adversarial | Dos, en contexto limpio. Primera: 0 Blocker y 2 Major, corregidos. Segunda, sobre esas correcciones: 0 Blocker, 0 Major y 5 Minor, corregidos en `4866a62` y `7959e9d` con pruebas que fallaban antes. No hay una tercera lectura. |
