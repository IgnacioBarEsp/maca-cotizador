# Protocolo de diseño de MACA

Es obligatorio para toda pantalla nueva, todo rediseño y todo agregado visible, lo haga una persona o un agente (Codex, OpenCode, Claude). Complementa el [contrato visual](07-contrato-visual.md) y la visión del issue [#144](https://github.com/IgnacioBarEsp/maca-cotizador/issues/144). Nació el 30 de noviembre de 2026, cuando Ignacio comparó la primera propuesta de Precios y descuentos (#121) con su versión final.

## Por qué existe

En #121, la primera propuesta tenía 3 pantallas para una sola tarea, unos 25 elementos, líneas de ayuda y controles de porcentaje. La versión de Ignacio tiene 1 pantalla, unos 12 elementos y ningún texto de ayuda. Las reglas ya existían, pero fallaron por cinco razones:

1. **No estaban donde se diseña.** La investigación de anti-slop vivía en una carpeta privada y «Se entiende al verlo», en una rama sin fusionar.
2. **Eran prohibiciones visuales** (sin píldoras, sin tarjetas) y no un proceso que empezara por cómo piensan las floristas. El error de fondo fue de concepto: «Al 80 %» es un nombre y lo que se edita es un factor (D-012).
3. **Cada ronda de comentarios sumaba texto** («explícalo en la pantalla») en vez de cambiar el diseño.
4. **Las specs obligaban a poner texto** («the screen SHALL explain…»), y lo que dice la spec se programa.
5. **No había un límite medible** de elementos ni de líneas de texto.

El 30 de noviembre de 2026 el protocolo se recortó después de 12 rondas de la calculadora de #121: varias reglas empujaban a agregar texto, tamaño y adornos. El detalle está en los [aprendizajes de #121](09-aprendizajes-121.md). **Una regla nueva entra solo si quita o aclara otra.**

El 9 de diciembre de 2026 el detalle del pedido pasó el contrato de diseño y la prueba en frío aunque es ruido. Desde [#214](https://github.com/IgnacioBarEsp/maca-cotizador/issues/214) el presupuesto ya no se comprueba solo a ojo: el ruido de cada pantalla se mide con la vara (pasos 1 y 2).

## Paso 0. El problema y el modelo mental, antes de dibujar

1. **¿Se arregla con el dato?** Antes de diseñar una pantalla o una herramienta, pregunta si el problema se resuelve corrigiendo un dato, un nombre o un valor inicial. En #121, «Al 80 %» cobraba en realidad el 69 %. Renombrarlo a «Al 69 %» resolvía el origen, y la calculadora quedó como un extra.
2. **El modelo mental.** Escribe en 3 líneas cómo piensan las floristas la tarea: qué palabras usan, qué unidades y qué cambian. Cita la fuente: el deck, el Excel, una entrevista o una decisión D-xxx. **El diseño sigue ese modelo, no el modelo de datos.**

- Ejemplo de #121: «Nombran sus precios por porcentaje ("Al 100 %"). En su Excel cada uno es su costo × un factor (× 2.6, × 1.8, × 1.75). Lo que cambian es el factor».

## Paso 1. Una tarea, una pantalla, con presupuesto

- **Una tarea = una pantalla.** No se reparte en hojas, pasos ni pantallas extra salvo que la tarea de verdad tenga pasos (como el asistente de pedidos).
- **Presupuesto:** 12 elementos visibles como máximo en 360 × 800, contando filas, controles, textos y la imagen protagonista. La barra de pestañas no cuenta. Una lista de datos propios que crece (clientas, pedidos) cuenta como un solo elemento, y cada una de sus filas lleva 3 piezas como máximo. Las filas fijas, como los precios de E1, sí cuentan una por una.
- **El presupuesto también se mide.** Los 12 elementos se cuentan con la regla de arriba, y la vara (paso 2) mide las piezas que los forman. Son dos comprobaciones y ninguna sustituye a la otra: el detalle del pedido «cabía» en 12 elementos contados a ojo, pero a la vista tenía 19 textos, 8 acciones y 8 líneas.
- **0 líneas de ayuda por defecto.** Una línea de ayuda dice cómo usar algo («toca aquí», «desliza para…»). También es ayuda una frase que enseña un concepto, como «Multiplicado por 2.60, tu precio completo es $520». Cada una se justifica por escrito, y solo si ninguna alternativa de diseño lo resuelve.
- **Nada redundante.** Si algo ya se ve (por ejemplo, el factor base en la cuenta de arriba), no se repite en otra fila.

## Paso 2. Que se entienda al verlo, sin instrucciones

- **El nombre dice el efecto.** Un interruptor nombra su estado encendido («Reducir movimiento»).
- **Lo editable se nota por un subrayado fino**, no por un «toca aquí».
- **Fila nueva:** solo se ven tenues los valores que se escriben (nombre, factor). Lo calculado (precio, «ganas $0») y las etiquetas («ganas», «×», «$») van normales y se recalculan en vivo.
- **Se explica con un dato,** no con un párrafo: «Te cuesta $200, lo vendes en $520».
- **Lenguaje de florería,** nunca de sistema.
- **El título dice para qué sirve.** Si no alcanza, primero se cambia el título. Solo entonces se admite una línea de propósito, que dice el para qué y nunca el cómo.
- **Prueba en frío.** A alguien que no diseñó la pantalla se le muestra solo la captura. Debe poder decir en una frase para qué sirve y qué pasa al tocar la acción principal.
  - **Quien la ve es una florista del taller:** conoce su oficio, su Excel (costo × factor), sus precios y las pestañas de la app, pero nunca vio esta pantalla.
  - Las dudas que ella resolvería con su oficio, o que Ignacio resuelve al enseñarle la app, no se arreglan con texto.
  - **En una pantalla que muestra datos propios (una clienta, un pedido, la lista de precios), la prueba en frío no basta.** El modelo lee el título y los datos y acierta el propósito aunque la pantalla sea ruido: así pasó el detalle del pedido. En esas pantallas, si la prueba en frío pasa y la vara falla, la pantalla es ruidosa.
- **Jerarquía.** Antes de dibujar, se escribe qué es lo importante (el dato o la respuesta) y cuál es la acción principal. Hay tres niveles como máximo (contrato visual 07).
  - **Tamaños:** se copian los de la pantalla aprobada más parecida, como Precios y descuentos E1 o la ficha de la clienta, en vez de inventar unos nuevos. Si todo es grande, nada destaca: lo importante no compite con otro elemento del mismo peso ([NN/g, «Visual Hierarchy in UX»](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)).
  - **Contraste:** la jerarquía funciona en gris antes que en color. Si todo contrasta, nada destaca. El dorado nunca es la única señal.
  - **Agrupar:** primero con espacio y después, solo si hace falta, con líneas o fondos.
  - **La acción no le gana a lo importante.** Un botón oscuro y ancho atrapa el ojo antes que la respuesta, así que se usa contorno o texto.
  - **Prueba del primer vistazo:** se desenfoca la captura, como al entrecerrar los ojos ([NN/g, «Squint Test»](https://www.nngroup.com/videos/squint-test/)), y alguien que no la diseñó dice las tres zonas que ve primero.
    - **Falla** si la acción se ve antes que lo importante, o si lo importante no aparece entre las tres.
    - Que el título o la foto se vean primero está bien.
    - Que una acción tranquila, como el «+» de una lista, quede fuera de las tres también está bien.
    - Lo hace `npm run design:cold-open -- … --orden "<lo importante>|<el control>|<la acción>"`.
- **La vara.** Las 6 pantallas que Ignacio eligió de su S21 son la vara de la app: Ayuda, Preferencias, Calcular porcentaje, Precios y descuentos, Clientes y la ficha de la clienta. Lo que comparten se mide.
  - `npm run design:noise -- <prototipo.html?solo=…|url>` abre la pantalla en Edge a 360 × 800 y cuenta lo que se ve sin desplazar y sin la barra de pestañas:
    - los estilos de letra como los ve el ojo: la familia y el peso en 4 bandas de tamaño;
    - las líneas divisorias;
    - las acciones;
    - los bloques de texto;
    - los títulos: el de la pantalla y los de sección. En la vara solo está el de la pantalla.
  - El umbral es la mayor de cada medida en la vara; la fuente es `VARA` en `scripts/design/noise.mjs` y el comando lo imprime (hoy 5, 4, 11, 21 y 1). Los textos y las acciones se cuentan por pieza: una fila con nombre, dato y lápiz son 3. Por eso el umbral pasa de 12.
  - **Falla** si la pantalla pasa el umbral en 2 medidas o más: es ruidosa. El detalle del pedido (6, 8, 8, 19 y 3) falla en tres; la ficha de la clienta (4, 0, 11, 21 y 1) pasa. Una sola medida sobre el umbral no hace FALLA, pero el comando la marca y se mira igual. Una página sin textos ni acciones da SKIP: casi siempre es la página o la alternativa equivocada.
  - **Pasar no hace buena una pantalla.** La vara mide ruido, no claridad ni propósito, y no ve los colores, los fondos, las sombras, los párrafos largos ni las líneas verticales. La pantalla se juzga además por su composición contra las 6 capturas.
  - **No se recorta para pasar.** Una lista larga de datos propios puede pasar el umbral por sus filas: se revisa con Ignacio, no se esconden filas. Quitarle el rol a un título o el subrayado a lo editable tampoco arregla nada.
  - Con `--pasos <pasos.json>` compara un recorrido entero. Si el recorrido trae las 6 pantallas de la vara y ya no coinciden con el umbral, avisa: recalibrar es una decisión que se anota.
- **Las pruebas son señales, no compuertas.** Muestran dudas reales; quien decide es Ignacio. Se registra el veredicto real. Si falla y Ignacio eligió ese diseño, se anota «aceptado por Ignacio» con su razón.
- **Una acción, un efecto.** El botón dice lo que hace y no se adelanta a decisiones de las floristas. En la calculadora de #121, «Agregar este precio» agrega; no ofrece cambiar el precio que ya tienen.

## Paso 3. Patrones de la casa

- **Editar en el lugar:** lo subrayado se edita ahí mismo, con su misma tipografía; una acción sencilla (nombre, nota, teléfono, una opción) nunca abre otra pantalla ni un formulario genérico. Cada acción de cada pantalla se audita con este protocolo, también las más básicas (Ignacio, 1 de diciembre de 2026, D2 de #134).
- **Lápiz junto a lo editable:** un lápiz de tinta pequeño acompaña lo subrayado que se edita en el lugar (nombre, teléfono, canal, nota). Separa «tocar para corregir» de «tocar para llamar o escribir» (Ignacio, 1 de diciembre de 2026, D12 de #134).
- **Patrones aprobados por Ignacio el 1 de diciembre de 2026** (rondas 1 del editor de cotización, el detalle del pedido, convertir en pedido y #135):
  - **P1:** la cifra protagonista (precio, saldo, anticipo) va sobre el fondo, sin recuadro de color.
  - **P2:** las opciones son filas con un check de tinta, sin fondo, sin segmentos ni chips. El crema dorado queda para la fila elegida de una lista editable, como en E1.
  - **P3:** la acción principal es texto, o contorno si es la única de la pantalla; nunca relleno.
  - **P4:** el título nombra el ramo y la clienta, no un folio.
  - **P5:** sin asistentes de pasos para menos de 6 datos; las filas se llenan en el lugar.
  - **P6:** «Descartar» aparece al regresar con cambios, como confirmación en el lugar, no como botón fijo.
- **Agregar:** un «+» de trazo fino al final de la lista agrega una fila vacía igual a las demás, como en Recordatorios de Apple y en Things. Sin hojas, sin listas de sugerencias y sin botones con relleno.
- **Listas largas:** con más de 4 filas, se muestran 3 y una fila «Ver …», que despliega el resto en el mismo lugar, para que el «+» siga a la vista. Una lista que es el contenido de la pantalla y tiene búsqueda, como Clientes, no se recorta: su «+» va en la fila del título, como en Contactos (Ignacio, 1 de diciembre de 2026, D11 de #134).
- **Quitar:** deslizar a la izquierda, con «Deshacer». Por accesibilidad hay además una alternativa con un solo toque: dejar la fila vacía, o mantenerla presionada para ver «Quitar». Nunca un bloque rojo permanente.
- **Herramientas y detalles avanzados:** se esconden detrás de una fila que abre su pantalla, como «Calcular porcentaje ›» al final de Precios y descuentos. Así la complejidad no se siente (Moonlitt).
- **Referencia callada:** un dato de contexto que casi no cambia (el precio completo en la calculadora) va en gris y es de solo lectura. Se edita en su propia fila, porque cada acción tiene un solo efecto (Ignacio, 1 de diciembre de 2026, en #121; antes era un número subrayado que desplegaba su control, de Gemini, v3.11).
- **Número exacto:** todo control que se arrastra tiene su número subrayado para escribirlo (WCAG 2.5.7).
- **Una regla visible a la vez.** Dos reglas a la vista compiten («¿cuál es la diferencia?»).
- **Familia de Ajustes:**
  - el tablero 1B, con el nombre en serif y el dato a la derecha;
  - el listón o la foto real como detalle de identidad;
  - **un solo momento dorado,** con los gestos que ya existen: la fila elegida en crema dorado o el listón de la portada. No se inventa un adorno nuevo (cinta, moño, etiqueta) para una pantalla;
  - filas de 2 líneas como máximo;
  - divisores solo en listas de 4 filas o más. **Excepción:** la tabla de «Precios y descuentos» lleva divisores entre cada precio, aunque tenga menos filas (Ignacio, 30 de noviembre de 2026).

## Paso 4. Prototipo con alternativas y elección de Ignacio

- **Primera ronda:** cuando la pieza es nueva o importante, se hacen 2 o 3 alternativas, y una de ellas es «lo más simple de la casa» (la pantalla más parecida que ya existe, con el mínimo cambio). En esa misma ronda se pide una crítica externa a otro modelo que no diseñó: Gemini o Codex, o uno local si no hay otro. Con datos reales, solo uno local. En LM Studio va un modelo a la vez: antes de cargar otro se expulsa el anterior (`lms unload <modelo>`), y al terminar se expulsa el que ya no se usa. Para un agregado pequeño basta un antes y después.
- **Rondas siguientes:** se cambia solo lo que Ignacio pidió, sin abrir alternativas nuevas.
- **Regla de regreso:** si después de 3 rondas la misma pantalla no converge, se ponen lado a lado lo más simple de la casa y la mejor variante, e Ignacio decide.
- **Ignacio elige antes de programar.**
- **Los estados se explican con notas fuera del teléfono,** nunca como texto dentro de la pantalla ni como pantallas extra.
- **La spec del change describe el comportamiento, no textos explicativos:** «SHALL be understandable without helper text», en lugar de «SHALL explain».

## Paso 5. Autoauditoría antes de mostrar o de cerrar

Cada pantalla lleva esta tabla en su prototipo o en su evidencia:

| Medida | Límite |
|---|---|
| Elementos visibles | ≤ 12 |
| Líneas de ayuda | 0, o una justificada |
| Momentos dorados | 1 |
| Tarjetas o fondos blancos sin interacción | 0 |
| Píldoras, chips, badges o eyebrows | 0 |
| Datos repetidos | 0 |
| Prueba del recién llegado (nombrar en 5 s qué hace cada cosa) | Pasa |
| ¿Se arregla con el dato? (paso 0) | Respondido por escrito |
| Prueba en frío: una florista del taller ve solo la captura y dice para qué sirve y qué hace la acción principal | Registrada con su respuesta; si falla, aceptada por Ignacio |
| Línea de propósito | 0, o 1 si el título no alcanza |
| Primer vistazo (captura desenfocada): la acción no se ve antes que lo importante | Registrado con su respuesta; si falla, aceptado por Ignacio |
| Vara (ruido medido): estilos, líneas, acciones, textos y títulos contra el umbral de las 6 capturas | Registrada con sus 5 medidas; PASA, o FALLA aceptada por Ignacio |
| Tamaños de texto | Los de la pantalla aprobada más parecida; ninguno inventado |
| Contraste del texto 4.5:1 y de los indicadores de control 3:1 | Pasa |
| Objetivos de 48 px | Pasa |

## Los 20 indicadores de diseño genérico (anti-slop)

Son los del video «20 AI Design Slop Indicators»:
1. Píldoras y tags.
2. Cursivas de adorno.
3. Serif de moda en cursiva.
4. Interletrado negativo.
5. Interfaz recargada.
6. Abuso de divisores.
7. Opacidades `rgba` de un color de marca.
8. Contenedores con borde.
9. Diagramas sobredetallados.
10. Texto verboso o redundante.
11. Migas tipo código.
12. Numeración decorativa de secciones.
13. Eyebrows.
14. Tramados.
15. ASCII.
16. Squircles.
17. Fuentes mono.
18. MAYÚSCULAS espaciadas.
19. Degradados.
20. Punto final en los títulos.

La regla para cada uno está en el [contrato visual](07-contrato-visual.md#indicadores-de-diseño-genérico).

## Referencias de calidad

- **Flighty** (Apple Design Award 2023): un tablero de una línea por elemento, con el dato que importa.
- **Crouton** (Apple Design Award 2024): la receta limpia, y la escala de porciones que recalcula en vivo, análoga a un factor que recalcula el precio.
- **Moonlitt** (Apple Design Award 2026): no hacer sentir la complejidad.
- **Recordatorios de Apple y Things:** la fila nueva en la misma lista.
- **Contactos de Apple:** el nombre protagonista con las acciones rápidas (escribir, llamar) debajo.
- **Galerías:** Mobbin y Screenlane, para estudiar pantallas reales antes de proponer.
- **Movimiento** (Emil Kowalski): lo frecuente sin animación; ease-out de 150 a 250 ms; 0.97 al tocar; nunca desde `scale(0)`; «Reducir movimiento» deja solo la opacidad.

## Cuándo se aplica: siempre (el arnés)

El protocolo se aplica **cada vez** que se crea o cambia algo visible: una pantalla, un prototipo, un botón, un texto o un color. Da igual que el pedido sea pequeño o que llegue a mitad de un chat ya empezado. Para que ningún agente dependa de acordarse, el arnés tiene estas piezas (#150 y #214):

1. **`AGENTS.md` y sus espejos** (Claude Code, Codex, Cursor, Copilot y OpenCode) traen la sección «Design gate», que remite a este archivo.
2. **La regla por ruta `ui-design`** aparece en cuanto un agente lee o edita la interfaz, los prototipos o la landing.
3. **Los hooks de Claude Code:**
   - recuerdan este protocolo y la vara cuando un pedido habla de diseño;
   - no dejan terminar un turno si se tocó un prototipo y falta su prueba en frío. La vara no frena el turno: es una señal que el gate de archivo pide en la evidencia.
4. **`npm run design:cold-open -- <captura> "<propósito esperado>" "<acción>" --orden "<lo importante>|<el control>|<la acción>"`** hace la prueba en frío y la del primer vistazo con un modelo de visión local que nunca vio el diseño. Su respuesta se guarda junto a la captura. Es una señal: el modelo cambia de respuesta entre corridas.
5. **`npm run design:noise -- <prototipo.html?solo=…|url>`** mide la vara (paso 2) en Edge a 360 × 800, sin dependencias nuevas. Un recorrido de Playwright mide cada paso con `page.evaluate(measureNoise)` de `scripts/design/noise-page.mjs` y lo compara con `--pasos`. Sin Edge da SKIP, que nunca es PASA.
6. **El gate de archivo** no archiva un change con superficie `ui` sin las filas «Prueba en frío» y «Primer vistazo» en su evidencia. Desde el 10 de diciembre de 2026 (la fecha `created` del change) también pide la fila «Vara» de la tabla del paso 5, con sus 5 medidas. Cada una dice PASA, o FALLA con «aceptado por Ignacio».

## La revisión adversarial tiene dos mitades

La mitad de código y la mitad de diseño tienen la misma severidad. La de diseño aplica los pasos 0 a 5 a cada pantalla tocada.

- **Ninguna mitad se recorta.** Quien encarga la revisión no puede pedir «solo la mitad de código» si el cambio toca algo visible. Si el diseño se está rehaciendo, se revisa el diseño vigente igual.
- **Blocker:** interfaz programada sin diseño aprobado.
- **Major:** una prueba en frío, un primer vistazo o una vara que falla y que nadie revisó con Ignacio.
- **Major:** romper la familia de Ajustes, un indicador anti-slop, el presupuesto o «Se entiende al verlo».
- **Minor o Question:** se justifican con la referencia de calidad que aplica.
