## Context

Variante A de Fable para P4 Apartar (`VEREDICTO-LOTES-3-4.md`), prototipo `p4-apartar-pedido.html` con `?estado=con-anticipo|envio|sin-fecha|sin-anticipo|sin-anticipo-vacio`, y el veredicto de los lotes 5 y 6 (el motivo de «Apartar sin anticipo» es obligatorio). F-06 de `10-flujos.md` conserva sus pasos; la salida baja al pie.

## Decisions

1. **Día fijo hasta el lote 7**, con `EDITOR_SCHEME` de `quoteScheme.ts`, como el editor y la tarjeta.
2. **Lo elegido es pizarra con palomita** (`Chip` con rol `radio`), nunca tinta llena: el único lleno es el botón que aparta.
3. **Pie estándar con una sola salida que cambia de nombre con el dinero**: «Apartar con $520.00» o «Apartar sin anticipo»; la cifra del pie es «Faltará $X» o «Quedará pagado $total». Apagado, dice su causa debajo, en orden: precio, pausa, fecha, turno, domicilio, costo, anticipo sin elegir, importe, importe de más, motivo. **El anticipo de inicio sale del ajuste** (QA, m2): con 1 a 99 % llega elegido el sugerido; con 100 % llega elegido «Todo» y no hay un segundo chip con la misma cifra (n2); con 0 % no hay sugerido y nada queda elegido: el botón dice «Elige el anticipo para apartar.» hasta que ella elija «Todo», «Otro importe» o «Sin anticipo» (que pide su motivo). Así la misma etiqueta nunca aparta sin anticipo y sin motivo por un ajuste.
   Si apartar falla, el aviso va justo arriba del pie, a la vista del botón que se tocó (QA, M1), como en P-37.
4. **Fechas en renglones que se envuelven** («Hoy», «Mañana», el día siguiente y «Otra fecha…»), contadas desde el día de la tienda. «Otra fecha…» abre una hoja con un campo que entiende «20 de diciembre» y rechaza lo pasado; al cerrarla, el foco vuelve al chip (QA, m3). Elegida, la fecha escrita lleva la palomita como las demás y el calendario solo sale mientras no lo está (QA, m4). Todas las opciones (fechas, turnos, zonas, anticipo y forma de pago) se envuelven en renglones, como el prototipo y «Anotar pago» (P3): la fila que se deslizaba escondía «Otro importe», «Sin anticipo» y la cuarta forma de pago (Fable, punto 1).
5. **La hora se escribe y nunca llega elegida.** El prototipo ofrece horas sueltas en chips; la app guarda una hora escrita libre y, con envío, un turno de la tienda. Si el pedido guarda una hora o una franja es una pregunta abierta para MACA (veredicto de los lotes 5 y 6); mientras tanto se conserva el modelo de hoy: hora escrita opcional y turno en chips solo con envío. Los turnos dicen sus horas con a. m. y p. m. («11:30 a. m. – 2:30 p. m.»), como Reglas (§2.8); la ayuda del campo sigue pidiendo 24 horas, «por ejemplo 15:30» (Fable, R2).
6. **«Otro importe»** se suma a las tres opciones del prototipo porque la app ya acepta cualquier anticipo; un importe mayor al total muestra «Es más de lo que falta: quedan $X a favor de la clienta.» con «Sí, anotar de más», la regla del lote 1 tal como está.
7. **Salir con datos escritos** pide confirmar en `ConfirmSheet` («Descartar el pedido»); «Cancelar» devuelve el foco a «‹ Cotización».
8. **Sin estilos propios.** Solo componentes y tokens del sistema; `designContract.test.ts` falla si Apartar escribe un valor a mano.

## Deviations from the prototype

Hora escrita en lugar de chips de horas (decisión 5); «Otra fecha…» se escribe en una hoja, no en un calendario; «Otro importe» de más; sin miniatura del ramo arriba (la tarjeta ya la enseñó y aquí el espacio es del anticipo); quién recibe, cómo llegar y teléfono se conservan de P-37; el segmento dice «En tienda» y «A domicilio» (el prototipo decía «Recoger en tienda»: con la palomita bajaba a dos renglones a 100 %, Fable punto 3; «A domicilio» viene de P-37); la línea del resumen dice «Envío», sin la zona (QA, n3). Todas anotadas en P-52.
