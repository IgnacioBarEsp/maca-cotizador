# Apartar desde el editor · ronda 1 y 2 (#597, P-122)

[#597](https://github.com/IgnacioBarEsp/maca-cotizador/issues/597). Cambio estructural: dónde pasa una acción y un flujo
(F-05 y F-06 de [10](../../10-flujos.md)). [Prototipo](prototipo-apartar-editor.html) con capturas reales del editor
a 360 × 800 (`antes-editor.png`, `antes-editor-dos.png`, `antes-cotizar.png`, `b-sin-atajo.png`; datos ficticios de la
fixture `Editor117Fixture`).

## Paso 0

- **¿Un dato o un nombre?** No. «Apartar pedido» no tiene destino y «Volver» y la barra no tienen salida: falta conducta,
  no texto.
- **Modelo mental.** La clienta dice que sí y la florista aparta en ese momento; anotar «enviada» y «respondida» no es
  parte de su tarea. Fuentes: la auditoría de #596 («quita un estado que nadie anota»), el pie de F-05 («el siguiente
  paso»: «Compartir», «Ya aceptó», «Apartar pedido») y «Ya la mandé» de F-05, que ya anota una cotización que salió por
  otro medio.
- **Lugar.** El pie del borrador. Hoy, de ahí a Apartar hay 7 toques: Revisar mensaje, Ya la envié, Listo, abrir en Por
  responder, Ya aceptó y Continuar apartado.

## Ronda 1

Decisión 1, «Apartar pedido»:

| Variante | Qué hace | Toques a Apartar |
|---|---|---|
| A · Apartar directo | Guarda, anota la cotización como enviada por otro medio y aceptada en la opción que se ve, y abre Apartar. Con dos opciones el botón dice «Apartar opción N». En Apartar, «Volver» deshace todo y regresa al borrador. | 1 |
| B · Sin atajo | Quita el botón; «Revisar mensaje» queda solo. | 7 |
| C · Con la tarjeta | Abre la tarjeta con «Ya aceptó · Apartar» y «Compartir». | 2 |

Decisión 2, salir del editor («Volver» y la barra): S1 guarda y va a donde se tocó; S2 se queda con un aviso verdadero y
oculta «Volver»; S3 abre una hoja «¿Guardar la cotización?».

### Cuatro preguntas

| Pregunta | A | B | C | S1 | S2 | S3 |
|---|---|---|---|---|---|---|
| Huecos o acción lejos | No: la acción sigue en el pie, junto a «Revisar mensaje» | No | Sí: foto y folio no sirven para apartar | No | Sí: un «Volver» que falta | No |
| Patrón fuera de alcance | No | No | Sí: hoja de compartir usada para apartar | No | No | No |
| Símbolo doble | No | No | No | No | No | No |
| Familia | La misma del editor y de Apartar | La misma | La misma | La misma | La misma | La misma |

Mínimos: el pie conserva 56 de alto, margen 16 del pie de hoy y texto sin cortes a 360; «Apartar opción 2» cabe en la
misma línea (r1-A-3).

## Crítica independiente

Otra IA en contexto limpio, sin la recomendación del agente, con 08, F-05, F-06 y las capturas.

| Clase | Hallazgo | Qué se hizo |
|---|---|---|
| Major | A anota «enviada» sin que el mensaje salga | Se acepta el riesgo con su razón: si la clienta aceptó, la cotización le llegó por algún medio. Es lo que ya anota «Ya la mandé» de F-05. «Volver» en Apartar quita la aceptación y el envío. Si la florista sale por otro lado, queda en «Falta apartar», que es verdad, y «Corregir respuesta» y «Deshacer» la regresan. |
| Major | A con dos opciones depende de la pestaña visible | El botón nombra la opción («Apartar opción 2»). Apartar muestra ramo, tamaño y total. «Volver» deshace. |
| Minor | A: el ramo elegido no destaca en Apartar | Registrado. Apartar no cambia en este change (#596 lo rediseña). |
| Blocker | C mezcla compartir y apartar; foto y folio sobran | C descartada. |
| Major | B deja 7 toques | B descartada. Queda de respaldo. |
| Major | S2 oculta «Volver» y el aviso tapa el pie | S2 descartada. |
| Minor | S1: el aviso podría ofrecer «Deshacer» o «Abrir» | Registrado. Guardar no borra nada; el borrador se abre desde Mis cotizaciones. |
| Question | S1: ¿crea cotizaciones basura? | No más que hoy: las únicas salidas del borrador hoy son «Guardar y salir» y «Revisar mensaje», y las dos guardan. |
| Minor | S3 no ofrece «Descartar» y suma un toque | S3 descartada. |

## Ronda 2 y elección

Elegido por delegación: **A-R2** y **S1-R2** (P-122).

- **A-R2.** Una opción: «Apartar pedido». Dos opciones: «Apartar opción N», la pestaña que se ve. Un toque guarda,
  anota la cotización como enviada por otro medio, sin folio y con la tarjeta de siempre, y aceptada en esa opción.
  Luego abre Apartar. «Volver» en Apartar quita la aceptación y el envío y reabre el borrador. Si ya se apartó, «Volver»
  hace lo de hoy. Si una escritura falla, se deshace lo escrito, el borrador sigue abierto y el aviso dice
  «No se pudo apartar. Vuelve a intentarlo.». Sin permiso de pedidos, no se escribe nada y el aviso dice
  «Tu cuenta no puede apartar pedidos.».
- **S1-R2.** «Volver» y las pestañas guardan como «Guardar y salir» y llevan a donde se tocó, con «Borrador guardado
  en Mis cotizaciones». Si no se guarda, el borrador sigue abierto con «Sin guardar».
- **Sin cambio:** «⋮» (Más opciones de cotización) no tiene contenido definido; queda como seguimiento.

Toques del borrador a Apartar: de 7 a 1.

## Revisión adversaria y ronda 3

Dos revisores independientes en contexto limpio, uno de código y otro de diseño, con 08, 10, la galería, la
especificación, el diff y las capturas. Código: 0 Blocker, 2 Major, 4 Minor. Diseño: 0 Blocker, 6 Major, 9 Minor,
3 Question. Los ocho Major se corrigieron antes de cerrar.

| Clase | Hallazgo | Qué se hizo |
|---|---|---|
| Major (diseño) | Apartar no decía qué opción se apartaba | El botón manda la opción tal como la nombra el borrador y Apartar muestra «Opción 2 · Brisa · Normal». La talla base de un modelo ya no sale como «Único». |
| Major (diseño) | «Volver» en Apartar perdía lo escrito ahí | El formulario de Apartar se conserva si se aparta otra vez la misma opción del mismo borrador. |
| Major (diseño) | Una pestaña en Apartar dejaba la cotización enviada y aceptada sin decirlo, y «Cotizar» abría «Por responder» | Una pestaña también deshace y va a donde se tocó con «Borrador guardado en Mis cotizaciones». Si no se puede, el aviso dice «Quedó en Falta apartar» y la lista abre en ese filtro. |
| Major (diseño) | Sin permiso de pedidos el botón parecía vivo y luego un aviso decía que no | Sin permiso el pie muestra solo «Revisar mensaje», que es la variante B para esa cuenta (`despues-sin-permiso.png`). |
| Major (diseño) | El foco no seguía las transiciones (regla 9) | En web el foco pasa al título de Apartar, a «Apartar opción N» al volver y al título del destino al salir. El recorrido lo comprueba. |
| Major (diseño) | «Volver» del borrador siempre llevaba al inicio de Cotizar | «Volver» regresa a donde se abrió el borrador: Mis cotizaciones, Clientes o Cotizar (`despues-volver-a-la-lista.png`). |
| Major (código) | Tras un bloqueo con Apartar abierto volvía el borrador viejo y no se podía salir | Al abrir Apartar se suelta el borrador abierto. |
| Major (código) | Sin poder guardar, «Volver» y las pestañas no tenían salida | Un borrador nuevo sin tocar sale sin preguntar. Cualquier otro abre «No se pudo guardar», con «Seguir editando» (que tiene el foco) o «Salir sin guardar» (`despues-no-se-pudo-guardar.png`). |
| Minor | Dos escrituras que podían quedar a medias | Se probó una sola escritura y la re-revisión la tumbó (ronda 4). Siguen siendo dos escrituras en orden. Si la segunda falla, se deshace la primera; si eso tampoco se puede, se dice dónde quedó la cotización. |
| Minor | Apartar seguía activo mientras se deshacía | Apartar queda ocupado mientras se deshace. Si el pedido se creó entretanto, se dice. |
| Minor | El permiso se revisaba después de guardar | Se revisa antes. |
| Minor | Las pruebas no ejercían las escrituras reales | Las cuatro escrituras se prueban con el dominio compartido real, y una prueba de contrato del servidor las envía tal cual. |
| Minor | Errores en un aviso de 3 s; «Sin guardar» como mensaje; aviso del anfitrión con otra fuente y `assertive`; captura a 200 % de Apartar | Registrados. Los dos primeros quedan resueltos por la hoja y por el filtro «Falta apartar». Los otros siguen el patrón de avisos de la entrada web y no cambian aquí. |
| Minor | «⋮» y el botón de cuenta siguen sin función | Seguimiento en #597. |
| Minor | «← Volver» de Apartar en cápsula contra la flecha simple del borrador | Diferencia de familia previa de v1.17; registrada. |
| Question | ¿«Enviada» sin envío contradice P-06? | Se anota como «Ya la envié», que también confía en la florista. Además, lo anotado solo queda si se crea el pedido. |
| Question | ¿Se puede volver de «Falta apartar» a borrador? | Sí: «Corregir respuesta» y «Deshacer» de la revisión (F-05). |
| Question | «Volver» en Apartar hace cosas distintas según desde dónde se abrió | Escrito en la fila F-05 y F-06 web de [10](../../10-flujos.md). |

## Re-revisión y ronda 4

Una re-revisión independiente en contexto limpio, de código y de diseño, revisó las correcciones de la ronda 3. Los ocho Major quedaron resueltos. Encontró un Blocker, dos Major nuevos y seis Minor, y se corrigieron antes de cerrar.

| Clase | Hallazgo | Qué se hizo |
|---|---|---|
| Blocker | El servidor rechaza una sola operación que anota el envío y la aceptación juntos, y también la que quita las dos juntas. `sync.ts` solo admite pasar a enviada sin respuesta y volver a borrador sin respuesta. El pedido apartado sobre esa cotización se perdía al sincronizar. | Volvieron las dos escrituras en orden, las mismas de «Ya la mandé» y «Aceptó». Para deshacer: quitar la respuesta y luego el envío. `paired-quote117.test.ts` envía al servidor exactamente esas operaciones: la combinada sale `invalid` y la secuencia `applied`. Si la segunda escritura falla se deshace la primera. Si eso tampoco entra, la lista abre en «Por responder» y lo dice. |
| Major (código) | El borrador «vacío» ignoraba la foto, la descripción, el presupuesto, el precio escrito, los nombres y el ramo, y salía sin preguntar | `untouched117` exige una sola opción sin ramo, flores, descripción, foto, precio, nombre, presupuesto, encargo ni clienta. El canal no cuenta porque llega elegido. |
| Major (diseño) | La hoja inferior no es el patrón de 08 para «Confirmar salir sin guardar» | Ahora es la ventana de la casa: centrada en todo ancho, de 440 como máximo y con radio 16, como «Descartar cambios» de BouquetEdit117. |
| Minor | La cuenta tocada en Apartar deshacía la reserva y llevaba a Cotizar | Solo las salidas reales deshacen. La cuenta avisa que aún no está disponible y se queda en Apartar. |
| Minor | «Volver» olvidaba la pestaña que la florista eligió en la lista | La lista informa la pestaña elegida y «Volver» regresa a ella. La búsqueda escrita no se conserva (registrado). |
| Minor | El foco al título del destino no estaba probado | El recorrido comprueba el foco en el título de Mis cotizaciones al volver. Al salir hacia Agenda, Clientes, Más o Avisos, el foco depende del anfitrión (registrado). |
| Minor | La salida vieja de `startBook` no liberaba el estado ocupado | Se libera si ninguna otra acción tomó el turno. |
| Minor | La ventana decía «se pierde esta cotización» en un borrador ya guardado y siempre culpaba a flores y precio | «Se pierde esta cotización» solo aparece si nunca se guardó. La causa solo se nombra si a alguna opción le faltan flores. |
| Minor | Al volver de Apartar asomaba el inicio de Cotizar | Apartar sigue a la vista y ocupado hasta que el borrador se reabre. |

### Verificación de la ronda 4

Una tercera lectura independiente, de código y de diseño, verificó la ronda 4. Los siete arreglos se sostienen. Encontró 1 Major y 4 Minor nuevos.

| Clase | Hallazgo | Qué se hizo |
|---|---|---|
| Major | Si se anotó el envío, la aceptación falló y el envío se quitó, el borrador abierto quedaba con una base vieja y ya no guardaba. Solo quedaba «Salir sin guardar». | En ese caso el borrador se reabre desde lo guardado antes de decir «No se pudo apartar. Vuelve a intentarlo.». Lo mismo si la pantalla dejó de estar viva en medio. |
| Minor | Un bloqueo entre el envío y quitarlo deja la cotización en «Por responder» sin aviso, porque la escritura de la revisión exige pantalla viva | Se registra. Se retoma con «Deshacer» de la revisión. La prueba ya no supone que esa escritura entra. |
| Minor | La prueba de contrato no enviaba la cola real | La prueba envía las dos operaciones en un mismo `push`, con la misma revisión y la segunda encadenada: `applied`, `applied`. |
| Minor | Una pestaña tocada mientras se guarda el pedido salía sin decir nada | Ahora dice «El pedido ya quedó apartado.». |
| Minor | El registro de recorridos aún decía «hoja» | Dice «ventana». |
