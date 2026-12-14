# Tutoriales cortos por pantalla (#352) · ronda 1 · P-39

Prototipo: [prototipo-tutoriales.html](prototipo-tutoriales.html) (`?v=a`, `b1`, `b2`, `b3`, `bsin`, `bramo`, `c`; `&z=2` simula
el texto al 200 %). Capturas a 360 × 800: [A](ronda1-a.png) · [B al entrar](ronda1-b1.png) · [B paso 1](ronda1-b2.png) ·
[B paso 1 al 200 %](ronda1-b2-200.png) · [B paso 2](ronda1-b3.png) · [B sin cuenta](ronda1-bsin.png) · [B elegir el ramo](ronda1-bramo.png) · [C](ronda1-c.png).
Flujos: F-12 (Precios y Calcular porcentaje), F-10 (ficha de la clienta) y F-15 (Ayuda). Datos ficticios: el ramo «Aurora» cuesta $300, Normal es costo × 2.60, Mayoreo cobra el 69 % y Promoción el 80 %.

## 0. Antes de dibujar

- **¿Se arregla con un nombre o un dato?** En la mayoría de las pantallas, sí. P-36 ya puso «−31 %» junto a «al 69 %»,
  y Precios ya muestra el «Ramo de demostración · te cuesta $X» y «ganas $Y» en cada fila. Ver cifras no basta: falta
  ver de dónde salen (costo × factor), lo que pasa al mover el porcentaje y que el ejemplo sea **su** ramo.
- **Modelo mental de la florista** (AG-353, #352 y notas de Ignacio): piensa en «lo que me cuesta el ramo» y «en cuánto
  lo vendo»; no en factores ni porcentajes. Aprende viendo un caso propio y tocándolo, no leyendo. Un ejemplo inventado
  le parece ajeno.
- **Regla heredada de P-32:** un solo aviso a la vez, nunca una cadena de globos. Este tutorial no aparece mientras siga
  pendiente el aviso de Cotizar (`firstTip`).

## 1. Dónde sí y dónde no

La evidencia es el recorrido cognitivo AG-353 (filas marcadas «tutorial corto»), #353 y el lote 1 de #349. Un tutorial
entra solo si un nombre o un dato no alcanza **y** si la pantalla trabaja con una cuenta que la florista hace en su
cabeza.

| Pantalla | ¿Tutorial? | Por qué |
|---|---|---|
| 20 Precios y descuentos, con Calcular porcentaje | **Sí** | Sev 3, fallan P2 y P3. Es un cálculo (costo × factor y luego un porcentaje) y es el ejemplo de Ignacio. |
| 14 Ficha de la clienta · Club Florece | **Sí, de un paso** | Sev 2. «Juntar 8» no dice qué gana. Basta un aviso la primera vez que aparece la tarjeta, con el dato de esa clienta. |
| 25 Ayuda | **Es la casa de «volver a ver»** | Sev 2: no hay una guía de uso. Se suma «Volver a ver» con Bienvenida, «Cómo sale el precio» y «El Club Florece». |
| 26 Cotizar vacío | No | El aviso de P-32 ya está ahí. Uno más rompería la regla de un solo aviso. |
| 29 y 30 Catálogo vacío | No | Se arregla con el vacío (punto 8 de #353): el vacío enseña con su única acción. |
| 08 y 27 Pedidos | No | Lo que falta es una acción («Apartar un pedido ›», #353, punto 2), no una explicación. |
| 11 Detalle del pedido | No | La cinta confunde por un error de dato («Armar» pintado antes de tiempo). Si se explica, se tapa el error. |
| 04 y 05 Por presupuesto y Ramo especial | No | Se arreglan con nombres y con la ronda del foco. |
| Cuenta, Preferencias, Reglas, Guardado y avisos | No | Llevan nombres o datos, o ya tienen su ronda (#355, P-30). |

## 2. Variantes de estructura (Precios y descuentos)

### A · Tarjeta «¿Cómo se calcula?» plegable

Arriba de la tabla, abierta la primera vez y después plegada en una fila: tres líneas numeradas con el ramo de demostración.

1. ¿Huecos o acciones lejos de lo que mueven? La tarjeta empuja la tabla 130 px hacia abajo y explica las filas
   lejos de ellas. Si se pliega, queda una fila permanente.
2. ¿Patrón fuera de su alcance? Los números dorados no son un patrón de 08. Es un bloque de ayuda.
3. ¿Un símbolo con dos significados? El dorado marca pasos, no algo elegido, pagado o hecho (regla 5).
4. ¿Misma familia? A medias: Precios queda con una «línea de ayuda» fija.

Rompe la regla 8 («ninguna línea de ayuda») y usa el dorado fuera de su papel. Se explica leyendo, no tocando.

### B · Ejemplo vivo con su ramo, un aviso que avanza con lo que ella toca (elegida; ronda 2 tras la crítica)

- **Al entrar** ([captura](ronda1-b1.png)): no hay aviso. La leyenda dice «Con tu ramo «Aurora» · te cuesta $300», con
  «Cambiar». «Cambiar» abre una hoja corta con 5 de sus ramos en filas con check y «Ver todos tus ramos»
  ([captura](ronda1-bramo.png)).
- **Paso 1, tras su primer toque** ([captura](ronda1-b2.png)): toca Mayoreo y la fila se pinta en crema dorado, como
  hoy. El aviso dice «$780 al 69 % = $538. Ganas $238. Mueve el porcentaje y ves en cuánto lo vendes».
- **Paso 2** ([captura](ronda1-b3.png)): mueve el porcentaje y el aviso dice «Ahora lo vendes en $585 y ganas $285»,
  con «Entendido». No guarda nada por ella.
- **Sin cuenta** ([captura](ronda1-bsin.png)): Precios no se edita. El paso 1 dice solo la cuenta, «$780 al 69 % =
  $538. Ganas $238», y lleva «Entendido».
- **Normal** no es un porcentaje. Si toca Normal, el paso 1 dice «$300 × 2.60 = $780. Ganas $480. Mueve el número y
  ves en cuánto lo vendes». `[Local]`

1. ¿Huecos o acciones lejos de lo que mueven? No. **El aviso toma su alto de la foto:** la foto se encoge y la tabla y
   la regla quedan donde estaban (regla 10). En la captura, la tabla empieza en el mismo lugar en el paso 0 y en el 1.
   El aviso queda sobre la tabla, a un dedo de la fila tocada. `[Local]` Al 200 % ([captura](ronda1-b2-200.png)), el
   bloque crece con el texto, porque el mínimo de 200 % manda; el foco lleva el aviso a la vista.
2. ¿Patrón fuera de su alcance? `Notice`, la fila en crema dorado y la regla graduada siguen en su alcance. La hoja
   corta elige **un** dato, no 2 a 4 (tabla 3). Se acepta porque la otra opción, abrir la lista en el lugar, movía el
   esqueleto (regla 10). `[Local]`
3. ¿Un símbolo con dos significados? No. En Precios, el aviso lleva el filo `line`, no el dorado: el único dorado de la
   pantalla es la fila elegida (reglas 5 y 6).
4. ¿Misma familia? Sí: es la pantalla de referencia con un aviso.

**Accesibilidad:** el aviso es `role="status"` con `aria-live="polite"` (en la app, `accessibilityLiveRegion` y
`AccessibilityInfo.announceForAccessibility`). Cada paso lleva el foco al aviso, sin dibujar un marco. Con Animaciones
Reducidas, el aviso cambia de texto sin moverse y la foto se encoge sin transición. Si no toca nada, no hay tutorial;
«Entendido» lo marca como visto y se vuelve a ver desde Ayuda.

### C · «?» junto al título que abre una hoja con el desglose

1. ¿Huecos o acciones lejos? No, pero hay que descubrirlo: nadie toca un «?» la primera vez (AG-353, P1).
2. ¿Patrón fuera de su alcance? Sí: una hoja corta es para capturar, no para leer (tabla 3). Además tapa las filas que
   explica.
3. ¿Un símbolo con dos significados? El «?» es un símbolo nuevo sin palabra (regla 6). Si entra en varias pantallas,
   sería el ícono de Ayuda en cada título.
4. ¿Misma familia? No: ninguna pantalla de referencia tiene un ícono en el título.

Rompe la tabla 3 (hoja corta para leer) y la regla 10 (tapa lo que explica). Su contenido sirve, en cambio, como texto
de «Cómo sale el precio» en Ayuda.

## 3. Elección

**B, por delegación** (Claude, 14 de diciembre). Es la única variante que enseña con el ramo de la florista y con su
propia acción, como pide #352. Cumple la regla de un aviso de P-32 y no rompe ninguna regla de 08. A explica leyendo y
deja una línea fija. C esconde la ayuda tras un símbolo y usa la hoja fuera de su alcance. Crítica externa: [INFORME-CRIT-371.md](INFORME-CRIT-371.md), escrita cuando era P-37, con la tarea en
[critica-gemini-tarea.md](critica-gemini-tarea.md). Veredicto: «B con cambios». Los 4 Major y los 3 Minor ya están en B (sección 2).

## 4. Riesgos

- Si la florista no tiene ramos con costo, se usa el «Ramo de demostración» de hoy y desaparece «Cambiar».
- El aviso no debe tapar a «Revisar un cambio de precios pendiente»: si hay conflictos o fallas, el tutorial espera.
- Sin cuenta, Precios no se edita: el paso 1 lleva «Entendido» y el paso 2 no aparece.

## 5. Respuestas a las Question de la crítica

- **8 · ¿Calcular porcentaje lleva su propio paso?** No. Calcular porcentaje usa la misma regla graduada y la misma
  cuenta («al N % de Normal»). El paso 1 de Precios ya la enseña, así que otro tutorial la explicaría dos veces. Si en
  el S21 se ve que la florista no la entiende, se agrega ahí un aviso de un paso con la misma marca.
- **9 · ¿Qué ve con más de 5 ramos?** La hoja muestra los 5 ramos con costo cotizados más recientemente y «Ver todos tus
  ramos», que abre la lista completa con su buscador. El ramo elegido no cambia nada guardado.
- **10 · ¿`reveal` existe de verdad?** Sí: `SettingsScreen.tsx` ya lleva `reveal`, `revealRow` y `scrollToReveal` para
  traer una fila a la vista. Ya no hace falta para el aviso, porque ahora va arriba y recibe el foco. Se comprueba al
  200 % en el S21 y en las capturas reales del change.
