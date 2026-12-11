## Context

P-07 rediseña F-12, F-14 y «Quitar aviso» de F-16 en [10 Flujos](../../../docs/residencia/ux/10-flujos.md). La línea base está en [brownfield-baseline.md](brownfield-baseline.md). La variante «C en Ajustes» se eligió por delegación: conserva el lugar que Ignacio aprobó en [#135](https://github.com/IgnacioBarEsp/maca-cotizador/issues/135) («Ajustes A»), el interruptor por fecha de C y el «Deshacer» en su lugar de A.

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

### Dos claves para las fechas

`maca-special-dates-v1` guarda solo las fechas que avisan, con la forma de siempre. `maca-special-dates-off-v1` guarda las apagadas.

- **Versión anterior en el mismo teléfono:** lee la primera clave. Una fecha apagada no está ahí, así que no avisa. La segunda clave no la toca, y la fecha reaparece al volver a la versión nueva.
- **Segundo teléfono:** cada uno guarda sus fechas. No hay nada que sincronizar ni que se contradiga.
- **Lo ya guardado:** se lee igual. Una fecha de México que no está en ninguna clave fue quitada antes; vuelve apagada.
- **Escritura cortada:** primero se escriben las apagadas, junto con las que se vuelven a encender, y después las que avisan. Al leer, la que avisa gana. En cualquier corte la fecha está al menos en una clave.
- **Límite:** al leer caben 30 propias y las de México. El límite de 30 solo impide agregar.

### Qué pasa con un aviso mientras «Deshacer» está abierto

| Caso | Resultado |
|---|---|
| Sale de la pantalla o cambia de pestaña | Se escribe |
| MACA se bloquea y vuelve | Nada se escribe; «Deshacer» sigue ahí |
| La app pasa a segundo plano o se cierra | Nada se escribe; el aviso vuelve al abrir |
| Entra otra cuenta o se desconecta el teléfono | Nada se escribe: la acción va atada al `dataScope` del toque |
| La ficha cambió y ahora la acción borraría sin haberlo dicho | No borra y el aviso se queda |

### Ajustes respecto de la maqueta

- «sigue Navidad» pasó a «próxima: Navidad», por la crítica externa: se leía como navegación.
- Cada aviso dice en una línea si la ficha está solo en este teléfono o si la cuenta conserva lo guardado.
- Con texto grande, el precio de «Precios y descuentos» baja bajo el nombre: a 320 px y 200 % partía palabras y cifras.

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | [P-07](../../../docs/residencia/ux/11-galeria.md#pantallas) «C en Ajustes», con los ajustes de la ronda 2. gemma-4-26b local revisó 13 capturas. |
| Huecos y distancia | La lista crece hacia abajo; cada «Deshacer» queda donde estaba lo que se quitó. |
| Alcance de los patrones | Hoja corta de dos datos y un botón de contorno; interruptor con nombre en sans, el de Preferencias. |
| Símbolos | Un solo dorado, el moño. El interruptor siempre es «te avisa». Rojo solo en «Borrar …». |
| Familia | La fila general usa la serif y el dato de las demás; sin cajas ni botón lleno. |

Regla que se rompe: la 1, una tarea por pantalla, por la aprobación de «Ajustes A».

## Risks / Trade-offs

- Quitar una fecha propia y cerrar la app pierde el «Deshacer». Se acepta: son un nombre y un día.
- Si guardar falla al salir de la cuenta, el aviso sigue en la lista y hay que volver a tocarlo.
- En la web, Precios y Tu cuenta conservan el tamaño fijo del componente compartido; el tablero, las fechas y la hoja sí crecen con el navegador. En el teléfono todo crece.

## Dependencia con P-06

[#253](https://github.com/IgnacioBarEsp/maca-cotizador/issues/253) edita `registry.ts`, 10 Flujos, la galería y el contrato de diseño. Este change no los toca. Hasta aplicar el parche que los actualiza, `flowContract.test.ts` falla con seis acciones sin declarar o que ya no existen. El parche se aplica al integrar, antes del PR.

## Evidencia local

Verificación del 10 de diciembre de 2026 en `sdd/issue-256-settings-undo`, con datos ficticios.

| Validación | Resultado |
|---|---|
| TypeScript | PASS. App, Shared y Worker sin errores. |
| Vitest | App: 701 PASS y 1 FAIL, `flowContract.test.ts`, por el registro pendiente. En una copia con P-06 (`b31ffd4`) integrado y el parche aplicado: 718 de 718 en 61 archivos, y seis recorridos de Edge en PASS. Shared 118 PASS. Worker 155 PASS. |
| Recorrido P-07 en Edge | PASS. `test-settings-undo.mjs`, 13 pasos a 360 × 800 y los mismos a 320 × 640 con texto al 200 %. Cero errores de consola. |
| Toques medidos | F-14: 4 (antes 5). F-12: 3 hasta «Calcular porcentaje», igual que antes; cambiar un precio y guardarlo, 4 desde Ajustes. F-16: 2. |
| Bloqueo y cambio de cuenta | PASS. Con «Deshacer» abierto nada se escribe, tampoco al cambiar de cuenta con MACA bloqueada. La fase y la cuenta se cambian en la fixture. |
| Cierre de la app | Verificado de forma indirecta: mientras «Deshacer» está abierto el almacén sigue igual. No se cerró la app en un teléfono. |
| Fechas anteriores | PASS. Vitest y Edge con datos guardados por la versión anterior. El código de `main` leyó lo escrito por esta versión y la vuelta conservó todas las fechas. |
| Otros recorridos en Edge | PASS. Los 18 recorridos restantes de `product/app/scripts`. |
| Barra de estado, TalkBack, teclado y avisos reales en Android | SKIP. No se midieron en un teléfono; van al lote del S21. |
| Revisión adversarial | SKIP. Pendiente, en un contexto limpio. |
