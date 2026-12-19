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
- Se guardan como máximo las 20 preguntas más recientes; las más viejas se descartan.
- Cuando el otro teléfono quitó una fila, el texto dice «En el otro teléfono se quitó X.» y los botones son «Quitarla también» y «Conservarla» («Quitarlos también» para varias filas).
- La pregunta se anuncia una vez como estado cortés y el filete entre secciones se conserva.
- Si la relectura falla después de encolar, el cambio queda guardado, no se duplica y no se informa un falso error.

## Pruebas

- Pruebas de app y shared en verde en la vuelta 2: app 2441 y shared 617, con `tsc` en app y shared; después de fusionar main, `src/flows` y `src/shell` en verde.
- Pruebas de pantalla de Dates117 para la lista llena, la pregunta pegada a su fila y el aviso de pregunta caducada; pruebas de la fusión por campo y por fila sin base.

## Recorrido web

Paquete de laboratorio 572-web-2, recorrido completo de `test-workshop-quote-117.mjs` con fechas, adicionales, ventas, compras, reserva y preferencias.

| Navegador | Resultado |
|---|---|
| Edge 1366 × 850 | PASS |
| WebKit 390 × 844 | PASS |
| WebKit con texto al 200 % | PASS |

## Revisión

- Revisión independiente de la PR #581: 0 Blocker, 6 Major y 5 Minor, corregidos en la vuelta 2.

## Vuelta atrás

Revertir la PR. El cambio es solo de la app: el registro del calendario y el protocolo no cambian.
