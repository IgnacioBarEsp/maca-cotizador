# Preguntas de Fechas web v1.17 · #572

19 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/572) · [PR #581](https://github.com/IgnacioBarEsp/maca-cotizador/pull/581) · [Fechas y promociones](E-547-fechas-promociones-web.md) · [Recorridos](../ux/10-flujos.md)

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | HTML v1.17, único diseño aprobado (P-112). Este cambio corrige las preguntas entre teléfonos de Fechas sin pantallas nuevas. |
| Huecos | La pregunta aparece dentro de su sección, pegada a la fila que cambió. |
| Alcance | Responder se hace en la misma pregunta: «Usar la mía», «Quitarla también», «Conservarla» o «Entendido». |
| Símbolo | Sin iconos nuevos. |
| Familia | Avisos y botones de Fechas y promociones de v1.17. |

## Resultado

- Fechas muestra todas las preguntas del calendario, también la de lista llena de días sin envío con su texto y su botón «Entendido».
- Responder una pregunta escribe solo el campo o la fila en conflicto y conserva lo que cambió el otro teléfono, también con una escritura vieja en la cola sin base.
- Recuperar una fecha propia con 30 ya guardadas se rechaza con «Tienes 30 fechas propias; quita una para recuperar esta.» y no escribe nada.
- Una pregunta caduca cuando su fila cambia o desaparece, y no se vuelve a ofrecer.
- «Usar la mía» sobre una fila ya quitada no la revive ni escribe nada.
- Se guardan como máximo las 20 preguntas más recientes de cada lista; las más viejas se descartan.
- Cuando el otro teléfono quitó una fila, el texto dice «En el otro teléfono se quitó X.» y los botones son «Quitarla también» y «Conservarla» («Quitarlos también» para varias filas).
- La pregunta se anuncia una vez en la región viva de la pantalla, sin interrumpir, y el filete entre secciones se conserva.
- Si la relectura falla después de encolar, el cambio queda guardado, no se duplica y no se informa un falso error.
- Con la lista de días sin envío llena se conservan siempre los días del otro teléfono, los propios entran mientras quepan, primero los de hoy en adelante, y la pregunta nombra solo los propios que no cupieron.
- Con una lista de fechas propias, fechas fuertes o promociones llena se nombra la fila que no cupo y el resto del cambio sí se guarda.
- El resumen de «Fechas especiales» dice cuántas preguntas del otro teléfono esperan dentro y la sección se abre sola cuando llegan.
- Sin base, la pregunta dice lo que hay en cada teléfono y no afirma quién quitó o agregó; los días sin envío dicen si son día sin envío en cada teléfono.
- Una pregunta de campo completo ya no caduca al subir una edición propia, solo con una versión nueva del otro teléfono; su «Usar la mía» vieja avisa que ya no aplica.
- La región viva lee solo las preguntas nuevas y el aviso de caducada dice cuál ya no aplica.
- Los avisos de lista llena guardan y leen como máximo los 20 más nuevos.

## Pruebas

- Pruebas de app y shared en verde en la vuelta 2: app 2441 y shared 617, con `tsc` en app y shared; después de fusionar main, `src/flows` y `src/shell` en verde.
- Pruebas de pantalla de Dates117 para la lista llena, la pregunta pegada a su fila y el aviso de pregunta caducada; pruebas de la fusión por campo y por fila sin base.
- Vuelta 3: app 2505, shared 628 y server 362 en verde, con tsc en app, shared y server y src/flows en verde; pruebas nuevas de lista llena con días ajenos antes y después y con días pasados, de la fila que no cupo, de la pregunta de campo completo, de los avisos, del resumen de Fechas especiales y de la región viva.

## Recorrido web

Paquete de laboratorio 572-web-2, recorrido completo de `test-workshop-quote-117.mjs` con fechas, adicionales, ventas, compras, reserva y preferencias.

| Navegador | Resultado |
|---|---|
| Edge 1366 × 850 | PASS |
| WebKit 390 × 844 | PASS |
| WebKit con texto al 200 % | PASS |

## Revisión

- Revisión independiente de la PR #581: 0 Blocker, 6 Major y 5 Minor, corregidos en la vuelta 2.
- Re-revisión: 0 Blocker, 3 Major y 6 Minor, corregidos en la vuelta 3.
- Re-revisión de la vuelta 3: 0 Blocker, 1 Major y 3 Minor. El Major (el rechazo del calendario se perdía en el cableado de la pantalla tras fusionar #574) quedó corregido con su prueba.
- Minors anotados para después: una respuesta «Usar la mía» a una pregunta vieja de #547 con el campo igual al ajeno escribe todo el campo propio; con un campo ilegible el error dice «Cambiaste estas fechas…»; sin autor registrado, una versión ajena no hace caducar la pregunta.
- Revisión del arreglo (e96e3a9a): 0 Blocker, 0 Major y 7 Minor. Se corrigió que solo el rechazo del calendario se relance; quedan anotados el aviso del rechazo arriba con «Recargar», el doble aviso de una pregunta caducada y pruebas extra del guard.
- Pruebas tras fusionar #574 y tras el arreglo: app 2545 en verde; la prueba de cableado de Fechas falla sin el arreglo y pasa con él.

## Vuelta atrás

Revertir la PR. El cambio es de la app y de la lógica compartida de fechas; la forma del registro del calendario y la versión del protocolo no cambian.
