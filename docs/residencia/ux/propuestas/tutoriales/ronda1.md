# Tutoriales cortos por pantalla (#352) · rondas 1 a 3 · P-39

Prototipo: [prototipo-tutoriales.html](prototipo-tutoriales.html) (`?v=a`, `b1`, `bnormal`, `b2`, `b3`, `bsin`, `bramo`, `c`; `&z=2` simula
el texto al 200 %). Capturas a 360 × 800: [A](ronda1-a.png) · [B al entrar](ronda1-b1.png) · [B Normal](ronda1-bnormal.png) · [B Mayoreo](ronda1-b2.png) ·
[B al 200 %](ronda1-b2-200.png) · [B al 200 % con `reveal`](ronda1-b2-200-reveal.png) · [B al soltar](ronda1-b3.png) · [B sin cuenta](ronda1-bsin.png) · [B elegir el ramo](ronda1-bramo.png) · [C](ronda1-c.png).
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
| 14 Ficha de la clienta · Club Florece | No (ronda 3) | Sev 2. No hay ninguna cuenta que hacer: basta un dato fijo en la tarjeta, «3 de 8 pedidos para» y su beneficio de #199 (Gemini, Major). |
| 25 Ayuda | **Es la casa de «volver a ver»** | Sev 2: no hay una guía de uso. Se suma «Volver a ver» con Bienvenida y «Cómo sale el precio». |
| 26 Cotizar vacío | No | El aviso de P-32 ya está ahí. Uno más rompería la regla de un solo aviso. |
| 29 y 30 Catálogo vacío | No | Se arregla con el vacío (punto 8 de #353): el vacío enseña con su única acción. |
| 08 y 27 Pedidos | No | Lo que falta es una acción («Apartar un pedido ›», #353, punto 2), no una explicación. |
| 11 Detalle del pedido | No | La cinta confunde por un error de dato («Armar» pintado antes de tiempo). Si se explica, se tapa el error. |
| 04 y 05 Por presupuesto y Ramo especial | No, por ahora | Se arreglan con nombres y con la ronda del foco. Cuando 04 deje de estar «Muy pronto», se revisa si el saldo vivo basta sin aviso (Gemini, Question). |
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

### B · Ejemplo vivo con su ramo, la explicación dentro de la fila que toca (elegida; ronda 3)

La estructura sigue siendo B: su ramo y un solo texto que avanza con lo que ella toca. La crítica de Gemini
(`INFORME-GEMINI-371.md`) cambió **dónde vive el texto**: ya no es un `Notice` aparte, sino una línea dentro de la fila
elegida, entre la fila y la regla graduada que pide mover.

- **Al entrar** ([captura](ronda1-b1.png)): no hay aviso ni foto. La leyenda dice «Con tu ramo «Aurora» · te cuesta
  $300», con «Cambiar». Las filas de Precios ya se tocan hoy, así que no se añade una invitación (regla 8 y crítica
  INFORME-CRIT-371).
- **Toca Normal** ([captura](ronda1-bnormal.png)): «Te cuesta $300 y Normal lo multiplica por 2.6: lo das en $780 y te
  quedan $480. Desliza para cambiarlo». Así se ve de dónde sale $780.
- **Toca Mayoreo** ([captura](ronda1-b2.png)): «Normal lo das en $780; Mayoreo le baja 31 %: lo das en $538 y te
  quedan $238. Desliza para cambiarlo».
- **Suelta la regla** ([captura](ronda1-b3.png)): en un descuento dice «Queda en $585 y te quedan $285»; en Normal,
  «Queda en $840 y te quedan $540; Mayoreo y Promoción se ajustan solos». Lleva «Entendido» y no guarda nada por ella.
- **Calcular porcentaje**, la primera vez que se abre: una línea igual dentro de su resultado, con el dato vivo («Lo das
  en $X: es Normal con N % menos y te quedan $G»). Usa la misma marca que Precios y no es un tutorial aparte.
- **Elegir el ramo** ([captura](ronda1-bramo.png)): «Cambiar» abre en su lugar hasta 5 de sus ramos con costo, los
  cotizados más recientemente, en filas con check. «Listo» la cierra. No hay hoja ni «Ver todos».
- **Sin cuenta** ([captura](ronda1-bsin.png)): Precios no se edita y el tutorial **no aparece solo ni se marca como
  visto**. Abierto desde Ayuda, explica la fila tocada sin regla y con «Entendido». Aparece solo la primera vez que
  Precios sea editable y no quede pendiente el aviso de Cotizar.

1. ¿Huecos o acciones lejos de lo que mueven? No: fila, explicación y regla forman un solo bloque. Al 200 %
   ([sin desplazar](ronda1-b2-200.png) · [con `reveal`](ronda1-b2-200-reveal.png)), `reveal`, que ya existe en
   `SettingsScreen.tsx`, sube el bloque elegido y fila, texto y regla caben juntos. Con Animaciones Reducidas, el
   desplazamiento es instantáneo (`animated: false`).
2. ¿Patrón fuera de su alcance? No. La fila en crema dorado es su patrón en su pantalla; ahora también lleva la regla y
   su línea. Se quitó la foto del ramo, que estaba fuera de alcance según la tabla 3; la leyenda ya nombra el ramo.
   `[Local]` La lista de ramos abierta en su lugar empuja la tabla hacia abajo, contra la regla 10. Se acepta porque
   ella misma la abre, se cierra con un toque y la hoja corta no es para navegar (tabla 3).
3. ¿Un símbolo con dos significados? No. La explicación no lleva filo, ni gris ni dorado: vive dentro de la fila
   elegida, así que no suma una forma nueva. El dorado sigue siendo solo el de lo elegido. No hay negritas (regla 3).
4. ¿Misma familia? Sí: es la pantalla de referencia, con una línea más en la fila elegida.

**Accesibilidad:** la regla es `adjustable` (`increment` y `decrement`). La explicación es una región viva `polite`
que se anuncia al tocar la fila y **al soltar** la regla, no mientras desliza. El foco no se mueve nunca, para no
robarlo a la regla en TalkBack ni en VoiceOver.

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
- Sin cuenta, el tutorial no aparece solo ni se marca como visto (ver B).

## 5. Respuestas a las Question de la crítica

- **8 · ¿Calcular porcentaje lleva su propio paso?** No. Calcular porcentaje usa la misma regla graduada y la misma
  cuenta («al N % de Normal»). El paso 1 de Precios ya la enseña, así que otro tutorial la explicaría dos veces. Si en
  el S21 se ve que la florista no la entiende, se agrega ahí un aviso de un paso con la misma marca.
- **9 · ¿Qué ve con más de 5 ramos?** Los 5 ramos con costo cotizados más recientemente, en su lugar (ronda 3: ni hoja
  ni «Ver todos»). El ramo elegido no cambia nada de lo guardado.
- **10 · ¿`reveal` existe de verdad?** Sí: `SettingsScreen.tsx` ya tiene `reveal`, `revealRow` y `scrollToReveal`. En
  la ronda 3 sube el bloque de la fila elegida, con su texto y su regla, y el foco no se mueve
  ([captura](ronda1-b2-200-reveal.png)). Se comprueba al 200 % en el S21.

## 6. Ronda 3: crítica de Gemini (`INFORME-GEMINI-371.md`, «B con cambios»)

Las dos críticas se contradicen en tres puntos, y aquí se decide cada uno:
- **Aviso al entrar:** Gemini lo pide y INFORME-CRIT-371 lo quitó. **No hay aviso:** las filas ya se tocan y una
  invitación sería una línea de ayuda (regla 8). Con eso se resuelve el Blocker 1, porque ronda1.md ya no promete
  ese aviso.
- **Filo del aviso:** INFORME-CRIT-371 pidió `line` y Gemini pide dorado. **Sin filo:** el texto vive dentro de la fila
  elegida.
- **Elegir el ramo:** INFORME-CRIT-371 pidió una hoja y Gemini la lista en su lugar. **Lista en su lugar**, con su
  `[Local]` contra la regla 10, porque la hoja no es para navegar.

Atendidos: los Blocker 2 (texto pegado a la regla y `reveal` al 200 %) y 3 (sin `.focus()`, región viva al soltar,
regla `adjustable`). Los Major 1 (Club Florece sin tutorial, con su dato), 2 (Normal y Calcular porcentaje dicen de
dónde sale $780), 3 (palabras de florista: «lo das en», «te quedan», «desliza»), 4 (sin hoja y sin foto) y 5 (sin
cuenta no se marca como visto). Los Minor de negritas y de Animaciones Reducidas.
Question de la barra al 200 %: el prototipo no escala las pestañas; el encuadre se comprueba en Expo con la barra real.
