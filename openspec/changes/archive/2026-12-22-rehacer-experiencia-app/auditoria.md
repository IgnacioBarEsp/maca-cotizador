# Auditoría fresca de MACA

15 de diciembre de 2026 · recorrida a 390 × 844 con datos ficticios, en la versión web.

## Resumen para el dueño

**Tienes razón: no conviene entregarla como experiencia terminada. Mi recomendación es rehacer lo que se ve y se toca, y conservar el motor.**

- **Se rehace:** navegación, pantallas, formularios y estilo visual.
- **Se conserva:** cálculo de precios, recetas, datos, guardado y pedidos. En lo que probé, las cuentas y los estados salieron bien.

En la primera versión de este informe propuse arreglar casi todo y rehacer tres flujos. Cambié de opinión por dos razones:
- esos tres flujos son el corazón de la app, y arrastran al resto;
- la app no usa un sistema de navegación estándar: cambia de pantalla a mano (`product/app/src/shell/Root.tsx`). Por eso salta de golpe, y retocar colores no lo corrige.

**Lo más grave hoy**
1. Los pedidos atrasados desaparecen de la agenda. Encontré cuatro sin entregar que deben $2,145, mientras la pantalla decía «Hoy no hay entregas».
2. No hay un calendario en toda la app: las fechas se escriben a mano.
3. El anticipo se anota siempre con la fecha de hoy y ya viene marcado como recibido en efectivo.
4. Si escribes una clienta nueva y tocas «Listo», se pierde sin aviso.
5. Al agregar el envío, el anticipo prometido a la clienta cambia solo.

**La app nueva, en una frase:** como la app de Airbnb para anfitriones, pero de ramos. Abres y ves qué toca hoy; tocas «Nueva cotización», eliges una foto, ajustas, envías; cuando aceptan, eliges el día en un calendario y listo. Nada que aprender.

**Qué cambia a la vista**
- Cuatro pestañas: **Hoy · Pedidos · Catálogo · Clientas**. Ajustes pasa a un icono arriba.
- Un solo botón para cotizar, en lugar de tres entradas.
- Fotos grandes de los ramos; fondo claro; un solo color para los botones.
- Pantallas que se deslizan, hojas que suben y botones que responden.
- Desaparecen del camino los resultados de temporada, las fechas especiales y los porcentajes raros.

**Cuidado con la fecha.** El plan del proyecto pone la entrega entre el 11 y el 18 de diciembre (`docs/residencia/05-backlog-and-hours.md:92`). Rehacer todo a tres días del cierre es arriesgado. Propongo:
1. **Antes del 18:** solo la tanda 1, seis arreglos baratos que evitan errores con pedidos y dinero.
2. **Después:** la app nueva, por flujos completos, empezando por cotizar → apartar.

**Lo que necesitas decidir:** si el 18 se entrega la versión actual con la tanda 1, o si prefieres mover la fecha para entregar ya la nueva.

---

## 0. Quién es la florista

Rutas desde `docs/residencia/`. E-007 = `evidence/E-007-maca-process-reconciliation.md`.

**Quién es.** Mayra y Stephanie, con las mismas tareas: atienden mensajes, cotizan, compran flor, arman y coordinan entregas (`ux/01-protopersonas.md:22-23`). Trabajan en la tienda y desde casa (`:24`), con una hoja de cálculo en tablet, Instagram y WhatsApp en el celular, notas a mano y un pizarrón (`:25`). Otra persona recibe efectivo por las tardes y les avisa (E-007:46).

**Su día**
1. La clienta escribe, casi siempre por Instagram, y manda **una foto** de lo que quiere (E-007:41-42).
2. Reconocen o estiman la receta, ven el costo y deciden el precio, a veces entre las dos (E-007:43).
3. Responden con precio y una descripción breve; a veces con dos opciones (E-007:44).
4. Llega el anticipo, casi siempre por transferencia o depósito. Lo revisan en el banco, confirman de recibido y preguntan si es recolección o envío (E-007:46).
5. El día previo acuerdan la hora. El saldo se cobra al recoger o antes de enviar (E-007:47, 49).

**Qué le duele**
- **Ya olvidaron un pedido**; se enteraron porque la clienta preguntó (E-007:131). No tienen recordatorios (E-007:132).
- Confunden qué domicilio va con cada pedido (E-007:133).
- No siempre mandan comprobante, y las clientas preguntan una y otra vez por su pago mientras ellas arman (E-007:134, 136).
- Las apuran por la cotización («¿ya me lo pasas?») y hacerla a mano es tedioso (E-007:137; `ux/05-plan-de-experiencia-maca.md:82`).
- Escribir notas les da pereza (E-007:48).

**Cómo piensa y habla**
- Reconoce un ramo por su foto y su nombre. Dice ramo, flores, insumos, anticipo, resta, medio paquete (`ux/05-plan…`, plan 3, principios y glosario).
- Sus precios se llaman **«80 %», «100 %» y «75 %»**: son ×1.8, ×2.6 y ×1.75 sobre el costo (E-007:53). El precio final lo decide ella (E-007:55).

**Sus reglas:** anticipo de 50 %, 48 h de anticipación, saldo pagado antes de enviar (E-007:96-97).

## 1. Flujos rotos y pasos que faltan

### Graves

**1.1 Los pedidos atrasados desaparecen.**
- *Intenté:* ver qué tengo pendiente en Pedidos.
- *Pasó:* «Hoy no hay entregas». Al buscar «r» salieron **cuatro pedidos del 30 de noviembre sin entregar, que deben $2,145**. Uno sigue «En camino» y otro «Listo para recoger». No salen en Hoy, Mañana, Próximos días ni Cancelados. El código lo confirma: Hoy solo muestra la fecha exacta (`product/app/src/order/agenda.ts:23-25`).
- *Esperaba:* «Atrasados · 4» arriba de todo, hasta resolverlos. Es su peor dolor, y aquí la app lo repite. Hoy vacío · al buscar

**1.2 No hay calendario en ninguna parte.**
- *Intenté:* apartar para el sábado y anotar un pago de ayer.
- *Pasó:* «Otra fecha…» tiene icono de calendario, pero abre un campo de texto. Acepta «19 dic» y «19/12»; rechaza «sábado 19» y «19». En el pago, «Fecha en que se recibió» también es texto, escondido en «Fecha y nota del pago +»; «ayer» da error. En la entrega, fecha y hora también se escriben.
- *Esperaba:* un mes para tocar el día, con los días sin envío apagados, y «Hoy / Ayer / Otro día» en pagos. Entrega · Pago

**1.3 Al apartar, el anticipo se anota con la fecha de hoy y no se puede cambiar.**
- *Pasó:* la pantalla dice «Se anota hoy $540.00» y no ofrece otra fecha. Si la persona de la tienda lo recibió ayer, queda mal.
- *Agrava:* el 50 % en **efectivo** viene ya elegido, aunque lo usual es transferencia. Con un toque de prisa se anota dinero que quizá no ha llegado.
- *Esperaba:* «¿Ya recibiste el anticipo?» → No todavía / Sí, con forma y día. Captura

**1.4 La clienta escrita se pierde.**
- *Intenté:* escribir «Rosa Prueba» en «Buscar o crear clienta» y tocar «Listo», el botón grande.
- *Pasó:* se cerró sin aviso y quedó «Para: elige a la clienta». Había que tocar antes «+ Crear».
- *Esperaba:* que «Listo» la guarde.

**1.5 El anticipo cambia después de prometerlo.**
- *Pasó:* la tarjeta enviada decía $540. Al apartar con envío de $80, la app pasó sola a $580 y lo guardó como pagado.
- *Esperaba:* poder incluir el envío al cotizar, o que el anticipo siga en lo prometido y el envío se sume al saldo.

### Importantes

**1.6 Después de apartar no invita a mandar el comprobante.** Es el momento en que la clienta necesita certeza. «Comprobante del pedido» es una fila gris al fondo; el botón principal es «Empezar a armar», aunque la entrega sea otro día.

**1.7 La foto de la clienta no tiene lugar.** Así empieza casi toda cotización, pero ni Cotizar ni Ramo especial dejan adjuntarla. El repo lo reconoce como pendiente (`ux/10-flujos.md:46`).

**1.8 No pide el teléfono.** Creé a la clienta, coticé, aparté y entregué sin que la app lo pidiera. Después, en su ficha, «Escribir» y «Llamar» están apagados. Además dice «Te contacta por WhatsApp», dato que nadie dio.

**1.9 El domicilio está escondido.** La agenda dice «Envío · Domicilio en el pedido» en vez de la calle, y en el detalle está dentro de un «+» cerrado. Justo lo que confunden.

**1.10 No avisa de las 48 horas.** Aparté para mañana sin advertencia, y en «Reglas de tus cotizaciones» no encontré ese ajuste.

**1.11 Entregar cuesta demasiado.** Un envío pide cuatro avances de estado y luego obliga a escribir quién recibió **y** su relación. La relación debería ser opcional, en botones.

**1.12 Faltan vistas de trabajo.** No hay «Por cobrar», «Entregados», ni una semana o un mes a la vista.

**1.13 Al salir de un insumo con cambios, el menú ofrece «Descartar» o «Seguir editando», pero no «Guardar».**

### Lo que sí funciona
- Cotizar un ramo conocido es rápido.
- Compartir manda imagen y texto listos.
- Al cambiar un insumo se actualizan los ramos y avisa «Cambió el precio de 5 ramos».
- Por presupuesto y Venta en tienda son cortos y claros.
- «Mostrador» oculta el costo y la ganancia.

## 2. Ruido

| Qué estorba | Qué haría |
|---|---|
| **«Resultados de Día de las Madres» es lo primero en Pedidos, en diciembre**, arriba del buscador y en todos los filtros | Sacarlo de ahí. Moverlo a Ajustes o mostrarlo solo al terminar la temporada |
| **Fechas especiales** en Preferencias: con un toque se encienden seis, con lista e interruptores | Una sola línea: «Avisarme antes de fechas fuertes», apagada. La lista, adentro |
| **«Al 69 %» y «Al 67 %»** en el editor: ella los llama 80 % y 75 %. La cuenta es correcta, el nombre no es el suyo | Usar sus nombres, o dejarla ponerlos |
| **Motivo del precio**: cinco opciones cada vez que baja el precio; empujan la receta hacia abajo | Plegarlo en una línea opcional |
| **Club Florece** ocupa media ficha de la clienta desde el primer pedido | Una línea; el jardín, al tocarla |
| **Historial del pedido** abierto, mientras domicilio y receta están cerrados | Al revés |
| El estado se repite: barra de pasos, recuadro «Confirmado» y «Pedido apartado.» | Uno solo |
| «Falta anticipo» ofrece «Anotar pago», «Anotar anticipo» y «Continuar sin anticipo» | Un botón |
| Precio y ganancia salen dos veces en el editor (arriba y en el pie) | Ganancia solo arriba |
| «Por guardar», «Tienes cambios por enviar» | Callar si todo va bien |

## 3. Por qué se siente plana, barata o genérica

**No es solo el color. Son cinco causas:**

1. **No se mueve.** No vi transición entre pantallas ni pestañas, y el código no tiene ninguna: solo se animan las hojas, los avisos, la presión de algunos botones y detalles del precio. Sin dirección, la florista no sabe si avanzó, regresó o cambió de lugar.
2. **No muestra ramos.** Enseña dibujos parecidos y miniaturas en un negocio que vende por foto.
3. **Todo pesa igual.** Cotizar son cuatro filas idénticas y medio teléfono vacío. En Pedidos, lo vencido se ve igual que lo demás.
4. **Parecen dos apps.** Apartar usa recuadros y botones beige; Anotar pago y Entrega usan líneas y listas con ✓. Hay dos estilos de − y +. La letra con serifa sale en títulos, precios, opciones y botones, así que ya no distingue nada.
5. **Inventa convenciones.** El título «Hoy ⌄» es un filtro escondido. La flecha de atrás abre un menú para descartar. «Otra fecha» tiene icono de calendario y abre un texto. «Mostrador» es un modo que hay que descubrir.

**De idea propia a patrón estándar**

| Hoy | Cambiar por | Referencia |
|---|---|---|
| «Hoy ⌄» despliega los filtros | Botones a la vista: Por entregar · Cotizaciones · Entregados | Filtros de listas en Shopify |
| Tres entradas para cotizar | Un botón «Nueva cotización»; presupuesto y desde cero, dentro | Crear pedido con «+» en Shopify [1] |
| Fecha escrita | Calendario del mes | Elegir fechas en Airbnb |
| Apartar en una página larga | Tres pasos cortos con «Continuar» | Reservar en Airbnb |
| Atrás abre «Descartar / Seguir editando» | Guardar solo; si no se puede, «Guardar / Descartar / Cancelar» | Contactos de Apple |
| Precio con tres porcentajes siempre a la vista | Un precio grande; al tocarlo, una hoja con las opciones | Editar precio en Square |
| Nombre de la clienta con «Crear» y «Listo» | Buscar o «Nueva clienta», con nombre y teléfono | Contactos de Apple |
| Ajustes ocupa una pestaña | Icono arriba a la derecha | Perfil en muchas apps comerciales |

**Pantalla por pantalla: qué falta para que se sienta premium**

| Pantalla | Hoy | Nueva |
|---|---|---|
| Inicio | Un menú de cuatro filas | El día de trabajo: atrasados, entregas de hoy, quién no ha contestado |
| Elegir ramo | Dibujos y «rosa ficticia ×6» | Cuadrícula de fotos, nombre y precio, sin más |
| Ajustar ramo | Formulario con miniatura | Foto a todo lo ancho, receta debajo y precio fijo al pie que cuenta al cambiar |
| Tarjeta para la clienta | Texto en un recuadro blanco (captura). Es **lo único de MACA que ve la clienta** | Foto grande, qué lleva, total, anticipo y cómo apartar |
| Apartar | Hasta 12 datos con el mismo peso | Cuándo → Cómo se entrega → Anticipo |
| Pedidos | Texto gris en columnas | Tarjeta con foto, hora, calle y saldo; rojo solo para lo atrasado |
| Detalle | Historial abierto, domicilio y receta cerrados (captura) | Primero cuándo, dónde, qué lleva y cuánto falta |
| Entregado | Cambia una palabra | Una palomita breve y «Avisarle a la clienta» |

**Nota justa:** la demo tiene una sola flor y dibujos en vez de fotos; con el catálogo real se vería mejor. Pero sin buenas fotos, ningún diseño la hará premium. Hay que tomarlas con la misma luz y el mismo fondo.

## 4. Los 15 cambios más importantes

Ordenados por impacto para la florista contra costo. El costo es una estimación mía, sin revisar a fondo el código.

| # | Cambio | Tipo | Impacto | Costo | Referencia |
|---|---|---|---|---|---|
| 1 | «Atrasados» arriba de todo hasta resolverlos | Flujo | Muy alto | Bajo | Pestaña Hoy de Airbnb [2] |
| 2 | Anticipo: «¿Ya lo recibiste?», sin nada marcado | Flujo | Muy alto | Bajo | Square: la cotización no es un pago [3] |
| 3 | La clienta escrita nunca se pierde | Flujo | Alto | Bajo | Contactos de Apple |
| 4 | Domicilio visible en la lista y en el detalle | Flujo | Alto | Bajo | Reservaciones de Airbnb [4] |
| 5 | Al apartar, ofrecer «Mandar comprobante» | Flujo | Alto | Bajo | Confirmación de reserva de Airbnb |
| 6 | Quitar «Resultados de…» de Pedidos y llamar a los precios 100, 80 y 75 % | Diseño | Alto | Bajo | — |
| 7 | Calendario único para entregas y pagos | Flujo | Muy alto | Medio | Airbnb; calendario de Fresha [5] |
| 8 | Navegación estándar, con deslizamiento y gesto de regresar | Diseño | Muy alto | Alto | Apple y Android; Expo Router [6] |
| 9 | Inicio «Hoy» y cuatro pestañas | Flujo | Muy alto | Medio | Airbnb [2]; Apple [7] |
| 10 | Una sola entrada para cotizar, con fotos | Flujo | Alto | Medio | Shopify [1] |
| 11 | Apartar en tres pasos, con el anticipo prometido intacto | Flujo | Muy alto | Medio | Reservar en Airbnb |
| 12 | Detalle del pedido reordenado y cuatro estados | Flujo | Alto | Medio | Pedido en Shopify |
| 13 | Un solo juego de botones, campos, hojas y tarjetas | Diseño | Muy alto | Alto | Consistencia de Apple |
| 14 | Tarjeta para la clienta con foto grande | Diseño | Alto | Medio | Anuncio de Airbnb |
| 15 | Foto de la clienta en la cotización y el pedido | Flujo | Alto | Alto | Adjuntar foto en WhatsApp |

- **Tanda 1 (arreglar ya):** 1 a 6.
- **Tanda 2 (la base nueva):** 8 y 13, con cotizar como primer flujo completo.
- **Tanda 3:** 7, 9, 10, 11 y 12.
- **Tanda 4:** 14 y 15.

El calendario (7) se puede adelantar a la tanda 1 si hay tiempo: se usará igual en la app nueva.

## 5. Rehacer: la propuesta

**Sí conviene rehacer la experiencia completa, sin tirar el motor.** Retocar otra vez las pantallas actuales repetiría las rondas anteriores: cada una mejora una parte y el conjunto sigue sin sentirse como una sola app.

### 5.1 Estructura

Cuatro pestañas y un icono:

| Lugar | Qué contiene |
|---|---|
| **Hoy** | Atrasados, entregas de hoy, mañana en una línea, cotizaciones sin respuesta. Botón «Nueva cotización» |
| **Pedidos** | Por entregar · Cotizaciones · Entregados, con buscador y vista de calendario. «Venta en tienda» en el «+» |
| **Catálogo** | Ramos · Flores e insumos |
| **Clientas** | Lista, ficha con Llamar y Escribir, y sus pedidos |
| Icono arriba | Precios, reglas, envíos, avisos, cuenta y ayuda |

«Nueva cotización» es un botón grande en Hoy y en Pedidos, no una pestaña: Apple reserva las pestañas para moverse entre secciones [7].

### 5.2 El recorrido principal, paso a paso

1. **Hoy.** Abre y lee: «2 atrasados», «Hoy: 3 entregas», «Rosa no ha contestado». Toca **Nueva cotización**.
2. **Elige el ramo.** Cuadrícula de fotos con buscador. Arriba, dos opciones: «Por presupuesto» (escribe $1,000 y la cuadrícula se filtra) y «Armar desde cero». *Toma de Shopify que el catálogo sea el punto de partida del pedido.*
3. **Ajusta.** La foto crece desde la cuadrícula. Debajo, la receta con − y +. Al pie, el precio y **Continuar**. Al tocar el precio sube una hoja: 100 %, 80 %, 75 % u otro, con lo que cuesta y lo que gana. Al cerrarla, costo y ganancia quedan ocultos; así «Mostrador» ya no hace falta.
4. **¿Para quién?** Busca a la clienta o toca «Nueva clienta» (nombre y teléfono). Puede agregar la foto que le mandaron y el envío, si ya lo sabe. «Después» también vale.
5. **Revisa y envía.** Ve la misma tarjeta que recibirá la clienta y toca **Enviar**. Se abre WhatsApp u otra app. Al volver: «Esperando respuesta de Rosa».
6. **Rosa acepta.** En Hoy, la fila de Rosa tiene **Ya aceptó**. *Square usa los mismos pasos: enviar, marcar como aceptada y convertir [3].*
7. **Cuándo.** Calendario del mes; los días sin envío salen apagados y cada día dice cuántos pedidos tiene. Si faltan menos de 48 h, avisa y deja seguir.
8. **Cómo se entrega.** «Recoge en tienda» o «A domicilio». Solo con domicilio pide turno, calle, referencias, quién recibe y mensaje.
9. **Anticipo.** «Rosa debe dar $540». **Todavía no** o **Ya lo recibí**; si ya, la forma y el día (Hoy · Ayer · Otro día). El envío se suma al saldo, no cambia lo prometido.
10. **Apartado.** Palomita, «Sábado 19 · Turno 1» y botón **Mandar comprobante**. Se cierra y el pedido aparece en su día.
11. **El día de la entrega.** Desde Hoy toca el pedido: calle con «Abrir mapa», receta y lo que falta cobrar. El botón de abajo siempre es el siguiente paso: **Empezar a armar → Ya está listo → Entregado**. Para envíos, «Ya salió» es opcional.
12. **Entregado.** Si hay saldo, lo cobra ahí mismo. Pregunta quién recibió, con botones y sin obligar. Termina con «Avisarle a Rosa».

Internamente se pueden conservar los siete estados del pedido; a la vista bastan cuatro: Apartado, Armando, Listo y Entregado.

### 5.3 Cómo se ve

Estándar en la forma, con carácter en el acabado:

- **Fotografía primero.** Foto real de cada ramo, mismo formato vertical, misma luz. Sin foto: un recuadro sobrio con «Tomar foto», no un dibujo.
- **Letra.** Conservar la serifa actual solo para el nombre del ramo, el título grande y la marca. Todo lo demás (precios, botones, campos, listas) en la letra sin serifa, con números que no bailan. Cinco tamaños en toda la app.
- **Color.** Fondo blanco cálido, para que el color lo pongan las flores. Azul MACA solo para lo que se toca. Dorado solo en la marca y en la tarjeta de la clienta. Rojo solo para atrasado o error; verde solo para pagado y entregado.
- **Botones.** Uno lleno por pantalla, abajo, siempre en el mismo lugar. Los demás, de texto o contorno. Nada beige que parezca apagado.
- **Espacio.** Tarjetas con foto para ramos y pedidos; listas simples para lo demás. Una sola redondez.

### 5.4 Cómo se mueve

| Momento | Movimiento | Duración orientativa |
|---|---|---|
| Avanzar o regresar | Deslizamiento del sistema, también con el dedo | La del teléfono |
| Cambiar de pestaña | Fundido corto; conserva dónde estabas | 150 ms |
| Abrir un ramo | La foto crece; donde no se pueda, deslizamiento normal | 300 ms |
| Elegir fecha o precio | Hoja que sube y se cierra arrastrando | 300 ms |
| Tocar un botón | Se hunde un poco al instante, con vibración leve en acciones clave | 100 ms |
| Cambiar una flor | El precio cuenta hasta el nuevo valor | 200 ms |
| Apartado, pagado, entregado | Palomita que se dibuja, una sola vez | 500 ms |

Siempre respetando «Reducir movimiento». El efecto de la foto que crece viene hecho en Expo solo para iPhone y aún en fase inicial [6]; en Android habría que construirlo. No debe frenar lo demás.

### 5.5 Qué se conserva, se rehace y se quita

- **Conservar:** cálculo, recetas, precios por insumo, guardado, sincronización, folios, imagen para compartir, deshacer y el aviso «Cambió el precio de 5 ramos».
- **Rehacer:** navegación, inicio, cotizar, tarjeta, apartar, pedidos, detalle, pagos, entrega y todos los componentes visuales.
- **Adaptar al estilo nuevo:** Catálogo, Clientas, Ajustes y Venta en tienda.
- **Quitar o esconder:** resultados de temporada, lista de fechas especiales (queda un solo interruptor de aviso), jardín del Club Florece (queda una línea), modo Mostrador, motivo obligado a la vista y mensajes técnicos.

### 5.6 Cómo evitar otra serie de rondas

1. Hacer primero **un solo recorrido**, del paso 1 al 10, navegable en el teléfono y con fotos reales.
2. Que lo usen el dueño y, si se puede, una florista, con tres encargos: ramo conocido, presupuesto y ramo con foto de la clienta.
3. Si alguien pregunta «¿y ahora qué toco?», ese paso se corrige antes de seguir.
4. Solo entonces extender el estilo al resto.

**Lista para entregar cuando:** los tres encargos se completan sin ayuda, ningún pedido pendiente queda fuera de la vista, ninguna fecha se tiene que escribir y todas las pantallas usan los mismos botones y campos.

## Referencias

Pasada corta: revisé resultados de búsqueda y notas del repo, no las apps instaladas. Las referencias sin número salen de mi conocimiento general de esas apps; conviene mirar la pantalla real antes de diseñar.

1. Shopify, crear pedidos en borrador desde la app: <https://help.shopify.com/en/manual/orders/create-orders/create-draft>
2. Airbnb, pestaña Hoy para anfitriones (2021; pudo cambiar): <https://www.airbnb.com/d/mayhostnews>
3. Square, cotizaciones: enviar, marcar como aceptada, convertir: <https://squareup.com/help/us/en/article/7215-create-and-send-invoice-estimates>
4. Airbnb, reservaciones rediseñadas (2026): <https://www.airbnb.ca/resources/hosting-homes/a/redesigned-reservations-765>
5. Fresha, reseñas que destacan su calendario, según `docs/residencia/ux/13-referentes-apps.md:95-98`.
6. Expo Router, transición de ampliación: <https://docs.expo.dev/router/advanced/zoom-transition/>
7. Apple, barras de pestañas: <https://developer.apple.com/design/human-interface-guidelines/tab-bars>

## Qué no revisé

- La app instalada en un teléfono: vibración, sonidos, avisos y el gesto de regresar. Solo usé la web.
- Guardar un ramo nuevo hasta el final (abrí el alta, no la completé), registrar la venta en tienda, cancelar un pedido, cargar desde Excel y entrar con cuenta.
- La medición de animaciones quedó parcial porque el navegador estaba oculto; la conclusión se apoya también en el código.
- La segunda versión (secciones 3, 4 y 5) no repitió el recorrido de la app: se apoya en la primera pasada, el código y las referencias.
