# Sistema de diseño de MACA

Es la única fuente para diseñar o cambiar algo visible de la app. El contrato visual ([07](07-contrato-visual.md)),
los aprendizajes de #121 ([09](09-aprendizajes-121.md)) y las reglas de calibración R1 a R28 son historia: explican
cómo se llegó aquí y no se leen para diseñar. La landing está cerrada (#195) y sus notas viven en `landing/README.md`.

**Gana la mejor variante, no la más obediente (#227).** Estas reglas son el punto de partida, no un techo. Se elige la
variante que mejor resuelve la tarea según:
- las cuatro preguntas;
- cómo lo resuelven los mejores de la industria (Apple, Material y apps premiadas);
- las críticas externas, que pesan más que la costumbre de la casa: otras IAs y expertos.

Si la variante de la casa es la mejor, se elige esa. Si la mejor rompe una de las diez reglas o un patrón, se elige
igual: la galería y la evidencia dicen qué regla rompe y por qué, y si vale para toda la app la regla se reescribe
(`[Global]`). Si una prueba de `designContract.test.ts` fijaba la costumbre, se corrige en el mismo change, con su
P-NN. **Los mínimos no se rompen:** margen, objetivo táctil, contraste y texto al 200 % son accesibilidad. Nada más de
este archivo, del arnés o de las capturas de ejemplo detiene el trabajo: todo se puede auditar y mejorar.

## 1. Tokens

Viven en `product/app/src/ui/theme.ts`. Un prototipo usa solo tokens de ese archivo; esta tabla fija el papel de los que se usan al diseñar.

| Token | Valor | Papel único |
|---|---|---|
| `cream` | `#F5F1EA` | Toda superficie de pantalla, hoja o globo |
| `ink` | `#2E4A63` | Títulos, nombres, cifras y acciones |
| `blue` | `#4A6D8C` | La opción que conserva o vuelve («Conservar», «Cancelar») y las acciones de texto |
| `text` / `muted` | `#4A4A4A` / `#5E6873` | Contenido / dato secundario |
| `line` | `#D9DAD7` | Divisor fino y trazo de la cinta |
| `clientEditable` | `#7D8A96` | El subrayado y el lápiz de lo editable (regla 7) |
| `gold` | `#C9A227` | El único acento. Con 2.15:1 sobre crema nunca lleva solo un estado: va con una palabra o una forma |
| `goldText` | `#755B00` | El dorado cuando es texto |
| `priceSelected` | `#F1E5C3` | La fila elegida de Precios y descuentos (tabla 3) |
| `paper` | `#FFFDF9` | La tarjeta que recibe la clienta y la barra de pestañas |
| `danger` | `#9B2C2C` | Errores y cancelaciones |

| Letra | Tamaño | Papel único |
|---|---|---|
| Serif `display` | 28/33 | El nombre de lo que se ve: el título |
| Serif `bigPrice` | 32/38 | La cifra protagonista |
| Serif `title` | 22/28 | Una cifra dentro de una hoja o de una fila de pagos |
| Serif `heading` | 18/24 | Un nombre en una fila, o el paso que avanza |
| Sans `body` | 15/22 | Contenido, opciones y datos |
| Sans `small` | 13/19 | Dato secundario bajo una fila |
| Sans `strong` | 15, peso 600 | «‹ Atrás», las filas de acción y el nombre de un interruptor |
| Sans `button` | 15.5, peso 700 | La etiqueta de un botón o de una acción de texto suelta |

La sans de 17 px de los prototipos de las pantallas 1 y 2 no es un token: un prototipo usa `body`.
Mínimos: margen 20, objetivo táctil 48, contraste de texto 4.5:1 y de controles 3:1, legible con el texto al 200 %.
En pantalla ancha, el contenido vive en una columna de 720 px centrada (P-36); desde 1024 px las pestañas pasan a un riel a su izquierda (P-42).
Detalles de la casa (`product-experience`): fecha «8 de diciembre», con el año solo si no es el actual; hora «11:17 p. m.»;
comillas «»; singular con 1; ninguna cifra sola en su línea.

## 2. Diez reglas

Son diez como máximo. Una regla nueva reemplaza a otra o se funde con ella.

1. **Una tarea y un protagonista.** El título nombra lo que se ve. Lo más grande es el dato que responde «¿qué es?» o «¿cómo va?».
2. **Crema plana.** Se agrupa con aire. Sin cajas, sombras ni fondos. Divisores solo entre 4 filas iguales o más.
3. **Dos letras, dos papeles.** La serif nombra: títulos, ramos, clientas, cifras y el paso o la fila que lleva a otro lugar por su nombre. La sans dice todo lo demás: un verbo que actúa aquí y lo que la florista escribió. Sin negritas en el contenido.
4. **La acción pesa menos que el dato y vive junto a lo que mueve.** Texto o contorno. Lleno solo en la única acción de una pantalla de utilidad, como la clave. Nunca sola al fondo, después de un hueco.
5. **Un dorado, con significado:** elegido, pagado o hecho. El moño es la firma de la casa: corona Ajustes y marca un logro o una relación (tabla 3). Nunca adorna una pantalla de trabajo.
6. **Un símbolo, un significado.** En una pantalla, cada forma dice una sola cosa.
7. **Editable es un subrayado fino con el lápiz al final,** solo en lo que se cambia seguido. Se edita ahí mismo, con su misma letra.
8. **Palabras de florista, pocas.** Una idea por línea, ninguna línea de ayuda y nada repetido. Se explica con un dato.
9. **Cada acción en su lugar.** Sobre el dato: un cambio corto y reversible. En una hoja corta: capturar de 2 a 4 datos. En otra pantalla: trabajo largo. Deshacer antes que confirmar, con lo usual ya puesto.
10. **Mostrar no mueve el esqueleto.** Lo que se abre va encima y se cierra de forma obvia: un globo anclado a su control para leer algo breve, una hoja para capturar y la ventana de la casa, nacida de su control, para confirmar.

## 3. Patrones y su alcance

Un patrón se usa solo donde dice «Sí». Parecerse a otra pantalla no es razón para copiarle una pieza.

| Patrón | Sí | No |
|---|---|---|
| Cinta de pie con etapas | El detalle de algo que avanza (pedido, cotización) | Listas y formularios |
| Paso-acción (círculo de tinta y nombre en serif) | Avanzar una etapa dentro de la cinta | Confirmar una hoja o un formulario |
| Punto lleno y aro vacío | Pagado y falta, hecho y pendiente, en la cinta | Elegir una opción |
| Fila con check de tinta | Elegir una entre pocas opciones | Mostrar un estado |
| Fila en crema dorado | La fila elegida de Precios y descuentos | Cualquier otra selección |
| Fila de íconos Escribir, Llamar, Cotizar | La ficha de la clienta | Pedidos y cotizaciones |
| Globo anclado | Leer algo breve, como la nota de la tarjeta | Capturar datos |
| Hoja corta | Capturar de 2 a 4 datos sin salir, como un pago | Leer o navegar; nunca una sobre otra |
| Ventana de la casa | Confirmar salir sin guardar o borrar, nacida del control que la abrió | Capturar datos o leer |
| Botón de contorno a lo ancho | La única acción de una hoja o de una pantalla de trabajo | Junto a otro botón |
| «+» al final de la lista | Agregar una fila igual a las demás | Otra acción |
| Regla graduada | Elegir el porcentaje en Calcular porcentaje | Otros números |
| Listón de conversión | La ficha de la clienta: cuántas cotizaciones se volvieron pedido | Otra cifra o adorno |
| Foto del ramo arriba | El detalle de un ramo o de un pedido | Adorno en otras pantallas |
| Menú ⋮ arriba a la derecha (P-33) | Las acciones raras de toda una ficha, como dejar de ofrecer o borrar un ramo; cada una abre la ventana de la casa nacida del ⋮ | La acción principal o frecuente, guardar, la acción de una sola fila, listas y pantallas de utilidad |
| Moño | Bajo el título de Ajustes, Ayuda, Preferencias y Reglas; al cerrar la cinta de un pedido convertido; junto a «Clienta de casa» | Divisor o adorno en pantallas de trabajo |

## 4. Cómo se diseña

0. **Antes de dibujar:** ¿se arregla con un dato o un nombre? Después, el modelo mental de las floristas en 3 líneas, con su fuente.
   - La pantalla se ubica primero en su flujo de [10 Flujos](10-flujos.md); si el flujo no existe, se escribe antes (#219).
1. **Ronda 1, estructura.** Dos o tres soluciones distintas para esta tarea: dónde vive cada dato y dónde pasa la acción. Sin clones de otra pantalla y sin versiones malas a propósito.
2. **Mirar antes de mostrar.** Se captura a 360 × 800 y se mira la imagen junto a las pantallas de referencia. Cuatro preguntas:
   - ¿Hay huecos muertos o acciones lejos de lo que mueven?
   - ¿Algún patrón está fuera de su alcance?
   - ¿Algún símbolo significa dos cosas?
   - ¿Se siente de la misma familia que Clientes y Precios y descuentos?
   Lo que falle se corrige y se captura de nuevo.
3. **Se elige y queda a la vista.** Por defecto elige el agente, por delegación: la recomendada, después de las cuatro preguntas y de una crítica externa. Toda elección entra en la [galería](11-galeria.md) con su número fijo (P-NN), sus variantes, las críticas externas y el porqué; el gate lo comprueba en las delegadas. Ignacio la cambia cuando quiera («P-05: la C»); si ya eligió, manda su elección.
4. **Ronda 2, pulido.** Solo lo que pidió, con cambios que se notan. Si no cierra, se programa la mejor y la más simple queda de respaldo en la galería.
5. **Cada corrección lleva etiqueta.** `[Local]` se anota en el archivo de esa pantalla. `[Global]` reemplaza a una de las diez reglas. Ante la duda, es local.
6. **Se programa solo lo elegido.** La revisión adversarial lleva sus dos mitades; la de diseño usa las cuatro preguntas y los mínimos. La evidencia de un change `ui` lleva una fila «Revisión visual» con las cuatro preguntas respondidas y «Elegido por Ignacio» o «Elegido por delegación» con su número de galería (P-NN).

`npm run design:cold-open` es un diagnóstico opcional. No bloquea un turno ni un archivo.

## Pantallas de referencia

Ayuda, Preferencias, Calcular porcentaje, Precios y descuentos, Clientes, la ficha de la clienta y el detalle del pedido
(pantalla 1). Son ejemplos del ambiente, no reglas: se pueden criticar y mejorar, igual que las 6 capturas de ejemplo de Ignacio.

## Notas locales

Una nota local vale solo para su pantalla. Si un caso se repite en 3 pantallas, entra como regla y sale otra.

- **Ficha de la clienta:** la nota que escribió la florista va en sans (#216, decisión 5; en la app desde #250).
