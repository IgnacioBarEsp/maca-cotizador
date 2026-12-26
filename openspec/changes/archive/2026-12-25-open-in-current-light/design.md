## Context
`index.html` calcula la luz de la hora con `MacaLuzDeLaHora` y la guardada mandaba siempre sobre ella. `luz-de-tarde.js` lee las mismas claves al arrancar.

## Goals / Non-Goals
Que la hora mande al llegar y la elección dure lo que dura esa parte del día. No se cambian las horas, el control ni las luces.

## Decisions
1. **Una parte del día con su fecha.** `MacaParteDelDia` junta la fecha de Zamora con la luz y la fase de esa hora. Se guarda en `maca_landing_light_slot_v1` junto con la elección. Se descartó una caducidad en horas: elegir Día a las 17:00 y volver a las 17:20 daría un resultado distinto según el minuto en que se eligió.
2. **La cabecera limpia.** Si la parte guardada ya no es la actual, `index.html` borra las tres claves antes de que arranque `luz-de-tarde.js`; así los dos deciden lo mismo al abrir. Solo la vuelta a una pestaña abierta repite la comparación en `luz-de-tarde.js`.
3. **Lo guardado por la versión anterior cuenta como viejo.** No tiene parte del día, así que gana la hora.
4. **La pestaña abierta también llega.** Al volver a verse, si ya es otra parte del día, la luz hace su viaje de siempre hasta la de la hora. Si es la misma, no se mueve nada. Al cambiar la parte del día, si en otra pestaña ya se eligió una luz en la nueva, toma esa.
5. **El enlace no toca lo guardado.** Con `?ambiente=` no se lee ni se borra la elección.

## Risks / Trade-offs
- Quien prefiera siempre la misma luz tendrá que elegirla otra vez en cada parte del día. Ignacio pidió que al llegar gane la hora; que la elección dure esa parte del día es decisión de Claude.
- La fecha cambia a la medianoche: una Noche elegida a las 23:50 no pasa a las 00:10, porque ahí ya empieza Madrugada.
