# Cotizar y pedido más simples · rondas 1 a 10

Issue [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596), 18 y 19 de diciembre de 2026. Es un cambio
estructural de [08](../../08-protocolo-de-diseno.md): mueve datos y acciones, quita un estado y cambia el flujo de
[F-01, F-02, F-05, F-06 y F-08](../../10-flujos.md). La ronda 1 trajo tres variantes; Ignacio eligió el 19 de diciembre y
la [ronda 2](#ronda-2-19-de-diciembre) las junta en una sola dirección. La [ronda 3](#ronda-3-19-de-diciembre) lleva
esa dirección a toda la app, en tres propuestas para elegir. La [ronda 4](#ronda-4-19-de-diciembre) trae tres variantes nuevas sobre la
estructura de la B, con las notas de Ignacio sobre la ronda 3. Ignacio eligió la D, y la
[ronda 5](#ronda-5-19-de-diciembre) le aplica sus notas, con cuatro ejes para comparar. Ignacio eligió en esos ejes, y la
[ronda 6](#ronda-6-19-de-diciembre) suma el relieve y sus notas sobre filtros, hora, calendario y recibo. La [ronda 7](#ronda-7-19-de-diciembre)
aplica dos notas más y compara el prototipo con producción ([AUDITORIA-VS-PRODUCCION.md](AUDITORIA-VS-PRODUCCION.md)); el
camino completo está en [BITACORA.md](BITACORA.md). En la [ronda 8](#ronda-8-19-de-diciembre) Ignacio eligió filtros, calendario y
hora, y se corrigió lo que encontró la crítica de esas piezas. La [ronda 9](#ronda-9-19-de-diciembre) carga en la D lo
que producción ya cubre y rehace Apartar sin ruido, con variantes y la elegida por delegación. En la [ronda 10](#ronda-10-19-de-diciembre) Ignacio eligió
Apartar en renglones, y el prototipo se entrega sin variantes.

## Ronda 10 (19 de diciembre)

**TLDR.**
- **Ignacio eligió** en la barra de la ronda 9:
  - Apartar **en renglones** con el **calendario que se abre**: «Me gusta este diseño, solo que quepa todo en la pantalla
    sin scroll».
  - Pidió entregar el prototipo **ya sin variantes**, tal cual.
- **Sus notas, aplicadas:**
  - **Apartar:** cuatro renglones (Cuándo, Entrega, Mensaje de la tarjeta y Pago inicial), cada uno con su hoja. Cabe
    sin desplazar a 360 × 800 en todos los casos: vacío, con error, a domicilio con avisos y con dos opciones.
  - **El pie:** solo lleva el total y el botón. Ya no repite el aviso (sale en su renglón) ni dice «Faltará»: apenas se
    está apartando.
  - **Pedido:** «Ver movimientos» y «Comprobante» son un solo botón, **Comprobante**. Tiene dos vistas: «Para ti» (con
    anulados, correcciones y reglas) y «Lo que ve la clienta» (solo sus pagos válidos). «Compartir» manda la de la
    clienta.
  - **Agenda:** vuelve el **marco con la foto del ramo**, acomodado como en producción (foto, hora y estado, clienta y
    ramo), con el fondo de color por estado de la D.
- **Reglas de compra:** como no se notaba la diferencia entre las variantes, y según su propia nota («los avisos salen
  donde falta el dato»), el aviso va en dorado **dentro de su renglón**. La hoja que abre ese renglón lo explica. No
  detiene.
- **La barra del prototipo** deja solo Pantalla, Modo, Dispositivo, Texto y Sonido.
- Prototipo: [`prototipo-r10.html`](prototipo-r10.html). Capturas: [`capturas-r10/`](capturas-r10/). Contraste:
  [`contraste-r10.md`](contraste-r10.md).

**Lo que quedó fijo** (antes eran variantes):

| Pieza | Queda | Por qué |
|---|---|---|
| Filtros del catálogo | B · Ícono y hoja | Ignacio, ronda 8 |
| Calendario | B · Calendario que se abre, con la hora dentro (cuadro con flechas) | Ignacio, ronda 10 (antes C, ronda 8) |
| Hora | D · Cuadro con flechas | Ignacio, ronda 8 |
| Apartar: entrega | C · Todo en renglones | Ignacio, ronda 10 |
| Apartar: reglas | Aviso en su renglón | Su nota y la crítica de la ronda 9b |
| Dos opciones | Pestañas «Opción 1 · $» | Por delegación, ronda 9 |
| Relieve | Con relieve | Ignacio, ronda 6 |

**Crítica de dos mitades** (contexto limpio, ratón y teclado reales, 360 y 1280, Día, Noche y 200 %): 0 Blocker,
5 Major, 12 Minor y 4 preguntas. Los cinco Major quedaron corregidos y medidos:

1. **Con dos opciones no cabía** (848 de 800 px a domicilio y con mensaje). Ahora los renglones son más bajos, el pie no
   deja aire suelto y los avisos de un renglón se juntan en una línea («Domingo y después de 6 p. m.: no hay envíos.»).
   Ahora cabe en todos los casos medidos.
2. **Abrir «Cuándo» enfocaba el cuadro de la hora**, con lo que en el teléfono salía el teclado sobre el mes. Ahora el
   foco va al día elegido o al título de la hoja.
3. **Una hora inválida se perdía en silencio.** Ahora «Listo» no cierra con la hora en rojo y «Apartar» la cuenta como
   error.
4. **El comprobante de un pedido cancelado no decía el saldo.** Ahora muestra «Pagado», «Devuelto» y «Saldo a favor» en
   las dos vistas.
5. **La Agenda no seguía el orden de producción.** Ahora va foto, luego hora y estado en la primera línea, luego la
   clienta y el ramo.

Minors corregidos:
- Anular desde el comprobante vuelve al comprobante.
- Al 200 %, la lista de movimientos ya no queda encerrada.
- Con dos opciones y ninguna elegida, el total dice «Elige la opción».
- Las pestañas dicen el tamaño («Opción 1 · Mediano»).

Pregunta 1 de la crítica: Ignacio no vio los avisos porque Apartar abre sin nada fuera de reglas. La barra suma la
pantalla de demostración **«Apartar fuera de reglas»** (domingo, fuera de la ciudad y anticipo bajo); no es una
variante. El resto de los Minors queda anotado en la crítica privada de la ronda.

**Capturas** ([`capturas-r10/`](capturas-r10/), 360 × 800 salvo la última):
- Apartar: vacío, con el error en su renglón, fuera de reglas, el calendario que se abre y con dos opciones.
- Agenda con fotos y el pedido con «Comprobante».
- El comprobante «Para ti» y «Lo que ve la clienta».
- Apartar en Noche y al 200 %, la Agenda en Noche y Apartar a 1280.

**Medido.**
- Verificador de la ronda 9: 87 comprobaciones sin fallos, con 23 nuevas del prototipo tal como se entrega y de lo que corrigió la crítica.
- Verificador de la ronda 5: 54 sin fallos.
- Flujo a 360 y a 1280: todo pasa.
- Sonda en Día, Noche y 200 % de Apartar (vacío, caso largo, calendario, dos opciones), la Agenda y el comprobante:
  sin desbordes, sin objetivos chicos y sin ids repetidos. Apartar mide 800 px justos a 360 × 800, y también a 1280.
- Contraste: el mínimo de Noche es 4.88:1.
- Toques: con el calendario que se abre, el día cuesta dos toques más (abrir y «Listo») que con el mes en la pantalla. El
  caso usual queda en 14 toques a 360, a cambio de que todo quepa.

**Preguntas que siguen abiertas** (de la ronda 9):
1. ¿Cotizar con un costo faltante, avisando cuál falta? Producción lo bloquea.
2. ¿El porqué de salirse de las reglas se puede omitir? Producción lo exige; aquí ya no se pide y queda anotada la regla.
3. ¿La anticipación de un día aplica también a recoger en tienda?
4. ¿Quién recibe empieza con la clienta o vacío?

## Ronda 9 (19 de diciembre)

**TLDR.**
- **Lo que faltaba.** La D ya cubre lo que producción hace (punto 3 de «Qué sigue»):
  - en la cotización: tamaños, dos opciones, insumos por color y por paquete, el costo que falta, foto de la tarjeta e
    imprimir;
  - al apartar: envío, quién recibe, mensaje, reglas de compra y pedido parecido;
  - en el pedido: «Antes de salir», anular con motivo, quién lo recibió y saldo a favor;
  - en la Agenda: atrasados, «Mostrar» y buscar en todas las fechas.
- **«Revisar insumos» en producción** no viene de paquetes, tamaños ni variantes, sino de insumos guardados sin costo.
  Producción ya tiene presentaciones y colores en sus datos, pero ninguna pantalla los crea. Corregir esos costos
  le toca a MACA. En el diseño faltaba decir **cuál** insumo no tiene costo y dejar capturarlo ahí mismo, y eso ya lo
  hace la D.
- **Apartar sin ruido.** Ignacio vio Apartar con todo lo nuevo y dijo «muchos errores y ruido». Se rehízo en dos ejes, con
  variantes:
  - **Elegida por delegación:** envío **A · en una hoja** y reglas **E · aviso en el pie**.
  - **Alto a 360:** de 2,750 a 1,455 px.
  - **Errores en rojo a la vez:** de cuatro a ninguno hasta tocar «Apartar».
- **Dos críticas de las dos mitades** en un contexto limpio, con ratón y teclado reales, y una revisión de la lógica con
  DeepSeek.
  - **Primera:** 2 Blocker y 15 Major.
  - **Segunda, sobre las variantes:** 0 Blocker y 7 Major (4 de la elegida).
  - Todos los Blocker y Major de la combinación elegida están corregidos y medidos. Los Major que solo aplican a otras
    variantes quedan anotados en «Crítica».
- Prototipo: [`prototipo-r9.html`](prototipo-r9.html). Capturas: [`capturas-r9/`](capturas-r9/). Contraste:
  [`contraste-r9.md`](contraste-r9.md).

**Lo añadido (lo que producción ya cubre).**

| Pantalla | Añadido |
|---|---|
| Cotización | Tamaño Chico, Mediano y Grande, cada uno con su receta. «Ofrecer otra opción a la clienta» (pestañas «Opción 1 · $» y «Opción 2 · $», o un renglón con `?op=renglon`). «Añadir flores e insumos» con color o medida y «Cómo lo compras»: por tallo o por paquete, con su costo por tallo. «Falta el costo» en su línea, con una hoja para capturarlo: lo toman todos los ramos que lo llevan y se puede deshacer. Foto de la tarjeta: la del ramo, otra del catálogo, una tuya o ninguna. «Imprimir o guardar PDF» en ⋮ |
| Apartar | Zona con su costo de envío, calle, referencias, quién recibe (ya lleno con la clienta), su teléfono y si es sorpresa. Mensaje de la tarjeta. Reglas de compra: anticipación, domingos, zona, horario y anticipo. Total con envío. «¿Es otro pedido?» si la clienta ya tiene uno parecido. «¿Cuál eligió?» cuando hay dos opciones |
| Pedido | Dirección, quién recibe, quién reparte y mensaje. «Antes de salir». Anular, corregir y cancelar con motivo. Quién lo recibió. Saldo a favor si el total baja. Recibo con el ramo y el envío aparte, y un folio por pedido. Cambiar la entrega con día y hora primero; si se sale de las reglas, queda en los movimientos |
| Agenda | «Atrasados» arriba. «Mostrar»: sin filtro, por entregar, atrasados, por cobrar, entregados y cancelados. Buscar por clienta, ramo, folio o fecha, en todas las fechas. Los cancelados no dicen «Resta» |

**Apartar sin ruido: las variantes.** Hay dos ejes en la barra del prototipo, «Apartar: la entrega» y «Apartar: las
reglas». Las tres entregas se midieron en el caso largo: a domicilio, en domingo y con una zona fuera de la ciudad.

| Entrega | Qué se ve | Alto a 360 | Crítica |
|---|---|---|---|
| **A · El envío en una hoja** (elegida) | Al elegir «A domicilio» se abre una hoja. Quien recibe ya es la clienta. La pantalla lo resume en tres renglones con «Cambiar» | 1,455 px | Es lo que pidió Ignacio. El modo y el pago siguen a la vista. Caso largo: 6 toques |
| B · Lo justo en la pantalla | Zona en un cuadro y calle en la pantalla. Quién recibe va en un renglón | 1,608 px | Devuelve la dirección a la pantalla. Es la más larga y la que más pide (9 toques) |
| C · Todo en renglones | Día y hora; luego Entrega, Mensaje y Pago inicial, cada uno con su hoja | 1,151 px | La más limpia, pero esconde la forma de pago (5 toques con transferencia). Queda de respaldo |

| Reglas | Cómo avisa | Crítica |
|---|---|---|
| **E · Aviso en el pie** (elegida) | Una línea dorada sobre el total: «2 cosas fuera de tus reglas». Al tocarla se abre qué se sale y por qué se acepta (opcional). No detiene | Nació del M-1 de la A: el aviso que pidió Ignacio, pero donde siempre se ve |
| A · Aviso arriba | Un triángulo con el número junto a «Cotización» | Major: al bajar a «Apartar», el triángulo queda fuera de la vista |
| B · Al apartar | Al tocar «Apartar» se abre una ventana con «Revisar» o «Apartar así» | Major: confirma algo que se puede deshacer |
| C · Junto al dato | Una línea dorada bajo el día, la hora, la zona o el anticipo | La recomendó la crítica. Suma 58 px y repite el aviso en cada dato |
| D · Sin avisos | Nada | Quita una regla de producción sin decirlo |

Además:
- La hora volvió al cuadro con flechas que eligió Ignacio, sin turnos.
- El mensaje de la tarjeta es un renglón «Añadir».
- «Cómo pagó» va en una fila de fichas.
- Los errores salen al tocar «Listo» en la hoja o «Apartar». En la pantalla solo dice «Faltan datos del envío» y el foco
  va a «Completar envío», al centro, sin que el pie lo tape.

**Elegido por delegación.**
- **Entrega A:** la recomiendan la crítica y la nota de Ignacio.
- **Reglas E, en lugar de la C que recomendó la crítica:** la C repite el aviso junto a cada dato y vuelve a meter
  líneas en la pantalla, que era el ruido. La E es lo que pidió Ignacio (un aviso que se toca para ver qué pasa), puesta
  donde se ve al apartar.
- **La E no pasó por una segunda crítica:** solo la cubren el verificador y la sonda.
- **Para cambiarla:** Ignacio puede pasar a C (o a cualquier otra) desde la barra.

**Crítica y correcciones (lo elegido).**

| Id | Qué pasaba | Cómo quedó |
|---|---|---|
| B-1 | Al cambiar de tamaño se perdían las cantidades | Cada tamaño guarda su receta y se puede volver |
| B-2 | La Agenda mostraba números sueltos | Arreglado (la lista pasaba el índice como día) |
| M-1 | Al vencer el aviso, el foco saltaba fuera de la hoja | El foco solo se mueve si estaba en el aviso |
| M-2 | Deshacer un pago o una entrega dejaba «Lo recibió» | Deshacer lo borra |
| M-3 | Al bajar el total de un pedido pagado no se veía el saldo | «A favor de» en Pagos y en el aviso |
| M-4 | «¿Cuál eligió?» llegaba ya marcada | Llega sin marcar y lo pide al apartar |
| M-5 | «Ver el que ya está» perdía la cotización | La guarda primero y lo avisa |
| M-6 | «Quitar» quitaba la opción equivocada | Quita la que nombra |
| M-7, M-8 | La búsqueda solo miraba el día; los cancelados decían «Resta» | Busca en todas las fechas; los cancelados no suman |
| M-9, M-10 | Cambiar la entrega prometía anotarlo y no lo hacía; el día y la hora quedaban abajo | Día y hora primero, el aviso junto a ellos, y «Entrega cambiada fuera de reglas (día)» en los movimientos |
| M-12, M-13, M-15 | Opciones sin precio en la pestaña, dos camiones, líneas del mismo nombre | «Opción 1 · $», un solo camión, nombre con presentación |
| 9b M-2 | Al cambiar de clienta, recibía la anterior | Si recibía la clienta, ahora recibe la nueva |
| 9b M-3 | La hoja reabierta no marcaba el error; un teléfono mal escrito decía «Falta» | Marca el campo y lo enfoca; dice «Revisa el teléfono del envío» |
| 9b M-4 | El mismo ⚠ dorado para lo que falta y para las reglas | Lo que falta va sin ícono |
| 9b M-5 | Igual que M-9 | Corregido |

Major de variantes no elegidas (anotados):
- `rg=arriba`: el triángulo queda fuera de la vista. Es la razón de la E.
- `rg=apartar`: la ventana confirma algo que se puede deshacer. Su «Apartar así» ya no se arrastra al deshacer.
- `ap=filas`: repetía el camión; el título ya no lo lleva.

De los Minor también quedaron resueltos:
- Con flechas, «A domicilio» ya no abre la hoja sola (WCAG 3.2.2).
- El resumen del envío va sin caja, alineado con «A domicilio».
- Al 200 %, «Cambiar» baja.
- Con un importe inválido, el botón dice solo «Apartar».
- La hoja de reglas enfoca su título.
- «Antes de salir» ya no va en negritas; en Listo queda «Antes de salir: todo revisado» (o cuántos faltan).
- «Domicilio y hora confirmados» ya no habla de turnos.

Quedan anotados:
- Elegir «se lo devuelvo» en el saldo a favor.
- La hoja del envío mide 803 px y deja «Es sorpresa» bajo el pliegue.
- «Cambiar la entrega» mide dos pantallas.
- En el detalle del pedido no se ve que salió de reglas; solo está en los movimientos.
- A 1280, la columna izquierda acaba antes.
- «Cerrar» en las hojas conserva lo escrito.

**Medido.**
- Verificador de la ronda 9: 64 comprobaciones sin fallos.
- Verificador de la ronda 5: 54 sin fallos.
- Flujo a 360 y a 1280: todo pasa, y la consola queda sin errores.
- Sonda en Día, Noche y 200 %, en Apartar A, B y C, la hoja del envío, las reglas, las opciones y «Cambiar la entrega»:
  sin desbordes, sin objetivos chicos y sin ids repetidos.
- Contraste: el dorado del aviso en el pie da 6.20:1 en Día; el mínimo de Noche es 4.88:1.
- Caso usual (recoge en tienda, día puesto, anticipo bajo el 50 %): 12 toques a 360; con la ventana de la B eran 13.

**Preguntas para Ignacio.**
1. Producción no deja cotizar si un insumo no tiene costo. La D deja cotizar y dice cuál falta. ¿Así?
2. Producción pide el motivo de cada excepción a las reglas; la D lo deja opcional. ¿Opcional?
3. La regla de un día de anticipación, ¿aplica también a recoger en tienda?
4. Dos opciones: ¿pestañas (las que van) o el renglón bajo el precio?
5. ¿Lo usual es que reciba otra persona? Si sí, quién recibe empieza vacío en lugar de con la clienta.

## Ronda 8 (19 de diciembre)

**TLDR.**
- **Lo elegido.** Ignacio eligió los filtros **B · Ícono y hoja**, el calendario **C · Mes en la pantalla** y la hora
  **D · Cuadro con flechas**. Ya son los valores por defecto del prototipo.
- **La pregunta de la ronda 7.** Junto al sello de la fecha, la línea dice solo la hora y la entrega («12:00 p. m. · hoy»,
  «Recoge en tienda»). El sello ya dice la fecha y el lector de pantalla la sigue oyendo entera.
- **La crítica de las dos mitades** de lo elegido la hizo un agente en un contexto limpio, con teclado y ratón reales. Halló
  1 Blocker, 8 Major, 21 Minor y 6 Preguntas. DeepSeek revisó la lógica y halló 6 Major: tres coinciden con la crítica, uno
  es nuevo y dos la crítica los tenía como Minor. Todos los Blocker y Major están corregidos y vueltos a medir.
- Prototipo: [`prototipo-r8.html`](prototipo-r8.html). Capturas: [`capturas-r8/`](capturas-r8/) (arriba, la ronda 7;
  abajo, la 8).

**Lo corregido.**

| Id | Pieza | Qué pasaba | Cómo quedó | Medido |
|---|---|---|---|---|
| B1 | Hora | Al salir del cuadro, la pantalla se rehacía y el foco volvía al cuadro. Si se escribía «6» y se tocaba «Apartar», el toque se perdía; con Tab, había que pulsarlo dos veces. | La hora se guarda al salir, pero la pantalla se repinta cuando termina el toque, con el foco donde quedó. | «6» y «Apartar»: queda apartado a las 6:00 p. m. «4» y Tab: el foco pasa a la flecha. «5» y el día 22: queda el 22. |
| M6 | Hora | Con «25» en rojo, «Apartar» apartaba con la última hora válida, que ya no se veía. | «Apartar» y «Guardar» se detienen con «Corrige la hora o bórrala.» y llevan el foco al cuadro. Con la hora en rojo no se habla de la anterior. | El botón queda apagado y muestra el motivo. |
| M7 | Hora | «Quitar la hora» mandaba el foco al título. | El foco vuelve al cuadro. | El foco queda en el cuadro. |
| M8 | Hora | Al 200 %, la hora se cortaba («12:30 p. ı»). | Al 200 %, las flechas bajan a su propia fila. | Campo de 289 px para un texto de 289 px. |
| DS | Hora | Las flechas del teclado ignoraban lo recién escrito, y con 4:15 saltaban 15 o 45 minutos. | Parten de lo escrito y suman o restan media hora exacta. | 12:15 ↑ da 12:45. |
| M1 | Filtros | El orden por precio vivía en la flecha y en la hoja. Al voltearlo, el ícono decía «1 activo» sin ficha. | En «Por monto», la flecha es el orden. La hoja ofrece «Precio, de mayor a menor» o el nombre, y el ícono no cuenta el precio. | Tras voltear, el ícono queda sin número. |
| M2 | Filtros | Tras escribir un tope y elegir un rango, seguían «$ 700» y «Escribe el tope». | Elegir un rango borra el monto. Un «0» muestra «Escribe un monto mayor que 0». | El cuadro queda vacío. |
| M3 | Calendario | «Mes anterior» era la flecha de volver (←) y «Mes siguiente», un ›. | Las dos son la misma pieza (‹ ›). | Captura 01. |
| M4 | Calendario | Al aparecer «24 dic», el mes bajaba 20 px. | La fila del título reserva su alto. | El mes queda a 254 px en los cuatro casos. |
| M5 | Calendario | El cambio de mes no se anunciaba. | Se anuncia «Enero 2027», y al volver también el día. | La región viva dice «Enero 2027». |

De los Minor también quedaron resueltos:
- La hoja pone la flor primero, y su botón siempre dice «Ver N ramos» (también «Ver 0 ramos»).
- Los conteos son cifras («0», no «ninguno»).
- «Sugeridos» ya no sale en «Por monto».
- La hora entiende «4 30», «16h» y «mediodía», y «12 am» dice que queda fuera del horario.
- Las flechas se apagan en 7 a. m. y en 9 p. m.
- El cuadro se anuncia como selector de hora.
- Se quitó la línea de ayuda «Escríbela o muévela con las flechas».
- La insignia usa el peso 600.
- El enlace «24 dic» empieza su nombre con lo que se ve.

Quedan anotados:
- Todos, Favoritos y Más vendidos miden distinto: del mismo ancho, «Más vendidos» se partiría en dos renglones a 360.
- A 320 px, las fichas de rango y las celdas del mes miden 46 px, como ya se había anotado.
- Al quitar un filtro, el número de ramos no se anuncia.
- El mes se recorre con Tab, día por día.
- Hoy va subrayado.
- Al 200 %, los días crecen solo 1.5 veces.
- En «Por monto» hay muchas cajas antes del primer ramo.

**Medido:**
- Recorrido en teléfono y en escritorio: todas las comprobaciones pasan, sin mensajes en la consola.
- Verificador: 54 de 54.
- Los guiones de la crítica, repetidos con ratón y teclado reales, dan los resultados de la tabla.
- Mínimos en 9 vistas (Apartar, Por monto, Desde un ramo y el pedido; Día y Noche; 320, 360 y 200 %): nada cortado. Las
  únicas piezas de menos de 48 px son las de 320 px ya anotadas.
- Contraste: ninguno falla ([`contraste-r8.md`](contraste-r8.md)).

**Preguntas para Ignacio** (de la crítica; se pueden probar con una florista):
1. **«7» se lee como 7 p. m.** El horario empieza a las 7 a. m. ¿Qué quiere decir la florista cuando escribe «7»?
2. **⌄ y ⌃ junto al cuadro** suelen decir «abre una lista». ¿Se entienden como media hora antes y después, o conviene
   usar «−» y «+»?
3. **«24 dic»** (volver al día elegido) va sin verbo. ¿Se entiende como «volver», o mejor «‹ 24 dic»?
4. **Los conteos de los rangos no suman**, porque los rangos se traslapan. ¿Se entienden o se quitan?
5. **«Precio ↓»** va junto a «¿Cuánto quiere gastar?» y no junto a la rejilla que ordena. ¿Se queda ahí?

## Ronda 7 (19 de diciembre)

**TLDR.**
- Dos notas de Ignacio sobre la ronda 6:
  - **«Por monto»** («Según el presupuesto») en lugar de «Por presupuesto» («Según el monto disponible»): las tres tarjetas
    de Cotizar quedan del mismo tamaño, con un renglón cada una.
  - **Sin cajas** en el sello de la fecha y en «Pagado» del pedido: «estaban bien sin ellas». La de «Pagado» venía de un
    choque de nombres en el CSS (`.rt`, las fichas de rango, se llamaba igual que la cifra del pago); la del sello, del
    relieve. Las fichas de rango pasan a `.rgt` y el sello vuelve a ir sin caja.
- **Auditoría contra producción** (`dc5d5850`, v1.17), con calificación y veredicto: el prototipo 8.0 y producción 5.8 de 10.
  Se adopta la D, con tres condiciones. Detalle en [AUDITORIA-VS-PRODUCCION.md](AUDITORIA-VS-PRODUCCION.md).
- **Bitácora** de las siete rondas, con las decisiones y lo aprendido: [BITACORA.md](BITACORA.md).
- Prototipo: [`prototipo-r7.html`](prototipo-r7.html). Capturas: [`capturas-r7/`](capturas-r7/).

**Medido:**
- Recorrido completo en teléfono: todas las comprobaciones pasan, sin mensajes en la consola.
- Verificador: 55 de 55.
- Mínimos de 08 en las 12 vistas que cambiaron (Cotizar, Por monto, el pedido apartado y en preparación; Día, Noche,
  320, 360 y 200 %): ningún control bajo 48 y nada cortado.
- Contraste: se volvió a correr; ninguno falla. El sello y «Pagado» quedan sobre el papel, como sin relieve (sello en Día
  5.99:1 y en Noche 9.97:1).

**Pregunta para Ignacio.** El sello de la fecha («MAR 22 dic») y la línea de al lado («Martes 22 de diciembre») dicen la
fecha dos veces. Se dejó como pidió; una opción es que la línea diga solo la hora y la entrega. *Respondida en la
[ronda 8](#ronda-8-19-de-diciembre): solo la hora y la entrega.*

## Ronda 6 (19 de diciembre)

**TLDR.**
- **Lo elegido en la ronda 5:** sobre la D, el avance **A · En el pie**, el día **C · Calendario en la pantalla**, las
  secciones chicas **B · Cada una con su título** y la Agenda con sus dos modos, a elegir en **Más › Preferencias**.
- **Relieve:** Ignacio armó con Gemini una receta para que la app deje de verse plana y la pidió en lo elegido. Es una
  excepción a la regla 2 de 08, anotada abajo. La crítica independiente encontró 0 Blocker y 4 Major, ya corregidos.
- **Las notas de la ronda 6**, todas en [`prototipo-r6.html`](prototipo-r6.html):
  - el título vuelve a «¿Cómo quieres cotizar hoy?», con los colores de las tarjetas cambiados;
  - la foto de «Tarjeta para la clienta» queda dentro de su margen;
  - los movimientos del recibo van alineados como los totales y, si son muchos, se deslizan dentro del recibo;
  - los filtros son comunes a «Desde un ramo» y «Por presupuesto»: buscar, un ícono que abre la hoja con el orden y la
    flor (varias a la vez), y lo propio de cada una a la vista;
  - en «Por presupuesto», los rangos, «Otro monto» como cuadro y la flecha de «Precio» van en el mismo bloque;
  - la fecha elegida ya no se repite arriba del mes que la muestra.
- **Por elegir:** la forma de los filtros (2 variantes), la del calendario (5) y la de la hora (6). Se recomiendan
  **B · Ícono y hoja**, **D · Mes en tarjeta** y **D · Cuadro con flechas**.

### Lo que se eligió en la ronda 5

| Eje | Elegido | Lo que cambia en el prototipo |
|---|---|---|
| Avance del pedido | A · En el pie | El estado, «N de 4» y la línea van en el pie, sobre el botón que los mueve. Al 200 %, el estado se repite en la cabecera, porque el pie deja de flotar |
| Día de entrega | C · Calendario en la pantalla | El mes con su carga queda en Apartar; es la misma pieza de «Cambiar la entrega» y de «Ir a una fecha» |
| Secciones chicas | B · Cada una con su título | En Apartar, «¿Cómo se entrega?» es su propia sección. En el pedido, «Entrega» lleva título y «Cambiar» |
| Agenda | Las dos, a elegir en Más | **Más › Preferencias › Cómo se ve la Agenda:** «Lo que sigue» (hoy, mañana y lo que viene) o «Por pestañas» (Hoy · Mañana · Semana · Todos). Por defecto, «Lo que sigue» |

Los diseños que no se eligieron se siguen viendo con la dirección (`?av=ruta`, `?ent=junta`), por si Ignacio cambia de
idea.

### Las notas de la ronda 6, una por una

| Nota de Ignacio | Qué cambió | Capturas |
|---|---|---|
| «como quieres cotizar hoy es mejor […] dejalo como estaba» | Vuelve «¿Cómo quieres cotizar hoy?», en dos líneas en el teléfono. Se quedan los colores cambiados: «Desde un ramo» es la tarjeta oscura | 01 |
| «Bug/error con la imagen que se salió de su margen» | La foto de la fila «Tarjeta para la clienta» queda en su caja de 42 × 51 px. La causa: la miniatura no tenía medida y la foto real la desbordaba | (con fotos solo en la copia privada) |
| Movimientos: «el precio se fue para abajo […] contemplar scroll dentro del ticket» | Cada movimiento es una fila de dos columnas: el concepto a la izquierda, y el importe y la fecha a la derecha, alineados como los totales. Uno anulado se tacha y lo dice. Con más de 4, la lista se desliza dentro del recibo con sombras arriba y abajo, y lo avisa: «N movimientos · desliza para ver todos». Al 200 %, cada fila pasa a una columna | 57, 58 |
| Por presupuesto: rangos en vez de montos; «4 ramos caben» sobra | Los rangos «Hasta $500», «$500 a $1,000», «$1,000 a $1,500» y «Más de $1,500», con cuántos ramos deja cada uno. Ya no hay «N ramos caben» | 05, 52 a 55 |
| «en vez de botones de mayor/menor precio […] poner flechas […] y que quepan en la misma fila […] lo de otro monto que sea el cuadro de texto» | Un solo bloque: «¿Cuánto quiere gastar?» y la flecha de «Precio» arriba (↓ de mayor a menor, ↑ de menor a mayor, se voltea con un toque); debajo, las seis fichas: «Todos», los cuatro rangos y «Otro monto», que es el cuadro donde se escribe el tope. En escritorio, las seis fichas y la flecha van en una sola fila | 05, 52, 53, 59 |
| Filtros: «lo común […] la barra de búsqueda, por nombre asc o desc, precio may/men y por tipo de flor […] un ícono de filtro y abrir modal […] una diferencia clave en ambos» | Lo común: buscar y el ícono de filtro, que abre una hoja con «Ordenar» (sugeridos, nombre A a Z y Z a A, mayor y menor precio) y «Flor». Lo propio, a la vista: «Desde un ramo» trae «Todos · Favoritos · Más vendidos»; «Por presupuesto», los rangos y la flecha de precio. Cada filtro puesto queda como una ficha que se quita con su ×, y el ícono lleva el número de filtros | 02, 03, 43, 44, 50, 51 |
| «en los filtros de flor podrían seleccionarse varios a la vez» | «Flor» pasa a casillas: se marcan varias y quedan los ramos que llevan todas las marcadas («lleva todas las que marques»). Cada casilla dice cuántos ramos quedarían si se marca | 50, 77 |
| Hora: «podría mejorar, explorar más alternativas»; después, el cuadro con flechas, las ruedas «tipo Apple» y el reloj que se abre | Seis formas, abajo. Todas avisan si ese día ya hay una entrega a esa hora | 45 a 49, 60 a 67 |
| Calendario: «lo veo algo aplanado […] se repite 19 de diciembre arriba a pesar de que en el calendario se esté viendo» | La fecha ya no se repite arriba del mes. Solo aparece, como atajo para volver, si el mes a la vista es otro. Hay dos calendarios nuevos, abajo | 68 a 76, 79 |

### Por elegir: tres ejes

**Filtros** («Filtros» en la barra del prototipo):

| Variante | Qué es | Por qué |
|---|---|---|
| **B · Ícono y hoja (recomendada)** | Buscar y el ícono de filtro en una fila; el orden y la flor en una hoja; lo propio de cada entrada a la vista | Es la idea de Ignacio. Deja la pantalla con los ramos arriba y un solo lugar para todo lo que filtra |
| A · Todo a la vista | Las flores y el orden en tiras, sin hoja | Un toque menos para filtrar, pero empuja los ramos hacia abajo |

**Calendario** («Calendario» en la barra; «Lado a lado en Apartar › El calendario» los pone juntos):

| Variante | Qué es | Por qué |
|---|---|---|
| C · Calendario en la pantalla (la elegida) | El mes con su carga, ya sin la fecha repetida | Lo que eligió Ignacio |
| **D · Mes en tarjeta (recomendada)** | El mismo mes sobre una hoja con relieve: el día elegido es un disco de tinta, hoy es un anillo, el sábado y el domingo van en dorado y los puntos de carga quedan debajo del número | Responde a «aplanado» sin cambiar lo que Ignacio eligió: es la C con más cuerpo |
| E · Ruedas de fecha y hora | El día, la hora, los minutos y «a. m. / p. m.» en ruedas, como el reloj del teléfono. Cada día lleva sus puntos de carga; «Otra fecha» abre el mes | Es rápido para hoy y los próximos días, pero no deja ver de un vistazo qué días están llenos |
| B · Calendario que se abre | Un botón con el día y la hora que abre el mes en una hoja | Un toque más |
| A · Tira de días | Los próximos 14 días en una tira | Lo de la ronda 4 |

**Hora acordada** («Hora» en la barra; «Lado a lado en Apartar › La hora» las pone juntas):

| Variante | Qué es | Por qué |
|---|---|---|
| **D · Cuadro con flechas (recomendada)** | Un cuadro donde se escribe la hora («4», «4:30», «10 am», «16:30») y dos flechas que la mueven de media hora en media hora; el número entra desde abajo o desde arriba. Si lo escrito no es una hora, lo dice y explica | Es la idea de Ignacio. La hora acordada por teléfono se escribe en un paso, y el ajuste fino son dos toques |
| E · Ruedas | Hora, minutos (00, 15, 30, 45) y «a. m. / p. m.», como el reloj del teléfono, en la pantalla. Sin hora, las ruedas se ven tenues hasta moverlas | Se siente nativa en el teléfono; con mouse y teclado es más lenta |
| F · Reloj que se abre | Un cuadro con la hora; al tocarlo, una hoja con las ruedas, «Sin hora» y «Listo» | Deja Apartar más corto, a costa de un toque para abrir y otro para cerrar |
| B · Rejilla | Las doce horas a la vista, con un punto por cada entrega que ya hay | Muestra la carga, pero solo horas en punto |
| C · Franja y hora | «En la mañana» o «En la tarde», y la hora exacta si la acordaron | Sirve cuando la clienta no da hora |
| A · Tira (antes) | La tira de la ronda 4 | Lo de antes |

### El relieve, pieza por pieza

| Pieza | Día | Noche |
|---|---|---|
| Fondo | El papel de siempre: degradado leve con luz fría arriba a la derecha y grano | Igual |
| Las tres tarjetas de Cotizar | Degradado a 135°, contorno de su tono, filete de luz arriba y sombra de su color en dos capas | Filete claro y luz arriba, sin sombra |
| Círculos de los íconos | Sellos que sobresalen | Filete claro |
| Ramos | Nicho: doble marco cálido, centro claro y sombra mínima | Doble filete dorado tenue |
| «espera respuesta» | La frase un poco más cálida. Sin el punto dorado de la receta: la crítica lo marcó (RV2) porque un punto suelto no avisa y se confunde con el círculo del estado | Igual, en su tono |
| Cifras | Los centavos, al 80 % del tamaño y al 82 % de tinta en todas partes (RV1: al 72 % no llegaban a 4.5:1 en las tarjetas de la Agenda) | Igual |
| Barra de abajo y riel | Esquinas redondas arriba, ribete dorado, luz arriba y sombra hacia arriba. La pestaña activa se marca como lo elegido, crema con su raya dorada y la ramita (RV3: la píldora de tinta se veía igual que el botón lleno) | Fondo cálido con raya dorada, sin sombra |
| Botón lleno | Tinta con luz arriba y sombra teñida; el apagado, hundido | Crema con luz arriba |
| Fichas, días, horas y ruedas | Sobre el papel con luz arriba; la elegida, hundida y con su raya dorada | Filete claro; la elegida, con su fondo y su raya |
| Campos | Hundidos | Sin cambio |
| Agenda | Cada pedido, una tarjeta del color de su estado, con luz arriba y sombra de su tono | Filete del color de su estado |
| Recibo y libreta | Papel con sombra que sigue el borde dentado | Sin sombra |

Se mantiene: las secciones van sin cajas y hay un solo botón lleno a la vista. Las hojitas que sugirió Gemini en los
encabezados no se agregaron: la ramita de la pestaña activa ya trae ese guiño, y más hojas competirían con los ramos.

### Excepción anotada (regla 2 de 08)

| Regla | Alcance | Motivo | Evidencia |
|---|---|---|---|
| 2 · Papel con luz: sombra solo en lo que flota | `[Global]` del rediseño #596: tarjetas, fichas, campos, sellos, ramos, ruedas, el mes en tarjeta y las filas de la Agenda | Ignacio pidió que la app deje de verse plana, con la receta que armó con Gemini (19 dic). En Noche se respeta la regla: solo filetes | Capturas 39 a 42 (antes y después) y 69, 70 |

La crítica (RV4) recuerda que la pregunta 4 de 08 pide lo mismo en toda la familia: Clientes y Precios tendrían que
llevar el mismo relieve. Antes de codificar, la regla 2 se reescribe con el relieve como regla de toda la app, y sus
papeles se agregan a `theme.ts`. Eso lo decide Ignacio.

### Crítica independiente del relieve

Hecha en un contexto limpio, sobre las dos mitades: 0 Blocker, 4 Major, 15 Minor y 3 preguntas.

| Id | Severidad | Hallazgo | Qué se hizo |
|---|---|---|---|
| RV1 | Major | Centavos bajo 4.5:1 en las tarjetas de la Agenda | Al 82 % en todas partes (pasa con 5.16:1 o más) |
| RV2 | Major | Punto dorado suelto antes de «espera respuesta» | Quitado; vuelve el separador «·» |
| RV3 | Major | La pestaña activa se veía igual que el botón lleno | Se marca como lo elegido: crema con raya dorada |
| RV4 | Major | La excepción no estaba anotada | Anotada arriba, con la decisión pendiente de Ignacio |
| RV5 | Minor | `.sep{display:none}` sin ámbito | Quitado |
| RV8 | Minor | «espera respuesta» sin corte llegaba al margen a 320 px y 200 % | Corta como el resto |
| RV13 | Minor | «Nuevo cliente» perdía su anillo azul | Recuperado |
| RV6, RV7, RV9 a RV12, RV14 a RV19 | Minor | Dos tratamientos de centavos; los centavos al teclear el precio; objetivo de la pestaña de 78 × 52; nicho a 16 px; cuatro sentidos del hundido; márgenes planos; Noche casi plana; ribete dorado de más; dibujo de «Por presupuesto»; desenfoque que casi no se ve; nombre repetido en Más; la preferencia de la Agenda se pierde al cambiar de pantalla en la barra del prototipo | Anotados para llevarlo a la app |
| RV20 a RV22 | Pregunta | ¿VoiceOver parte «$1,132» y «.95»? ¿Qué reemplaza desenfoque, máscaras y `:has()` en la app? ¿«Más» es Ajustes › Preferencias? | Abiertas |

Las piezas nuevas de la ronda 6 (ruedas, reloj, mes en tarjeta, flores en casillas) llegaron después de esta crítica.
Se midieron con la sonda, el verificador y el contraste; su crítica de dos mitades va con la variante que se elija.

### Las cuatro preguntas de 08, para lo nuevo

1. **¿Qué tarea?** Apartar con el día y la hora que se acordaron por teléfono, y encontrar un ramo por flor o por
   presupuesto.
2. **¿Cuántos toques?** La hora con D: un campo, o dos o tres toques de flecha. Con E: deslizar dos ruedas. Con F: abrir,
   deslizar y «Listo». Filtrar por dos flores: abrir, marcar dos y «Ver N ramos» (4 toques).
3. **¿Qué se ve primero?** El día con su carga. En «Por presupuesto», cuánto quiere gastar; los ramos quedan arriba,
   sin tiras de más.
4. **¿Es de la misma familia?** Las ruedas y el mes en tarjeta usan la franja y el disco del elegido de siempre (crema
   con raya dorada, o tinta). El relieve está pendiente de la regla 2 (RV4).

### Medido

- **Recorrido:** `flow5` a 360 y a 1280, en los tres juegos de avance, calendario y Agenda: todas las comprobaciones
  pasan y no hay errores en la consola.
- **Verificador:** 55 de 55 comprobaciones pasan. Cubre:
  - los movimientos alineados y su deslizamiento;
  - la foto en su caja y los filtros, con su foco;
  - las flores en casillas;
  - las seis horas y los calendarios D y E;
  - la fecha que no se repite;
  - las ruedas: franjas de 44 px o más y columnas de 48 px o más.
- **Sonda:** 214 vistas en Día y Noche, a 360, 320, 1280 y al 200 %, sin desbordes, sin ids repetidos y sin objetivos
  bajo 48 px. La única excepción ya conocida son las celdas del mes a 320 px (46 px), en la C y en la D.
- **Contraste:** 812 pares, ninguno falla ([`contraste-r6.md`](contraste-r6.md)). Los fondos teñidos de la Agenda se
  tomaron aproximados; la crítica los midió píxel a píxel (5.32:1 y 5.16:1 al 80 %).
- **Capturas:** [`capturas-r6/`](capturas-r6/), de la 01 a la 79, sin fotos de ramos (las fotos solo viven en la copia
  privada).

## Ronda 5 (19 de diciembre)

**TLDR.**
- Ignacio eligió **D · Libreta en rejilla** y dejó notas sobre cada pantalla; todas valen para cualquier variante. La ronda
  5 es una sola D con sus notas, en [`prototipo-r5.html`](prototipo-r5.html).
- **Cotizar** pregunta «¿Cómo cotizamos hoy?» y vuelve a los tres botones grandes de producción y v1.17, en este orden:
  «Desde cero», «Desde un ramo» y «Por presupuesto». Van apilados en el teléfono, con «Mis cotizaciones» debajo.
- **El catálogo** vuelve a los arcos de producción (corazón, nombre y precio o «Revisar precio»), con filtros nuevos:
  por flor en «Desde un ramo» y por precio, de mayor a menor o al revés, en «Por presupuesto».
- **Precio:** sin el renglón del anticipo; «Te cuesta» y «Ganas» juntos; las fichas de margen sin precios; «Precios de
  temporada» y «Descuento» en dos filas, sin filetes, porque todo habla del precio.
- **Apartar:** tres maneras de elegir el día (tira, calendario que se abre y mes en la pantalla); «Pago inicial»; el
  botón dice cuánto aparta y, si se toca sin día, tiembla y se enciende en rojo un momento.
- **«¿Para quién es?»** ya no es un paso: «Apartar pedido» abre la lista de clientes. El buscador y «Nuevo cliente»
  quedan fijos arriba y solo la lista corre.
- **El pedido:**
  - el seguimiento con folio pasa a ⋮;
  - «Ver movimientos» abre un recibo y «Ver receta», una hoja de libreta;
  - tres diseños del avance para comparar; la ruta ya no repite el estado sobre el nombre.
- **Agenda:** sin la fecha escrita (un calendario la abre), sin «N por entregar», y cada pedido con el fondo de su estado,
  como en v1.17. Dos modos: «Lo que sigue», la lista continua de F, y por pestañas.
- **Secciones chicas:** a pedido de Ignacio, una opción las junta (la entrega bajo el día en Apartar; la entrega sin
  título en el pedido) y la otra deja cada una con su título.

### Qué pidió Ignacio y qué se hizo

| Nota | Qué se hizo |
|---|---|
| Cotizar con los tres botones de producción, apilados en el teléfono, y «Mis cotizaciones» abajo | Tarjetas con degradado de su tono, ícono en círculo y dibujo de flores de línea, como v1.17. En escritorio van en fila |
| «¿Cómo cotizamos hoy?» en vez de repetir «Cotizar», en una línea en el teléfono; «Desde cero» primero, luego «Desde un ramo» y «Por presupuesto», con los colores que marcó | Hecho. Cabe en una línea de 320 a 390 px: en el teléfono el título mide 8 % del ancho como máximo (29 px a 360). «Desde cero» es la azul clara con su círculo oscuro, «Desde un ramo» la oscura y «Por presupuesto» la arena |
| «Desde un ramo» y «Por presupuesto» con la vista clásica de arcos | Rejilla de arcos de dos columnas en el teléfono (más en escritorio) con corazón, nombre y precio; «Revisar precio» si el precio es viejo |
| Mejores filtros: por flor en «Desde un ramo» | Buscador, «Favoritos» y una tira de flores con su color; cuenta los ramos que quedan |
| Por precio, de mayor a menor o al revés, en «Por presupuesto» | El importe, cuatro importes rápidos y el orden. Cada arco dice cuánto se cobra y cuánto se gana; los que no alcanzan se doblan en «No alcanzan · N», y abajo «Armar uno desde cero con $X» |
| Sin el renglón del anticipo en Precio | Se fue: el pago inicial vive en Apartar |
| «Ajustes y descuentos» con otro diseño; sin filetes, porque todo habla del precio; el descuento abajo de la temporada | Dos filas sin filetes: «Precios de temporada», un interruptor que dice «Las flores suben 30 %» al prenderse, y «Descuento» («Agregar», o «− $X» con su motivo y su lápiz) |
| «Te cuesta» y «Ganas» juntos | Lado a lado, arriba de las fichas de margen |
| Las fichas de porcentaje sin precios; el diseño de D es el mejor | Las fichas de D, solo con su nombre y su porcentaje |
| Un selector de día y hora más bonito | Tres opciones (abajo) |
| «Pago inicial» en vez de «Anticipo que deja hoy»; «Anticipo · 50 %» | Hecho |
| Sin «Sin anticipo por ahora»: «Otro importe» puede ser 0 | Se fue. Bajo «Otro importe»: «Déjalo vacío o en 0 si hoy no deja nada». El botón dice «Apartar sin pago inicial» |
| «Tarjeta» quedaba huérfana abajo | «Cómo pagó» es una lista de bolitas, una por renglón; solo sale si hoy deja algo |
| Sin «en efectivo» en el botón; «Faltará» abajo | El botón dice «Apartar con $566.48»; abajo, «Faltará $566.47 al entregar» |
| El error, con mejor aviso: que tiemble con un rebote sutil y se encienda en rojo, cada vez que se toca | El botón tiembla de lado a lado en medio segundo (el rebote crece y se apaga), se enciende en rojo y vuelve a su color en menos de un segundo; vibra en Android; la página baja al primer dato que falta. Con «Reducir movimiento» no tiembla: solo se enciende |
| Saltar «¿Para quién es?» y abrir la lista con «Nuevo cliente» siempre a la vista; el buscador arriba y «Nuevo cliente» debajo, los dos fijos, con el mismo degradado | La hoja abre la lista. El buscador y «Nuevo cliente» quedan fijos y sin fondo propio, así el degradado sigue; solo la lista corre. Si se busca un nombre que no está, «Nuevo cliente» lo ofrece con ese nombre |
| El folio de la clienta a ⋮ | Primer renglón del menú: «La clienta ve el avance», con su interruptor («Ve el avance» o «No lo ve») |
| «Movimientos» en vez de «Movimientos y anular un pago»; después, un ojo con «Ver movimientos» subrayado como las otras acciones, que abra un recibo | «Ver movimientos» va junto a «Anotar pago» y «Comprobante». Abre una hoja con un recibo de papel: MACA y el folio, cada pago con su forma, fecha y «Anular», y abajo el total, lo pagado y «Resta» bajo doble raya. «Conservar pago» regresa al recibo |
| «Ver receta» con el ojo y una hoja de libreta | Abre una hoja de libreta con renglones y margen: cada flor o insumo con su cantidad y su costo, y el costo total. En escritorio la receta sigue a la vista, sin hoja |
| El nombre y «En preparación» peleaban; quizá el estado bajo la barra o solo la barra | En la ruta (B) queda solo la barra, con más aire bajo el nombre: la parada de ahora va en negrita con su glifo, y el lector de pantalla sigue oyendo «En preparación, 2 de 4». En el pie (A) el estado vive abajo; en el anillo (C), junto al anillo |
| Varios diseños del avance (le gustó el de F en la barra de abajo) | Tres: A en el pie, B ruta y C anillo (abajo) |
| Agenda sin «Sábado 19 de diciembre»: un ícono de calendario | El título es «Agenda»; el calendario abre el mes, y «Volver a hoy» regresa |
| Sin «2 por entregar» | Se fue. «Por cobrar» sale solo si en el día hay dos pedidos o más con saldo |
| El estado claro con un fondo por estado, como v1.17 | Cada fila lleva el degradado de su estado, su glifo y la palabra |
| La lista continua de F, como opción que elijan las floristas en Taller | Modo A de la Agenda; queda como preferencia de Taller cuando se programe |
| «Recoge en tienda / A domicilio» bajo la fecha y la hora, sin filete entre ellas | Opción A de «Secciones chicas»; se quitó el filete para que se lean juntas |

### Cómo verlo

- **Prototipo:** [`prototipo-r5.html`](prototipo-r5.html), un solo archivo. Trae las mismas letras (OFL 1.1) y los mismos
  sonidos de la ronda 4, con la misma licencia. Los datos son 100 % ficticios y los ramos son ilustraciones; las fotos de
  la landing no entran al repo. El reloj está fijo en el sábado 19 de diciembre a las 11:20 a. m.
- **Barra de arriba** (no es parte de la app): pantalla, Día o Noche, teléfono, escritorio o «Lado a lado», texto al
  200 %, sonido, y los cuatro ejes que se comparan:
  - **Avance del pedido:** A · En el pie · B · Ruta · C · Anillo.
  - **Día de entrega:** A · Tira · B · Calendario que se abre · C · Mes en la pantalla.
  - **Agenda:** A · Lo que sigue · B · Por pestañas.
  - **Secciones chicas:** A · Juntas · B · Cada una con su título.
  - «Lado a lado» pone juntas las opciones del eje de esa pantalla.
  - Todo queda en la URL: `?p=…&m=dia|noche&d=telefono|escritorio|tres&t=200&av=pie|ruta|anillo&cal=tira|hoja|mes&ag=sigue|pestanas&ent=junta|titulo`.
- **Capturas:** [`capturas-r5/`](capturas-r5/), a 360 × 800 salvo las de escritorio y las de lado a lado.
  - 01 a 08: Cotizar, el catálogo con sus filtros, Precio, la hoja del descuento y la lista de clientes.
  - 09 a 15: Apartar: los tres días lado a lado, cada uno, el pago inicial, la entrega con su título y el error.
  - 16 a 19c: el avance lado a lado, el seguimiento en ⋮, el recibo de movimientos y la receta en libreta (también en Noche).
  - 20 a 22: la Agenda lado a lado, su calendario y «Lo que sigue».
  - 23 a 29: Noche y texto al 200 %.
  - 30 a 35: escritorio.
  - 36 a 38: el avance en movimiento, con cada diseño.

### Los ejes que se comparan

**Avance del pedido.**
- **A · En el pie** (la de F): en el teléfono, la línea vive en la barra de abajo, pegada al botón que la mueve; en
  escritorio, arriba.
- **B · Ruta:** cuatro paradas con su glifo (círculo vacío, medio, palomita y doble palomita), unidas por la ruta; la
  parada de ahora va llena.
- **C · Anillo:** un anillo de cuatro arcos con la palabra del estado al centro, y la lista de fases a un lado.
- En las tres, cada toque llena el tramo nuevo con su tono y su vibración, como en la ronda 4.

**Día de entrega.**
- **A · Tira:** catorce días en una tira que corre, con puntos de carga (uno a tres) por día y «Otra fecha» al final,
  que abre el mes. La hora es otra tira.
- **B · Calendario que se abre:** un solo renglón, «¿Cuándo se entrega?», que abre una hoja con el mes, la hora y «Listo».
- **C · Mes en la pantalla:** el mes completo, sin las semanas que ya pasaron, con los puntos de carga; la hora abajo.

**Agenda.**
- **A · Lo que sigue** (la de F): una sola lista por día, de hoy en adelante.
- **B · Por pestañas:** Hoy · Mañana · Semana · Todos.

**Secciones chicas** (nota de Ignacio: «tomar con pinzas»). Se revisaron todas las secciones de la app:

| Sección | ¿Es un paso que falta? | A · Juntas | B · Con su título |
|---|---|---|---|
| Apartar: «¿Qué día se entrega?» | Sí: no tiene valor de inicio | Con título | Con título |
| Apartar: «¿Cómo se entrega?» | No: empieza en «Recoge en tienda» | Bajo el día y la hora, sin título ni filete | Con su título |
| Apartar: «Pago inicial» | Sí: dinero que entra | Con título | Con título |
| Pedido: «Entrega» | No: es un dato que se cambia con el lápiz | Sin título: la ficha del día con su lápiz, bajo el avance | Con título y «Cambiar» |
| Pedido: «Pagos» y «Ramo»; Cotización: «Receta», «Precio» y «Tarjeta» | Son grandes y tienen sus acciones | Con título | Con título |

La regla que sale: **un título por cada decisión que falta**. Lo que ya trae un valor de inicio, o es un dato del pedido,
va sin título junto a lo que lo explica. Así los títulos que quedan se leen como la lista de pasos que pidió Ignacio.

### Mínimos de 08, medidos

Medido sobre la versión final: `flow5.mjs` a 360 y a 1280, en tres combinaciones de ejes; `verifica5.mjs`; una sonda de 120 vistas (20
pantallas y hojas, a 320 y 360, al 200 %, en escritorio, en Día y en Noche) y `contrast5.py`.

| Mínimo | Resultado |
|---|---|
| Objetivo de 48 | PASS, con una excepción anotada: a 320 px, las celdas del mes miden 46 × 52 (siete columnas en 320 px). Se tocan entre sí y toda la celda es el objetivo; a 360 miden 51 o más |
| Desborde a 320 y a 360, al 100 % y al 200 % | PASS: 0 px. Las tiras de días y horas corren por dentro |
| Texto al 200 % sin cortes | PASS: las tiras de días y horas se doblan en escritorio y al 200 %; «Recoge en tienda» y «A domicilio» van una sobre otra |
| Radios (hoja 24, tarjeta 16, control 4) | PASS: las tarjetas de modo, 16; los arcos, el de producción |
| Contraste de texto (4.5) | PASS: mínimo 4.98 en Día y 4.88 en Noche, también sobre los seis fondos de estado de la Agenda |
| Borde o marca (3) | PASS: 3.10 y 3.04 |
| Noche sin sombras | PASS |
| «Reducir movimiento» | PASS: el botón no tiembla (solo se enciende); ningún tramo ni arco se anima |
| Escritorio: nada fijo y columnas parejas | PASS: sin `sticky`; las tiras se doblan; el lápiz de la entrega queda sobre la columna de Pagos |
| Errores de consola | 0 |

La tabla de los 664 pares está en [`contraste-r5.md`](contraste-r5.md).

### Toques

| Caso | Hoy (v1.17) | Ronda 4 | Ronda 5 |
|---|---|---|---|
| Cotizar hasta apartar, usual: existente, en tienda, sin pago inicial | 15 y 2 | 12 y 1 | **12 y 1** con la tira o el mes; 14 y 1 con el calendario que se abre |
| Desde Apartar, con el día puesto y el anticipo del 50 % en efectivo | — | 1 | **1** |
| Del pedido apartado a entregado, efectivo | 6 | 4 | **4** |

Elegir el modo en Cotizar suma un toque; quitar «¿Para quién es?» resta uno. El calendario que se abre cuesta dos más
(abrir y «Listo»).

### Las cuatro preguntas

| Pregunta de 08 | Respuesta |
|---|---|
| 1. ¿Huecos muertos o acciones lejos de lo que mueven? | No. «Faltará» va bajo el botón que lo decide; el lápiz de la entrega, junto a la ficha del día; «Nuevo cliente», fijo sobre la lista |
| 2. ¿Patrón fuera de su alcance, y justificado? | Sí, declarados abajo: las tarjetas de modo y los fondos de estado (regla 2), pedidos por Ignacio con v1.17 de antecedente |
| 3. ¿Algún símbolo dice dos cosas? | No. Cada glifo de estado es uno solo, igual en la Agenda y en la ruta; el rojo es solo error; el corazón es solo favorito |
| 4. ¿Es de la familia de Clientes y Precios? | Sí: la letra de P-53, los arcos de producción y la D sin cajas |

### Crítica independiente

Un agente aparte, en contexto limpio, revisó las dos mitades (código y diseño) contra 08, P-53, F-06 y las notas de
Ignacio. Midió 104 casos a 360 × 800 (todas las pantallas, opciones y hojas, en Día y en Noche, al 100 % y al 200 %),
escritorio a 1280 y la conducta (botón apagado, movimiento reducido, foco, Deshacer e importe 0). Aparte, DeepSeek
(OpenCode) leyó el código buscando errores de lógica.

**Resultado:**
- la crítica: 0 Blocker, 5 Major, 14 Minor y 3 Pregunta;
- DeepSeek: 6 Major, 4 Minor y 2 Pregunta (una de sus Minor no se sostuvo: el importe con coma sí se lee).

**Los 11 Major, corregidos.** `verifica5.mjs` los convierte en 18 comprobaciones, con las notas nuevas de Ignacio:
18 de 18.

| # | Hallazgo | Corrección |
|---|---|---|
| R1 | «Nuevo cliente» salía como botón del sistema | Es una fila a lo ancho, como las clientas, bajo el buscador |
| R2 | Con el calendario que se abre, el foco se perdía al llegar a Apartar; al cambiar de clienta no volvía a «Cambiar» | Llega a «¿Cuándo se entrega?» y vuelve a «Cambiar» |
| R3 | Al 200 %, «En preparación» se salía junto al anillo | Al 200 % la palabra va bajo el anillo |
| R4 | Al 200 %: «Receta» se partía en tres; los ajustes invadían el margen; el buscador se cortaba; las iniciales salían del círculo | El título toma su renglón; los ajustes se doblan; «Buscar»; el círculo crece con el texto |
| R5 | En la ruta, los pasos que faltaban llevaban palomitas | Hecho lleva palomita; ahora, su glifo; lo que falta, un círculo vacío con contorno de 3:1 o más |
| R5-01 | Quitar un favorito con el filtro puesto perdía el foco | Pasa al corazón siguiente |
| R5-02 | Volver de un ramo de «No alcanzan» perdía el foco | Vuelve a su fila, con el pliegue abierto |
| R5-03, 04 y 05 | En el mes, el foco se perdía y el mes navegado quedaba al volver | Al entrar a Apartar y con el error del día, el mes es el de la fecha o el de hoy |
| R5-06 | El descuento no se redondeaba a centavos | Se redondea antes de validar y guardar |

**Minor corregidos:**
- R8: con el botón apagado, la causa va justo debajo y «Faltará» después;
- R10: los puntos de carga van en gris, no en dorado;
- R11: el pago inicial va en una columna en escritorio;
- R12: al 200 %, «Nuevo cliente» sin subtítulo;
- R13: «Agregar» sin «+», sin «Apagado», y el motivo «Temporada» pasa a «Promoción»;
- R14: sin la franja lateral en la Agenda;
- R15: «Revisar precio» también en presupuesto;
- R17: el folio una sola vez en ⋮, y «después, Listo» en el anillo;
- R20: en «Lo que sigue», lo entregado va al final de su día;
- de DeepSeek: la nota del presupuesto se borra al cambiar el precio, el anillo cancelado se lee bien y el error del
  descuento se apaga al corregirlo.

**Minor anotados para la implementación:**
- R7: los tramos vacíos miden 1.19:1; los llenos sí pasan contra el fondo y contra el vacío;
- R9: «Otra fecha» al final de la tira, y la hoja «Cambiar la entrega» pregunta el cómo antes que el cuándo;
- R10: en el mes, el subrayado de hoy se encima con los puntos;
- R18: restos de código de rondas pasadas y los radiogrupos, que se rehacen al programar;
- R19: los topes de escala de las cifras del día;
- de DeepSeek: el guardado automático de presupuesto (R5-11) y el mes que abre el calendario desde «Mañana» (R5-13).

**Van a Ignacio:**
- R6: los glifos de estado (palomita, camión y doble palomita) no son el círculo por cuartos de P-53;
- R16: el corazón usa el rojo de peligro, como en producción;
- R21 ya la respondió él: cada modo conserva su tono.

### Excepciones

Entran a [11](../../11-galeria.md) con la fila P-NN cuando Ignacio elija. Las de la ronda 4 que valen para D siguen.

| Regla o patrón | Alcance | Razón | Evidencia |
|---|---|---|---|
| Regla 2: tarjetas de modo con degradado, ícono en círculo y dibujo de flores | `[Local]` de Cotizar | Ignacio las pidió como en producción y v1.17 | Capturas 01, 23, 27 y 30 |
| Regla 2: fondo de estado en cada fila de la Agenda | `[Local]` de la Agenda | Ignacio pidió ver el estado de un vistazo, como v1.17; el fondo nunca va solo: lleva glifo y palabra | Capturas 20, 22 y 25; contraste de los seis fondos |
| Objetivo de 48: celdas del mes de 46 × 52 a 320 px | `[Local]` del mes | Siete columnas no caben con 48 en 320 px; las celdas se tocan y toda la celda es el objetivo | Sonda a 320 |
| El botón que tiembla y se enciende en rojo al tocarlo sin los datos | `[Local]` del botón de Apartar | Ignacio no se daba cuenta de por qué no apartaba; el temblor nunca va solo (el motivo está escrito) y no se mueve con «Reducir movimiento» | Captura 15 |
| Regla 2: el recibo y la libreta, papel sobre una base | `[Local]` de esas dos hojas | Ignacio los pidió así, para que los movimientos y la receta se lean como papeles aparte; el papel es el de la tarjeta para la clienta, igual en Día y en Noche | Capturas 19 a 19c |
| «Nuevo cliente» fijo arriba, bajo el buscador, en vez de «+» al final de la lista | `[Local]` de la lista de clientes | Ignacio quiere crearlo sin bajar la lista | Captura 08 |

### Recomendación por eje

- **Avance: B · Ruta.** Responde «¿cómo va?» arriba, al 100 % y al 200 %, y deja el botón solo en el pie. A, la que te
  gustó, esconde el estado al 200 % (queda al final de la página); C no nombra las fases.
- **Día de entrega: C · Mes en la pantalla.** Muestra la carga sin desplazar de lado, y es la misma pieza que «Cambiar la
  entrega» e «Ir a una fecha». B cuesta dos toques más.
- **Agenda: A · Lo que sigue.** Hoy, mañana y lo que viene sin tocar nada; el calendario cubre lo lejano. B queda como
  preferencia en Taller.
- **Secciones chicas: A · Juntas.** Un título por cada decisión que falta.

La crítica llegó a lo mismo en los cuatro ejes.

### Preguntas para Ignacio

- **Avance:** ¿A, B o C?
- **Día de entrega:** ¿A, B o C?
- **Agenda:** ¿cuál es la de inicio? La otra queda como preferencia en Taller.
- **Secciones chicas:** ¿A o B? Con A, la regla queda escrita: un título por cada decisión que falta.
- **Fotos de los ramos:** el prototipo usa ilustraciones porque las fotos de la landing no entran al repo. La copia
  privada que te mando lleva las fotos.

### Qué sigue

1. Ignacio elige en cada eje.
2. La elección entra en [11](../../11-galeria.md) como fila P-NN, con las excepciones de arriba, y la tira y los toques
   en [10](../../10-flujos.md) (F-01, F-02, F-05, F-06 y F-08).
3. Se abre el change SDD de #596.

## Ronda 4 (19 de diciembre)

**TLDR.**
- Tres variantes nuevas en [`prototipo-r4.html`](prototipo-r4.html), todas sobre **la estructura de la B**, que Ignacio juzgó
  la más clara, la mejor agrupada y la más intuitiva:
  - **D · Libreta en rejilla:** la A con la jerarquía de la B. No tiene cajas: alinea todo en una rejilla invisible, como la
    landing, y separa las secciones con un filete fino y aire; el ícono de cada sección va sin ficha. Tiene papel con luz y
    grano.
  - **E · Mostrador en capas:** la B con otro fondo. Una banda de tinta arriba lleva el título y el avance, y las tarjetas
    blancas se le enciman sobre un gris casi sin tono.
  - **F · Taller:** tarjetas de papel con la sombra en capas de la landing sobre un verde eucalipto con grano (ya no el
    arena). En el teléfono, el avance del pedido vive abajo, pegado al botón que lo mueve.
  - Las tres usan la letra de la casa (P-53): Caslon en títulos, nombres y dinero; Libre Franklin en lo demás.
- **El avance vuelve a ser una línea grande** (Apartado · Armar · Listo · Entregar): la palabra del estado, «2 de 4» y un
  tramo por fase.
  - Cada toque llena el tramo nuevo, suena un tono que sube de fase en fase y vibra un toque más.
  - Al entregar, la línea pasa a verde, se dibuja la palomita, suena el agua y salen pétalos durante menos de un segundo.
- **Sonido y vibración** con los sonidos que ya usa la app: listón al apartar, firma al compartir, moneda o monedas al
  cobrar y agua al entregar. Se apagan en la barra del prototipo. La vibración solo funciona en Chrome de Android.
- **Pedido apartado y En preparación, con menos texto:**
  - se fue el aviso «Pedido apartado» (ahora lo dicen el tramo que se llena, el aviso de abajo y el sonido);
  - se fue «Llegó por Instagram» (es de la clienta, no del pedido);
  - se fue «Revisa el folio al entregar»;
  - el folio se copia desde ⋮;
  - la entrega es una sección: la ficha del día (MAR 22 dic), la hora y «Recoge en tienda» con su ícono;
  - los pagos son una barra que se llena, «Pagado $X de $Y» y «Resta» en grande.
- **Las notas que Ignacio escribió sobre las pantallas de la ronda 3** (abajo, una por una):
  - Cotizar solo muestra «Mis cotizaciones» y los modos de cotizar;
  - el precio final vive en un solo lugar, el total, y se cambia con su lápiz; «Ganas» y el anticipo suben a Precio;
  - la Agenda dice «Hoy» y la fecha una sola vez, y cada variante prueba una estructura; D parte de la del
    prototipo v1.17.
- **Escritorio parejo:** ya no hay columnas fijas. Las secciones van en dos o tres columnas equilibradas y la página baja
  completa. El pedido en preparación cabe en 1280 × 800 sin bajar.
- Las tres pasan los mínimos de 08: 747 pares de color en AA, ningún control bajo 48 en 132 vistas, nada se corta a
  360 ni con el texto al 200 %, y el recorrido automático pasa en teléfono y en escritorio.
- **Crítica independiente** (otro agente, en contexto limpio, con código y diseño): 0 Blocker, 14 Major, 12 Minor y 3
  Question. Los 14 Major quedaron corregidos y una prueba automática los comprueba uno por uno en las tres variantes
  (38 de 38 pasan). Recomendaba D, y yo también.

### Qué pidió Ignacio

En [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596), el 19 de diciembre, sobre la ronda 3:
- **La B tiene la mejor estructura:** es la más clara, la mejor agrupada y la más intuitiva. Pero su arena no le queda:
  pide otro fondo, «negro, blanco, no sé».
- **La A es más única y menos genérica.** Podría tomar la jerarquía y la separación de la B y sumar píldoras, sin
  dejar la libreta: todo alineado en una rejilla invisible, como su landing, sin cuadros.
- **Pedido apartado y En preparación tienen ruido:** se ve texto por todos lados. «Recoge en tienda» con «sábado 19»
  abajo parece un bloque de texto, no una sección.
- **El avance perdió su retroalimentación.** Antes una línea daba la sensación de progreso al tocar armar, listo o
  entregar; en la ronda 3 era un pedacito arriba, medio escondido. Pide sonido y vibración en el teléfono.
- **Profundidad**, como las capas de una tarjeta de crédito: un fondo menos plano, que combine con los elementos.
- **Escritorio:** no quiere bajar por una columna mientras la otra sobra. Si hay scroll, que sea parejo en toda la página.
- Quitar, mover o reacomodar lo que sobra; pulir los detalles y sumar «victorias visuales».

Después mandó capturas de la ronda 3 con notas escritas en cada pantalla:

| Pantalla | Su nota | En la ronda 4 |
|---|---|---|
| Pedido apartado (B y A) | «Sale en la Agenda el martes 22», «Llegó por Instagram» y «Revisa el folio al entregar» son información que se consulta en otro lado y hacen ruido; en la A, «Recoge en tienda» se ve como texto amontonado | Se fueron las tres. El aviso de apartar solo dice «Pedido apartado para Lucía Ramírez.». La entrega es una sección con ficha del día y píldora |
| Cotización (B) | «Precio en 2 lugares: se podría quitar [el campo] y poner lo verde ahí» («Ganas» y el anticipo) | El campo «Precio final · MXN» se fue. «Ganas» y el anticipo van en Precio, bajo las opciones de ganancia. El precio final solo está en el total, con un lápiz al final para escribir otro |
| Pagos (C) | «Transferencia» junto al anticipo: «en el historial puedes ver el tipo, palabra de más» | Pagos dice «Pagado $X de $Y» y «Resta»; la forma de pago solo está en «Movimientos» |
| Agenda (A) | «Hoy» repetido y «sábado 19 de diciembre» repetido | Cada uno se dice una vez |
| Agenda (B) | «Es de las más débiles. La original, antes de los prototipos, era buena; tal vez refinarla, aunque siempre está bien ver más variantes» | Tres estructuras: D parte de la de v1.17 (Ignacio aclaró que esa era la buena); E conserva la semana; F muestra los días seguidos |
| Cotizar (C) | «Basta con ver las que tienes sin respuesta, para abrirlas rápido cuando te confirme, y con los modos de cotizar» | Cotizar muestra «Mis cotizaciones» primero y el catálogo; «Por presupuesto» y «Cotizar desde cero» siguen. Se fueron las cifras del día y «Entregas de hoy», que viven en la Agenda |

### Cómo verlo

- **Prototipo:** [`prototipo-r4.html`](prototipo-r4.html), un solo archivo de unos 280 KB.
  - Trae incrustadas las letras de la casa, las dos OFL 1.1: Libre Caslon Text y Libre Franklin.
  - Trae los cinco sonidos de la app que usa (listón, firma, moneda, monedas y agua). Son de Sonniss GDC 2026: se usan
    dentro de la app, pero la licencia no deja redistribuirlos como biblioteca ni usarlos para entrenar IA.
  - Los datos son 100 % ficticios y los ramos son ilustraciones SVG. El reloj está fijo en el sábado 19 de diciembre a
    las 11:20 a. m.
- **Barra de arriba** (no es parte de la app): la de la ronda 3, con dos cambios.
  - **Variante:** D · E · F.
  - **Sonido y vibración:** Sí · No. Viene en Sí; el primer sonido suena tras el primer toque, como pide el navegador.
  - Todo queda en la URL: `?v=d|e|f&p=…&m=dia|noche&d=telefono|escritorio|tres&t=200&fx=0`.
- **Para sentir el avance:** abre «Pedido apartado» y toca el botón de abajo tres veces: Empezar a armar, Marcar listo y
  Cobrar y entregar, que abre la hoja para cobrar o entregar con saldo. En un Android con Chrome también vibra.
- **Capturas:** [`capturas-r4/`](capturas-r4/), en orden.
  - 01 a 12: las tres lado a lado, en cada pantalla, en Día, en Noche y con el texto al 200 %.
  - 13 a 21: escritorio.
  - 22 y 23: Apartar y el pedido con el texto al 200 %.
  - 24 a 32: las hojas «Anotar pago», «¿Anular este pago?» y «¿Cancelar el pedido?», por variante.
  - 33 a 41: el avance en movimiento: entregando (a medio camino), entregado y «Listo» en Noche.
  - 42 a 44: la hoja «Entregar» con saldo: cobrar ahora o «Entregar con saldo pendiente» (F-09).
  - 45: la Agenda de D en «Semana», agrupada por día.

### Las tres variantes

Las tres usan la estructura de la B: secciones con su cabeza (ícono, título y su acción a la derecha), el total anclado
abajo en el teléfono, y la letra de la casa. Cambian la superficie, dónde vive el avance y la forma de la Agenda.

| | D · Libreta en rejilla | E · Mostrador en capas | F · Taller |
|---|---|---|---|
| **Idea** | La A con el orden de la B: secciones sin cajas, alineadas a una rejilla invisible | La B con otro fondo: una banda de tinta que da título y avance, y tarjetas blancas encima | Papel con sombra en capas, como la landing; el avance, junto al pulgar |
| **Letra** | La de la casa (P-53) en las tres: Caslon en títulos, nombres y dinero; Libre Franklin en lo demás | Igual | Igual |
| **Fondo y profundidad** | Papel claro con luz cálida arriba, un toque azul a la derecha y grano fino. Sin sombras: filete y aire | Gris casi sin tono (#f1f3f6). Una banda azul tinta con flores en línea y luz; las tarjetas se le enciman y llevan sombra de dos capas teñida de tinta | Verde eucalipto (#dfe7e1) con luz arriba y grano. Tarjetas de papel con sombra de dos capas y un brillo interior en el borde de arriba, como la landing |
| **Secciones** | Filete arriba, ícono sin ficha, título en Caslon | Tarjeta blanca de radio 16; ficha cuadrada de color suave | Tarjeta de papel de radio 16; ficha cuadrada de color de la landing |
| **Agenda** | La del prototipo v1.17, afinada: «Agenda», la fecha como botón que abre el calendario, las pestañas Hoy · Mañana · Semana · Todos con la lupa al final, «N por entregar», la lista (agrupada por día en Semana y Todos) y «Por cobrar» | La semana en la banda: catorce días con cuántas entregas tiene cada uno. Debajo, la lista del día elegido y «Por cobrar», sin otro título | Los días seguidos: «Hoy», «Mañana», «Martes 22»…, cada uno en su tarjeta con su lista y su «Por cobrar». Se baja, sin elegir |
| **El avance del pedido** | Arriba, bajo el nombre: el estado grande en Caslon, «2 de 4» y cuatro tramos con su nombre | Dentro de la banda, en blanco sobre tinta | En el teléfono, abajo, en la barra del botón que lo mueve; en escritorio, en una tarjeta arriba |
| **Noche** | Tinta azul profunda, la misma luz más tenue; sin sombras | Casi negro (#0b1117) con tarjetas por tono y filete; banda más oscura | Azul pizarra con tarjetas por tono y filete |
| **Excepciones a 08** | El filete entre secciones y la doble raya bajo las sumas `[Local]`. Las comunes valen para las tres | Regla 2 (contenedores), radios 8 y 12, la banda. `[Global]` | Regla 2 (contenedores con sombra), radios 10 y 14. `[Global]` |

### El pedido apartado y en preparación

Lo que se fue:
- el aviso «Pedido apartado» arriba del pedido: ahora lo dicen el primer tramo que se llena, el aviso de abajo (con
  Deshacer) y el sonido del listón;
- «Llegó por Instagram»: es un dato de la clienta, no del pedido;
- «Revisa el folio al entregar»;
- los renglones repetidos de pagos (total, anticipo y resta como recibo): los dice la barra;
- «Copiar folio» como botón: pasa a ⋮.

Lo que cambió de forma:
- **Entrega es una sección:** cabeza con ícono y «Cambiar», una ficha del día (MAR · 22 · dic), la fecha en serif, la
  hora y «Recoge en tienda» o «A domicilio» con su ícono, como dato y sin cápsula (la píldora queda solo para estados),
  con la dirección y un alfiler.
- **Pagos:** cabeza con píldora («Sin anticipo» en ocre o «Liquidado» en verde), «Pagado $X de $Y», una barra que se
  llena al pagar y «Resta» en grande. Abajo, «Anotar pago», «Comprobante» y el pliegue «Movimientos y anular un pago».
- **Ramo:** la foto, el nombre y el tamaño; la receta en un pliegue en el teléfono y abierta en escritorio; la nota con
  su lápiz.
- **Seguimiento:** el interruptor «La clienta ve el avance · Con su folio D1-0042» vive junto a la línea de avance, que
  es lo que ella ve. En F, cuya línea vive abajo en el teléfono, pasa a ⋮ («Mostrar el avance a la clienta»).

### La línea de avance y la retroalimentación

- **La línea:** la palabra del estado en grande («En preparación»), «2 de 4» y un tramo por fase con su nombre debajo:
  Apartado, Armar, Listo, Entregar («En camino» se suma si es a domicilio). El tramo hecho lleva palomita y el actual va en
  negrita. Un lector de pantalla oye la lista «Avance del pedido»: «Apartado, hecho», «Armar, ahora», «Listo, falta».
  Con el texto al 200 %, la línea pasa a dos columnas y ningún nombre se esconde. Si el pedido se cancela, la línea
  guarda hasta dónde llegó, en gris.
- **El botón dice la fase que sigue:** «Empezar a armar», «Marcar listo», «Salir a ruta», «Cobrar $X y entregar» o
  «Entregar». Con saldo, la hoja ofrece cobrar ahora o «Entregar con saldo pendiente», como pide F-09. En escritorio va a la derecha de la línea, junto a lo que mueve (regla 4).
- **Cada momento tiene su señal**, siempre con una señal visible y con Deshacer:

| Momento | Se ve | Suena | Vibra (Android) |
|---|---|---|---|
| Apartar | El primer tramo se llena (450 ms) y salen pétalos de él; aviso con Deshacer | Listón | Toque, pausa, toque más fuerte |
| Avanzar de fase | El tramo nuevo se llena y el nombre de la fase sube; aviso «En preparación. Sigue: Listo.» | Un tono que sube de fase en fase: mi, sol, si (entre 600 Hz y 2 kHz, 0.4 s) | Un toque por fase: 1, 2, 3 |
| Pago parcial | La barra de pagos crece desde donde estaba y «Resta» rueda | Moneda | Un toque |
| Pago que liquida | La barra se completa, pétalos desde ella, píldora «Liquidado»; aviso «Quedó liquidado.» | Monedas | Toque, pausa, toque más fuerte |
| Entregar | Los tramos pasan a verde uno tras otro, se dibuja la palomita y salen pétalos | Agua | Toque, pausa, toque más fuerte |
| Compartir la cotización | Aviso | Firma | Un toque corto |

- **Fuentes:** NN/g sobre rastreadores de estado (fases en lenguaje llano y «3 de 5»); el gradiente de meta de Kivetz
  (mostrar lo ya hecho desde el primer paso); Apple HIG y Android sobre vibración (patrones cortos, uno por significado);
  Microsoft y Material sobre sonido (menos de 1 s, solo en momentos importantes, nunca la única señal); Atlassian y Apple
  sobre la duración de las animaciones. Están en la sección 17 de la biblioteca de investigación.
- **Límites:** el iPhone no deja vibrar a una página web; la app nativa usaría la vibración del sistema. Con «Reducir
  movimiento» no se anima ni salen pétalos, pero la línea, el aviso y el sonido siguen. «Tocar un ramo» (pétalo) no se
  reusa para el avance, para que cada sonido diga una sola cosa.

### Escritorio parejo

- Las columnas ya no son fijas (sin `sticky`). Cada pantalla reparte sus secciones en dos o tres columnas equilibradas, y
  la página baja completa cuando hace falta.
- **Cotización:** Receta · Precio y total · Tarjeta, en tres columnas.
- **Apartar:** Día y Entrega · Anticipo; el total y el botón, a lo ancho debajo. Con «Otro importe», el botón sigue
  arriba del pliegue en 1280 × 800.
- **Pedido:** la línea de avance con su botón a lo ancho; debajo, Entrega · Pagos · Ramo. Cabe en 1280 × 800 sin bajar.
- **Cotizar (Inicio):** Mis cotizaciones · Ramos del catálogo, con «Por presupuesto» y «Cotizar desde cero» arriba a la derecha.
- El recorrido comprueba que en escritorio ninguna sección queda fija mientras baja la otra.

### Mínimos de 08, medidos

Medido por el autor sobre la versión final: `flow.mjs` a 360 y a 1280, una sonda de 132 vistas (las tres variantes, Día
y Noche, siete pantallas, el 200 %, escritorio, cuatro hojas y ⋮), `contrast.py` y la prueba de los 14 Major. La crítica
midió además 414 estados con su propia sonda.

| Mínimo | D · Libreta en rejilla | E · Mostrador en capas | F · Taller |
|---|---|---|---|
| Objetivo de 48 | PASS: 0 bajo 48 en sus 44 vistas | PASS | PASS |
| Desborde a 360, al 100 % y al 200 % | PASS: 0 px | PASS | PASS |
| Texto al 200 % sin cortes y con todas las fases | PASS: la línea pasa a dos columnas; sin topes de escala | PASS: «Sin hora» cabe | PASS |
| Radios (hoja 24, tarjeta 16, control 4) | PASS: control 4, hoja 24; sin tarjetas | Hoja 24 y tarjeta 16; control 8 y lleno 12 por excepción | Hoja 24 y tarjeta 16; control 10 y lleno 14 por excepción |
| Contraste de texto (4.5) | PASS: mínimo 4.98 en Día y 6.63 en Noche | PASS: 4.80 y 6.81 | PASS: 4.86 y 7.41 |
| Borde o marca (3) | PASS: 3.10 y 3.04 | PASS: 3.28 y 3.73; los días sobre la banda, con borde al 50 % de blanco | PASS: 3.27 y 3.67, sobre el eucalipto y sus dos tonos |
| Pedido cancelado | PASS: sin opacidad; los tramos hechos en gris | PASS | PASS |
| Noche sin sombras | PASS | PASS: el botón de la banda ya no la lleva | PASS |
| «Reducir movimiento» | PASS: ningún tramo se anima ni salen pétalos | PASS | PASS |
| Escritorio: nada fijo y columnas parejas | PASS: sin `sticky`; las columnas terminan a la misma altura; en Apartar, el botón queda arriba del pliegue aun a domicilio y con «Otro importe» | PASS | PASS |
| Errores de consola | 0 | 0 | 0 |

La tabla de los 747 pares está en [`contraste-r4.md`](contraste-r4.md).

### Toques

| Caso | Hoy (v1.17) | Ronda 3 | Ronda 4 (D, E y F) |
|---|---|---|---|
| Cotizar hasta apartar, usual: existente, en tienda, sin anticipo | 15 y 2 | 12 y 1 | **12 y 1** |
| El mismo, con el anticipo del 50 % en efectivo | — | 11 y 1 | **11 y 1** |
| Del pedido apartado a entregado, efectivo | 6 | 4 | **4**, y cada toque llena un tramo |

La ronda 4 no cambia el flujo: cambia cómo se ve y cómo se siente cada paso. Escribir un precio a mano cuesta un
toque más que en la ronda 3 (el lápiz), a cambio de que el precio se vea en un solo lugar.

### Las cuatro preguntas, por variante

| Pregunta de 08 | D · Libreta en rejilla | E · Mostrador en capas | F · Taller |
|---|---|---|---|
| 1. ¿Huecos muertos o acciones lejos de lo que mueven? | No. El interruptor va bajo la línea y la acción, en el pie. En Apartar de escritorio, el total y el botón van a lo ancho bajo las dos columnas | No. En escritorio, el botón vive en la banda, junto a la línea | No. En el teléfono, el interruptor pasó a ⋮, porque la línea vive abajo; en escritorio va junto a la línea |
| 2. ¿Patrón fuera de su alcance, y justificado? | Sí, declarados: el filete y la doble raya `[Local]`, y las filas comunes (línea, píldoras de estado, tono, pétalos y tiempos) | Sí, declarados: la banda, las tarjetas y los radios, y las filas comunes | Sí, declarados: las tarjetas, los radios y el avance abajo, y las filas comunes |
| 3. ¿Algún símbolo dice dos cosas? | No. La píldora es solo estado; «Recoge en tienda» es un dato con su ícono, sin cápsula | No | No |
| 4. ¿Es de la familia de Clientes y Precios? | Sí: Caslon en títulos, nombres y dinero, y Libre Franklin en lo demás, como P-53 | Sí en la letra. La banda de tinta es lo nuevo y entra como excepción | Sí: la misma letra |

### Crítica independiente

Un agente aparte, en contexto limpio, revisó las dos mitades (código y diseño) contra 08, F-01 a F-09, las decisiones de
las rondas 1 a 3 y P-53. Midió por su cuenta: 414 estados para los mínimos, 156 para el contraste sobre píxeles, la
conducta con sonido, vibración y movimiento reducido instrumentados, y las columnas de escritorio. Revisó la versión
anterior a las notas de Ignacio y solo dejó los hallazgos que siguen valiendo después de ellas.

**Resultado:** 0 Blocker, 14 Major, 12 Minor y 3 Question. Recomendaba D.

**Los 14 Major, corregidos.** DeepSeek (OpenCode) escribió una prueba que convierte cada uno en una comprobación por
variante. En la versión anterior daba 3 de 38; en esta, 38 de 38.

| # | Hallazgo | Corrección |
|---|---|---|
| G1 | No se podía entregar con saldo pendiente (F-09) | La hoja «Entregar» ofrece cobrar ahora o «Entregar con saldo pendiente»; cerrarla es volver |
| G2 | Al 200 % la línea escondía tres de cuatro fases, también al lector de pantalla; topes de escala | La línea pasa a dos columnas con todos sus nombres; sin topes en fases, días ni ficha de fecha |
| G3 | Al 200 %, «Hora acordada» se cortaba en E y F | La opción se llama «Sin hora» |
| G4 | El cancelado se apagaba con opacidad (2.26:1) y decía «falta» en todo | Sin opacidad; los tramos hechos quedan en gris y el lector oye «hecho» o «no llegó» |
| G5 | «Reducir movimiento» no detenía el tramo que se llena | La regla alcanza a los pseudoelementos; los tiempos de la línea entran como excepción |
| G6 | La píldora apagada era estado y dato, con el relleno del botón apagado | La píldora es solo estado, con contorno; «Recoge en tienda» es un dato con ícono |
| G7 | Ninguna usaba Libre Franklin (P-53) | Las tres: Caslon en títulos, nombres y dinero; Libre Franklin en lo demás |
| G8 | En Apartar de escritorio, una columna sobraba y el botón quedaba bajo el pliegue | El total va a lo ancho, el anticipo en dos columnas y la fecha elegida en la cabeza de su sección |
| G9 | «Deshacer» de un pago seguía visible en el pedido de otra clienta | El aviso se cierra al cambiar de pantalla |
| G10 | Pétalos sin fila de excepción | Fila `[Local]` abajo |
| D1 | Círculos en los íconos de sección, filete y doble raya sin fila | Íconos sin círculo; el filete y la doble raya, fila `[Local]` |
| E1 | Sombra del botón de la banda en Noche | Pasa por la ficha de sombra, que en Noche no tiene |
| F1 | El fondo de F era casi el arena rechazado (ΔE 2.4) | Verde eucalipto: ΔE 4.7 del arena, 7.8 de D y 7.1 de E |
| F2 | El interruptor quedaba arriba y la línea abajo | En el teléfono pasa a ⋮ |

**Minor corregidos:** G12 (el foco va a Movimientos al liquidar), G13 (un importe con signo o letras no se guarda),
G14 (al entregar no se ofrece el anticipo), G16 (al 200 % la perilla y las fichas no se separan), G17 (la región viva
no repite el punto), D2 (la fecha de D sin caja), E2 (los días sobre la banda con borde de 3:1) y G11 en parte («En
camino» en la línea, el aviso y el botón). G15 y F4 ya no aplican: el aviso de apartar no promete fecha y las cifras de
Inicio se fueron.

**Uno más, que encontró el autor al rehacer las capturas:** en la hoja «Entregar», el aviso de la fase anterior
(«Listo · Deshacer») tapaba «Entregar con saldo pendiente». Ahora el aviso se oculta mientras hay una hoja abierta y
vuelve al cerrarla; en la hoja, «Cobrar y entregar» va arriba y a lo ancho, y la otra salida debajo (captura 42).

**Minor anotados:** G11 («En preparación» en la palabra y «Armar» en el tramo), D3 (la rejilla de D no está medida
como columnas fijas) y F3 (el pie de F mide 151 px en el teléfono).

**Las 3 Question van a Ignacio** (abajo): la elevación por tono en Noche (G18), «Liquidar» como fase (G19) y si el tono
por fase será un sonido de la app nativa, con su preferencia (G20).

### Excepciones que pediría cada variante

Entran a [11](../../11-galeria.md) solo si se elige esa variante. Las dos primeras filas valen para cualquiera, porque
las pidió Ignacio.

| Variante | Regla o patrón | Alcance | Razón | Evidencia |
|---|---|---|---|---|
| Las tres | La línea de avance por fases vuelve al pedido; reemplaza al glifo por cuartos de P-45 y P-53 | `[Global]` | Ignacio pidió la sensación de progreso al tocar cada fase | Capturas 05, 06 y 33 a 41 |
| Las tres | Píldoras de estado (GOV.UK tag: adjetivos, nunca botones). Los datos van sin cápsula | `[Global]` | Ignacio pidió píldoras para separar el estado del resto | Capturas 01, 05 y 06 |
| Las tres | Sonido nuevo: el tono que sube por fase, generado en la página | `[Local]` del pedido | Avanzar no tenía sonido; los de la app ya tienen otro significado | El recorrido y el código de `chime` |
| Las tres | Pétalos de colores al apartar, liquidar y entregar (regla 5, patrón Moño y §8) | `[Local]`: esos tres momentos, menos de 1 s; no salen con «Reducir movimiento» | Ignacio pidió más victorias visuales | La prueba de la crítica (`t4`) |
| Las tres | Tiempos de la línea: el tramo se llena en 450 ms con la curva (.2, .7, .2, 1), fuera de `motion` de `theme.ts` (120 y 200 ms) | `[Local]` de la línea de avance | En 200 ms el tramo no se alcanza a ver crecer, y eso es la retroalimentación que pidió Ignacio | Atlassian y Apple sobre duración (sección 17 de la biblioteca) |
| D · Libreta en rejilla | Regla 2: filete fino entre secciones y doble raya bajo las sumas y el total | `[Local]` de D | El filete es el de la landing de Ignacio («alineado y en cuadrícula, sin cuadros»); la doble raya es la de una libreta de cuentas | Capturas 05, 06 y 10 |
| E · Mostrador en capas | Regla 2: tarjetas blancas con sombra sobre gris; radios 8 (control) y 12 (lleno); la banda de tinta | `[Global]` | La estructura de la B con un fondo que le queda | Capturas 01 a 12, 14, 17 y 20 |
| F · Taller | Regla 2: tarjetas de papel con sombra en capas; radios 10 (control) y 14 (lleno); el avance en la barra de abajo en el teléfono, con el interruptor en ⋮ | `[Global]` | La profundidad de la landing y el avance junto al pulgar | Capturas 01 a 12, 15, 18 y 21 |

### Recomendación

**D · Libreta en rejilla.** La crítica independiente llegó a lo mismo.

- Es la A que Ignacio llamó más única, con el orden de la B y sobre un fondo nuevo: blanco cálido con luz, ΔE 4.8 del
  arena.
- Es la más cercana a la familia: la letra de la casa, sin tarjetas, con filete y aire como la landing.
- Su Agenda es la de v1.17, que Ignacio señaló como la buena, afinada.
- Lo que no tiene es la profundidad «de tarjeta de crédito»: luces y grano, no capas. Si Ignacio la quiere, la pieza
  que vale traer es la banda de tinta de E, solo en la cabecera del pedido, donde vive la línea de avance.

E es la mejor en capas y la más legible de mostrador. F gana en el avance junto al pulgar, pero su pie fijo ocupa una
quinta parte del teléfono.

### Preguntas para Ignacio

- **¿Qué variante eliges?** También vale tomar una base y traer una pieza de otra; por ejemplo, la banda de E sobre D.
- **Sonido:** ¿te gusta el tono que sube por fase, o prefieres un sonido grabado como los demás?
- **«Liquidar» como fase.** Pediste armar, liquidar, listo y entregar. Aquí liquidar no es una fase: es la barra de
  pagos, porque se puede cobrar antes, al entregar o después. ¿Quieres verlo también en la línea?
- **El avance en F** vive abajo, junto al botón. ¿Se entiende ahí, o lo prefieres arriba, como en D y E?
- **Agenda:** ¿cuál de las tres estructuras? Se pueden combinar con cualquier variante.
- **«Pedido de plataforma» y «Compras»** están en la Agenda de v1.17 y no en el prototipo, que no cambia esos flujos. ¿Se quedan ahí?
- **Noche:** en E y F las tarjetas, la hoja y la ventana son un poco más claras que el fondo. La regla 2 pide en Oscuro
  solo un filete, sin cambio de tono. ¿Lo aceptas? (G18, abierta desde la ronda 3.)
- **El tono por fase en la app:** la web de la app no suena (#116). En el teléfono, ¿el tono por fase entra como un
  sonido más, con la misma preferencia «Sonidos»? (G20.)

### Qué sigue

1. Ignacio elige la variante, o la mezcla, en el prototipo.
2. Esa elección entra en [11](../../11-galeria.md) como fila P-NN, con las excepciones de arriba, y la tira y los toques
   en [10](../../10-flujos.md) (F-01, F-02, F-05, F-06 y F-08).
3. Se abre el change SDD de #596, con las superficies `ui` y `backend-api` que lista la ronda 3.
4. Se programa pantalla por pantalla, con revisión adversaria de código y diseño.

## Ronda 3 (19 de diciembre)

**TLDR.**
- Tres direcciones para **toda la app**, en un solo prototipo, [`prototipo-r3.html`](prototipo-r3.html):
  - **A · Libreta:** papel y tinta. Filetes y aire, sin cajas; los títulos, los nombres y el dinero van en Caslon.
  - **B · Mostrador:** contenedores sobre arena y el total anclado abajo, que se ve mientras se edita la receta.
  - **C · Escaparate:** lo que ve la clienta va al frente, y el día y el pedido se leen como un hilo.
- Cada una se aplica a Inicio, Cotización, la hoja «¿Para quién es?», Apartar, Pedido y Agenda, en Día y Noche, en
  teléfono y escritorio. La opción «Las tres, lado a lado» las compara en la misma pantalla.
- **Apartar ya tiene sus preguntas** (P-103, que la ronda 2 dejó fuera), en una sola pantalla:
  - el día de entrega, que es obligatorio;
  - la hora, la entrega y el anticipo, que ya viene puesto en el 50 %;
  - un pie con «Faltará $X».
- Una crítica independiente de código y diseño encontró 21 Major y ningún Blocker. Se corrigieron en el prototipo antes
  de presentarlo. Una segunda revisión independiente los verificó y halló 2 Major nuevos, que también se corrigieron
  (abajo).
- Las tres direcciones pasan los mínimos de 08:
  - los 413 pares de colores pasan AA;
  - ningún control mide menos de 48 en 129 vistas;
  - nada se corta a 360 ni con el texto al 200 %.
- El recorrido automático pasa sus 39 comprobaciones por dirección (117 en total), en teléfono y en escritorio.
- **Toques:** de cotizar a apartar, el caso usual baja de 13 toques y 1 campo a **12 y 1**, y a **11 y 1** si deja el
  anticipo que ya viene puesto. Del pedido apartado a entregado siguen siendo 4.
- **Recomendación: A · Libreta** como base, igual que la crítica. B queda segunda; C no se recomienda.

### Qué pidió Ignacio

En [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596), el 19 de diciembre, sobre la ronda 2: «Está
mejor que el cotizador en producción, pero aún puede mejorar en la ronda 3 con todo lo que viste». La ronda 3 toma tres
fuentes:
- la síntesis de los videos de referencia;
- la carpeta «Investigaciones valiosas»;
- una investigación nueva en línea: 9 entradas, en la sección 16 de la biblioteca de su PC.

Las decisiones de las rondas 1 y 2 se conservan en las tres direcciones:
- una receta, una sección de dinero y un solo precio final;
- la tarjeta en vivo con «Compartir cotización»;
- el pie «Guardar y salir» y «Apartar pedido»;
- la hoja «¿Para quién es?»;
- el pedido con la clienta como título.

### Cómo verlo

- **Prototipo:** [`prototipo-r3.html`](prototipo-r3.html), un solo archivo de unos 300 KB.
  - Trae sus letras incrustadas, todas OFL 1.1: Libre Caslon Text, Plus Jakarta Sans, Instrument Serif, Public Sans y
    Manrope.
  - Los datos son 100 % ficticios y los ramos son ilustraciones SVG.
  - El reloj está fijo en el sábado 19 de diciembre a las 11:20 a. m.
- **Barra de arriba** (no es parte de la app):
  - **Dirección:** A · B · C.
  - **Pantalla:** Inicio · Cotización · ¿Para quién es? · Cliente nuevo · Cliente existente · Apartar · Pedido apartado ·
    En preparación · Agenda.
  - **Modo:** Día · Noche.
  - **Dispositivo:** Teléfono (360 × 800) · Escritorio (1280 × 800) · **Las tres, lado a lado** (los tres teléfonos).
  - **Texto:** 100 % · 200 %.
  - Todo queda en la URL: `?v=a|b|c&p=…&m=dia|noche&d=telefono|escritorio|tres&t=200`.
- **Se navega con clics de verdad.** Desde Inicio se abre un ramo, se comparte y se aparta. También funcionan:
  - **En el pedido:** avanzar, anotar un pago y cobrar al entregar, anular un pago, editar la entrega y la nota,
    corregir el estado, cancelar con saldo a favor o con la devolución anotada, y reabrir un pedido cancelado.
  - **Deshacer:** al apartar, al pagar, al anular un pago, al avanzar, al editar la entrega, al cancelar y al quitar
    una flor.
  - **Un solo registro de pedidos:** lo que cambia en el pedido se ve en Inicio y en la Agenda; un pedido cancelado
    sale de las dos.
  - **Mis cotizaciones:** «Guardar y salir» y «Compartir» la dejan ahí, y se reabre como quedó.
  - **Pestañas:** Cotizar y Agenda llevan a su pantalla; Clientes y Más avisan que quedan fuera de esta ronda.
- **Capturas:** [`capturas-r3/`](capturas-r3/), en orden.
  - 01 a 12: las tres direcciones lado a lado, en cada pantalla, en Día, en Noche y con el texto al 200 %.
  - 13 a 21: escritorio, al 100 %.
  - 22 y 23: Apartar y el pedido con el texto al 200 %.
  - 24 a 32: las hojas «Anotar pago», «¿Anular este pago?» y «¿Cancelar el pedido?», por dirección.

### Las tres direcciones

| | A · Libreta | B · Mostrador | C · Escaparate |
|---|---|---|---|
| **Idea** | Un cuaderno de taller: un documento continuo, como una nota de venta | Un punto de venta: piezas en contenedores, el total siempre a la vista | Lo que ve la clienta, al frente; el tiempo, como un hilo |
| **Letra** | Caslon en títulos, nombres y dinero (cifras tabulares); Plus Jakarta en lo demás | Instrument Serif solo en el título de pantalla; Public Sans con cifras tabulares en todo lo demás | Solo Manrope, con cifras tabulares |
| **Color y forma** | Los tokens de la ronda 2 (Día de v1.17). Sin cajas: filetes, aire y doble filete en «Resta» | Arena con contenedores blancos, radio 16. En Noche, contenedores por tono | Rubor con contenedores tonales rosa y salvia. Botón lleno en ciruela, en píldora; radios mayores |
| **Inicio** | «Sigue»: la próxima entrega con su hora grande. «Te toca hoy»: preparar y cobrar, con nombres. «Mis cotizaciones» y ramos, en lista | Mosaico: «Por cobrar hoy» con la cifra en ocre, «Por preparar hoy» y «Esperan respuesta». Entregas de hoy, «Mis cotizaciones» y ramos | «Tu día», un hilo con la marca «Ahora». «Mis cotizaciones» en carrusel de tarjetas. Ramos en cuadrícula |
| **Cotización** | Receta en filas de dos ejes. Abajo, el precio como libro de cuentas: costo, ganancias, precio final a la derecha, «Ganas» y anticipo | La misma receta en contenedor. **Tarjeta del total anclada abajo**, con el precio final, «Ganas», el anticipo y los dos botones; «Ganas» y el anticipo ya no se repiten arriba. En escritorio va fija a la derecha | **Lo que ve la clienta, al frente:** en teléfono, una tarjeta compacta con «Compartir» y «Ajustar tarjeta»; en escritorio, la tarjeta grande a la izquierda. Receta y precio, abajo |
| **Pedido** | Una nota: estado y folio, entrega, y pagos como recibo (total, anticipo, resta) y sus movimientos | Contenedor de estado, y luego entrega, pagos y receta | Estado, entrega y pagos primero; después, **un hilo de eventos:** cotizada, compartida, apartada, cada pago, preparación, lista y entregada |
| **Agenda** | Pestañas Hoy, Mañana y Próximos. Lista continua; los días vacíos, en una línea | Tira de dos semanas que se desliza, con cuántas entregas hay cada día, y la lista del día elegido con «Por cobrar» al pie | Hilo continuo de días, con saltos a Hoy, Mañana, Martes y Nochebuena |
| **Excepciones a 08** | Ninguna nueva; la deriva de la ronda 2 sigue: tokens de v1.17, Jakarta en lugar de Libre Franklin | **Regla 2** (contenedores) y dinero en sans; controles con radio 8 y botón lleno con radio 10. Sería `[Global]` | Dinero en sans, una sola familia y radios 12, 20 y 28, con el botón en píldora. La marca de la pestaña activa es una píldora. Sería `[Global]` |

### Lo que comparten

- **Apartar es una pantalla, no una hoja apilada.** NN/g desaconseja apilar hojas, y F-06 pide varias respuestas. Es el
  paso 2 de 2 y tiene estas partes:
  - **Día:** «Hoy», «Mañana», «Lun 21», «Mar 22» y «Otra fecha». Es obligatorio.
  - **Hora acordada:** de entrada, «Sin hora acordada».
  - **Entrega:** «Recoge en tienda» o «A domicilio», con su dirección.
  - **Anticipo:** la mitad (50 %, ya puesto), «Todo», «Sin anticipo por ahora» u «Otro importe», con la forma de pago.
  - **Pie:** el total y «Faltará $X». El botón dice cuánto y cómo: «Apartar con $566.48 en efectivo» o «Apartar sin
    anticipo». Así la forma de pago se ve aunque quede abajo, fuera de la pantalla.
  - **Sin día,** el botón se ve apagado y debajo dice «Elige el día de entrega.». Si se toca igual, el error va
    junto al día y el foco vuelve ahí.
  - **No aparta** con una fecha pasada, «A domicilio» sin dirección, un anticipo mayor que el total o un precio de
    $0. Cada error va junto a su campo, marcado como inválido.
  - **Volver a la cotización** conserva lo elegido; Apartar solo empieza en blanco con otra cotización.
  - **Cambiar:** junto al nombre de la clienta, regresa a «¿Para quién es?».
  - **Fuentes:** Jobber y Square piden el depósito al aprobar; Shopify muestra lo pagado y lo que falta. De ahí salen
    el 50 % ya puesto y «Faltará» antes de confirmar.
- **El pico está al apartar,** y solo ahí. El pedido abre con «Pedido apartado», una palomita que se dibuja, y Deshacer
  regresa a Apartar con todo lo elegido. Con «Reducir movimiento», no se anima.
- **Las cifras que ruedan:** «Ganas» y el anticipo ruedan al cambiar el precio, como NumberFlow. Solo se animan las
  salidas, nunca lo que se escribe, y con «Reducir movimiento» se quedan quietas.
- **La barra de pestañas se oculta en detalle:** Cotización, Apartar y Pedido. Así se gana alto para el pie de acción.
  En escritorio queda el riel. Es candidata a `[Global]`.
- **«Guardar y salir»** guarda en «Mis cotizaciones» y vuelve a Inicio. En la ronda 2 solo avisaba.
- **El dinero se puede revertir** (regla 9 y F-07):
  - «Anular» va junto a cada pago, en «Movimientos y anular un pago», y pide confirmar en una ventana cuyo foco
    empieza en «Conservar pago»;
  - el pago anulado queda tachado en los movimientos y vuelve a sumar en «Resta»;
  - al cancelar, lo pagado queda como saldo a favor o se anota la devolución, con la forma del último pago ya puesta;
  - un pedido cancelado se reabre desde «Más acciones» (⋮), con confirmación; si había devolución, queda anulada.
- **Entregar con saldo** es posible, pero el pedido sigue en «Por cobrar» en Inicio y en la Agenda, y su botón dice
  «Cobrar $X».
- **Un precio escrito a mano se queda** aunque cambie la receta o la temporada, y lo dice: «Lo escribiste a mano y no
  cambia con la receta», con «Usar +160 %» para volver al automático. Con descuento hay un solo precio final.
- **Inicio responde «¿qué sigue?»** en las tres. En v1.17 abría con los dos mosaicos de inicio y el catálogo. Ahora:
  - «Cotizar desde cero» es el único botón lleno, fijo abajo;
  - «Por presupuesto» es un enlace junto al título;
  - la próxima entrega, lo que hay por cobrar y lo que espera respuesta van al frente.

### Lo que se tomó de la investigación

| Fuente | Qué se aprendió | Dónde se usa |
|---|---|---|
| Jobber, Square Invoices, Shopify | Depósito al aprobar, calendario de pagos, «pagado» y «falta» a la vista | Anticipo ya puesto al 50 %, «Faltará» en el pie, recibo de pagos |
| Jobber Home, Housecall Pro, screensdesign | El inicio de una app de trabajo responde qué sigue hoy y cuánto falta cobrar | Inicio de las tres |
| Hund, Dowell y Müller: lista contra cuadrícula | La lista se recorre mejor para leer y comparar; la cuadrícula sirve para reconocer imágenes | Agenda en lista en las tres; ramos en lista (A y B) y en cuadrícula (C), para comparar |
| NN/g, hojas inferiores | Una hoja sirve para una tarea corta; no se apilan hojas | «¿Para quién es?» es una hoja; Apartar, una pantalla |
| Apple HIG Dark Mode, Radix, Flexoki | En oscuro, la elevación va por tono y se evitan las áreas grandes brillantes | Noche sin sombras en las tres, también en el aviso y la tarjeta de A |
| M3 Expressive | Las formas y los contenedores expresivos ayudan a encontrar la acción principal | La forma de C |
| NumberFlow | Cifras que ruedan con el formato de moneda, apagadas con Reducir movimiento | «Ganas» y el anticipo |
| Fontsource (Newsreader, Source Serif 4, Instrument Sans, Fraunces) | Qué letras libres traen cifras tabulares | Revisado con fontTools: Caslon, Jakarta, Public Sans y Manrope sí las traen; Instrument Serif no, por eso va solo en títulos |

### Mínimos de 08, medidos

Se midieron en Edge sin ventana, con los guiones de la carpeta privada.

| Mínimo | A | B | C |
|---|---|---|---|
| **Contraste:** texto 4.5, bordes y marcas 3. Se midieron fondos, tintes del degradado, contenedores, campo, texto de ejemplo en los campos, barra, selección, apagado, navegación, aviso, interruptor encendido y apagado (pista y perilla) y peligro | Pasa. Mínimos: 4.98 texto y 3.53 marca en Día; 6.63 y 3.53 en Noche | Pasa. 4.80 y 3.25 en Día; 6.32 y 3.56 en Noche | Pasa. 4.71 y 3.52 en Día; 7.12 y 3.53 en Noche. Los controles de C ya llevan borde |
| **Objetivo táctil de 48** en las 9 pantallas, las 5 hojas y el menú, a 360 y 1280, al 100 y al 200 % (129 vistas) | Pasa | Pasa: cada día de la tira mide 52 × 72 | Pasa |
| **Margen de 20** | Pasa | Pasa: la tira empieza en el margen y se desliza hacia la derecha | Pasa |
| **Texto al 200 %:** nada se corta ni desborda a 360 | Pasa. Los pies fijos pasan a estáticos | Pasa. Las filas de pedido bajan a tres líneas | Pasa |
| **Radios:** hoja 24, tarjeta 16, control 4 | Pasa | Controles 8 y lleno 10: excepción | Hoja 28, tarjeta 20, control 12 y lleno en píldora: excepción |
| **Anchos de P-42:** riel desde 1024 y columna de 720 | Riel desde 1024. La cotización usa dos columnas hasta 1040: es la deriva de la ronda 2 | Igual | Igual |
| **Noche sin sombras** | Pasa: tono y filete | Pasa | Pasa |

La tabla de los 413 pares está en [`contraste-r3.md`](contraste-r3.md).

### Toques

Los contó el recorrido automático: cada toque, selección o campo suma 1, y un campo escrito se cuenta aparte.

| Caso | Hoy (v1.17) | Ronda 2 | Ronda 3 (A, B y C) |
|---|---|---|---|
| Cotizar hasta apartar, usual: existente, en tienda, sin anticipo | 15 y 2 | 13 y 1 | **12 y 1**: en Apartar son 3 toques (el día, «Sin anticipo» y «Apartar sin anticipo»), y la cotización guardada se reabre con 1 desde «Mis cotizaciones» |
| El mismo, con el anticipo del 50 % en efectivo | — | — | **11 y 1**: el anticipo ya va puesto |
| Del pedido apartado a entregado, efectivo | 6 | 4 | **4** |

Reabrir una cotización cuesta 1 toque en las tres, porque «Mis cotizaciones» muestra cada una en Inicio. En el caso largo, Apartar baja de 7 toques y
1 campo a 5 y 1: día, hora, «A domicilio», la dirección, la forma de pago y «Apartar».

### Las cuatro preguntas, por dirección

| Pregunta | A · Libreta | B · Mostrador | C · Escaparate |
|---|---|---|---|
| ¿Huecos muertos o acciones lejos de lo que mueven? | No. Cada acción va junto a su sección; «Anular» va junto a su pago | No. El total y sus dos botones quedan juntos y siempre a la vista | No. En teléfono, la tarjeta compacta deja la receta a 400 px de 800; antes quedaba a 671 |
| ¿Algún patrón fuera de su alcance? | La fila que abre la hoja de la tarjeta (`[Local]`, igual que en la ronda 2) | Los contenedores rompen la regla 2; justificado si es `[Global]` | El hilo es un patrón nuevo en Inicio, Pedido y Agenda; justificado si es `[Global]` |
| ¿Algún símbolo dice dos cosas? | No. El ocre dice elegido o falta; el verde, hecho | No. «Por cobrar hoy» ya no es un segundo lleno, y el día elegido lleva anillo | No. El hilo usa rombos y el estado, el círculo por cuartos de P-53. «Ahora» lleva su palabra |
| ¿Se siente de la misma familia? | Sí: es la familia de v1.17 | Es una familia nueva; Clientes y Precios tendrían que seguirla | Es una familia nueva; Clientes y Precios tendrían que seguirla |

### Crítica independiente

Dos revisiones en contexto limpio, de las dos mitades, código y diseño, con las cuatro preguntas y los mínimos de 08.

**Primera crítica.** 0 Blocker, 21 Major, 32 Minor y 4 Question. Recomendó A, con B segunda y sin C. Los Major y cómo
se resolvieron:

| Major | Qué fallaba | Cómo quedó |
|---|---|---|
| G1 | Con descuento había dos «precio final» distintos | Un solo precio: el campo, la tarjeta y el anticipo usan el mismo |
| G2 | El precio escrito a mano se perdía con − / + o con temporada | Se queda, lo dice y ofrece volver al automático |
| G3 | Volver de Apartar borraba lo elegido | Se conserva |
| G4 | Apartar aceptaba fecha pasada, domicilio sin dirección, anticipo mayor que el total y precio $0 | No aparta; el error va junto al campo |
| G5 | Un pago solo se revertía con el Deshacer de 6.5 s | «Anular» con confirmación en los movimientos; devolución anotada al cancelar; reabrir el pedido |
| G6 | A 360, el anticipo y la forma de pago quedaban bajo el pie | El botón dice cuánto y cómo: «Apartar con $566.48 en efectivo» |
| G7 y G8 | El estado del pedido no pasaba entre pantallas y la Agenda usaba el precio del catálogo | Un solo registro de pedidos que leen Inicio, la Agenda y el pedido, con el precio cotizado |
| G9 | «Mis cotizaciones» no llevaba a ningún lado | Sección en Inicio que guarda y reabre |
| G10 | Sin estados vacíos | Cada sección dice cuando no hay nada |
| G11 | En escritorio, Inicio y la Agenda empezaban pegados arriba | 32 px de aire |
| G12 | El texto de ejemplo de las búsquedas no llegaba a 4.5 | Usa `--dim`: 6.24 o más |
| B1 | El dinero se partía entre «Ganancia» y el total anclado | «Ganas» y el anticipo viven solo en el total. El precio final se ve en su campo y en el total: es la idea de B |
| B2 | «Por cobrar hoy» y el día elegido eran dos llenos | Contenedor con filete y anillo |
| B3 | La tira de la semana quedaba a 4 px de la orilla | Empieza en el margen de 20 y se desliza |
| B4 y C5 | Sin fila de excepción | Borradores abajo; entran a 11 solo si se elige esa dirección |
| C1 | La tarjeta dejaba la receta a 671 px | Tarjeta compacta: receta a 400 px |
| C2 | El hilo iba antes de la entrega y los pagos | Va después |
| C3 | El punto del hilo y el glifo de estado eran dos círculos | Rombos en el hilo |
| C4 | Controles sin borde (1.06 a 1.18) y perilla de Noche en 2.91 | Bordes de 3.52 o más; perilla en 4.40 |

Los Minor baratos también se corrigieron:
- el foco tras Deshacer;
- las flechas en los grupos de opciones;
- una sola región que anuncia;
- los nombres escritos como texto;
- «Pierdes» en rojo cuando el precio queda bajo el costo;
- «Editar entrega» con «Guardar»;
- sin sombras en Noche.

**Segunda revisión.** Verificó los 21 Major: 17 cerrados, G5 y B1 parciales, y B4 y C5 abiertos. Halló 2 Major nuevos:

- **N1.** Un pedido entregado con saldo desaparecía de «Por cobrar». Ahora sigue en Inicio y en la Agenda, con
  «Resta», y su botón es «Cobrar $X».
- **N2.** La devolución siempre se anotaba en efectivo y no se podía revertir. Ahora pregunta «Cómo lo devolviste»,
  con la forma del pago ya puesta, y el pedido se puede reabrir, lo que anula la devolución. Con esto se cierra G5.

También corrigió N3: ver un ramo sin cambiarlo ya no deja borrador. Y N4: la flecha deja el foco en su grupo. Y N6: en
B, el ocre va en la palabra «Por cobrar», no en la cifra. Y N8: un error en línea se anuncia una vez, no en cada tecla.

**Quedan, como Minor:**
- En B y C, el color del botón lleno se repite en el interruptor encendido, en el aviso de B Día y en el rombo «Ahora» de C.
- La tarjeta de la clienta mide 16 px fijos, porque es la imagen que ella recibe.
- A 360, el bloque del anticipo queda junto al pie, pero el botón ya dice el importe y la forma de pago.

### Excepciones que pediría cada dirección

Entran a [11](../../11-galeria.md) solo si se elige esa dirección.

| Dirección | Regla o patrón | Alcance | Razón | Evidencia |
|---|---|---|---|---|
| B · Mostrador | Regla 2: contenedores blancos sobre arena en lugar de filetes; dinero en Public Sans; radios 8 (control) y 10 (lleno); la etiqueta del lleno en sans | `[Global]` | Un mostrador de venta: cada pieza en su contenedor y el total siempre a la vista mientras se edita | Capturas 01 a 12, 14, 17 y 20 |
| C · Escaparate | Una sola familia (Manrope) con el dinero en sans; radios 12, 20 y 28 y el lleno en píldora; contenedores en rosa y salvia; la pestaña activa como píldora; el hilo como patrón de Inicio, Pedido y Agenda | `[Global]` | Lo que ve la clienta va al frente y el tiempo se lee como un hilo | Capturas 01 a 12, 15, 18 y 21 |

A no pide excepciones nuevas. Sigue la deriva de la ronda 2: los tokens de v1.17 y Plus Jakarta en lugar de Libre
Franklin.

### Recomendación

**A · Libreta**, como base para toda la app.
- Es de la misma familia que v1.17, Clientes y Precios. No pide excepciones nuevas a 08, y Clientes y Precios no
  tendrían que cambiar de forma.
- La receta y el dinero se leen como una nota de venta: dos ejes por fila, el precio final a la derecha y «Resta» con
  doble filete. Es lo que piden los videos de referencia.
- La crítica la pone primero, y sus hallazgos propios (A1 a A5) fueron todos Minor. La verificación no halló Major
  propios de A.
- Lo que ganan B y C se puede traer a A sin cambiar de familia:
  - el total anclado de B, como `[Local]` de Cotización, si se quiere ver «Ganas» mientras se edita la receta;
  - la historia del pedido de C, plegada debajo de los pagos.

B es una buena segunda opción si se prefiere el mostrador: es la más rápida de leer en teléfono, pero cambia la
familia de toda la app. C es la más expresiva, pero pide la mayor excepción y su color no siempre dice algo.

### Preguntas para Ignacio

- **¿Qué dirección eliges?** También vale tomar una base y traer una pieza de otra; por ejemplo, el total anclado
  de B.
- **Día y Noche dentro de la app.** Apple pide no ofrecer un ajuste de apariencia propio de la app: debe seguir al
  sistema. MACA decidió tener el interruptor Día/Noche en [#136](https://github.com/IgnacioBarEsp/maca-cotizador/issues/136).
  ¿Se queda, o se agrega «Como el teléfono»?
- **El anticipo ya puesto en 50 %.** ¿Es lo que más pasa en el taller, o debe empezar en «Sin anticipo»?
- **Fecha y hora:** hoy son un día y una hora acordada. ¿Hace falta una franja, como «de 2 a 4»?
- **Precio a mano con descuento.** Si escribes $700 con un descuento de $100 y luego quitas el descuento, el precio
  sube a $800: el descuento se aplica sobre lo que escribiste. ¿O el precio escrito debe quedarse fijo?
- **«Seguimiento con folio» y «Llegó por Instagram»** van arriba en el pedido. ¿Se quedan ahí o bajan a un pliegue?
- **Noche por tonos.** Las tres direcciones separan los contenedores con tono y filete, sin sombra; 08 pide solo
  filete. ¿Se acepta el tono como `[Global]`?
- **Radios.** 08 pide hoja 24, tarjeta 16 y control 4. ¿Son un mínimo o la forma de la casa? B y C dependen de esa
  respuesta.

### Qué sigue

1. Ignacio elige la dirección, o la mezcla, en el prototipo.
2. Esa elección entra en [11](../../11-galeria.md) como fila P-NN, y la tira y los toques en [10](../../10-flujos.md)
   (F-01, F-02, F-05, F-06 y F-08).
3. Se abre el change SDD de #596. Sus superficies son `ui` y `backend-api`:
   - `booking117` cambia `matchesAgreed117`;
   - `answer117` se queda sin la respuesta explícita;
   - «Falta apartar» cuenta mal.
4. Se programa pantalla por pantalla, con revisión adversaria de código y diseño.

## Ronda 2 (19 de diciembre)

**TLDR.**
- Un solo prototipo, [`prototipo-r2.html`](prototipo-r2.html): **B en Cotización y C en Pedido**, con la hoja «¿Para
  quién es?» al apartar. Se navega con clics de verdad, en Día y Noche, en teléfono y escritorio.
- Una regla junta las dos: **el lleno avanza la etapa** y **la acción de una pieza vive junto a ella**.
- El modo Día usa los valores de Día de v1.17 por rol. Todos los pares pasan AA en los dos modos.
- Ningún control mide menos de 48 y nada desborda a 360, ni con el texto al 200 %. El flujo pasa 56 comprobaciones.
- Toques: cotizar hasta apartar sigue en 13 y 1 campo (hoy 15 y 2). Del pedido apartado a entregado baja de 6 a 4.

### Qué eligió Ignacio

Lo dijo en [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596) el 19 de diciembre:
- **B en Cotización:** pensada para el teléfono. La tarjeta es una fila que abre una hoja y, en escritorio, queda fija al
  lado.
- **C en Pedido:** un solo botón lleno con el siguiente paso, y «Cancelar pedido» en el ⋮.
- **Al apartar,** la hoja «¿Para quién es?». «Cliente nuevo» abre el mismo formulario de Clientes y «Cliente existente»,
  la lista.
- Las capturas sueltas lo confundieron y el prototipo HTML le sirvió más. Pidió modo Día para comparar. Si la dirección
  le convence, se rediseña la app pantalla por pantalla.

### Cómo verlo

- **Prototipo:** [`prototipo-r2.html`](prototipo-r2.html), un solo archivo. Trae incrustadas sus letras, Libre Caslon
  Text y Plus Jakarta Sans (OFL 1.1). Los datos son 100 % ficticios y el ramo es una ilustración SVG.
- **Barra de arriba** (no es parte de la app):
  - **Pantalla:** Cotización · Hoja «¿Para quién es?» · Cliente nuevo · Cliente existente · Pedido recién apartado ·
    Pedido en preparación.
  - **Modo:** Día · Noche. **Dispositivo:** Teléfono (360 × 800) · Escritorio (1280 × 800). **Texto:** 100 % · 200 %.
  - Queda en la URL: `?p=cotizacion|para|nuevo|existente|apartado|preparacion&m=dia|noche&d=telefono|escritorio&t=200`.
  - Modo, texto y dispositivo cambian sin perder lo que ya se tocó. Al avanzar con clics, la barra marca la pantalla.
- **Marco:** la app corre en un marco del tamaño real. Si no cabe, se ve a escala y lo dice abajo. En un teléfono
  ocupa todo el ancho.
- **Capturas:** 16, en el orden del flujo, en [`capturas-r2/`](capturas-r2/). Cotización, la hoja de la tarjeta, las
  dos ramas de «¿Para quién es?», el pedido, «Anotar pago» y «Cancelar pedido», en teléfono y escritorio, Día y Noche.

### Una sola dirección

Dos reglas juntan B y C:
1. **El lleno avanza la etapa.** En Cotización es «Apartar pedido», que vuelve pedido la cotización. En Pedido es el
   paso que sigue: «Empezar a preparar», «Marcar listo», «Cobrar $… y entregar» o «Confirmar recolección». Hay uno solo a
   la vista (regla 4, P-51).
2. **La acción de una pieza vive junto a ella** (regla 4).
   - «Compartir cotización» va bajo la tarjeta, «Anotar pago» en Pagos y «Editar entrega» en Entrega.
   - Lo raro va en el ⋮ (P-33): guardar como ramo, copiar, descargar, corregir estado y cancelar.

Así se atiende el Major de B en la ronda 1 sin tocar el pie que eligió Ignacio. El lleno de la primera visita sigue
siendo «Apartar pedido», pero compartir queda en la tarjeta que comparte, justo arriba del pie. Queda una Question
abajo, por si prefiere el pie de C.

### Qué cambió y por qué

**Cotización**
- **Escritorio:** las cuatro opciones de la tarjeta van a su lado, sin hoja y sin «Ajustar tarjeta». Hay espacio y se
  ve el cambio en vivo (regla 9). A 1280 × 800, la tarjeta, sus opciones y «Compartir cotización» se ven sobre el pie.
- **Teléfono:** la hoja de la tarjeta lleva su lleno fijo abajo, para que «Compartir» no quede bajo el pliegue. El pie
  cabe en un renglón a 360: sus dos botones van sin ícono.
- **Estado:** «Borrador»; «Compartida · 19 de diciembre», con palomita en `sage` (hecho); o «Con cambios sin compartir»,
  en ocre (falta). Después de compartir, el secundario dice «Compartir otra vez».
- **⋮:**
  - «Guardar como ramo nuevo» abre una hoja corta con el nombre puesto.
  - «Copiar mensaje» copia el texto para WhatsApp.
  - «Descargar tarjeta» avisa que se descargó.
  - «Descartar cotización» no se dibujó: no cambia en este issue.
- **Detalles:** sin círculo en los íconos de sección (el Minor de la regla 2). Quitar una flor ofrece «Deshacer».

**«¿Para quién es?»**
- «Cliente nuevo» y «Cliente existente» reemplazan la hoja; no se apilan (hoja corta: «nunca una sobre otra»).
  - Traen «Atrás» para volver a elegir.
  - «Cerrar», Escape o el velo cierran todo, y el foco vuelve a «Apartar pedido».
- **El formulario** es el de Clientes (`ClientForm117`): teléfono, nombre, canal y notas internas.
  - Cada error va junto a su campo.
  - Un teléfono repetido avisa «Este número ya está en Clientes» y ofrece «Usar ficha de …».
- **La lista** busca por nombre o teléfono. Sin resultados lo dice, y «Nuevo cliente» abre el formulario con lo buscado.
- **Al elegir o guardar** se aparta el pedido con su clienta, con «Deshacer». El prototipo salta las preguntas de
  Apartar (día, entrega y anticipo, P-103), que este issue no cambia: el pedido sale con valores de ejemplo.

**Pedido**
- **Estado con glifo y palabra** (08 §5, P-53): un círculo que se llena por cuartos y «Apartado · paso 1 de 4».
  - Sustituye la barra «1 de 5» de v1.17. En la ronda 1 esa barra contaba 5 pasos con solo 4 estados.
  - Recoger en tienda tiene 4 pasos; a domicilio, 5, con «En camino».
- **Un lleno, siempre el paso siguiente,** y cada avance ofrece «Deshacer».
  - En «Listo», si queda saldo, el lleno dice «Cobrar $… y entregar». Abre «Anotar pago» con «Todo lo que resta» puesto,
    y su lleno dice «Guardar pago y entregar».
  - Entregado o cancelado, el pie solo lo dice.
  - En escritorio el lleno va a la derecha, con 18 rem, y no a lo ancho de 1000.
- **«Anotar pago»** es una hoja corta.
  - Sus filas con check de tinta son anticipo 50 %, todo lo que resta u otro importe. Debajo va la forma de pago.
  - Un importe fuera de rango se dice junto al campo.
  - Guardar ofrece «Deshacer» y el pago entra al historial plegado.
- **«Sin anticipo»** va en ocre bajo «Resta» (08 §5).
- **⋮:** «Corregir estado», con una hoja de etapas; «Ver cotización»; y «Cancelar pedido».
  - Cancelar abre la ventana de la casa. Si hubo anticipo, pregunta si queda como saldo a favor o se devuelve.
  - Ofrece «Conservar pedido» o «Cancelar pedido», en el lleno de peligro.
  - Después ofrece «Deshacer»: es grave y reversible (regla 9).
- **La entrega manda:** «Martes 22 de diciembre · 12:00 p. m.» va en serif bajo su título, y la hora no se parte.
- **La nota del pedido** se edita ahí mismo con su lápiz (regla 7).

### Modo Día

No es invertir colores. Son los valores de Día del prototipo v1.17 y de los estilos 117 de la app, por rol. Noche usa
los de [`themeStyle117.ts`](../../../../../product/app/src/ui/themeStyle117.ts).

| Rol | Día | Noche |
|---|---|---|
| Fondo | `#fbf8f1`, con luz durazno arriba a la izquierda y cielo a la derecha | `#16232d`, con luz azul y cálida arriba |
| Tinta | `#183551` | `#f2e6d2` |
| Secundario | `#516173` | `#c1cfce` |
| Acción de texto | `#204766` | `#c8dfee` |
| Lleno | `#2c5475` → `#173654`, etiqueta `#fffef9`, sombra teñida | `#f3e6d2` → `#e6d3b3`, etiqueta `#16232d`, sin sombra |
| Campo y su borde | `#fffdf7` y `#778692` | `#1c2c38` y `#90a2aa` |
| Selección | `#f5ebd5`, borde `#805820` y raya `#95652a` | `#38302b`, borde y raya `#efc17b` |
| Ocre (falta, elegido) | `#805110` | `#efc17b` |
| Hecho y peligro | `#286048` y `#972e31` | `#a9d8b7` y `#ffb5a8` |
| Hoja y pie | papel de cálido a frío, sombra teñida de tinta | `#263946` → `#302f31`, filete en vez de sombra (regla 2) |
| Aviso | `#183551`, «Deshacer» en `#f6dca8` | `#0b141b`, «Deshacer» en `#c8dfee` |
| Foco | anillo de 2 px `#204766` | anillo de 2 px `#c8dfee` |

El foco deja de ser dorado, porque el dorado dice «elegido» (regla 5). La tarjeta de la clienta es papel en los dos
modos.

**Contraste por par** (fórmula WCAG). Se mide sobre cada fondo real: las dos luces del fondo de Día y los dos extremos
de la hoja. Todo pasa: texto ≥ 4.5:1 y bordes ≥ 3:1. Se anota el peor fondo de cada par:

| Par | Día | Noche |
|---|---|---|
| Tinta | 10.43 (luz durazno) | 9.08 (claro del degradado) |
| Secundario | 5.26 (luz durazno) | 6.98 (claro del degradado) |
| Acción de texto | 8.07 (luz durazno) | 8.13 (claro del degradado) |
| Ocre | 5.60 (luz durazno); 5.71 en la selección | 6.71 (claro del degradado); 7.74 en la selección |
| Hecho / peligro | 6.10 / 7.20 | 10.05 / 7.62 |
| Etiqueta del lleno / del lleno de peligro | 7.90 / 7.56 | 10.92 / 8.53 |
| Aviso / «Deshacer» | 12.48 / 9.43 | 15.06 / 13.49 |
| Borde de control | 3.11 (luz cielo); 3.68 en el campo | 5.41 (campo) |
| Filete de la fila | 3.05 (luz cielo) | 4.35 |
| Interruptor apagado / encendido | 4.02 / 5.94 | 3.75 / 9.59 |
| Tarjeta: tinta, secundario, ocre | 9.08, 5.58 y 6.35 sobre papel | igual |

### Mínimos de 08, medidos

Se midieron con un recorrido automatizado en Edge sin ventana, por el protocolo de DevTools. Cubre 19 estados: las 6
pantallas; las hojas de la tarjeta, ramo nuevo, pago, entrega y corregir estado; la ventana de cancelar; y los dos ⋮.
Se midieron a 360 con el texto al 200 % y a 1280.
- **Táctiles:** ningún control mide menos de 48 × 48. La única excepción es la casilla nativa de «Incluir folio»
  (24 × 24), que va dentro de su fila de 48; la fila entera la marca.
- **Desborde:** ningún estado desborda a 360, ni con el texto al 200 %. La página mide 360 de ancho, y hojas y menús
  desbordan 0 px.
- **Texto al 200 %:**
  - El cuerpo crece al doble y los títulos en serif la mitad, como el escalado no lineal de Android 14.
  - En la receta, el −/+ baja bajo el nombre.
  - Las etiquetas del dock se topan en 1.2×: es el incumplimiento conocido de #392.
  - La tarjeta no escala, porque es una imagen.
- **Foco visible:**
  - Es un anillo de 2 px.
  - Al abrir una hoja, el foco va a su primera opción o campo. Al cerrarla con «Cerrar», Escape o el velo, vuelve al
    control que la abrió.
  - Tab no sale de la hoja y las flechas recorren el ⋮.
- **Margen y radios:** margen de 20 a los lados en teléfono. Radios: hoja 24, ventana 16 y control 4.
- **Conducta:** pasan 56 comprobaciones del flujo, sin errores en la consola. Cubren:
  - en Cotización: el −/+, el precio, los márgenes, el descuento, la hoja de la tarjeta, compartir, «Con cambios sin
    compartir» y el ⋮;
  - en «¿Para quién es?»: las dos ramas, los errores y el teléfono repetido;
  - en Pedido: avanzar y deshacer, anotar pago y su rechazo, cobrar y entregar, la entrega, la nota, el seguimiento,
    corregir estado, y cancelar y deshacer.

  La barra de control pasa 5 más: modo, dispositivo, pantalla, texto y que siga al flujo. El guion queda en la carpeta
  privada.

### Toques

Se contaron en el prototipo y en el código de v1.17, igual que en la ronda 1. «Hoy» sale de esa cuenta y de
[10](../../10-flujos.md) (F-09 y F-09b).

| Caso | Hoy | Ronda 1 (B) | Ronda 2 |
|---|---|---|---|
| Cotizar hasta apartar, usual: clienta existente, en tienda, sin anticipo | 15 toques y 2 campos | 13 y 1 | **13 y 1**; se comparte desde la fila, sin abrir la hoja |
| Cotizar hasta apartar, largo, en teléfono | 27 y 7 | 25 y 6 | **25 y 6** |
| Cotizar hasta apartar, largo, en escritorio | 27 y 7 | 25 y 6 | **24 y 6**; las opciones de la tarjeta, sin hoja |
| Del pedido apartado a entregado, sin anticipo, en efectivo | 6 | — | **4**: «Empezar a preparar», «Marcar listo», «Cobrar $… y entregar» y «Guardar pago y entregar». Otra forma de pago suma 1 |
| El mismo, ya pagado | 4 | — | **3**: preparar, listo y «Confirmar recolección» |
| Anotar el anticipo entre medias | — | — | **+2**: «Anotar pago» y «Guardar pago»; el anticipo y el efectivo ya van puestos |
| Cancelar un pedido | 3 | — | **3**: ⋮, «Cancelar pedido» y confirmar. «Se devuelve» suma 1 |

### Las cuatro preguntas

| Pregunta | Ronda 2 |
|---|---|
| ¿Huecos muertos o acciones lejos de lo que mueven? | No. Compartir va con la tarjeta, justo arriba del pie. En escritorio, la tarjeta y sus opciones están a la vista. En el pedido, cada acción vive en su sección y el lleno es el paso siguiente. En escritorio, el pie del pedido deja aire a la izquierda: es el pie de acción alineado a la derecha, no un hueco del contenido |
| ¿Algún patrón fuera de su alcance? | Sigue la fila entre filetes que abre una hoja (`[Local]`, como en la ronda 1). «Cobrar $… y entregar» abre una hoja desde el lleno, porque el paso siguiente pide un dato corto (regla 9) |
| ¿Algún símbolo dice dos cosas? | No. El ocre dice elegido o falta, la palomita en `sage` dice hecho y el foco es azul. El glifo solo dice la etapa |
| ¿Se siente de la misma familia? | Sí. Usa tokens, letras y piezas de v1.17 en sus dos modos, y el formulario y la lista son los de Clientes |

### Deriva que se reporta

No se elige aquí:
- **Tokens:** Día de v1.17, que pidió Ignacio, frente a Día de 08 §1 y `theme.ts` (`ink #2E4A63`, `cream #F5F1EA`). La
  sans es Jakarta y no Libre Franklin.
- **Navegación y ancho:** la barra superior y la columna de 1000 de v1.17, frente al riel y los 720 de P-42.
- **Estado del pedido:** este prototipo ya sigue a 08 (el glifo); v1.17 usa la barra.

### Hallazgos de la ronda 2

| Clase | Hallazgo | Qué se hace |
|---|---|---|
| Question | ¿El pie de B («Guardar y salir» y «Apartar pedido») o el de C, donde el lleno es compartir hasta compartir? | Se respetó B; lo justifica la regla «el lleno avanza la etapa» |
| Question | ¿Se queda el interruptor «Seguimiento»? Solo existe en el prototipo privado v1.17 | Se dejó, como en el boceto |
| Question | ¿Las preguntas de Apartar (P-103) pasan a la hoja o siguen en su pantalla? | Fuera de esta ronda |
| Minor | La casilla de «Incluir folio» mide 24 dentro de su fila de 48 | Igual que en la app |
| Pendiente | Crítica independiente de las dos mitades, código y diseño, en contexto limpio | Antes de aprobar la dirección |

### Qué sigue

1. Ignacio prueba el prototipo en Día y Noche, y aprueba la dirección o pide una ronda 3.
2. Crítica independiente. Después, la fila entra en [11](../../11-galeria.md) y la tira y los toques, en
   [10](../../10-flujos.md).
3. Si la dirección convence, se aplica pantalla por pantalla.

---

*Desde aquí sigue la ronda 1 (18 de diciembre), sin cambios.*

**TLDR de la ronda 1.**
- La cotización queda en una vista: receta, precio y la tarjeta en vivo. Se quitan el estado aceptó o rechazó, la
  pantalla «Revisar mensaje» y la clienta.
- La clienta se elige al tocar «Apartar pedido», con la hoja «¿Para quién es?» (decisión de Ignacio del 18 de
  diciembre). Por eso nunca existe un pedido sin clienta.
- El pedido lleva el nombre de la clienta como título, sin sección ni botón de clienta.
- Del pedido de la clienta hasta apartarlo, el caso usual baja de 15 toques y 2 campos a 13 toques y 1 campo.
- Recomendación: **C**, porque el botón lleno es siempre el siguiente paso. **B** queda de respaldo si Ignacio quiere su
  barra tal cual.

## Cómo verlo

- **Prototipo:** [`prototipo.html`](prototipo.html), autocontenido. Las letras se cargan de `product/app/assets/fonts` y de
  `../fuentes-previas`; si faltan, usa Georgia y la sans del sistema. Los datos son 100 % ficticios. El ramo es una
  ilustración SVG, sin fotos del catálogo.
- **Parámetros:**
  - `?v=A|B|C` y `&p=cotizacion|pedido` eligen variante y pantalla.
  - `&hoja=para|nuevo|existente|tarjeta` abre una hoja.
  - `&paso=compartida` muestra la cotización ya compartida.
  - `&menu=1` abre el ⋮.
  - `&texto=200` muestra el texto al 200 %.
  - `&cap=1` oculta la barra del prototipo.
- **Capturas:** 41, en [`capturas/`](capturas/), tomadas con Playwright en Edge.
  - Cada variante y pantalla a 360 × 800 y a 1280 × 800, con su versión `-completa` para la página entera.
  - El tercer estado de la cotización, la hoja «¿Para quién es?», en cada variante a 360 y 1280:
    [C a 360](capturas/C-cotizacion-hoja-para-quien-360.png) y [C a 1280](capturas/C-cotizacion-hoja-para-quien-1280.png).
  - Las dos ramas de esa hoja, cada una a 360 y 1280: [Nuevo cliente](capturas/C-cotizacion-hoja-nuevo-360.png) y
    [Cliente existente](capturas/C-cotizacion-hoja-existente-360.png).
  - Los demás estados: la tarjeta en hoja (B), compartida (C), el ⋮ (C), el pedido recién apartado (C) y C al 200 %.

## Paso 0: el modelo mental de las floristas

¿Se arregla con un dato o un nombre? No. El ruido viene de dónde viven las cosas: el precio sale tres veces, la clienta
se pide antes de comprometerse, hay una pantalla aparte para ver la tarjeta y un estado de respuesta que nadie anota.

Cómo lo piensa la florista (fuente: dictado de Ignacio en #596):
1. Le escriben, arma la receta, ve el precio y manda la tarjeta. Luego guarda y se va.
2. Cuando le contestan, regresa a la misma cotización y la aparta. Entonces sabe para quién es.
3. En el pedido quiere ver qué lleva, cuándo se entrega y cuánto falta cobrar.

## Las tres variantes

| | A · El boceto de Ignacio | B · Teléfono primero | C · El siguiente paso (recomendada) |
|---|---|---|---|
| **Cotización en teléfono** | Ramo con «Adjuntar foto», receta (flor), precio ($), y la tarjeta completa con sus cuatro opciones y «Compartir cotización» debajo | Igual hasta el precio. La tarjeta es una fila entre filetes (miniatura y resumen) que abre una hoja con la tarjeta, las opciones y «Compartir cotización». Debajo de la fila, «Compartir cotización» | Igual que B, pero la fila de la tarjeta no lleva botón: compartir está en el pie |
| **Cotización en escritorio** | Dos columnas. Izquierda: receta y precio. Derecha: la tarjeta junto a sus opciones | Dos columnas. La derecha deja la tarjeta fija a la vista con «Ajustar tarjeta» y «Compartir cotización» | Como B, sin «Compartir» en la columna |
| **Pie de la cotización** | «Guardar y salir» y «Apartar pedido» (lleno) | Igual que A | Antes de compartir: «Apartar pedido» y «Compartir» (lleno). Después: «Apartar pedido» (lleno) y, en escritorio, «Compartir otra vez». «Guardar y salir» sube junto al ⋮, donde ya está en v1.17 |
| **⋮ de la cotización** | «Guardar como ramo nuevo», «Copiar mensaje para WhatsApp», «Descargar imagen o PDF», «Descartar cotización» | Igual | Igual |
| **Pedido** | Título con la clienta; avance, seguimiento y folio. Izquierda: receta y nota, y entrega. Derecha: pagos con historial plegado y comprobante. El pie lleva «Cancelar pedido» y el paso siguiente | Una columna: avance, entrega, pagos, receta plegada y «Cancelar pedido» al final. El pie lleva solo el paso siguiente | Como B. «Cancelar pedido» pasa al ⋮, junto a «Corregir estado» y «Ver cotización» |

Lo común a las tres:
- Un solo precio final editable. Las tres ganancias son opciones y, debajo, se lee «Ganas $697.20 · Anticipo $566.48».
- «Ajustes y descuentos» va plegado.
- La tarjeta cambia en vivo.
- No hay clienta, ni «Ya aceptó», ni «No le interesó».
- «Apartar pedido» abre «¿Para quién es?».

## «¿Para quién es?» (decisión de Ignacio, 18 de diciembre)

La hoja es igual en A, B y C:
- **«Cliente nuevo»** abre el formulario de Clientes › «Nuevo cliente»: teléfono, nombre, canal, notas internas y
  «Guardar cliente». En código se reutiliza `ClientForm117` ([`ClientForm117.web.tsx`](../../../../../product/app/src/ui/ClientForm117.web.tsx)),
  con su aviso de teléfono repetido («Usar ficha de …»).
- **«Cliente existente»** abre la lista con buscador del selector de `Clients117` en modo `pick`: «Buscar nombre o
  teléfono» y filas con iniciales, teléfono y canal. Si no está, «Nuevo cliente» abre el mismo formulario con lo buscado.
- Al elegir, siguen las tres preguntas de Apartar (día, entrega y anticipo, P-103) sin el campo «quién encarga». Se
  aparta el pedido ya con su clienta.

## Tira del flujo nuevo

Va del mensaje de la clienta al pedido apartado con su clienta. Los lugares siguen la regla 9 de 08: «dato» es en su
lugar, «hoja» es en una hoja corta y «pantalla» lleva a otra pantalla.

| # | Pantalla | Acción | Lugar | Resultado |
|---|---|---|---|---|
| 1 | Cotizar | Tocar el ramo | pantalla | La cotización, en borrador |
| 2 | Cotización | − y + por flor; elegir una ganancia o escribir el precio | dato | El precio final y la tarjeta cambian juntos |
| 3 | Cotización | (Largo) «Ajustes y descuentos»: descuento y motivo | dato, plegado | El precio baja y la tarjeta lo dice |
| 4 | Cotización | (Largo) Foto, cómo comprar, vigencia y folio. A: en línea. B y C: «Tarjeta para la clienta» abre la hoja | dato (A), hoja (B y C) | La tarjeta lo muestra |
| 5 | Cotización | «Compartir cotización». A: bajo la tarjeta. B: bajo la fila. C: el lleno del pie | hoja del sistema | Queda «Compartida · 18 de diciembre». En C, el lleno pasa a «Apartar pedido» |
| 6 | Cotización | «Guardar y salir» | pantalla | Vuelve a Cotizar |
| 7 | Cotizar › Mis cotizaciones | Abrir la fila cuando la clienta contesta | pantalla | La misma cotización |
| 8 | Cotización | «Apartar pedido» | hoja | «¿Para quién es?» |
| 9a | ¿Para quién es? | «Cliente existente», buscar y elegir | hoja | La clienta queda elegida |
| 9b | ¿Para quién es? | «Cliente nuevo», teléfono, nombre (y canal) y «Guardar cliente» | hoja | La ficha se crea y queda elegida |
| 10 | Apartar (P-103) | Día, entrega y anticipo, y «Apartar» | pantalla | El pedido apartado, con su clienta y su folio |
| 11 | Pedido | Leer avance, entrega, pagos y receta; el siguiente paso en el pie | dato | Sabe qué sigue |

- **Viaja:** el ramo, la receta, el precio, la tarjeta compartida (versión, vigencia y folio) y la clienta elegida en el paso 9.
- **Salida:** «Volver» guarda el borrador. Cerrar «¿Para quién es?» o el formulario deja la cotización igual. Apartar
  conserva lo elegido al regresar. Quitar una flor ofrece «Deshacer».
- **Estado final:** el pedido apartado en su día, con la clienta como título.

## Toques: actual contra nuevo

Se contaron en el código de v1.17 (`EditorScreen117`, `ReviewQuote117`, `Answer117` y `Booking117`) y en el prototipo,
no con un recorrido automatizado. Cada toque, selección o campo suma 1; un campo escrito se cuenta aparte. Al programar
se miden con el recorrido de Edge, como pide [10](../../10-flujos.md).

**Caso usual: clienta que ya existe, recoge en tienda, sin anticipo todavía.**

| Tramo | Hoy (v1.17) | Nuevo (A, B y C) |
|---|---|---|
| Abrir el ramo | 1 | 1 |
| Ajustar: ganancia y una cantidad | 2 | 2 |
| Clienta | 2 en el editor: «Añadir cliente» y elegir, más 1 campo de búsqueda | — (pasa al apartado) |
| Mandar | 4: «Revisar mensaje», «Compartir», «Ya la envié» y «Listo» | 2: «Compartir cotización» y «Guardar y salir» |
| Volver cuando contesta | 2: «Por responder» y la fila | 2: «Mis cotizaciones» y la fila |
| Anotar la respuesta | 1: «Ya aceptó» | — |
| Apartar | 3 (día, anticipo y «Apartar») más 1 campo, «quién encarga» | 1 («Apartar pedido») + 2 («Cliente existente» y elegir) + 1 campo de búsqueda + 3 (día, anticipo y «Apartar») |
| **Total** | **15 toques y 2 campos** | **13 toques y 1 campo** |

**Caso largo: clienta nueva, descuento con motivo, las cuatro opciones de la tarjeta, a domicilio y anticipo recibido.**
- Hoy: **27 toques y 7 campos**.
  - Ramo 1, ajustar 2 y descuento 3 (P-98), más 2 campos.
  - Clienta nueva en el editor: 4 toques y 3 campos.
  - «Revisar mensaje», 3 opciones, «Compartir», «Ya la envié» y «Listo»: 7.
  - Volver 2 y «Ya aceptó» 1.
  - Apartar largo: 7 toques, más «quién encarga» y el domicilio (2 campos).
- **A: 24 toques y 6 campos.**
  - Ramo 1, ajustar 2 y descuento 3, más 2 campos.
  - Opciones de la tarjeta en línea 3, «Compartir» 1 y «Guardar y salir» 1.
  - Volver 2 y «Apartar pedido» 1.
  - «Cliente nuevo», canal y «Guardar cliente»: 3 toques y 3 campos.
  - Apartar largo: 7 toques y 1 campo.
- **B y C: 25 toques y 6 campos.** Abrir la hoja de la tarjeta suma 1, y «Compartir» va dentro de la hoja.

**Las dos ramas de «¿Para quién es?»** (desde «Apartar pedido» hasta la clienta elegida):

| Rama | Usual | Largo |
|---|---|---|
| Apartar → **existente** | 3 toques: «Apartar pedido», «Cliente existente» y elegir. Más 1 campo si hay que buscar | 3 toques y 1 campo |
| Apartar → **nueva** (el formulario) | 3 toques y 2 campos: «Apartar pedido», «Cliente nuevo», teléfono y nombre, y «Guardar cliente»; el canal queda en WhatsApp | 4 toques y 3 campos: además, el canal y las notas internas |
| Hoy, en el editor (comparación) | Existente: 2 toques y 1 campo. Nueva: 3 toques y 2 campos. En los dos casos, después «quién encarga» se vuelve a escribir al apartar (1 campo) | — |

La hoja de elección cuesta 1 toque más que abrir directo el selector, que ya trae «Nuevo cliente». Ese toque cambia por
un campo escrito menos («quién encarga») y por una pregunta explícita. Se anota como Question abajo.

## Mínimos de 08, medidos

- **Objetivos táctiles:** ningún control mide menos de 48 × 48. Lo comprueba el guion de captura en las 41 capturas. La
  fila «Incluir folio» mide 48 de alto, con su casilla nativa dentro.
- **Margen:** 20 a los lados en teléfono, como pide P-42.
- **Ancho en escritorio:** la columna de contenido mide 1000. Es la de v1.17, más ancha que los 720 de P-42 (ver
  «Reglas y patrones»).
- **Radios:** hoja 24, tarjeta 16 y control 4.
- **Texto al 200 %:** no hay desbordamiento horizontal a 360 ([cotización](capturas/C-cotizacion-texto200-360.png),
  [pedido](capturas/C-pedido-texto200-360.png), [hoja](capturas/C-cotizacion-hoja-para-quien-texto200-360.png)).
  - Los títulos en serif crecen la mitad, como el escalado no lineal de Android 14.
  - Las etiquetas del dock se topan en 1.2×, el incumplimiento conocido de #392.
  - La tarjeta de la clienta no escala, porque es una imagen.
- **Foco visible:** un anillo dorado de 2 px. Al abrir una hoja, el foco va a su primera opción o campo; al cerrarla,
  vuelve al control que la abrió. Escape cierra la hoja y el ⋮.
- **Contraste por par:** todos los pares pasan 4.5:1 en texto y 3:1 en bordes. Medidos con la fórmula WCAG:

| Primer plano | Fondo | Contraste |
|---|---|---|
| ink `#f2e6d2` | fondo `#16232d` / claro del degradado `#243e4e` | 12.97 / 9.08 |
| dim `#c1cfce` | fondo / claro del degradado / hoja `#263946` | 9.97 / 6.98 / 7.45 |
| acción `#c8dfee` | fondo / barra `#263946` | 11.62 / 8.68 |
| gold `#efc17b` («Resta», elegido) | fondo / selección `#38302b` | 9.59 / 7.74 |
| green `#a9d8b7` («Ganas») | fondo | 10.05 |
| red `#ffb5a8` («Cancelar pedido») | fondo / barra | 9.47 / 7.08 |
| ink | campo `#1c2c38` | 11.61 |
| borde de control `#90a2aa` | campo / fondo | 5.41 / 6.05 |
| etiqueta del lleno `#16232d` | lleno `#f3e6d2` → `#e6d3b3` | 13.00 → 10.92 |
| tinta de la tarjeta `#2e4a63` / `goldText` / `muted` / `figure` | papel `#fffdf9` | 9.08 / 6.35 / 5.58 / 15.10 |
| filete `#8e8474` | fondo | 4.35 |
| interruptor apagado `#6f7c89` | fondo | 3.75 |

## Las cuatro preguntas de 08

| Pregunta | A | B | C |
|---|---|---|---|
| ¿Huecos muertos o acciones lejos de lo que mueven? | **Sí.** En teléfono, «Compartir cotización» queda al final de la tarjeta grande, a unas cuatro pantallas del inicio y lejos del pie. En la primera visita, el lleno del pie («Apartar pedido») no es lo que sigue. En escritorio queda un hueco bajo la tarjeta, porque la columna izquierda es más larga | En teléfono, no: la fila de la tarjeta y «Compartir» quedan justo antes del pie. En la primera visita, el lleno sigue siendo «Apartar pedido», como en A. En el pedido de escritorio, la columna derecha queda corta | No. El lleno es siempre lo que sigue: «Compartir» y, después, «Apartar pedido». En escritorio, la tarjeta queda fija a la vista mientras se ajusta la receta |
| ¿Algún patrón fuera de su alcance? ¿Se justificó? | Sí: «Cancelar pedido» en el pie fijo. F-09b lo pone en la última fila y el pie es de la acción principal. Lo mitiga la hoja de confirmación. Justificación: es el boceto de Ignacio | Sí: la fila entre filetes abre una hoja, y su alcance es «llevar a otro lugar». Justificación: la hoja es la tarjeta entera; la fila resume lo que lleva | La misma fila que B. «Cancelar pedido» en el ⋮ queda dentro de P-33: es una acción rara de toda la ficha |
| ¿Algún símbolo dice dos cosas? | No. El dorado marca lo elegido, el seguimiento encendido y «Resta», que 08 define como «falta» en `goldText` | No | El lleno cambia de nombre según el paso. Es un solo lugar con la acción que sigue, el patrón P-51 de la casa; no es un símbolo doble |
| ¿Se siente de la misma familia que Clientes y Precios y descuentos? | Sí: tokens, letras, campos, opciones de ganancia y botón lleno de v1.17. La tarjeta de papel es la de «Compartir cotización» | Sí | Sí, y «Guardar y salir» queda donde ya está en v1.17 |

Lo que falló se corrigió antes de comparar: objetivos de 46 px en el −/+, el pie partido en dos renglones en teléfono, el
desbordamiento al 200 %, el hueco del ⋮ en el pedido y la fecha partida («12:00 p. m.» ahora va sin corte). Quedan
abiertos los fallos de A y B que son su diseño, no un mínimo: se anotan como hallazgos.

## Reglas y patrones que se rompen

- **Fila entre filetes que abre una hoja** (B y C), `[Local]`. Ver arriba.
- **«Cancelar pedido» en el pie** (A), `[Local]`. Contradice F-09b. B lo deja al final del contenido y C lo pasa al ⋮.
- **Regla 2, sin cajas:** el ícono de cada sección va en un círculo con filete. Es adorno ligero. Pregunta: ¿quitar el
  círculo y dejar solo el ícono?
- **Deriva que no resuelve este cambio:**
  - **Tokens:** este prototipo usa los de v1.17 (tema de noche y sans Jakarta). 08 §1 define Día, la sans Libre
    Franklin y, en §9, Oscuro todavía sin valores.
  - **Estado del pedido:** 08 §5 lo pide como un círculo que se llena. v1.17 usa una barra de avance con «1 de 5».
  - **Ancho:** la columna de 1000 en escritorio es la de v1.17; P-42 pide 720 por defecto.

  Se reporta y no se elige aquí.

## Recomendación

**C, en cotización y en pedido.**
- Responde lo que pidió Ignacio: un precio, la tarjeta en vivo, sin clienta, sin estados de respuesta y «Guardar como
  ramo nuevo» en el ⋮.
- Quita la última duda: en cada visita, el único botón lleno es lo que sigue. En la primera es compartir; cuando la
  clienta contesta, apartar. Es el patrón P-51 que la casa ya usa.
- En teléfono se lee en una columna y el pie no se parte. En el pedido, el pie no tiene una acción grave junto al dedo.

Si Ignacio quiere su barra tal cual, con «Guardar y salir» y «Apartar pedido», gana **B**: es la misma estructura y
solo cambia el pie. A queda como referencia fiel del boceto.

## Qué cambia por dentro

Las rutas son relativas a `product/`. La investigación fue de solo lectura, en el código de `main` (dc5d5850).

### 1. ¿Puede existir un pedido sin clienta al apartar?

**Con la decisión del 18 de diciembre, no.** El pedido siempre nace con la clienta elegida en «¿Para quién es?». Así está
el código hoy:
- **Esquema:** `quote.clientId` y `order.clientId` son opcionales (`shared/src/domain/dictionary.ts:460, 507`). La regla
  del pedido no lo exige (620-666), y la cotización 117 tampoco (616).
- **La trampa:** el pedido copia `clientId` de la cotización acordada.
  - El acuerdo lo fija en su `snapshot` (`shared/src/domain/booking117.ts:66-75`), y `matchesAgreed117` exige que el
    pedido coincida (130-137).
  - Esa misma función la usan la app (`shared/src/protocol/engine.ts:364`), el servidor (`server/src/sync.ts:3`), la
    agenda (`app/src/order/agenda117.ts:131-132`) y las ventas (`app/src/order/salesRead117.ts:42-47`).
  - Con la cotización sin clienta y el pedido con clienta, hoy el pedido se rechaza o desaparece de la agenda.
- **El servidor congela:** el `clientId` de una cotización 117 ya enviada (`server/src/sync.ts:434-436`), cualquier
  cambio de una cotización con pedido (446-448) y el `clientId` y `booking117` del pedido (1092).
- **«Quién encarga»:** `booking117.buyer` es obligatorio (`shared/src/domain/booking-fields117.ts:27`;
  `app/src/order/bookingRules117.ts:320-347`).
- **Lo que depende de la clienta:**
  - **Agenda y lista 117:** usan `buyer || 'Cliente'` (`Agenda117.web.tsx:74`; `useOrders117.ts:542`).
  - **Club Florece:** no cuenta un pedido sin `clientId` (`shared/src/domain/club-florece.ts:245-248`).
  - **Conversión de la ficha:** sale de `quote.clientId` (`app/src/quote/clientRelationship.ts:50-71`).
- **Lo que no depende de la clienta:**
  - **El folio:** se genera por equipo o se reserva por cotización y versión (`engine.ts:358-362`;
    `sync.ts:467-481, 841-888`).
  - **El comprobante:** no lleva nombre (`Receipt117.web.tsx:88-89`).
  - **El seguimiento:** no existe en el código del producto. Solo vive en el prototipo privado v1.17, como un interruptor
    por pedido, buscado por folio.

**Cambio mínimo y seguro**, sin migración, porque todo vive en el JSON `fields`:
1. **Shared** (`booking117.ts`): si la cotización no tiene `clientId`, el acuerdo no lo fija, y `matchesAgreed117` exige
   en su lugar que el pedido traiga un `clientId` de texto. Un solo cambio cubre la app, el motor, el servidor, la agenda y
   las ventas. Si la cotización ya tenía clienta, como las de hoy, sigue fijándola.
2. **Servidor:** al crear el pedido, validar ese `clientId` con `liveClientProblem` (`sync.ts:1250`), para que no apunte a
   una ficha borrada.
3. **App:**
   - «Apartar pedido» abre la hoja nueva «¿Para quién es?». «Cliente nuevo» abre `ClientForm117` y «Cliente existente»
     abre `Clients117` con `pick`.
   - El apartado se escribe con `clientId` y con `buyer` igual al nombre elegido, así que no se toca su validador.
   - Si la cotización ya traía clienta, la hoja la ofrece primero.
4. **Fichas:** la conversión de la ficha pasa a contar por `order.clientId`. El Club ya lo hace.

Abierto (Question): si se eligió mal la clienta, ¿hace falta «Cambiar clienta» en el ⋮ del pedido? Pediría permitir en
`sync.ts:1092` un cambio de `clientId`, con su motivo.

### 2. ¿Qué usa hoy los estados aceptó o rechazó? ¿Qué pasa con las viejas?

- **En 117 el estado solo es `borrador` o `enviada`** (`dictionary.ts:603`). La respuesta vive aparte, en el JSON
  `answer117` = {versión, opción, `accepted` | `declined`, cuándo} (`shared/src/domain/answer117.ts:1-6`). El flujo
  anterior usa `aceptada` y `rechazada` (`shared/src/domain/quote.ts:10`).
- **Quién la usa:**
  - **El candado para apartar** exige enviada y aceptada (`shared/src/domain/booking117.ts:28-33`; `app/src/order/book117.ts:117-122`;
    `engine.ts:349-350`; `sync.ts:731-790`).
  - **Mis cotizaciones:** los filtros y las etiquetas (`app/src/ui/DraftList117.tsx:33-40`; `app/src/quote/listDrafts117.ts:296-309, 386-451`;
    `DraftRows117.tsx:194, 222`).
  - **Hoy:** «Por responder» (`QuoteWorkspace117.tsx:593`).
  - **Las pantallas `Answer117`:** «Ya aceptó», «No le interesó» y «Corregir respuesta» (`app/src/ui/useAnswer117.ts:141-289`).
  - **El servidor:** `acceptedAt` y `closedAt` (`sync.ts:1205-1228`) y la retención (`server/src/retention.ts:250-261`).
  - **Resultados de temporada:** solo cuentan `aceptada` del flujo anterior (`shared/src/domain/season-report.ts:98-110`), así que las 117
    nunca cuentan como aceptadas.
- **Cambio mínimo y seguro:**
  - No se toca el enum ni se migra.
  - «Compartir cotización» escribe la confirmación de envío que hoy escribe «Ya la envié» (`app/src/ui/useReview117.ts:123-140`).
    Así se conservan versión, vigencia y folio de lo que vio la clienta.
  - Si se edita después de compartir, el envío se deshace solo mientras no haya respuesta (`shared/src/domain/sent-fields117.ts:68-71`;
    `sync.ts:482-497`). La cotización dice «Con cambios sin compartir» y vuelve a confirmarse al compartir otra vez.
  - «Apartar pedido» encadena tres operaciones que el servidor ya acepta: confirmar el envío si sigue en borrador
    (`sync.ts:458-481`), anotar la respuesta `accepted` con la opción activa (498-513) y crear el pedido (731-790). La
    aceptación queda implícita.
  - Salen de la interfaz «Ya aceptó», «No le interesó» y «Corregir respuesta».
  - Mis cotizaciones se agrupa en Borradores, Compartidas, Apartadas y Vencidas.
- **Las cotizaciones viejas** conservan su `answer117`:
  - Una aceptada sin pedido sale en Compartidas con «Apartar pedido».
  - Una `declined` sale en Compartidas como solo lectura, con «No le interesó» en gris.
  - Las del flujo anterior siguen igual.
- **Arreglos de paso, que salieron en la revisión:**
  - Temporada debe contar como aceptada una 117 con pedido.
  - «Falta apartar» en Hoy cuenta la cola de sincronización y no cotizaciones (`app/src/shell/useCatalog117.ts:66`).
  - Riesgo sin verificar: la retención podría anonimizar a los 90 días una cotización 117 enviada con pedido
    (`retention.ts:250-261`).

### 3. ¿Dónde vive hoy «ver mensaje»?

- **El botón:** es «Revisar mensaje», en el pie del editor (`app/src/ui/EditorScreen117.tsx:371-413`). Guarda el
  borrador y abre un diálogo (`QuoteDesk117.tsx:296-357`).
- **El diálogo**, `ReviewQuote117.web.tsx` («Compartir cotización»), contiene:
  - la tarjeta en canvas (60-75);
  - la foto por opción (142-170);
  - «Cómo comprar» (171-175);
  - «Incluir folio», que reserva el folio (176-179; `useReview117.ts:101-121`);
  - el mensaje para WhatsApp (187-191);
  - «Válida hasta» (192-196);
  - el texto y la impresión (197-204);
  - «Compartir» (208), «Descargar» (210) y «Ya la envié» (212).
- **Cambio:**
  - La tarjeta y sus cuatro opciones pasan al editor. En A va en línea; en B y C, en la fila y su hoja. Se reutilizan
    `useReview117` y `shareCardStyle117`.
  - «Compartir cotización» llama a `offerCard117` y confirma el envío.
  - «Copiar mensaje para WhatsApp» y «Descargar imagen o PDF» pasan al ⋮.
  - Desaparecen el diálogo, «Ya la envié» y «Listo».
- **De paso:**
  - «Guardar como ramo nuevo» sale de la receta (`EditorRecipe117.tsx:350-369`) y pasa al ⋮.
  - El precio final deja de repetirse: se quita la fila «Precio final» de la receta (`EditorRecipe117.tsx:272-290`) y
    queda solo el campo (`EditorPrice117.tsx:278-286`).
  - Hoy «Apartar pedido» del editor solo muestra «Esta función aún no está disponible»
    (`app/src/shell/ConnectedQuote117.tsx:1021-1059, 1090-1095`). Este cambio lo conecta.

**Superficies del change SDD que sigue:**
- `ui`;
- `backend-api`: la validación de la clienta al crear el pedido;
- el cambio en `shared/booking117.ts` sin migración de datos: `data-migration-sync` solo declara que no hay migración y
  que las cotizaciones viejas se leen igual.

**Reversión:** el v1.17 actual sigue en `main` hasta fusionar; el cambio de `booking117.ts` es aditivo y se revierte con
su PR.

## Hallazgos para la crítica

| Clase | Hallazgo | Qué se hace |
|---|---|---|
| Major (A) | En la primera visita, el lleno del pie es «Apartar pedido» y no compartir | C lo resuelve; A y B lo conservan porque es el boceto |
| Major (A) | En teléfono, «Compartir cotización» queda a unas cuatro pantallas del pie | B y C lo acercan |
| Minor | El círculo de los íconos de sección roza la regla 2 | Se pregunta |
| Minor (A) | «Cancelar pedido» en el pie, junto al lleno | B lo deja al final y C lo pasa al ⋮ |
| Question | ¿Quitar la hoja «¿Para quién es?» y abrir directo el selector, que ya trae «Nuevo cliente»? Ahorra 1 toque en «existente» | Lo decidió Ignacio; se deja anotado |
| Question | ¿«Cambiar clienta» en el ⋮ del pedido? | Pide tocar `sync.ts:1092`; fuera de esta ronda |
| Question | Deriva de 08 frente a v1.17: tema, sans, glifo de estado y ancho | Se reporta, no se elige aquí |

## Borrador de la fila de galería

El número se asigna al elegir.

| P | Pantalla y flujo | Variantes | Elegida | Quién y por qué | Críticas externas | Regla que rompe | Estado |
|---|---|---|---|---|---|---|---|
| P-NN | Cotizar y pedido más simples ([F-01, F-02, F-05, F-06 y F-08](../../10-flujos.md), [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596), [ronda 1](PROPUESTA.md)) | A boceto de Ignacio · B teléfono primero · C el siguiente paso | Pendiente (se recomienda C) | Elige Ignacio. La clienta se elige al apartar (decisión del 18 de diciembre) | Pendiente: crítica independiente en contexto limpio | [Local] fila entre filetes que abre una hoja (B y C); [Local] «Cancelar pedido» en el pie (A) | prototipo |

## Qué sigue

1. Crítica independiente de las dos mitades, código y diseño, sin esta recomendación.
2. Ignacio elige; la fila entra en [11](../../11-galeria.md) y la tira y los toques en [10](../../10-flujos.md).
3. Ronda 2 si quedan Blocker o Major. Después, el change SDD con las superficies de arriba.
