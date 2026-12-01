# Protocolo de diseño de MACA

Es obligatorio para toda pantalla nueva, todo rediseño y todo agregado visible, lo haga una persona o un agente (Codex, OpenCode, Claude). Complementa el [contrato visual](07-contrato-visual.md) y la visión del issue [#144](https://github.com/IgnacioBarEsp/maca-cotizador/issues/144). Nació el 30 de noviembre de 2026, cuando Ignacio comparó la primera propuesta de Precios y descuentos (#121) con su versión final.

## Por qué existe

En #121, la primera propuesta tenía 3 pantallas para una sola tarea, unos 25 elementos, líneas de ayuda y controles de porcentaje. La versión de Ignacio tiene 1 pantalla, unos 12 elementos y ningún texto de ayuda. Las reglas ya existían, pero fallaron por cinco razones:

1. **No estaban donde se diseña.** La investigación de anti-slop vivía en una carpeta privada y «Se entiende al verlo», en una rama sin fusionar.
2. **Eran prohibiciones visuales** (sin píldoras, sin tarjetas) y no un proceso que empezara por cómo piensan las floristas. El error de fondo fue de concepto: «Al 80 %» es un nombre y lo que se edita es un factor (D-012).
3. **Cada ronda de comentarios sumaba texto** («explícalo en la pantalla») en vez de cambiar el diseño.
4. **Las specs obligaban a poner texto** («the screen SHALL explain…»), y lo que dice la spec se programa.
5. **No había un límite medible** de elementos ni de líneas de texto.

## Paso 0. El modelo mental, antes de dibujar

Escribe en 3 líneas cómo piensan las floristas la tarea: qué palabras usan, qué unidades y qué cambian. Cita la fuente: el deck, el Excel, una entrevista o una decisión D-xxx. **El diseño sigue ese modelo, no el modelo de datos.**

- Ejemplo de #121: «Llaman a sus precios "al 100 %", "al 80 %", "al 75 %". En su Excel cada uno es su costo × un factor (× 2.6, × 1.8, × 1.75). Lo que cambian es el factor».

## Paso 1. Una tarea, una pantalla, con presupuesto

- **Una tarea = una pantalla.** No se reparte en hojas, pasos ni pantallas extra salvo que la tarea de verdad tenga pasos (como el asistente de pedidos).
- **Presupuesto:** 12 elementos visibles como máximo en 360 × 800, contando filas, controles, textos y la imagen protagonista.
- **0 líneas de ayuda por defecto.** Una línea de ayuda dice cómo usar algo («toca aquí», «desliza para…»). Cada una se justifica por escrito, y solo si ninguna alternativa de diseño lo resuelve. No se confunde con la línea de propósito del paso 2.
- **Nada redundante.** Si algo ya se ve (por ejemplo, el factor base en la cuenta de arriba), no se repite en otra fila.

## Paso 2. Que se entienda al verlo, sin instrucciones

- **El nombre dice el efecto.** Un interruptor nombra su estado encendido («Reducir movimiento»).
- **Lo editable se nota por un subrayado fino**, no por un «toca aquí».
- **Fila nueva:** solo se ven tenues los valores que se escriben (nombre, factor). Lo calculado (precio, «ganas $0») y las etiquetas («ganas», «×», «$») van normales y se recalculan en vivo.
- **Se explica con un dato,** no con un párrafo: «Te cuesta $200, lo vendes en $520».
- **Lenguaje de florería,** nunca de sistema.
- **Prueba en frío.** La pantalla se entiende sola, sin la pantalla anterior. A alguien que no la diseñó se le muestra solo la captura. Debe poder decir en una frase para qué sirve y qué pasa al tocar la acción principal. Si no puede, primero se cambia el título o el dato protagonista: «El 80 % de $520 es $416» se entiende; «Porcentaje 80 %» no.
  - Una pantalla que muestra datos propios (una clienta, un pedido, la lista de precios) suele pasar sola, porque sus datos dicen de qué se trata.
  - **Una herramienta** (calcula, importa, compara) puede llevar **una línea de propósito** bajo el título. Dice para qué sirve en palabras de florería y nunca cómo se usa: «Elige qué porcentaje de tu precio completo quieres cobrar y te digo qué factor ponerle».
- **Jerarquía: lo que se ve primero.** Antes de dibujar, se escribe el orden de lectura: 1.º el protagonista (el dato o la respuesta), 2.º el control y 3.º la acción principal. Son tres niveles como máximo (contrato visual 07).
  - **Tamaños:** el protagonista es lo más grande del contenido. Hay a lo más tres tamaños de texto además del título, y solo dos elementos grandes: el título y el protagonista ([NN/g, «Visual Hierarchy in UX»](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)).
  - **Contraste:** la jerarquía funciona en gris antes que en color. Si todo contrasta, nada destaca. El dorado nunca es la única señal.
  - **Agrupar:** primero con espacio y después, solo si hace falta, con líneas o fondos.
  - **La acción no le gana al protagonista.** Un botón oscuro y ancho atrapa el ojo antes que la respuesta. Su peso se baja hasta que la prueba del primer vistazo ponga primero al protagonista.
  - **Prueba del primer vistazo:** se desenfoca la captura, como al entrecerrar los ojos ([NN/g, «Squint Test»](https://www.nngroup.com/videos/squint-test/)), y alguien que no la diseñó dice las tres zonas que ve primero. Pasa si la primera es el protagonista y la acción está entre las tres. Lo hace `npm run design:cold-open -- … --orden "<1.º>|<2.º>|<acción>"`.
- **Una acción, un efecto.** El botón dice lo que hace y no se adelanta a decisiones de las floristas. En la calculadora de #121, «Agregar este precio» agrega; no ofrece cambiar el precio que ya tienen.

## Paso 3. Patrones de la casa

- **Agregar:** un «+» de trazo fino al final de la lista agrega una fila vacía igual a las demás, como en Recordatorios de Apple y en Things. Sin hojas, sin listas de sugerencias y sin botones con relleno.
- **Quitar:** deslizar a la izquierda, con «Deshacer». Por accesibilidad hay además una alternativa con un solo toque: dejar la fila vacía, o mantenerla presionada para ver «Quitar». Nunca un bloque rojo permanente.
- **Detalles avanzados:** se esconden detrás de una fila que abre su pantalla, como «Forma de calcular». Así la complejidad no se siente (Moonlitt).
- **Familia de Ajustes:**
  - el tablero 1B, con el nombre en serif y el dato a la derecha;
  - el listón o la foto real como detalle de identidad;
  - **un solo momento dorado**;
  - filas de 2 líneas como máximo;
  - divisores solo en listas de 4 filas o más. **Excepción:** la tabla de «Precios y descuentos» lleva divisores entre cada precio, aunque tenga menos filas (Ignacio, 30 de noviembre de 2026).

## Paso 4. Prototipo con alternativas y elección de Ignacio

- Cuando la pieza es nueva o importante, se hace un prototipo con alternativas A, B y C. Para un agregado pequeño basta un antes y después. **Ignacio elige antes de programar.**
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
| Prueba en frío: alguien que no la diseñó ve solo la captura y dice para qué sirve y qué hace la acción principal | Pasa, con su respuesta escrita |
| Línea de propósito | 0, o 1 en una herramienta |
| Primer vistazo (captura desenfocada): el protagonista va primero y la acción está entre las tres primeras | Pasa, con su respuesta escrita |
| Tamaños de texto | 3 como máximo además del título; 2 elementos grandes |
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

El protocolo se aplica **cada vez** que se crea o cambia algo visible: una pantalla, un prototipo, un botón, un texto o un color. Da igual que el pedido sea pequeño o que llegue a mitad de un chat ya empezado. Para que ningún agente dependa de acordarse, hay cuatro recordatorios (#150):

1. **`AGENTS.md` y sus espejos** (Claude Code, Codex, Cursor, Copilot y OpenCode) traen la sección «Design gate», que remite a este archivo.
2. **La regla por ruta `ui-design`** aparece en cuanto un agente lee o edita la interfaz, los prototipos o la landing.
3. **Los hooks de Claude Code:**
   - recuerdan este protocolo cuando un pedido habla de diseño;
   - no dejan terminar un turno si se tocó un prototipo y falta su prueba en frío.
4. **`npm run design:cold-open -- <captura> "<propósito esperado>" "<acción>" --orden "<1.º>|<2.º>|<acción>"`** hace la prueba en frío y la del primer vistazo con un modelo de visión local que nunca vio el diseño. Su respuesta se guarda junto a la captura.
5. **El gate de archivo** no archiva un change con superficie `ui` sin las filas «Prueba en frío» y «Primer vistazo» con PASA en su evidencia.

## La revisión adversarial tiene dos mitades

La mitad de código y la mitad de diseño tienen la misma severidad. La de diseño aplica los pasos 0 a 5 a cada pantalla tocada.

- **Ninguna mitad se recorta.** Quien encarga la revisión no puede pedir «solo la mitad de código» si el cambio toca algo visible. Si el diseño se está rehaciendo, se revisa el diseño vigente igual.
- **Blocker:** interfaz programada sin diseño aprobado.
- **Major:** una pantalla que no pasa la prueba en frío o la del primer vistazo.
- **Major:** romper la familia de Ajustes, un indicador anti-slop, el presupuesto o «Se entiende al verlo».
- **Minor o Question:** se justifican con la referencia de calidad que aplica.
