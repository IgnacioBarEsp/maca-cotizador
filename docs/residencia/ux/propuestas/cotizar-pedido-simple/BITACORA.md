# Bitácora del rediseño de Cotizar y Pedido (#596)

Cómo se llegó, del 18 al 19 de diciembre de 2026, de la app en producción a la D «Libreta en rejilla» de la ronda 10. Reúne
el camino, las decisiones con quién las tomó, lo que se tuvo que hacer y cómo, y lo que se aprendió. La comparación con
producción, con calificación y veredicto, está en [AUDITORIA-VS-PRODUCCION.md](AUDITORIA-VS-PRODUCCION.md). El detalle de
cada ronda está en [PROPUESTA.md](PROPUESTA.md) y cada elección, en la [galería 11](../../11-galeria.md) (P-116 a P-124).

## De dónde se partió

Ignacio lo dictó el 18 de diciembre en [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596): en Cotizar y en
el pedido «hay muchas cosas que se repiten o mucho ruido visual». Sus dos bocetos, hechos sobre capturas de producción,
marcaban:
- el precio final salía dos veces;
- la clienta se pedía en el editor, antes de saber si la cotización se aceptaba;
- había una pantalla aparte para ver el mensaje y estados de respuesta («Ya aceptó», «No le interesó») que nadie anota;
- en el pedido, el avance, el seguimiento y el folio competían arriba, y «Cancelar pedido» quedaba junto al botón lleno.

**Paso 0 de 08** (¿se arregla con un dato o un nombre?): no. El ruido venía de dónde vive cada cosa. El modelo mental de
las floristas, según el dictado:
1. Le escriben, arma la receta, ve el precio y manda la tarjeta. Luego guarda y se va.
2. Cuando le contestan, regresa a la misma cotización y la aparta. Entonces sabe para quién es.
3. En el pedido quiere ver qué lleva, cuándo se entrega y cuánto falta cobrar.

## El camino, ronda por ronda

| Ronda | Commit | Qué se probó | Qué eligió Ignacio |
|---|---|---|---|
| 1 | 8a2d35a3 | A · su boceto tal cual; B · teléfono primero; C · el siguiente paso | B en la cotización, C en el pedido y, al apartar, una hoja «¿Para quién es?» |
| 2 | 29c14ccd | Un solo prototipo navegable B + C, con modo Día | «Está mejor que como está el cotizador en producción, pero aún puede mejorar» |
| 3 | 35fc303d | Tres direcciones para toda la app: A Libreta, B Mostrador, C Escaparate; Apartar con sus preguntas en una pantalla | La estructura de B (la más clara) con lo único de A; el avance como línea grande; profundidad; escritorio parejo |
| 4 | ad90bf5e | Tres variantes sobre la B: D Libreta en rejilla, E Mostrador en capas, F Taller; sonido y vibración | **D** |
| 5 | 12c9b01e | La D con sus notas, y ejes para comparar: avance (pie, ruta, anillo), día (tira, calendario que se abre, mes), secciones (juntas o con título), Agenda (lo que sigue o pestañas) | Avance A en el pie, día C mes en la pantalla, secciones B con título, Agenda las dos con preferencia en Más |
| 6 | 93283fc4 | Relieve solo en lo elegido; filtros (B ícono y hoja, A a la vista); flores varias a la vez; rangos de precio; seis horas y cinco calendarios | Filtros B, calendario C y hora D (en la ronda 8) |
| 7 | 80980329 | «Por monto» en lugar de «Por presupuesto»; sin cajas en la fecha y en «Pagado»; auditoría contra producción | Junto al sello de la fecha, solo la hora y la entrega |
| 8 | este | Crítica de filtros B, calendario C y hora D, y sus arreglos | — |

### Qué cambió en cada vuelta, en una línea

- **Ronda 1.** Un solo precio editable, la tarjeta en vivo, sin clienta ni estados de respuesta en la cotización, «Guardar
  como ramo nuevo» al ⋮ y un pie con dos botones.
- **Ronda 2.** Dos reglas que se quedaron hasta el final: *el lleno avanza la etapa* y *la acción vive junto a su pieza*.
  Del pedido apartado a entregado bajó de 6 toques a 4.
- **Ronda 3.** Apartar dejó de ser un formulario largo: día (obligatorio), hora, entrega y el anticipo ya puesto al 50 %,
  con «Faltará $X» en el pie. Se comparó toda la app en Día y Noche, teléfono y escritorio.
- **Ronda 4.** Volvió la letra de la casa (Caslon y Libre Franklin) y la línea de avance grande: cada toque llena un tramo,
  suena un tono que sube y vibra; al entregar, verde, palomita, agua y pétalos por menos de un segundo. El pedido perdió
  avisos que repetían lo que ya se veía.
- **Ronda 5.** Cotizar volvió a los tres botones de producción; el catálogo volvió a los arcos; «¿Para quién es?» dejó de
  ser un paso y se volvió una hoja con buscador fijo; el seguimiento y el folio pasaron al ⋮; los movimientos se leen en
  un recibo y la receta en una hoja de libreta.
- **Ronda 6.** Relieve de papel (sombras y luz) solo en lo elegido; filtros iguales en las dos entradas con un ícono y su
  hoja; las flores se marcan varias a la vez; «Por presupuesto» con rangos y «Otro monto» como cuadro; la fecha elegida
  dejó de repetirse arriba del mes; movimientos alineados como los totales.
- **Ronda 7.** «Por monto» («Según el presupuesto»), para que las tres tarjetas midan igual, y fuera las cajas del sello
  de la fecha y de «Pagado».
- **Ronda 8.** Lo elegido (filtros B, calendario C y hora D), criticado con ratón y teclado reales y corregido: la hora ya
  no se roba el toque al salir del cuadro ni deja apartar con una hora en rojo. Junto al sello, solo la hora y la entrega.
- **Ronda 9.** La D cubre lo que hace producción (opciones, insumos, envío, reglas, ediciones y cancelación). Apartar pasó
  de 2,750 a 1,455 px: el envío en una hoja y las reglas en el pie.
- **Ronda 10.** El prototipo elegido, sin variantes. Apartar son cuatro renglones que caben en 800 px, sin repetir avisos
  en el pie. «Comprobante» junta los movimientos con dos vistas, y la Agenda recupera la foto del ramo.

## Decisiones

| Decisión | Quién y cuándo | Por qué |
|---|---|---|
| La clienta se elige al apartar, no al cotizar, con una hoja «¿Para quién es?» que trae «Nuevo cliente» y la lista | Ignacio, 18 dic | Hasta que contesta no hay pedido; pedirla antes era ruido |
| Sin estados de respuesta ni pantalla «ver mensaje» | Ignacio, 18 dic (#596) | Nadie los anota; la tarjeta ya es el mensaje |
| Un solo precio final, editable, con «Te cuesta» y «Ganas» junto a él | Ignacio, rondas 1 y 5 | El precio salía dos veces |
| El botón lleno es siempre lo que sigue | Ronda 2, por delegación; Ignacio lo aceptó | Quita la duda de qué tocar (P-51) |
| Estructura B (Mostrador) con lo único de A (Libreta) → variante D | Ignacio, rondas 3 y 4 | B era la más clara; A, la que se sentía de la casa |
| Tres botones en Cotizar, como producción, con «Mis cotizaciones» debajo | Ignacio, ronda 5 | Lo conocido, bien hecho, gana a lo conceptual |
| «¿Cómo quieres cotizar hoy?» y «Desde un ramo» oscura | Ignacio, rondas 5 y 6 | Pregunta amable; la entrada más usada destaca |
| Avance en el pie, sobre el botón que lo mueve | Ignacio, ronda 5 | El estado y la acción se leen juntos |
| Día: mes en la pantalla; la fecha no se repite arriba | Ignacio, rondas 5 y 6 | Se elige de un vistazo y se ven los días llenos |
| Agenda con dos modos y la preferencia en Más | Ignacio, ronda 5 | Cada florista organiza distinto |
| Relieve solo en las variantes elegidas; que sea regla de toda la app lo decide él | Ignacio, ronda 6 | La regla 2 de 08 dice «papel con luz»; el relieve es una excepción anotada |
| Filtros comunes (buscar, ícono y hoja) y una diferencia a la vista por entrada | Ignacio sugirió, ronda 6 | Que valga la pena tener dos entradas |
| «Por monto» y tarjetas del mismo tamaño | Ignacio, ronda 7 | Dos renglones en una sola tarjeta rompían la fila |
| Sello de la fecha y «Pagado» sin caja | Ignacio, ronda 7 | «Estaban bien sin ellas» |
| Filtros B, calendario C y hora D | Ignacio, ronda 8 | Lo recomendado de cada eje |
| Junto al sello, solo la hora y la entrega | Ignacio, ronda 8 | Respetar su propia regla: no repetir lo que ya se ve |

Pendientes de Ignacio: si el relieve pasa a toda la app, los íconos de estado frente al círculo por cuartos de P-53, el
corazón en rojo de peligro y las cinco preguntas de la ronda 8.

## Lo que se tuvo que hacer y cómo

1. **Leer antes de dibujar.** El código de `main` (EditorScreen117, ReviewQuote117, Answer117, Booking117 y el detalle
   del pedido), el HTML v1.17, 10-flujos y la galería. De ahí salieron la tira del flujo y el conteo de toques.
2. **Un solo prototipo HTML por ronda**, navegable con clics de verdad. Una barra arriba cambia los ejes (variante, Día o
   Noche, tamaño de letra, avance, día, hora, filtros, relieve) y pone dos o más opciones lado a lado. Se genera sin fotos
   para el repositorio; la copia con las fotos del catálogo vive solo en la carpeta privada.
3. **Pruebas automáticas en Edge sin ventana**, en cada ronda:
   - un recorrido completo que cuenta toques y comprueba cada paso (teléfono y escritorio);
   - un verificador de las notas de Ignacio (55 comprobaciones en la ronda 6);
   - una sonda de mínimos (controles de 48, nada cortado a 360 ni al 200 %) sobre 214 vistas;
   - contraste de todos los pares de colores (812 en la ronda 6).
4. **Capturas a 360 × 800 y en escritorio**, numeradas, y las cuatro preguntas de 08 para cada pieza nueva.
5. **Crítica independiente de las dos mitades** (código y diseño), en un contexto limpio, antes de mostrar; en la ronda 5,
   además, DeepSeek en OpenCode leyó el código. Cada Blocker y Major se corrigió antes de publicar.
6. **Publicar**: commit y push en la rama `codex/cotizar-pedido-simple-596`, un comentario en #596 con lo nuevo, y la fila
   de la galería. Ignacio responde con capturas anotadas; esas notas abren la ronda siguiente.

| Ronda | Crítica independiente | Major corregidos |
|---|---|---|
| 1 | Hallazgos propios, sin agente aparte | 2 de la A, que la C ya resolvía |
| 3 | Dos revisiones | 21 y 2 |
| 4 | Una revisión (414 estados) | 14 |
| 5 | Una revisión y DeepSeek | 11 |
| 6 | Una revisión del relieve | 4 |
| 8 | Una revisión con ratón y teclado reales, y DeepSeek | 1 Blocker y 11 Major |

Hasta la ronda 7, ninguna tuvo un Blocker; la 8 tuvo uno, que los toques simulados no veían. Todas tuvieron Major: ninguna se habría podido mostrar sin crítica.

## Lo que se aprendió

1. **No repetir lo que ya se ve.** Fue el error que más volvió: el precio dos veces, el estado sobre el nombre, «N por
   entregar», la fecha escrita arriba de un mes que ya la marca. Antes de mostrar, cada renglón responde «¿esto ya se ve
   en la pantalla?».
2. **Un prototipo navegable explica más que capturas sueltas.** En la ronda 1 las capturas lo confundieron; desde la 2,
   el HTML con clics de verdad fue la base de cada decisión.
3. **Las notas sobre capturas anotadas son la vuelta más rápida.** Cada flecha de Ignacio se volvió una comprobación del
   verificador, así que ninguna nota se perdió entre rondas.
4. **Comparar lado a lado decide más rápido.** Los ejes en la barra (y «Lado a lado» para la hora y el calendario) dejan
   elegir sin abrir dos archivos.
5. **Muchas variantes, con una recomendación.** Ignacio elige mejor entre varias que ante una sola, siempre que se diga
   cuál conviene y por qué.
6. **Lo conocido, bien hecho, gana.** Los tres botones de producción y los arcos del catálogo volvieron: la florista ya los
   reconoce. Lo nuevo va encima, en el pulido.
7. **Lo paralelo debe medir igual.** «Por presupuesto» con «Según el monto disponible» partía su tarjeta en dos renglones
   y rompía la fila; «Por monto» la empareja.
8. **Los nombres de clase chocan.** Tres errores visuales salieron de nombres repetidos en el CSS: las cajas de «Pagado»
   (`.rt`, que eran las fichas de rango), la rueda que abría en el día equivocado (`.wd`) y la caja del sello (`.dt`).
   Al llevarlo a código, cada componente usa nombres propios.
9. **Probar el estado, no el texto.** Tres pruebas dependían de la fecha repetida; al quitarla se rompieron. Ahora
   comprueban el día marcado.
10. **Un cambio global es decisión de Ignacio.** El relieve se aplicó solo a lo elegido y se anotó como excepción a la
    regla 2; llevarlo a Clientes y Precios queda en sus manos.
11. **Los datos reales no salen.** El prototipo publicado va sin fotos del catálogo y con datos inventados; las fotos solo
    viven en la copia privada.
12. **Comparar contra lo publicado, no contra la carpeta.** La primera auditoría leyó la carpeta principal, tres días atrás
    de producción. Antes de comparar se mira qué commit está publicado.
13. **Recontar con el mismo resultado.** El «hoy 15 y 2» de las rondas 1 a 6 contaba toques que producción ya no pide;
    contado con el mismo resultado (clienta ligada) son 13 y 3. La ventaja real está en lo que se escribe y en los pasos que
    no funcionan, no en el número de toques.
14. **El prototipo también debe cargar el negocio.** La D se ve más simple en parte porque no pide turno, zona, costo de
    envío ni reglas de compra. Esas piezas se diseñan dentro de la D antes de programar.
15. **Probar con toques de verdad, no solo con clics simulados.** El verificador pulsaba con `click()` y nunca vio el
    Blocker de la ronda 8: al salir del cuadro de la hora, la pantalla se rehacía y el toque en «Apartar» se perdía. Solo
    apareció con ratón y teclado reales. Una pantalla no se rehace mientras un toque está a medias.
16. **Las propias reglas de Ignacio también lo corrigen a él.** Pidió dejar la fecha junto al sello; al ver la pregunta,
    él mismo la quitó por no repetir. Conviene preguntar aunque la nota sea suya.
17. **Cargar el negocio sin cargar la pantalla.** La ronda 9 puso todo lo que producción pide en Apartar, y la pantalla
    pasó a medir 2,750 px con cuatro errores en rojo a la vez. Ignacio: «un flujo jamás debería tener tanto ruido». Los
    datos que solo aplican a un caso (el envío) van en una hoja que abre ese caso; la pantalla se queda con un resumen y
    «Cambiar». Ahora mide 1,455 px.
18. **Los errores esperan.** Se marcan al tocar «Listo» o «Apartar», no mientras se llena. Lo que falta no usa el mismo
    ícono que un aviso.
19. **Un aviso tiene que verse donde se decide.** El triángulo arriba era lo que pidió Ignacio, pero al bajar a «Apartar»
    ya no se veía. El mismo aviso en el pie, junto al botón, se ve siempre y no detiene. Nunca se exige el porqué.
20. **No añadir botones a lo que ya se eligió.** La hora era el cuadro con flechas; sumarle turnos fue ruido. Lo elegido
    se respeta, y si falta algo se propone aparte, como variante.
21. **El aviso va donde falta el dato, y una sola vez.** Ignacio lo dijo así: el pie que repetía «Elige el día» y
    «Faltará» sobraba. Cada renglón lleva su error en rojo y su regla en dorado, y su hoja la explica.
22. **Lo que no se ve en la demo no existe.** Ignacio no notó la diferencia entre las variantes de los avisos, porque
    Apartar abre sin nada fuera de reglas. Para cada aviso o estado raro, una pantalla de demostración que lo muestre.
23. **Caber se mide en el caso común, no en el vacío.** Apartar cabía vacío y con una opción, y la crítica lo pasó de
    800 px con dos opciones y mensaje. La medida se toma con el caso que más llena.

## La diferencia entre los dos diseños

En detalle, con la calificación, en [AUDITORIA-VS-PRODUCCION.md](AUDITORIA-VS-PRODUCCION.md). En corto:

| | Producción v1.17 | La D (ronda 7) |
|---|---|---|
| Idea | Un taller completo: cada regla del negocio tiene su campo | Una libreta: lo que sigue, a la vista, y lo demás donde se usa |
| Cotizar | Catálogo, atajos y seguimiento en una página | Tres entradas iguales y «Mis cotizaciones» |
| Precio | Costo y diferencia contra la regla | Un precio con «Te cuesta» y «Ganas» juntos |
| Clienta | En el editor y otra vez escrita al apartar | Una vez, al apartar, ligada a su ficha |
| Mandar | Diálogo aparte, «Ya la envié», «Listo» y luego «Ya aceptó» | La tarjeta en vivo; compartir y guardar |
| Apartar | Selectores del navegador (mañana, 12:00), anticipo en $0, reglas de compra y envío completo | Mes con ocupación, hora con flechas, 50 % puesto; sin reglas de compra ni turno, zona o costo de envío |
| Pedido | Estado en palabras; liquidar antes de entregar | Avance en el pie con sonido y celebración; cobrar y entregar en un paso |
| Calificación | 5.8 de 10 | 8.0 de 10 |

## Qué sigue

1. Arreglar en producción «Apartar pedido» del editor, que hoy no aparta. Es un cambio aparte del rediseño.
2. ~~Cuando Ignacio elija filtros, calendario y hora: crítica y filas P-117 y P-119.~~ Hecho en la ronda 8. Quedan sus
   cinco preguntas (la «7», las flechas ⌄ ⌃, «24 dic», los conteos de los rangos y dónde va «Precio»).
3. ~~Diseñar dentro de la D lo que producción ya cubre y el prototipo no.~~ Hecho en la ronda 9, con Apartar sin ruido
   (envío en hoja y aviso en el pie). Quedan sus cinco preguntas y lo anotado (la hoja del envío bajo el pliegue,
   «Cambiar la entrega» en dos pantallas, «se lo devuelvo»).
4. La tira en 10-flujos, el change SDD de #596 y la implementación pantalla por pantalla, con prueba en el S21.
5. ~~Entregar el prototipo sin variantes.~~ Hecho en la ronda 10, con [`prototipo-r10.html`](prototipo-r10.html).
6. Con el visto bueno de Ignacio: el resto de las pantallas (Clientes, Catálogo y precios, Dinero, Compras, Ajustes,
   Entrada y Más) por lotes, con las lecciones de arriba.
